import React, { useEffect, useState } from "react";
import { Image, ScrollView, StyleSheet, View } from "react-native";
import { Button, Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch } from "@/store";
import { assignmentsSelector, loadingAssignmentsSelector } from "@/selectors/touristGuideSelectors";
import { getAssignments } from "@/slices/touristGuideSlice";
import { AppointmentStatus } from "@/types/Appointment";
import { formatBookingDay, getVisitTiming, isUpcomingVisit } from "@/utils/bookingUtils";
import { formatTime } from "@/utils/dateUtils";
import { openInMaps } from "@/utils/mapsUtils";
import { authFormStyles } from "@/components/AuthLayout";
import BottomActionBar from "@/components/BottomActionBar";
import ContactButton from "@/components/ContactButton";
import UserAvatar from "@/components/UserAvatar";
import { useNow } from "@/hooks/useNow";

const COLORS = {
  screen: "#F8F6F0",
  card: "#FFFFFF",
  text: "#1C1B1F",
  muted: "#6B6B6B",
  divider: "#F0EDE6",
  skeleton: "#ECE9E1",
  today: "#B26A00",
  live: "#2E7D32",
  cancelled: "#B3261E",
};

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

const DetailRow = ({ icon, label, value, last = false }: { icon: IconName; label: string; value: string; last?: boolean }) => {
  const theme = useTheme();
  return (
    <View style={[styles.detailRow, !last && styles.divider]}>
      <MaterialCommunityIcons name={icon} size={20} color={theme.colors.primary} />
      <Text variant="bodyMedium" style={styles.mutedText}>
        {label}
      </Text>
      <Text variant="bodyMedium" style={styles.detailValue}>
        {value}
      </Text>
    </View>
  );
};

const minutesBetween = (start: string, end: string) =>
  Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60000);

const formatDuration = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours ? `${hours} h${rest ? ` ${rest} min` : ""}` : `${minutes} min`;
};

