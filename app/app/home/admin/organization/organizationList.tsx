import React, { useMemo, useState } from "react";
import { FlatList, Image, Pressable, RefreshControl, StyleSheet, View } from "react-native";
import { FAB, Searchbar, SegmentedButtons, Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useDispatch, useSelector } from "react-redux";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getOrganizations } from "@/slices/organizationSlice";
import { AppDispatch } from "@/store";
import {
  loadingOrganizationsListSelector,
  organizationsListSelector,
} from "@/selectors/organizationSelector";
import { Organization } from "@/types/Organization";

const COLORS = {
  screen: "#F8F6F0",
  card: "#FFFFFF",
  text: "#1C1B1F",
  muted: "#6B6B6B",
  skeleton: "#ECE9E1",
  active: "#2E7D32",
  inactive: "#6B6B6B",
};

type StatusFilter = "all" | "active" | "inactive";

const OrganizationRow = ({ organization }: { organization: Organization }) => {
  const router = useRouter();
  const theme = useTheme();
  const [imageFailed, setImageFailed] = useState(false);
  const { name, address, image, isActive } = organization;
  const statusColor = isActive ? COLORS.active : COLORS.inactive;

  return (
    <Pressable
      onPress={() =>
        router.push({
          pathname: "/home/admin/organization/organizationDetail",
          params: { id: organization.id },
        })
      }
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${isActive ? "activa" : "inactiva"}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {image?.publicUrl && !imageFailed ? (
        <Image source={{ uri: image.publicUrl }} style={styles.thumbnail} onError={() => setImageFailed(true)} />
      ) : (
        <View style={[styles.thumbnail, styles.thumbnailPlaceholder]}>
          <MaterialCommunityIcons name="domain" size={24} color={theme.colors.primary} />
        </View>
      )}
      <View style={styles.rowBody}>
        <Text variant="titleSmall" style={styles.rowTitle} numberOfLines={1}>
          {name}
        </Text>
        <Text variant="bodySmall" style={styles.mutedText} numberOfLines={1}>
          {address}
        </Text>
        <View style={[styles.statusPill, { backgroundColor: `${statusColor}1A` }]}>
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <Text variant="labelSmall" style={{ color: statusColor }}>
            {isActive ? "Activa" : "Inactiva"}
          </Text>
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
      <View style={[styles.skeletonLine, { width: "85%" }]} />
    </View>
  </View>
);

const OrganizationList = () => {
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch<AppDispatch>();
  const organizations = useSelector(organizationsListSelector);
  const loading = useSelector(loadingOrganizationsListSelector);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");

  const fetchOrganizations = React.useCallback(() => {
    dispatch(getOrganizations());
  }, [dispatch]);

  // Fetch when the screen comes into focus (e.g. back from creating or editing)
  useFocusEffect(
    React.useCallback(() => {
      fetchOrganizations();
    }, [fetchOrganizations])
  );

  const all = useMemo(
    () => [...(organizations ?? [])].sort((a, b) => a.name.localeCompare(b.name, "es")),
    [organizations]
  );
  const activeCount = all.filter((organization) => organization.isActive).length;

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return all.filter(
      (organization) =>
        (status === "all" || organization.isActive === (status === "active")) &&
        (!term ||
          organization.name?.toLowerCase().includes(term) ||
          organization.address?.toLowerCase().includes(term))
    );
  }, [all, query, status]);

  const renderEmpty = () => {
    if (loading && !organizations) {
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
          name={searching ? "magnify-close" : "domain-plus"}
          size={48}
          color={theme.colors.primary}
          style={{ opacity: 0.5 }}
        />
        <Text variant="titleMedium" style={styles.emptyTitle}>
          {searching ? "Sin resultados" : "Aún no hay organizaciones"}
        </Text>
        <Text variant="bodyMedium" style={[styles.mutedText, styles.center]}>
          {searching
            ? "Prueba con otro nombre, dirección o estado."
            : "Crea la primera para que los visitantes puedan agendar en sus rutas."}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.screen}>
      <FlatList
        data={organizations ? filtered : []}
        keyExtractor={(organization) => organization.id}
        renderItem={({ item }) => <OrganizationRow organization={item} />}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 96 }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={<RefreshControl refreshing={false} onRefresh={fetchOrganizations} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <Searchbar
              placeholder="Buscar por nombre o dirección"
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
        onPress={() => router.push("/home/admin/organization/organizationCreate")}
        style={[styles.fab, { bottom: insets.bottom + 16, backgroundColor: theme.colors.primary }]}
        color="#FFFFFF"
        accessibilityLabel="Crear organización"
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
    width: 64,
    height: 64,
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
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  skeletonLine: {
    height: 14,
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

export default OrganizationList;
