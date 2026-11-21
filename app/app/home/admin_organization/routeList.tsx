import React, { useMemo, useState } from "react";
import { FlatList, Image, Pressable, RefreshControl, StyleSheet, View } from "react-native";
import { FAB, Searchbar, SegmentedButtons, Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useDispatch, useSelector } from "react-redux";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppDispatch } from "@/store";
import { getRoutes } from "@/slices/adminCompanyRouteSlice";
import { sessionDataSelector } from "@/selectors/sessionSelector";
import { selectLoadingRoutesList, selectRoutesList } from "@/selectors/adminCompanyRouteSelector";
import { Route } from "@/types/Route";
import { ActiveBadge, DifficultyBadge } from "@/components/RouteBadges";

const COLORS = {
  screen: "#F8F6F0",
  card: "#FFFFFF",
  text: "#1C1B1F",
  muted: "#6B6B6B",
  skeleton: "#ECE9E1",
};

type StatusFilter = "all" | "active" | "inactive";

// "90 min · 3.5 km", leaving out what the route doesn't have
const formatRouteFacts = (route: Route) =>
  [route.minutes && `${route.minutes} min`, route.distance && `${route.distance} km`]
    .filter(Boolean)
    .join(" · ");

const RouteRow = ({ route }: { route: Route }) => {
  const router = useRouter();
  const theme = useTheme();
  const [imageFailed, setImageFailed] = useState(false);
  const facts = formatRouteFacts(route);

  return (
    <Pressable
      onPress={() =>
        router.push({ pathname: "/home/admin_organization/routeDetail", params: { id: route.id } })
      }
      accessibilityRole="button"
      accessibilityLabel={`${route.name}, ${route.isActive ? "activa" : "inactiva"}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {route.mainImage?.publicUrl && !imageFailed ? (
        <Image
          source={{ uri: route.mainImage.publicUrl }}
          style={styles.thumbnail}
          onError={() => setImageFailed(true)}
        />
      ) : (
        <View style={[styles.thumbnail, styles.thumbnailPlaceholder]}>
          <MaterialCommunityIcons name="image-filter-hdr" size={24} color={theme.colors.primary} />
        </View>
      )}
      <View style={styles.rowBody}>
        <Text variant="titleSmall" style={styles.rowTitle} numberOfLines={1}>
          {route.name}
        </Text>
        {!!facts && (
          <Text variant="bodySmall" style={styles.mutedText} numberOfLines={1}>
            {facts}
          </Text>
        )}
        <View style={styles.badges}>
          <ActiveBadge isActive={route.isActive} />
          <DifficultyBadge hardness={route.hardness} />
        </View>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={24} color={COLORS.muted} />
    </Pressable>
  );
};

const RowSkeleton = () => (
  <View style={styles.row}>
    <View style={[styles.thumbnail, { backgroundColor: COLORS.skeleton }]} />
    <View style={styles.rowBody}>
      <View style={[styles.skeletonLine, { width: "60%" }]} />
      <View style={[styles.skeletonLine, { width: "35%" }]} />
      <View style={[styles.skeletonLine, { width: "70%" }]} />
    </View>
  </View>
);

const AdminOrganizationRouteList = () => {
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch<AppDispatch>();
  const routesList = useSelector(selectRoutesList);
  const loading = useSelector(selectLoadingRoutesList);
  const sessionData = useSelector(sessionDataSelector);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");

  const fetchRoutes = React.useCallback(() => {
    if (sessionData) {
      dispatch(getRoutes());
    }
  }, [sessionData, dispatch]);

  // Fetch when the screen comes into focus (e.g. back from creating or editing)
  useFocusEffect(
    React.useCallback(() => {
      fetchRoutes();
    }, [fetchRoutes])
  );

  const all = useMemo(
    () => [...(routesList ?? [])].sort((a, b) => (a.name ?? "").localeCompare(b.name ?? "", "es")),
    [routesList]
  );
  const activeCount = all.filter((route) => route.isActive).length;

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return all.filter(
      (route) =>
        (status === "all" || !!route.isActive === (status === "active")) &&
        (!term ||
          route.name?.toLowerCase().includes(term) ||
          route.description?.toLowerCase().includes(term))
    );
  }, [all, query, status]);

  const renderEmpty = () => {
    if (loading && !routesList) {
      return (
        <>
          <RowSkeleton />
          <RowSkeleton />
          <RowSkeleton />
        </>
      );
    }
    const searching = !!query.trim() || status !== "all";
    return (
      <View style={styles.empty}>
        <MaterialCommunityIcons
          name={searching ? "magnify-close" : "map-marker-path"}
          size={48}
          color={theme.colors.primary}
          style={{ opacity: 0.5 }}
        />
        <Text variant="titleMedium" style={styles.emptyTitle}>
          {searching ? "Sin resultados" : "Aún no tienes rutas"}
        </Text>
        <Text variant="bodyMedium" style={[styles.mutedText, styles.center]}>
          {searching
            ? "Prueba con otro nombre o estado."
            : "Crea la primera para que los visitantes puedan agendar una visita."}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.screen}>
      <FlatList
        data={routesList ? filtered : []}
        keyExtractor={(route) => route.id}
        renderItem={({ item }) => <RouteRow route={item} />}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 96 }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={<RefreshControl refreshing={false} onRefresh={fetchRoutes} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <Searchbar
              placeholder="Buscar ruta"
              value={query}
              onChangeText={setQuery}
              style={styles.searchbar}
              elevation={0}
            />
            <SegmentedButtons
              value={status}
              onValueChange={(value) => setStatus(value as StatusFilter)}
              buttons={[
                { value: "all", label: `Todas (${all.length})` },
                { value: "active", label: `Activas (${activeCount})` },
                { value: "inactive", label: `Inactivas (${all.length - activeCount})` },
              ]}
            />
          </View>
        }
      />
      <FAB
        icon="plus"
        label="Nueva"
        onPress={() => router.push("/home/admin_organization/routeCreate")}
        style={[styles.fab, { bottom: insets.bottom + 16, backgroundColor: theme.colors.primary }]}
        color="#FFFFFF"
        accessibilityLabel="Crear ruta"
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
    marginBottom: 16,
  },
  searchbar: {
    borderRadius: 12,
    backgroundColor: COLORS.card,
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
  thumbnail: {
    width: 72,
    height: 72,
    borderRadius: 12,
  },
  thumbnailPlaceholder: {
    backgroundColor: "rgba(46, 92, 69, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  rowBody: {
    flex: 1,
    gap: 4,
  },
  rowTitle: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  mutedText: {
    color: COLORS.muted,
  },
  center: {
    textAlign: "center",
  },
  badges: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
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
  fab: {
    position: "absolute",
    right: 16,
  },
});

export default AdminOrganizationRouteList;
