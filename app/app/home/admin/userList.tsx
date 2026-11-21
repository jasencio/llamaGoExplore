import React, { useMemo, useState } from "react";
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { Chip, Searchbar, Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useDispatch, useSelector } from "react-redux";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppDispatch } from "@/store";
import { loadingUsersListSelector, usersListSelector } from "@/selectors/usersSelectors";
import { fetchUsers } from "@/slices/usersSlice";
import { sessionDataSelector } from "@/selectors/sessionSelector";
import { User, UserRole } from "@/types/Users";
import UserRoleBadge, { sortRoles, USER_ROLES } from "@/components/UserRoleBadge";
import UserAvatar from "@/components/UserAvatar";

const COLORS = {
  screen: "#F8F6F0",
  card: "#FFFFFF",
  text: "#1C1B1F",
  muted: "#6B6B6B",
  skeleton: "#ECE9E1",
};

type RoleFilter = "all" | UserRole;

const UserRow = ({ user, isCurrentUser }: { user: User; isCurrentUser: boolean }) => {
  const router = useRouter();
  const theme = useTheme();
  const roles = sortRoles(user.roles);

  return (
    <Pressable
      onPress={() => router.push({ pathname: "/home/admin/userDetail", params: { userId: user.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${user.name}, ${user.email}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <UserAvatar name={user.name} url={user.avatar?.publicUrl} />
      <View style={styles.rowBody}>
        <View style={styles.nameRow}>
          <Text variant="titleSmall" style={[styles.rowTitle, styles.flexShrink]} numberOfLines={1}>
            {user.name}
          </Text>
          {isCurrentUser && (
            <Text variant="labelSmall" style={[styles.youTag, { color: theme.colors.primary }]}>
              Tú
            </Text>
          )}
        </View>
        <Text variant="bodySmall" style={styles.mutedText} numberOfLines={1}>
          {user.email}
        </Text>
        <View style={styles.roles}>
          {roles.length ? (
            roles.map((role) => <UserRoleBadge key={role} role={role} />)
          ) : (
            <Text variant="labelSmall" style={styles.mutedText}>
              Sin roles
            </Text>
          )}
        </View>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={24} color={COLORS.muted} />
    </Pressable>
  );
};

const RowSkeleton = () => (
  <View style={styles.row}>
    <View style={[styles.avatar, { backgroundColor: COLORS.skeleton }]} />
    <View style={styles.rowBody}>
      <View style={[styles.skeletonLine, { width: "55%" }]} />
      <View style={[styles.skeletonLine, { width: "80%" }]} />
      <View style={[styles.skeletonLine, { width: "35%" }]} />
    </View>
  </View>
);

const UserList = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch<AppDispatch>();
  const usersList = useSelector(usersListSelector);
  const loading = useSelector(loadingUsersListSelector);
  const sessionData = useSelector(sessionDataSelector);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");

  const fetchUsersData = React.useCallback(() => {
    if (sessionData) {
      dispatch(fetchUsers());
    }
  }, [sessionData, dispatch]);

  // Fetch when the screen comes into focus (e.g. back from changing roles)
  useFocusEffect(
    React.useCallback(() => {
      fetchUsersData();
    }, [fetchUsersData])
  );

  const all = useMemo(
    () => [...(usersList ?? [])].sort((a, b) => (a.name ?? "").localeCompare(b.name ?? "", "es")),
    [usersList]
  );

  const countByRole = useMemo(() => {
    const counts: Partial<Record<UserRole, number>> = {};
    all.forEach((user) => user.roles?.forEach((role) => (counts[role] = (counts[role] ?? 0) + 1)));
    return counts;
  }, [all]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return all.filter(
      (user) =>
        (roleFilter === "all" || user.roles?.includes(roleFilter)) &&
        (!term || user.name?.toLowerCase().includes(term) || user.email?.toLowerCase().includes(term))
    );
  }, [all, query, roleFilter]);

  const filters: { value: RoleFilter; label: string }[] = [
    { value: "all", label: `Todos (${all.length})` },
    ...USER_ROLES.map((info) => ({
      value: info.value,
      label: `${info.label} (${countByRole[info.value] ?? 0})`,
    })),
  ];

  const renderEmpty = () => {
    if (loading && !usersList) {
      return (
        <>
          <RowSkeleton />
          <RowSkeleton />
          <RowSkeleton />
        </>
      );
    }
    const searching = !!query.trim() || roleFilter !== "all";
    return (
      <View style={styles.empty}>
        <MaterialCommunityIcons
          name={searching ? "magnify-close" : "account-group-outline"}
          size={48}
          color={theme.colors.primary}
          style={{ opacity: 0.5 }}
        />
        <Text variant="titleMedium" style={styles.emptyTitle}>
          {searching ? "Sin resultados" : "Aún no hay usuarios"}
        </Text>
        <Text variant="bodyMedium" style={[styles.mutedText, styles.center]}>
          {searching
            ? "Prueba con otro nombre, correo o rol."
            : "Los usuarios aparecerán aquí cuando se registren."}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.screen}>
      <FlatList
        data={usersList ? filtered : []}
        keyExtractor={(user) => user.id}
        renderItem={({ item }) => <UserRow user={item} isCurrentUser={item.id === sessionData?.id} />}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={<RefreshControl refreshing={false} onRefresh={fetchUsersData} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <Searchbar
              placeholder="Buscar por nombre o correo"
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
              {filters.map((filter) => {
                const selected = roleFilter === filter.value;
                return (
                  <Chip
                    key={filter.value}
                    selected={selected}
                    showSelectedCheck={false}
                    onPress={() => setRoleFilter(filter.value)}
                    style={[styles.chip, selected && { backgroundColor: theme.colors.primary }]}
                    textStyle={selected ? styles.chipTextSelected : styles.chipText}
                  >
                    {filter.label}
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
    marginBottom: 16,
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
  chipText: {
    color: COLORS.text,
  },
  chipTextSelected: {
    color: "#FFFFFF",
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
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(46, 92, 69, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  rowBody: {
    flex: 1,
    gap: 4,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  flexShrink: {
    flexShrink: 1,
  },
  rowTitle: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  youTag: {
    paddingHorizontal: 6,
    borderRadius: 8,
    backgroundColor: "rgba(46, 92, 69, 0.08)",
  },
  mutedText: {
    color: COLORS.muted,
  },
  center: {
    textAlign: "center",
  },
  roles: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
    marginTop: 2,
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

export default UserList;
