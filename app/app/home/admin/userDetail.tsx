import React, { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Button, Snackbar, Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch } from "@/store";
import { sessionDataSelector } from "@/selectors/sessionSelector";
import { fetchUser, updateUser } from "@/slices/usersSlice";
import { loadingUserUpdateSelector, userSelector } from "@/selectors/usersSelectors";
import { UserRole } from "@/types/Users";
import UserRoleBadge, { sortRoles, USER_ROLES, UserRoleInfo } from "@/components/UserRoleBadge";
import BottomActionBar from "@/components/BottomActionBar";
import ConfirmDialog from "@/components/ConfirmDialog";
import { authFormStyles } from "@/components/AuthLayout";
import UserAvatar from "@/components/UserAvatar";

const COLORS = {
  screen: "#F8F6F0",
  card: "#FFFFFF",
  text: "#1C1B1F",
  muted: "#6B6B6B",
  divider: "#F0EDE6",
  skeleton: "#ECE9E1",
};

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

const InfoRow = ({ icon, label, value }: { icon: IconName; label: string; value?: string }) => {
  const theme = useTheme();
  return (
    <View style={styles.infoRow}>
      <MaterialCommunityIcons name={icon} size={20} color={theme.colors.primary} />
      <View style={styles.flex}>
        <Text variant="bodySmall" style={styles.mutedText}>
          {label}
        </Text>
        <Text variant="bodyLarge" style={styles.valueText}>
          {value || "—"}
        </Text>
      </View>
    </View>
  );
};

const RoleOption = ({
  info,
  selected,
  lockedReason,
  onToggle,
}: {
  info: UserRoleInfo;
  selected: boolean;
  lockedReason?: string;
  onToggle: () => void;
}) => {
  const locked = !!lockedReason;
  return (
    <Pressable
      onPress={locked ? undefined : onToggle}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected, disabled: locked }}
      accessibilityLabel={info.label}
      accessibilityHint={lockedReason ?? info.description}
      style={({ pressed }) => [
        styles.roleOption,
        selected && { borderColor: info.color, backgroundColor: `${info.color}0D` },
        pressed && !locked && styles.pressed,
      ]}
    >
      <View style={[styles.roleIcon, { backgroundColor: `${info.color}1A` }]}>
        <MaterialCommunityIcons name={info.icon} size={22} color={info.color} />
      </View>
      <View style={styles.flex}>
        <Text variant="titleSmall" style={styles.roleLabel}>
          {info.label}
        </Text>
        <Text variant="bodySmall" style={styles.mutedText}>
          {lockedReason ?? info.description}
        </Text>
      </View>
      <MaterialCommunityIcons
        name={selected ? "checkbox-marked" : "checkbox-blank-outline"}
        size={24}
        color={selected ? info.color : COLORS.muted}
        style={locked && styles.locked}
      />
    </Pressable>
  );
};

const sameRoles = (a: UserRole[], b: UserRole[]) =>
  a.length === b.length && a.every((role) => b.includes(role));

