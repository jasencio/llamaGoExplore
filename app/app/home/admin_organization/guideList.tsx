import React, { useMemo, useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from "react-native";
import { Searchbar, Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useDispatch, useSelector } from "react-redux";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppDispatch } from "@/store";
import { guidesListSelector, loadingGuidesSelector } from "@/selectors/adminCompanyGuideSelectors";
import { appointmentsSelector } from "@/selectors/adminCompanyAppoinmentsSelectors";
import { getGuides } from "@/slices/adminCompanyGuideSlice";
import { getAppointments } from "@/slices/adminCompanyAppoinmentsSlice";
import { Appointment } from "@/types/Appointment";
import { User } from "@/types/Users";
import { formatDaysUntil, getDaysUntil, getGuideUpcomingVisits } from "@/utils/bookingUtils";
import { formatTime } from "@/utils/dateUtils";
import UserAvatar from "@/components/UserAvatar";

const COLORS = {
  screen: "#F8F6F0",
  card: "#FFFFFF",
  text: "#1C1B1F",
  muted: "#6B6B6B",
  skeleton: "#ECE9E1",
};

const formatNextVisit = (appointment: Appointment) => {
  const days = getDaysUntil(appointment.eventDate);
  const day =
    days <= 1
      ? formatDaysUntil(days)
      : new Date(appointment.eventDate).toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short" });
  return `Próxima: ${day}, ${formatTime(appointment.eventTimeInit)}`;
};

const GuideRow = ({ guide, upcoming }: { guide: User; upcoming: Appointment[] }) => {
  const router = useRouter();
  const theme = useTheme();
  const count = upcoming.length;

  return (
    <Pressable
      onPress={() => router.push({ pathname: "/home/admin_organization/guideDetail", params: { guideId: guide.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${guide.name}, ${count} visitas próximas`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <UserAvatar name={guide.name} url={guide.avatar?.publicUrl} size={52} />
      <View style={styles.rowBody}>
        <Text variant="titleSmall" style={styles.rowTitle} numberOfLines={1}>
          {guide.name}
        </Text>
        <View style={styles.inline}>
          <MaterialCommunityIcons
            name={count ? "calendar-check" : "calendar-blank-outline"}
            size={14}
            color={count ? theme.colors.primary : COLORS.muted}
          />
          <Text variant="bodySmall" style={count ? { color: theme.colors.primary } : styles.mutedText}>
            {count ? `${count} ${count === 1 ? "visita próxima" : "visitas próximas"}` : "Sin visitas próximas"}
          </Text>
        </View>
        {count > 0 && (
          <Text variant="bodySmall" style={styles.mutedText} numberOfLines={1}>
            {formatNextVisit(upcoming[0])}
          </Text>
        )}
      </View>
      <MaterialCommunityIcons name="chevron-right" size={24} color={COLORS.muted} />
    </Pressable>
  );
};

const RowSkeleton = () => (
  <View style={styles.row}>
    <View style={[styles.avatarSkeleton, { backgroundColor: COLORS.skeleton }]} />
    <View style={styles.rowBody}>
      <View style={[styles.skeletonLine, { width: "55%" }]} />
      <View style={[styles.skeletonLine, { width: "40%" }]} />
    </View>
  </View>
);

const GuideList = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch<AppDispatch>();
  const guides = useSelector(guidesListSelector);
  const loading = useSelector(loadingGuidesSelector);
  const appointments = useSelector(appointmentsSelector);
  const [query, setQuery] = useState("");

  const fetchData = React.useCallback(() => {
    dispatch(getGuides());
    dispatch(getAppointments());
  }, [dispatch]);

  useFocusEffect(
    React.useCallback(() => {
      fetchData();
    }, [fetchData])
  );

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return [...(guides ?? [])]
      .sort((a, b) => (a.name ?? "").localeCompare(b.name ?? "", "es"))
      .filter(
        (guide) => !term || guide.name?.toLowerCase().includes(term) || guide.email?.toLowerCase().includes(term)
      );
  }, [guides, query]);

  const renderEmpty = () => {
    if (loading && !guides) {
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
          name={searching ? "magnify-close" : "account-tie-outline"}
          size={48}
          color={theme.colors.primary}
          style={{ opacity: 0.5 }}
        />
        <Text variant="titleMedium" style={styles.emptyTitle}>
          {searching ? "Sin resultados" : "Aún no tienes guías"}
        </Text>
        <Text variant="bodyMedium" style={[styles.mutedText, styles.center]}>
          {searching
            ? "Prueba con otro nombre o correo."
            : "Un administrador del sistema debe darle el rol de guía a un usuario de tu organización."}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.screen}>
      <FlatList
        data={guides ? filtered : []}
        keyExtractor={(guide) => guide.id}
        renderItem={({ item }) => <GuideRow guide={item} upcoming={getGuideUpcomingVisits(item.id, appointments)} />}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={<RefreshControl refreshing={false} onRefresh={fetchData} />}
        ListHeaderComponent={
          <Searchbar
            placeholder="Buscar guía"
            value={query}
            onChangeText={setQuery}
            style={styles.searchbar}
            elevation={0}
          />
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
  searchbar: {
    borderRadius: 12,
    backgroundColor: COLORS.card,
    marginBottom: 16,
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
  avatarSkeleton: {
    width: 52,
    height: 52,
    borderRadius: 26,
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
    gap: 4,
  },
  mutedText: {
    color: COLORS.muted,
  },
  center: {
    textAlign: "center",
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

export default GuideList;
