import React, { useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, SectionList, StyleSheet, View } from "react-native";
import { Chip, Searchbar, Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useDispatch, useSelector } from "react-redux";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppDispatch } from "@/store";
import { appointmentsSelector, loadingAppointmentsSelector } from "@/selectors/adminCompanyAppoinmentsSelectors";
import { getAppointments } from "@/slices/adminCompanyAppoinmentsSlice";
import { Appointment, AppointmentStatus } from "@/types/Appointment";
import {
  formatBookingDay,
  formatDaysUntil,
  getDaysUntil,
  getStatusColor,
  getStatusTranslation,
  toDateKey,
} from "@/utils/bookingUtils";
import { formatTime } from "@/utils/dateUtils";
import UserAvatar from "@/components/UserAvatar";

const COLORS = {
  screen: "#F8F6F0",
  card: "#FFFFFF",
  text: "#1C1B1F",
  muted: "#6B6B6B",
  skeleton: "#ECE9E1",
  pending: "#B26A00",
};

type Filter = "pending" | "confirmed" | "history";

// Pending and confirmed visits whose day has not passed need the admin; the rest is history
const getFilter = (appointment: Appointment): Filter => {
  if (getDaysUntil(appointment.eventDate) < 0) return "history";
  if (appointment.status === AppointmentStatus.PENDING) return "pending";
  if (appointment.status === AppointmentStatus.CONFIRMED) return "confirmed";
  return "history";
};

const FILTERS: { value: Filter; label: string; empty: string }[] = [
  { value: "pending", label: "Por confirmar", empty: "No hay visitas esperando confirmación." },
  { value: "confirmed", label: "Confirmadas", empty: "No hay visitas confirmadas próximas." },
  { value: "history", label: "Historial", empty: "Aquí verás las visitas pasadas y canceladas." },
];

const startTime = (appointment: Appointment) => new Date(appointment.eventTimeInit).getTime();

const formatDayTitle = (eventDate: string) => {
  const days = getDaysUntil(eventDate);
  const date = formatBookingDay(new Date(eventDate));
  const title = days === 0 || days === 1 ? `${formatDaysUntil(days)} · ${date}` : date;
  return title.charAt(0).toUpperCase() + title.slice(1);
};

const AppointmentRow = ({ appointment }: { appointment: Appointment }) => {
  const router = useRouter();
  const statusColor = getStatusColor(appointment.status);
  const isPending = appointment.status === AppointmentStatus.PENDING && getFilter(appointment) === "pending";

  return (
    <Pressable
      onPress={() =>
        router.push({ pathname: "/home/admin_organization/appointmentDetail", params: { id: appointment.id } })
      }
      accessibilityRole="button"
      accessibilityLabel={`${appointment.route?.name}, ${appointment.tourist?.name}, ${getStatusTranslation(appointment.status)}`}
      style={({ pressed }) => [styles.row, isPending && styles.rowPending, pressed && styles.pressed]}
    >
      <View style={styles.time}>
        <Text variant="titleSmall" style={styles.timeText}>
          {formatTime(appointment.eventTimeInit)}
        </Text>
        <Text variant="bodySmall" style={styles.mutedText}>
          {formatTime(appointment.eventTimeEnd)}
        </Text>
      </View>
      <View style={styles.rowBody}>
        <Text variant="titleSmall" style={styles.rowTitle} numberOfLines={1}>
          {appointment.route?.name}
        </Text>
        <View style={styles.inline}>
          <UserAvatar name={appointment.tourist?.name} url={appointment.tourist?.avatar?.publicUrl} size={20} />
          <Text variant="bodySmall" style={[styles.mutedText, styles.flexShrink]} numberOfLines={1}>
            {appointment.tourist?.name} · {appointment.groupSize}{" "}
            {appointment.groupSize === 1 ? "persona" : "personas"}
          </Text>
        </View>
        <View style={styles.inline}>
          <View style={[styles.statusPill, { backgroundColor: `${statusColor}1A` }]}>
            <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
            <Text variant="labelSmall" style={{ color: statusColor }}>
              {getStatusTranslation(appointment.status)}
            </Text>
          </View>
          <MaterialCommunityIcons name="account-tie-outline" size={14} color={COLORS.muted} />
          <Text variant="labelSmall" style={[styles.mutedText, styles.flexShrink]} numberOfLines={1}>
            {appointment.touristGuide?.name ?? "Sin guía"}
          </Text>
        </View>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={24} color={COLORS.muted} />
    </Pressable>
  );
};

const RowSkeleton = () => (
  <View style={styles.row}>
    <View style={[styles.time, styles.skeletonBlock]} />
    <View style={styles.rowBody}>
      <View style={[styles.skeletonLine, { width: "60%" }]} />
      <View style={[styles.skeletonLine, { width: "80%" }]} />
      <View style={[styles.skeletonLine, { width: "40%" }]} />
    </View>
  </View>
);

