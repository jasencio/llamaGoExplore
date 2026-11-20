import BottomActionBar from "@/components/BottomActionBar";
import VisitStatusBanner from "@/components/VisitStatusBanner";
import {
  appointmentSelector,
  cancellingAppointmentSelector,
  loadingAppointmentSelector,
} from "@/selectors/explorerSelector";
import { cancelAppointment, getAppointment, resetAppointment } from "@/slices/explorerSlice";
import { AppDispatch } from "@/store";
import { AppointmentStatus } from "@/types/Appointment";
import {
  formatBookingDay,
  getStatusColor,
  getStatusTranslation,
} from "@/utils/bookingUtils";
import { formatTime } from "@/utils/dateUtils";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { Image, Linking, Platform, ScrollView, StyleSheet, View } from "react-native";
import { Button, Dialog, Portal, Text, useTheme } from "react-native-paper";
import { useDispatch, useSelector } from "react-redux";

const COLORS = {
  screen: "#F8F6F0",
  card: "#FFFFFF",
  text: "#1C1B1F",
  muted: "#6B6B6B",
  divider: "#F0EDE6",
  skeleton: "#ECE9E1",
};

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

const DetailRow = ({
  icon,
  label,
  value,
  last = false,
}: {
  icon: IconName;
  label: string;
  value: string;
  last?: boolean;
}) => {
  const theme = useTheme();
  return (
    <View style={[styles.detailRow, !last && styles.detailDivider]}>
      <MaterialCommunityIcons name={icon} size={20} color={theme.colors.primary} />
      <Text variant="bodyMedium" style={styles.detailLabel}>
        {label}
      </Text>
      <Text variant="bodyMedium" style={styles.detailValue}>
        {value}
      </Text>
    </View>
  );
};

const NextStep = ({
  title,
  description,
  done,
  last = false,
}: {
  title: string;
  description: string;
  done: boolean;
  last?: boolean;
}) => {
  const theme = useTheme();
  return (
    <View style={styles.timelineItem}>
      <View style={styles.timelineMarker}>
        <View
          style={[
            styles.timelineDot,
            done
              ? { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }
              : { borderColor: COLORS.muted },
          ]}
        >
          {done && <MaterialCommunityIcons name="check" size={12} color="#FFFFFF" />}
        </View>
        {!last && <View style={styles.timelineLine} />}
      </View>
      <View style={[styles.flex, !last && styles.timelineContent]}>
        <Text variant="titleSmall" style={styles.cardTitle}>
          {title}
        </Text>
        <Text variant="bodySmall" style={styles.mutedText}>
          {description}
        </Text>
      </View>
    </View>
  );
};

