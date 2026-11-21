import React, { useMemo, useState } from "react";
import { Pressable, RefreshControl, SectionList, StyleSheet, View } from "react-native";
import { Button, SegmentedButtons, Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useDispatch, useSelector } from "react-redux";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppDispatch } from "@/store";
import {
  assignmentsSelector,
  errorAssignmentsSelector,
  loadingAssignmentsSelector,
} from "@/selectors/touristGuideSelectors";
import { getAssignments } from "@/slices/touristGuideSlice";
import { Appointment, AppointmentStatus } from "@/types/Appointment";
import {
  formatBookingDay,
  formatDaysUntil,
  getDaysUntil,
  getStatusColor,
  getStatusTranslation,
  getVisitTiming,
  isUpcomingVisit,
  toDateKey,
} from "@/utils/bookingUtils";
import { formatTime } from "@/utils/dateUtils";
import { openInMaps } from "@/utils/mapsUtils";
import { authFormStyles } from "@/components/AuthLayout";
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
};

type Filter = "upcoming" | "history";

const startTime = (appointment: Appointment) => new Date(appointment.eventTimeInit).getTime();

const formatDayTitle = (eventDate: string) => {
  const days = getDaysUntil(eventDate);
  const date = formatBookingDay(new Date(eventDate));
  const title = days === 0 || days === 1 ? `${formatDaysUntil(days)} · ${date}` : date;
  return title.charAt(0).toUpperCase() + title.slice(1);
};

const people = (count: number) => `${count} ${count === 1 ? "persona" : "personas"}`;

const openDetail = (router: ReturnType<typeof useRouter>, appointment: Appointment) =>
  router.push({ pathname: "/home/guides/assignmentDetail", params: { id: appointment.id } });

// Day of the visit as a calendar leaf: "SÁB / 21 / NOV"
const DateLeaf = ({ date, large = false, color }: { date: Date; large?: boolean; color: string }) => (
  <View style={[styles.leaf, large && styles.leafLarge, { backgroundColor: `${color}14` }]}>
    <Text variant="labelSmall" style={[styles.leafSmall, { color }]}>
      {date.toLocaleDateString("es-ES", { weekday: "short" }).replace(".", "").toUpperCase()}
    </Text>
    <Text variant={large ? "headlineMedium" : "titleLarge"} style={[styles.leafDay, { color }]}>
      {date.getDate()}
    </Text>
    <Text variant="labelSmall" style={[styles.leafSmall, { color }]}>
      {date.toLocaleDateString("es-ES", { month: "short" }).replace(".", "").toUpperCase()}
    </Text>
  </View>
);

// The next visit, front and center: when, where and who
const NextVisitCard = ({ appointment, now }: { appointment: Appointment; now: Date }) => {
  const router = useRouter();
  const theme = useTheme();
  const timing = getVisitTiming(appointment, now);
  const accent = timing.inProgress ? COLORS.live : timing.isToday ? COLORS.today : theme.colors.primary;
  const { route, tourist } = appointment;

  return (
    <View style={styles.hero}>
      <Text variant="labelLarge" style={styles.heroEyebrow}>
        {timing.inProgress ? "Visita en curso" : "Tu próxima visita"}
      </Text>
      <Pressable
        onPress={() => openDetail(router, appointment)}
        accessibilityRole="button"
        accessibilityLabel={`Ver detalle de ${route?.name}, ${timing.label}`}
        style={({ pressed }) => [styles.heroCard, pressed && styles.pressed]}
      >
        <View style={[styles.timingBar, { backgroundColor: accent }]}>
          {timing.inProgress && <View style={styles.liveDot} />}
          <MaterialCommunityIcons name={timing.inProgress ? "walk" : "clock-outline"} size={18} color="#FFFFFF" />
          <Text variant="titleSmall" style={styles.timingText}>
            {timing.label}
          </Text>
        </View>

        <View style={styles.heroBody}>
          <View style={styles.heroWhen}>
            <DateLeaf date={new Date(appointment.eventDate)} large color={accent} />
            <View style={styles.flex}>
              <Text variant="headlineSmall" style={styles.bold}>
                {formatTime(appointment.eventTimeInit)} – {formatTime(appointment.eventTimeEnd)}
              </Text>
              <Text variant="titleMedium" style={styles.bold} numberOfLines={2}>
                {route?.name}
              </Text>
            </View>
          </View>

          {!!route?.organization?.address && (
            <View style={styles.infoLine}>
              <MaterialCommunityIcons name="map-marker-outline" size={18} color={theme.colors.primary} />
              <Text variant="bodyMedium" style={[styles.infoText, styles.flex]} numberOfLines={2}>
                {route.organization.address}
              </Text>
            </View>
          )}
          {tourist && (
            <View style={styles.infoLine}>
              <MaterialCommunityIcons name="account-group-outline" size={18} color={theme.colors.primary} />
              <Text variant="bodyMedium" style={[styles.infoText, styles.flex]} numberOfLines={1}>
                {tourist.name} · {people(appointment.groupSize)}
              </Text>
            </View>
          )}

          <View style={styles.heroActions}>
            {!!route?.organization?.address && (
              <Button
                mode="outlined"
                icon="directions"
                onPress={() => openInMaps(route.organization.address)}
                style={[authFormStyles.submitButton, styles.flex]}
              >
                Cómo llegar
              </Button>
            )}
            <Button
              mode="contained"
              icon="chevron-right"
              contentStyle={styles.iconRight}
              onPress={() => openDetail(router, appointment)}
              style={[authFormStyles.submitButton, styles.flex]}
            >
              Ver detalle
            </Button>
          </View>
        </View>
      </Pressable>
    </View>
  );
};