const AppoinmentList = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch<AppDispatch>();
  const appointments = useSelector(appointmentsSelector);
  const loading = useSelector(loadingAppointmentsSelector);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("pending");

  const fetchAppointments = React.useCallback(() => {
    dispatch(getAppointments());
  }, [dispatch]);

  // Fetch when the screen comes into focus (e.g. back from confirming one)
  useFocusEffect(
    React.useCallback(() => {
      fetchAppointments();
    }, [fetchAppointments])
  );

  const counts = useMemo(() => {
    const result: Record<Filter, number> = { pending: 0, confirmed: 0, history: 0 };
    appointments?.forEach((appointment) => result[getFilter(appointment)]++);
    return result;
  }, [appointments]);

  // Grouped by day; upcoming soonest first, history most recent first
  const sections = useMemo(() => {
    const term = query.trim().toLowerCase();
    const matches = (appointments ?? []).filter(
      (appointment) =>
        getFilter(appointment) === filter &&
        (!term ||
          appointment.route?.name?.toLowerCase().includes(term) ||
          appointment.tourist?.name?.toLowerCase().includes(term) ||
          appointment.tourist?.email?.toLowerCase().includes(term) ||
          appointment.touristGuide?.name?.toLowerCase().includes(term))
    );
    const direction = filter === "history" ? -1 : 1;
    matches.sort((a, b) => direction * (startTime(a) - startTime(b)));

    const byDay = new Map<string, Appointment[]>();
    matches.forEach((appointment) => {
      const key = toDateKey(new Date(appointment.eventDate));
      byDay.set(key, [...(byDay.get(key) ?? []), appointment]);
    });
    return [...byDay.values()].map((data) => ({ title: formatDayTitle(data[0].eventDate), data }));
  }, [appointments, filter, query]);

  const renderEmpty = () => {
    if (loading && !appointments) {
      return (
        <>
          <RowSkeleton />
          <RowSkeleton />
          <RowSkeleton />
        </>
      );
    }
    const searching = !!query.trim();
    return (
      <View style={styles.empty}>
        <MaterialCommunityIcons
          name={searching ? "magnify-close" : filter === "pending" ? "check-all" : "calendar-blank-outline"}
          size={48}
          color={theme.colors.primary}
          style={{ opacity: 0.5 }}
        />
        <Text variant="titleMedium" style={styles.emptyTitle}>
          {searching ? "Sin resultados" : filter === "pending" ? "Todo al día" : "Nada por aquí"}
        </Text>
        <Text variant="bodyMedium" style={[styles.mutedText, styles.center]}>
          {searching
            ? "Prueba con otra ruta, visitante o guía."
            : FILTERS.find((item) => item.value === filter)?.empty}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.screen}>
      <SectionList
        sections={sections}
        keyExtractor={(appointment) => appointment.id}
        renderItem={({ item }) => <AppointmentRow appointment={item} />}
        renderSectionHeader={({ section }) => (
          <Text variant="labelLarge" style={styles.sectionTitle}>
            {section.title}
          </Text>
        )}
        stickySectionHeadersEnabled={false}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={<RefreshControl refreshing={false} onRefresh={fetchAppointments} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <Searchbar
              placeholder="Buscar ruta, visitante o guía"
              value={query}
              onChangeText={setQuery}
              style={styles.searchbar}
              elevation={0}
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filters}
              keyboardShouldPersistTaps="handled"
            >
              {FILTERS.map((item) => {
                const selected = filter === item.value;
                const highlight = item.value === "pending" && counts.pending > 0 && !selected;
                return (
                  <Chip
                    key={item.value}
                    selected={selected}
                    showSelectedCheck={false}
                    onPress={() => setFilter(item.value)}
                    style={[
                      styles.chip,
                      selected && { backgroundColor: theme.colors.primary },
                      highlight && { backgroundColor: `${COLORS.pending}1A` },
                    ]}
                    textStyle={{ color: selected ? "#FFFFFF" : highlight ? COLORS.pending : COLORS.text }}
                  >
                    {`${item.label} (${counts[item.value]})`}
                  </Chip>
                );
              })}
            </ScrollView>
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
  content: {
    padding: 16,
  },
  header: {
    gap: 12,
    marginBottom: 4,
  },
  searchbar: {
    borderRadius: 12,
    backgroundColor: COLORS.card,
  },
  filters: {
    gap: 8,
  },
  chip: {
    borderRadius: 16,
    backgroundColor: COLORS.card,
  },
  sectionTitle: {
    color: COLORS.muted,
    marginTop: 12,
    marginBottom: 8,
  },
  pressed: {
    opacity: 0.85,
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
  rowPending: {
    borderLeftWidth: 4,
    borderLeftColor: COLORS.pending,
  },
  time: {
    width: 52,
    alignItems: "center",
  },
  timeText: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  rowBody: {
    flex: 1,
    gap: 4,
  },
  rowTitle: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  inline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  flexShrink: {
    flexShrink: 1,
  },
  mutedText: {
    color: COLORS.muted,
  },
  center: {
    textAlign: "center",
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    marginRight: 4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  skeletonBlock: {
    height: 40,
    borderRadius: 8,
    backgroundColor: COLORS.skeleton,
  },
  skeletonLine: {
    height: 12,
    borderRadius: 4,
    backgroundColor: COLORS.skeleton,
  },
  empty: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontWeight: "bold",
    color: COLORS.text,
  },
});

export default AppoinmentList;