export default function AppointmentDetail() {
  const navigation = useNavigation();
  const theme = useTheme();
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();
  const { id, created } = useLocalSearchParams<{ id: string; created?: string }>();
  const justCreated = created === "1";
  const storedAppointment = useSelector(appointmentSelector);
  const loadingAppointment = useSelector(loadingAppointmentSelector);
  const cancelling = useSelector(cancellingAppointmentSelector);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  // Ignore an appointment left in the store by a previous screen
  const appointment = storedAppointment?.id === id ? storedAppointment : null;

  useEffect(() => {
    navigation.setOptions({
      title: justCreated ? "Solicitud enviada" : "Tu agendamiento",
      // After booking, the way out is through the actions below, not back to the form
      headerBackVisible: !justCreated,
      gestureEnabled: !justCreated,
    });
  }, [navigation, justCreated]);

  const loadAppointment = React.useCallback(() => {
    if (!id) return;
    setLoadFailed(false);
    dispatch(getAppointment(id))
      .unwrap()
      .then((result) => {
        if (!result) setLoadFailed(true);
      })
      .catch(() => setLoadFailed(true));
  }, [dispatch, id]);

  useEffect(() => {
    loadAppointment();
  }, [loadAppointment]);

  // Leave the stack and open the home, optionally on the appointments tab
  const goHome = (tab?: "appointments") => {
    dispatch(resetAppointment());
    if (router.canDismiss()) {
      router.dismissAll();
    }
    router.replace(tab ? { pathname: "/home", params: { tab } } : "/home");
  };

  const handleCancel = async () => {
    setConfirmCancel(false);
    try {
      await dispatch(cancelAppointment(id)).unwrap();
      loadAppointment();
    } catch {
      // The status stays as it was; the user can try again
    }
  };

  const openMaps = () => {
    const address = appointment?.route?.organization?.address;
    if (!address) return;
    const query = encodeURIComponent(address);
    Linking.openURL(
      Platform.OS === "ios" ? `http://maps.apple.com/?q=${query}` : `geo:0,0?q=${query}`
    );
  };

  if (!appointment) {
    return (
      <View style={[styles.screen, styles.stateContainer]}>
        {loadFailed && !loadingAppointment ? (
          <>
            <MaterialCommunityIcons
              name="cloud-off-outline"
              size={56}
              color={theme.colors.primary}
              style={{ opacity: 0.5 }}
            />
            <Text variant="titleMedium" style={styles.cardTitle}>
              No pudimos cargar tu agendamiento
            </Text>
            <Button mode="contained" onPress={loadAppointment}>
              Reintentar
            </Button>
            <Button mode="text" onPress={() => goHome("appointments")}>
              Ver mis agendamientos
            </Button>
          </>
        ) : (
          <Text variant="bodyMedium" style={styles.mutedText}>
            Cargando agendamiento…
          </Text>
        )}
      </View>
    );
  }

  const { route, status } = appointment;
  const statusColor = getStatusColor(status);
  const isActive =
    status === AppointmentStatus.PENDING || status === AppointmentStatus.CONFIRMED;
  const visitDate = appointment.eventDate
    ? formatBookingDay(new Date(appointment.eventDate))
    : "";
  const guideName = appointment.touristGuide?.name;

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {justCreated && (
          <View style={styles.success}>
            <View style={[styles.successIcon, { backgroundColor: theme.colors.primary }]}>
              <MaterialCommunityIcons name="check" size={40} color="#FFFFFF" />
            </View>
            <Text variant="headlineSmall" style={styles.successTitle}>
              ¡Tu solicitud fue enviada!
            </Text>
            <Text variant="bodyMedium" style={[styles.mutedText, styles.centerText]}>
              {route?.organization?.name ?? "La organización"} revisará tu visita y te
              asignará un guía. Puedes seguir el estado en tus agendamientos.
            </Text>
          </View>
        )}

        {/* Summary */}
        <View style={styles.card}>
          <View style={styles.routeHeader}>
            {route?.mainImage?.publicUrl ? (
              <Image source={{ uri: route.mainImage.publicUrl }} style={styles.routeImage} />
            ) : (
              <View style={[styles.routeImage, styles.routeImagePlaceholder]}>
                <MaterialCommunityIcons name="hiking" size={24} color={theme.colors.primary} />
              </View>
            )}
            <View style={styles.flex}>
              <Text variant="titleMedium" style={styles.cardTitle} numberOfLines={2}>
                {route?.name}
              </Text>
              <Text variant="bodySmall" style={styles.mutedText} numberOfLines={1}>
                {route?.organization?.name}
              </Text>
            </View>
            <View style={[styles.statusPill, { backgroundColor: `${statusColor}1A` }]}>
              <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
              <Text variant="labelMedium" style={{ color: statusColor }}>
                {getStatusTranslation(status)}
              </Text>
            </View>
          </View>

          <View style={styles.bannerSpacing}>
            <VisitStatusBanner appointment={appointment} />
          </View>

          <DetailRow icon="calendar" label="Fecha" value={visitDate} />
          <DetailRow
            icon="clock-outline"
            label="Horario"
            value={`${formatTime(appointment.eventTimeInit)} – ${formatTime(appointment.eventTimeEnd)}`}
          />
          <DetailRow
            icon="account-group-outline"
            label="Visitantes"
            value={`${appointment.groupSize} ${appointment.groupSize === 1 ? "persona" : "personas"}`}
          />
          <DetailRow
            icon="account-tie-outline"
            label="Guía"
            value={guideName || "Por asignar"}
            last
          />
        </View>

        {/* Meeting point */}
        {!!route?.organization?.address && (
          <View style={[styles.card, styles.cardSpacing]}>
            <View style={styles.meetingRow}>
              <MaterialCommunityIcons
                name="map-marker-outline"
                size={20}
                color={theme.colors.primary}
              />
              <View style={styles.flex}>
                <Text variant="titleSmall" style={styles.cardTitle}>
                  Punto de encuentro
                </Text>
                <Text variant="bodyMedium" style={styles.mutedText}>
                  {route.organization.address}
                </Text>
              </View>
            </View>
            <Button
              mode="text"
              icon="directions"
              onPress={openMaps}
              style={styles.directionsButton}
            >
              Cómo llegar
            </Button>
          </View>
        )}

        {/* What happens next */}
        {isActive && (
          <>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              Qué sigue
            </Text>
            <View style={styles.card}>
              <NextStep
                title="Solicitud enviada"
                description="Recibimos tu solicitud de visita."
                done
              />
              <NextStep
                title="Confirmación y guía"
                description={
                  status === AppointmentStatus.CONFIRMED
                    ? `Visita confirmada${guideName ? ` con ${guideName}` : ""}.`
                    : "La organización confirmará la visita y asignará un guía."
                }
                done={status === AppointmentStatus.CONFIRMED}
              />
              <NextStep
                title="Día de la visita"
                description="Llega al punto de encuentro unos minutos antes de la hora."
                done={false}
                last
              />
            </View>
          </>
        )}
      </ScrollView>

      <BottomActionBar>
        {justCreated ? (
          <>
            <Button
              mode="contained"
              icon="calendar-multiple-check"
              onPress={() => goHome("appointments")}
              style={styles.ctaButton}
              contentStyle={styles.ctaButtonContent}
            >
              Ver mis agendamientos
            </Button>
            <Button mode="text" onPress={() => goHome()}>
              Explorar más lugares
            </Button>
          </>
        ) : status === AppointmentStatus.PENDING ? (
          <Button
            mode="outlined"
            icon="close-circle-outline"
            onPress={() => setConfirmCancel(true)}
            loading={cancelling}
            disabled={cancelling}
            textColor={theme.colors.error}
            style={[styles.ctaButton, { borderColor: theme.colors.error }]}
            contentStyle={styles.ctaButtonContent}
          >
            Cancelar agendamiento
          </Button>
        ) : (
          <Button
            mode="contained"
            icon="compass-outline"
            onPress={() => goHome()}
            style={styles.ctaButton}
            contentStyle={styles.ctaButtonContent}
          >
            Explorar más lugares
          </Button>
        )}
      </BottomActionBar>

      <Portal>
        <Dialog visible={confirmCancel} onDismiss={() => setConfirmCancel(false)}>
          <Dialog.Title>¿Cancelar este agendamiento?</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              Se cancelará tu visita del {visitDate}. Podrás agendar otra cuando quieras.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setConfirmCancel(false)}>Mantener</Button>
            <Button textColor={theme.colors.error} onPress={handleCancel}>
              Sí, cancelar
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}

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
  },
  success: {
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 24,
  },
  successIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  successTitle: {
    fontWeight: "bold",
    color: COLORS.text,
    textAlign: "center",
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
  cardSpacing: {
    marginTop: 16,
  },
  cardTitle: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  routeHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  routeImage: {
    width: 56,
    height: 56,
    borderRadius: 12,
  },
  routeImagePlaceholder: {
    backgroundColor: COLORS.skeleton,
    alignItems: "center",
    justifyContent: "center",
  },
  bannerSpacing: {
    marginTop: 12,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
    alignSelf: "flex-start",
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },
  detailDivider: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  detailLabel: {
    color: COLORS.muted,
  },
  detailValue: {
    flex: 1,
    textAlign: "right",
    fontWeight: "600",
    color: COLORS.text,
  },
  meetingRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  directionsButton: {
    alignSelf: "flex-start",
    marginTop: 8,
    marginLeft: 20,
  },
  sectionTitle: {
    fontWeight: "bold",
    color: COLORS.text,
    marginTop: 24,
    marginBottom: 8,
  },
  timelineItem: {
    flexDirection: "row",
    gap: 12,
  },
  timelineMarker: {
    alignItems: "center",
  },
  timelineDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  timelineLine: {
    flex: 1,
    width: 2,
    marginVertical: 4,
    backgroundColor: COLORS.divider,
  },
  timelineContent: {
    paddingBottom: 16,
  },
  ctaButton: {
    borderRadius: 12,
  },
  ctaButtonContent: {
    height: 48,
  },
  mutedText: {
    color: COLORS.muted,
  },
  centerText: {
    textAlign: "center",
  },
  stateContainer: {
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 24,
  },
});