const AssignmentRow = ({ appointment, now }: { appointment: Appointment; now: Date }) => {
  const router = useRouter();
  const theme = useTheme();
  const upcoming = isUpcomingVisit(appointment);
  const timing = getVisitTiming(appointment, now);
  const cancelled = appointment.status === AppointmentStatus.CANCELLED;
  const statusColor = getStatusColor(appointment.status);
  const leafColor = !upcoming ? COLORS.muted : timing.isToday ? COLORS.today : theme.colors.primary;

  return (
    <Pressable
      onPress={() => openDetail(router, appointment)}
      accessibilityRole="button"
      accessibilityLabel={`${appointment.route?.name}, ${formatBookingDay(new Date(appointment.eventDate))}`}
      accessibilityHint="Abre el detalle de la visita"
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <DateLeaf date={new Date(appointment.eventDate)} color={leafColor} />
      <View style={styles.flex}>
        <Text variant="titleSmall" style={[styles.bold, cancelled && styles.struck]}>
          {formatTime(appointment.eventTimeInit)} – {formatTime(appointment.eventTimeEnd)}
        </Text>
        <Text variant="bodyMedium" style={styles.infoText} numberOfLines={1}>
          {appointment.route?.name}
        </Text>
        {upcoming ? (
          <Text variant="bodySmall" style={{ color: leafColor }} numberOfLines={1}>
            {timing.label} · {people(appointment.groupSize)}
          </Text>
        ) : (
          <View style={[styles.statusPill, { backgroundColor: `${statusColor}1A` }]}>
            <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
            <Text variant="labelSmall" style={{ color: statusColor }}>
              {getStatusTranslation(appointment.status)}
            </Text>
          </View>
        )}
      </View>
      <MaterialCommunityIcons name="chevron-right" size={24} color={COLORS.muted} />
    </Pressable>
  );
};

const Skeleton = () => (
  <View style={styles.skeletonGroup}>
    <View style={[styles.skeletonBlock, { height: 200 }]} />
    <View style={[styles.skeletonBlock, { height: 76 }]} />
    <View style={[styles.skeletonBlock, { height: 76 }]} />
  </View>
);