const AssignmentDetail = () => {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const dispatch = useDispatch<AppDispatch>();
  const assignments = useSelector(assignmentsSelector);
  const loading = useSelector(loadingAssignmentsSelector);
  const [imageFailed, setImageFailed] = useState(false);
  const now = useNow();
  const appointment = assignments?.find((item) => item.id === id);

  // Opened from a notification or after a restart, the list may not be loaded yet
  useEffect(() => {
    if (!appointment) dispatch(getAssignments());
  }, [appointment, dispatch]);

  if (!appointment) {
    return (
      <View style={[styles.screen, styles.content, !loading && styles.centered]}>
        {loading || !assignments ? (
          <>
            <View style={[styles.skeleton, { aspectRatio: 16 / 9 }]} />
            <View style={[styles.skeleton, { height: 140 }]} />
          </>
        ) : (
          <>
            <MaterialCommunityIcons name="calendar-remove-outline" size={48} color={COLORS.muted} />
            <Text variant="titleMedium" style={styles.bold}>
              Esta visita ya no está asignada a ti
            </Text>
          </>
        )}
      </View>
    );
  }

  const { route, tourist } = appointment;
  const address = route?.organization?.address;
  const cancelled = appointment.status === AppointmentStatus.CANCELLED;
  const upcoming = isUpcomingVisit(appointment) && new Date(appointment.eventTimeEnd) > now;
  const timing = getVisitTiming(appointment, now);
  const bannerColor = cancelled
    ? COLORS.cancelled
    : timing.inProgress
      ? COLORS.live
      : timing.isToday
        ? COLORS.today
        : upcoming
          ? theme.colors.primary
          : COLORS.muted;
  const bannerText = cancelled ? "Visita cancelada" : timing.label;
  const bannerHint = cancelled
    ? "Esta visita no se realizará."
    : timing.inProgress
      ? "Estás guiando esta visita."
      : upcoming
        ? "Llega al punto de encuentro unos minutos antes."
        : "Esta visita ya terminó.";

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {route?.mainImage?.publicUrl && !imageFailed ? (
          <Image
            source={{ uri: route.mainImage.publicUrl }}
            style={styles.image}
            resizeMode="cover"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <View style={[styles.image, styles.imagePlaceholder]}>
            <MaterialCommunityIcons name="hiking" size={48} color={theme.colors.primary} style={{ opacity: 0.4 }} />
          </View>
        )}

        <View>
          <Text variant="headlineSmall" style={styles.bold}>
            {route?.name}
          </Text>
          {!!route?.organization?.name && (
            <Text variant="bodyMedium" style={styles.mutedText}>
              {route.organization.name}
            </Text>
          )}
        </View>

        {/* When it starts, the first thing a guide looks for */}
        <View style={[styles.banner, { backgroundColor: bannerColor }]}>
          <MaterialCommunityIcons
            name={cancelled ? "close-circle-outline" : timing.inProgress ? "walk" : "clock-outline"}
            size={26}
            color="#FFFFFF"
          />
          <View style={styles.flex}>
            <Text variant="titleMedium" style={styles.bannerTitle}>
              {bannerText}
            </Text>
            <Text variant="bodySmall" style={styles.bannerHint}>
              {bannerHint}
            </Text>
          </View>
        </View>

        {/* When */}
        <View style={styles.card}>
          <Text variant="titleMedium" style={[styles.bold, styles.cardTitle]}>
            Cuándo
          </Text>
          <DetailRow icon="calendar" label="Fecha" value={formatBookingDay(new Date(appointment.eventDate))} />
          <DetailRow
            icon="clock-outline"
            label="Horario"
            value={`${formatTime(appointment.eventTimeInit)} – ${formatTime(appointment.eventTimeEnd)}`}
          />
          <DetailRow
            icon="timer-outline"
            label="Duración"
            value={formatDuration(minutesBetween(appointment.eventTimeInit, appointment.eventTimeEnd))}
            last
          />
        </View>

        {/* Where */}
        {!!address && (
          <View style={styles.card}>
            <Text variant="titleMedium" style={[styles.bold, styles.cardTitle]}>
              Punto de encuentro
            </Text>
            <View style={styles.place}>
              <MaterialCommunityIcons name="map-marker-outline" size={22} color={theme.colors.primary} />
              <Text variant="bodyLarge" style={[styles.valueText, styles.flex]}>
                {address}
              </Text>
            </View>
          </View>
        )}

        {/* Who */}
        {tourist && (
          <View style={styles.card}>
            <Text variant="titleMedium" style={[styles.bold, styles.cardTitle]}>
              Visitante
            </Text>
            <View style={styles.person}>
              <UserAvatar name={tourist.name} url={tourist.avatar?.publicUrl} size={48} />
              <View style={styles.flex}>
                <Text variant="titleSmall" style={styles.bold} numberOfLines={2}>
                  {tourist.name}
                </Text>
                <Text variant="bodySmall" style={styles.mutedText}>
                  Grupo de {appointment.groupSize} {appointment.groupSize === 1 ? "persona" : "personas"}
                </Text>
              </View>
              {upcoming && <ContactButton person={tourist} />}
            </View>
          </View>
        )}

        {!!route?.description && (
          <View style={styles.card}>
            <Text variant="titleMedium" style={[styles.bold, styles.cardTitle]}>
              Sobre la ruta
            </Text>
            <Text variant="bodyMedium" style={styles.valueText}>
              {route.description}
            </Text>
          </View>
        )}
      </ScrollView>

      {upcoming && !!address && (
        <BottomActionBar>
          <Button
            mode="contained"
            icon="directions"
            onPress={() => openInMaps(address)}
            style={authFormStyles.submitButton}
            contentStyle={authFormStyles.submitButtonContent}
          >
            Cómo llegar
          </Button>
        </BottomActionBar>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.screen,
  },
  flex: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
    gap: 16,
  },
  centered: {
    alignItems: "center",
    justifyContent: "center",
  },
  bold: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  mutedText: {
    color: COLORS.muted,
  },
  valueText: {
    color: COLORS.text,
  },
  image: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderRadius: 16,
  },
  imagePlaceholder: {
    backgroundColor: COLORS.skeleton,
    alignItems: "center",
    justifyContent: "center",
  },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 16,
  },
  bannerTitle: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  bannerHint: {
    color: "rgba(255, 255, 255, 0.9)",
  },
  card: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: COLORS.card,
    shadowColor: "#2E5C45",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 1,
  },
  cardTitle: {
    marginBottom: 4,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  detailValue: {
    flex: 1,
    textAlign: "right",
    color: COLORS.text,
    fontWeight: "600",
  },
  place: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginTop: 8,
  },
  person: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 8,
  },
  skeleton: {
    width: "100%",
    borderRadius: 16,
    backgroundColor: COLORS.skeleton,
  },
});

export default AssignmentDetail;
