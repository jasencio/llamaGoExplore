import React, { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Button, Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch } from "@/store";
import { currentGuideSelector, loadingCurrentGuideSelector } from "@/selectors/adminCompanyGuideSelectors";
import { appointmentsSelector } from "@/selectors/adminCompanyAppoinmentsSelectors";
import { getGuide } from "@/slices/adminCompanyGuideSlice";
import { getAppointments } from "@/slices/adminCompanyAppoinmentsSlice";
import { Appointment, AppointmentStatus } from "@/types/Appointment";
import { formatDaysUntil, getDaysUntil, getGuideUpcomingVisits } from "@/utils/bookingUtils";
import { formatTime } from "@/utils/dateUtils";
import ContactButton from "@/components/ContactButton";
import UserAvatar from "@/components/UserAvatar";

const COLORS = {
  screen: "#F8F6F0",
  card: "#FFFFFF",
  text: "#1C1B1F",
  muted: "#6B6B6B",
  divider: "#F0EDE6",
  skeleton: "#ECE9E1",
};

const VisitRow = ({ appointment, last }: { appointment: Appointment; last: boolean }) => {
  const router = useRouter();
  const theme = useTheme();
  const days = getDaysUntil(appointment.eventDate);
  const date = new Date(appointment.eventDate);

  return (
    <Pressable
      onPress={() =>
        router.push({ pathname: "/home/admin_organization/appointmentDetail", params: { id: appointment.id } })
      }
      accessibilityRole="button"
      accessibilityLabel={`${appointment.route?.name}, ${date.toLocaleDateString("es-ES")}`}
      style={({ pressed }) => [styles.visit, !last && styles.divider, pressed && styles.pressed]}
    >
      <View style={styles.dateBox}>
        <Text variant="labelSmall" style={{ color: theme.colors.primary }}>
          {days <= 1 ? formatDaysUntil(days) : date.toLocaleDateString("es-ES", { weekday: "short" })}
        </Text>
        <Text variant="titleMedium" style={[styles.bold, { color: theme.colors.primary }]}>
          {date.getDate()}
        </Text>
      </View>
      <View style={styles.flex}>
        <Text variant="titleSmall" style={styles.bold} numberOfLines={1}>
          {appointment.route?.name}
        </Text>
        <Text variant="bodySmall" style={styles.mutedText} numberOfLines={1}>
          {formatTime(appointment.eventTimeInit)} – {formatTime(appointment.eventTimeEnd)} · {appointment.groupSize}{" "}
          {appointment.groupSize === 1 ? "persona" : "personas"}
        </Text>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={22} color={COLORS.muted} />
    </Pressable>
  );
};

const Stat = ({ value, label }: { value: number; label: string }) => (
  <View style={styles.stat}>
    <Text variant="headlineSmall" style={styles.bold}>
      {value}
    </Text>
    <Text variant="bodySmall" style={styles.mutedText}>
      {label}
    </Text>
  </View>
);

const GuideDetail = () => {
  const router = useRouter();
  const theme = useTheme();
  const { guideId } = useLocalSearchParams<{ guideId: string }>();
  const dispatch = useDispatch<AppDispatch>();
  const storedGuide = useSelector(currentGuideSelector);
  const loadingGuide = useSelector(loadingCurrentGuideSelector);
  const appointments = useSelector(appointmentsSelector);

  // Ignore a guide left in the store by a previous screen
  const guide = storedGuide?.id === guideId ? storedGuide : null;

  useFocusEffect(
    React.useCallback(() => {
      dispatch(getGuide(guideId));
      dispatch(getAppointments());
    }, [dispatch, guideId])
  );

  const upcoming = useMemo(() => getGuideUpcomingVisits(guideId, appointments), [guideId, appointments]);
  const completed = useMemo(
    () =>
      (appointments ?? []).filter(
        (appointment) =>
          appointment.touristGuide?.id === guideId &&
          appointment.status !== AppointmentStatus.CANCELLED &&
          getDaysUntil(appointment.eventDate) < 0
      ).length,
    [guideId, appointments]
  );

  if (!guide) {
    return (
      <View style={[styles.screen, styles.content, styles.centered]}>
        {loadingGuide ? (
          <>
            <View style={styles.avatarSkeleton} />
            <View style={[styles.skeletonLine, { width: "50%" }]} />
          </>
        ) : (
          <>
            <MaterialCommunityIcons name="account-off-outline" size={48} color={COLORS.muted} />
            <Text variant="titleMedium" style={styles.bold}>
              Guía no encontrado
            </Text>
            <Text variant="bodyMedium" style={[styles.mutedText, styles.center]}>
              Puede que ya no pertenezca a tu organización.
            </Text>
          </>
        )}
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Profile */}
        <View style={styles.profile}>
          <UserAvatar name={guide.name} url={guide.avatar?.publicUrl} size={96} />
          <Text variant="headlineSmall" style={[styles.bold, styles.center]}>
            {guide.name}
          </Text>
          <Text variant="bodySmall" style={styles.mutedText}>
            Guía de tu organización
          </Text>
          <ContactButton person={guide} />
        </View>

        {/* Activity */}
        <View style={[styles.card, styles.stats]}>
          <Stat value={upcoming.length} label={upcoming.length === 1 ? "Visita próxima" : "Visitas próximas"} />
          <View style={styles.statDivider} />
          <Stat value={completed} label={completed === 1 ? "Visita realizada" : "Visitas realizadas"} />
        </View>

        {/* Upcoming visits */}
        <View style={styles.card}>
          <Text variant="titleMedium" style={styles.bold}>
            Próximas visitas
          </Text>
          {upcoming.length ? (
            upcoming.map((appointment, index) => (
              <VisitRow key={appointment.id} appointment={appointment} last={index === upcoming.length - 1} />
            ))
          ) : (
            <View style={styles.noVisits}>
              <MaterialCommunityIcons name="calendar-blank-outline" size={32} color={theme.colors.primary} style={{ opacity: 0.5 }} />
              <Text variant="bodyMedium" style={[styles.mutedText, styles.center]}>
                No tiene visitas asignadas. Puedes asignarlo desde un agendamiento por confirmar.
              </Text>
              <Button mode="text" onPress={() => router.push("/home/admin_organization/appoinmentList")}>
                Ver agendamientos
              </Button>
            </View>
          )}
        </View>
      </ScrollView>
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
  center: {
    textAlign: "center",
  },
  pressed: {
    opacity: 0.7,
  },
  profile: {
    alignItems: "center",
    gap: 6,
    paddingVertical: 8,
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
  stats: {
    flexDirection: "row",
    alignItems: "center",
  },
  stat: {
    flex: 1,
    alignItems: "center",
  },
  statDivider: {
    width: 1,
    alignSelf: "stretch",
    backgroundColor: COLORS.divider,
  },
  visit: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  dateBox: {
    width: 48,
    paddingVertical: 4,
    borderRadius: 10,
    alignItems: "center",
    backgroundColor: "rgba(46, 92, 69, 0.08)",
  },
  noVisits: {
    alignItems: "center",
    gap: 8,
    paddingTop: 16,
  },
  avatarSkeleton: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: COLORS.skeleton,
  },
  skeletonLine: {
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.skeleton,
  },
});

export default GuideDetail;