const AssignmentList = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch<AppDispatch>();
  const assignments = useSelector(assignmentsSelector);
  const loading = useSelector(loadingAssignmentsSelector);
  const error = useSelector(errorAssignmentsSelector);
  const [filter, setFilter] = useState<Filter>("upcoming");
  const now = useNow();

  const fetchAssignments = React.useCallback(() => {
    dispatch(getAssignments());
  }, [dispatch]);

  useFocusEffect(
    React.useCallback(() => {
      fetchAssignments();
    }, [fetchAssignments])
  );

  // Upcoming soonest first; history most recent first
  const { next, upcoming, history } = useMemo(() => {
    const sorted = [...(assignments ?? [])].sort((a, b) => startTime(a) - startTime(b));
    const pending = sorted.filter(
      (appointment) => isUpcomingVisit(appointment) && new Date(appointment.eventTimeEnd) > now
    );
    return {
      next: pending[0],
      upcoming: pending.slice(1),
      history: sorted.filter((appointment) => !pending.includes(appointment)).reverse(),
    };
  }, [assignments, now]);

  const sections = useMemo(() => {
    const byDay = new Map<string, Appointment[]>();
    (filter === "upcoming" ? upcoming : history).forEach((appointment) => {
      const key = toDateKey(new Date(appointment.eventDate));
      byDay.set(key, [...(byDay.get(key) ?? []), appointment]);
    });
    return [...byDay.values()].map((data) => ({ title: formatDayTitle(data[0].eventDate), data }));
  }, [filter, upcoming, history]);

  const firstLoad = loading && !assignments;
  const upcomingCount = upcoming.length + (next ? 1 : 0);

  const renderEmpty = () => {
    if (firstLoad || (filter === "upcoming" && next)) return null;
    if (error && !assignments) {
      return (
        <View style={styles.empty}>
          <MaterialCommunityIcons name="cloud-off-outline" size={48} color={theme.colors.primary} style={{ opacity: 0.5 }} />
          <Text variant="titleMedium" style={styles.bold}>
            No pudimos cargar tus asignaciones
          </Text>
          <Button mode="contained" onPress={fetchAssignments}>
            Reintentar
          </Button>
        </View>
      );
    }
    return (
      <View style={styles.empty}>
        <MaterialCommunityIcons
          name={filter === "upcoming" ? "calendar-check-outline" : "history"}
          size={48}
          color={theme.colors.primary}
          style={{ opacity: 0.5 }}
        />
        <Text variant="titleMedium" style={styles.bold}>
          {filter === "upcoming" ? "No tienes visitas próximas" : "Aún no hay historial"}
        </Text>
        <Text variant="bodyMedium" style={[styles.mutedText, styles.center]}>
          {filter === "upcoming"
            ? "Cuando tu organización te asigne una visita, aparecerá aquí."
            : "Aquí verás las visitas que ya guiaste y las canceladas."}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.screen}>
      <SectionList
        sections={sections}
        keyExtractor={(appointment) => appointment.id}
        renderItem={({ item }) => <AssignmentRow appointment={item} now={now} />}
        renderSectionHeader={({ section }) => (
          <Text variant="labelLarge" style={styles.sectionTitle}>
            {section.title}
          </Text>
        )}
        stickySectionHeadersEnabled={false}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        refreshControl={<RefreshControl refreshing={false} onRefresh={fetchAssignments} />}
        ListHeaderComponent={
          <View>
            <SegmentedButtons
              value={filter}
              onValueChange={(value) => setFilter(value as Filter)}
              buttons={[
                { value: "upcoming", label: `Próximas (${upcomingCount})` },
                { value: "history", label: "Historial" },
              ]}
            />
            {firstLoad && <Skeleton />}
            {filter === "upcoming" && next && <NextVisitCard appointment={next} now={now} />}
            {filter === "upcoming" && next && upcoming.length > 0 && (
              <Text variant="titleMedium" style={[styles.bold, styles.laterTitle]}>
                Después
              </Text>
            )}
          </View>
        }
      />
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
  },
  bold: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  mutedText: {
    color: COLORS.muted,
  },
  infoText: {
    color: COLORS.text,
  },
  center: {
    textAlign: "center",
  },
  pressed: {
    opacity: 0.85,
  },
  hero: {
    marginTop: 16,
    gap: 8,
  },
  heroEyebrow: {
    color: COLORS.muted,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  // No border: the colored timing bar is the card's header and fills its top corners
  heroCard: {
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: COLORS.card,
    shadowColor: "#2E5C45",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 3,
  },
  timingBar: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#FFFFFF",
  },
  timingText: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  heroBody: {
    padding: 16,
    gap: 12,
  },
  heroWhen: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  infoLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  heroActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 4,
  },
  iconRight: {
    flexDirection: "row-reverse",
    height: 48,
  },
  laterTitle: {
    marginTop: 24,
  },
  sectionTitle: {
    color: COLORS.muted,
    marginTop: 12,
    marginBottom: 8,
  },
  leaf: {
    width: 56,
    paddingVertical: 6,
    borderRadius: 12,
    alignItems: "center",
  },
  leafLarge: {
    width: 72,
    paddingVertical: 8,
    borderRadius: 16,
  },
  leafSmall: {
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
  leafDay: {
    fontWeight: "bold",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
    padding: 12,
    borderRadius: 16,
    backgroundColor: COLORS.card,
    shadowColor: "#2E5C45",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 1,
  },
  struck: {
    textDecorationLine: "line-through",
    color: COLORS.muted,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  skeletonGroup: {
    gap: 12,
    marginTop: 16,
  },
  skeletonBlock: {
    borderRadius: 16,
    backgroundColor: COLORS.skeleton,
  },
  empty: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
});

export default AssignmentList;