const UserDetail = () => {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const dispatch = useDispatch<AppDispatch>();
  const sessionData = useSelector(sessionDataSelector);
  const storedUser = useSelector(userSelector);
  const saving = useSelector(loadingUserUpdateSelector);
  const [selectedRoles, setSelectedRoles] = useState<UserRole[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // Ignore a user left in the store by a previous screen
  const user = storedUser?.id === userId ? storedUser : undefined;
  const currentRoles = useMemo(() => sortRoles(user?.roles), [user?.roles]);
  const isCurrentUser = !!user && user.id === sessionData?.id;

  // Fetch when the screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      if (sessionData) {
        dispatch(fetchUser(userId));
      }
    }, [sessionData, dispatch, userId])
  );

  // Start from the saved roles whenever they load or change
  useEffect(() => {
    setSelectedRoles(currentRoles);
  }, [currentRoles]);

  if (!user) {
    return (
      <View style={[styles.screen, styles.content]}>
        <View style={styles.profile}>
          <View style={styles.avatarSkeleton} />
          <View style={[styles.skeletonLine, { width: "50%", height: 24 }]} />
          <View style={[styles.skeletonLine, { width: "70%" }]} />
        </View>
        <View style={[styles.skeletonLine, { height: 72 }]} />
        <View style={[styles.skeletonLine, { height: 72 }]} />
      </View>
    );
  }

  const added = sortRoles(selectedRoles.filter((role) => !currentRoles.includes(role)));
  const removed = currentRoles.filter((role) => !selectedRoles.includes(role));
  const hasChanges = !sameRoles(selectedRoles, currentRoles);

  const toggleRole = (role: UserRole) =>
    setSelectedRoles((roles) =>
      roles.includes(role) ? roles.filter((r) => r !== role) : sortRoles([...roles, role])
    );

  // Explains why a role can't be unchecked right now, if that's the case
  const lockedReason = (role: UserRole) => {
    if (!selectedRoles.includes(role)) return undefined;
    if (isCurrentUser && role === UserRole.ADMIN_SYSTEM) {
      return "No puedes quitarte tu propio acceso de administrador.";
    }
    if (selectedRoles.length === 1) return "El usuario debe tener al menos un rol.";
    return undefined;
  };

  const label = (roles: UserRole[]) =>
    roles.map((role) => USER_ROLES.find((info) => info.value === role)?.label).join(", ");

  const changes = [
    added.length ? `Se agregará: ${label(added)}.` : "",
    removed.length ? `Se quitará: ${label(removed)}.` : "",
  ].filter(Boolean);

  const save = async () => {
    setConfirming(false);
    try {
      await dispatch(updateUser({ id: user.id, roles: selectedRoles })).unwrap();
      setMessage("Roles actualizados");
    } catch {
      setMessage("No pudimos guardar los roles. Inténtalo de nuevo.");
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Profile */}
        <View style={styles.profile}>
          <UserAvatar name={user.name} url={user.avatar?.publicUrl} size={96} />
          <Text variant="headlineSmall" style={[styles.title, styles.center]}>
            {user.name}
            {isCurrentUser ? " (tú)" : ""}
          </Text>
          <View style={styles.badges}>
            {currentRoles.length ? (
              currentRoles.map((role) => <UserRoleBadge key={role} role={role} size="medium" />)
            ) : (
              <Text variant="bodySmall" style={styles.mutedText}>
                Sin roles asignados
              </Text>
            )}
          </View>
        </View>

        {/* Contact */}
        <View style={styles.card}>
          <InfoRow icon="email-outline" label="Correo" value={user.email} />
          <View style={styles.divider} />
          <InfoRow icon="phone-outline" label="Teléfono" value={user.phone} />
        </View>

        {/* Roles */}
        <View style={styles.card}>
          <Text variant="titleMedium" style={styles.cardTitle}>
            Roles
          </Text>
          <Text variant="bodySmall" style={[styles.mutedText, styles.cardSubtitle]}>
            Un usuario puede tener varios roles. Cada uno habilita sus secciones en el menú.
          </Text>
          <View style={styles.roleOptions}>
            {USER_ROLES.map((info) => (
              <RoleOption
                key={info.value}
                info={info}
                selected={selectedRoles.includes(info.value)}
                lockedReason={lockedReason(info.value)}
                onToggle={() => toggleRole(info.value)}
              />
            ))}
          </View>
        </View>
      </ScrollView>

      {hasChanges && (
        <BottomActionBar>
          <Text variant="bodySmall" style={[styles.mutedText, styles.center]}>
            {changes.join(" ")}
          </Text>
          <View style={styles.actions}>
            <Button
              mode="outlined"
              onPress={() => setSelectedRoles(currentRoles)}
              disabled={saving}
              style={[authFormStyles.submitButton, styles.flex]}
              contentStyle={authFormStyles.submitButtonContent}
            >
              Descartar
            </Button>
            <Button
              mode="contained"
              icon="check"
              onPress={() => setConfirming(true)}
              loading={saving}
              disabled={saving || selectedRoles.length === 0}
              style={[authFormStyles.submitButton, styles.flex]}
              contentStyle={authFormStyles.submitButtonContent}
            >
              Guardar
            </Button>
          </View>
        </BottomActionBar>
      )}

      <ConfirmDialog
        visible={confirming}
        icon="account-key-outline"
        title={`¿Cambiar los roles de ${user.name}?`}
        message={`${changes.join("\n")}\n\nLos cambios se aplican la próxima vez que inicie sesión o se renueve su sesión.`}
        confirmLabel="Guardar"
        destructive={removed.length > 0}
        onConfirm={save}
        onCancel={() => setConfirming(false)}
      />
      <Snackbar visible={!!message} onDismiss={() => setMessage(null)} duration={3000}>
        {message}
      </Snackbar>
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
  pressed: {
    opacity: 0.85,
  },
  profile: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 8,
  },
  avatarSkeleton: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: COLORS.skeleton,
  },
  title: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  center: {
    textAlign: "center",
  },
  badges: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 6,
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
    fontWeight: "bold",
    color: COLORS.text,
  },
  cardSubtitle: {
    marginTop: 4,
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  valueText: {
    color: COLORS.text,
  },
  mutedText: {
    color: COLORS.muted,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.divider,
    marginVertical: 12,
  },
  roleOptions: {
    gap: 8,
  },
  roleOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.divider,
  },
  roleIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  roleLabel: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  locked: {
    opacity: 0.4,
  },
  actions: {
    flexDirection: "row",
    gap: 12,
  },
  skeletonLine: {
    alignSelf: "stretch",
    height: 14,
    borderRadius: 8,
    backgroundColor: COLORS.skeleton,
  },
});

export default UserDetail;
