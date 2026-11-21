import React, { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { ActivityIndicator, Button, Snackbar, Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch } from "@/store";
import { sessionDataSelector } from "@/selectors/sessionSelector";
import { fetchUser, updateUser } from "@/slices/usersSlice";
import { loadingUserUpdateSelector, userSelector } from "@/selectors/usersSelectors";
import { loadingOrganizationsListSelector, organizationsListSelector } from "@/selectors/organizationSelector";
import { getOrganizations } from "@/slices/organizationSlice";
import { UserRole } from "@/types/Users";
import UserRoleBadge, { isOrganizationRole, sortRoles, USER_ROLES, UserRoleInfo } from "@/components/UserRoleBadge";
import BottomSheet from "@/components/BottomSheet";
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
  // Organization roles can be combined (checkbox); the others replace the rest (radio)
  const combinable = isOrganizationRole(info.value);
  return (
    <Pressable
      onPress={locked ? undefined : onToggle}
      accessibilityRole={combinable ? "checkbox" : "radio"}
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
        name={
          combinable
            ? selected ? "checkbox-marked" : "checkbox-blank-outline"
            : selected ? "radiobox-marked" : "radiobox-blank"
        }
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
  const organizations = useSelector(organizationsListSelector);
  const loadingOrganizations = useSelector(loadingOrganizationsListSelector);
  const [selectedRoles, setSelectedRoles] = useState<UserRole[]>([]);
  const [organizationId, setOrganizationId] = useState<string | undefined>();
  const [pickingOrganization, setPickingOrganization] = useState(false);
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

  const currentOrganizationId = user?.organization?.id;

  // Start from the saved roles and organization whenever they load or change
  useEffect(() => {
    setSelectedRoles(currentRoles);
    setOrganizationId(currentOrganizationId);
  }, [currentRoles, currentOrganizationId]);

  // Organizations to choose from
  useEffect(() => {
    if (pickingOrganization) dispatch(getOrganizations());
  }, [pickingOrganization, dispatch]);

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

  const needsOrganization = selectedRoles.some(isOrganizationRole);
  const rolesChanged = !sameRoles(selectedRoles, currentRoles);
  const organizationChanged = needsOrganization && organizationId !== currentOrganizationId;
  const hasChanges = rolesChanged || organizationChanged;
  const missingOrganization = needsOrganization && !organizationId;
  const organization =
    organizations?.find((item) => item.id === organizationId) ??
    (user.organization?.id === organizationId ? user.organization : undefined);

  // One role per user; only organization admin and guide can go together
  const selectRole = (role: UserRole) =>
    setSelectedRoles((roles) => {
      if (!isOrganizationRole(role)) return [role];
      const organizationRoles = roles.filter(isOrganizationRole);
      if (organizationRoles.includes(role)) {
        return organizationRoles.length > 1 ? organizationRoles.filter((r) => r !== role) : roles;
      }
      return sortRoles([...organizationRoles, role]);
    });

  // Explains why an option can't be changed right now, if that's the case
  const lockedReason = (role: UserRole) => {
    if (isCurrentUser && currentRoles.includes(UserRole.ADMIN_SYSTEM) && role !== UserRole.ADMIN_SYSTEM) {
      return "No puedes quitarte tu propio acceso de administrador.";
    }
    if (selectedRoles.length === 1 && selectedRoles[0] === role && isOrganizationRole(role)) {
      return "Para cambiarlo, elige otro rol.";
    }
    return undefined;
  };

  const label = (roles: UserRole[]) =>
    roles.map((role) => USER_ROLES.find((info) => info.value === role)?.label).join(" y ");

  const changes = [
    rolesChanged
      ? currentRoles.length
        ? `Pasará de ${label(currentRoles)} a ${label(selectedRoles)}.`
        : `Será ${label(selectedRoles)}.`
      : "",
    organizationChanged && organization ? `Organización: ${organization.name}.` : "",
  ].filter(Boolean);

  const discard = () => {
    setSelectedRoles(currentRoles);
    setOrganizationId(currentOrganizationId);
  };

  const save = async () => {
    setConfirming(false);
    try {
      await dispatch(
        updateUser({
          id: user.id,
          roles: selectedRoles,
          ...(needsOrganization && organizationId ? { idOrganization: organizationId } : {}),
        })
      ).unwrap();
      setMessage("Cambios guardados");
    } catch {
      setMessage("No pudimos guardar los cambios. Inténtalo de nuevo.");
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
            Cada usuario tiene un rol. Solo Administrador de compañía y Guía pueden combinarse, para
            quien administra y también guía.
          </Text>
          <View style={styles.roleOptions}>
            {USER_ROLES.map((info) => (
              <RoleOption
                key={info.value}
                info={info}
                selected={selectedRoles.includes(info.value)}
                lockedReason={lockedReason(info.value)}
                onToggle={() => selectRole(info.value)}
              />
            ))}
          </View>
        </View>

        {/* Organization, for guides and organization admins */}
        {needsOrganization && (
          <View style={styles.card}>
            <Text variant="titleMedium" style={styles.cardTitle}>
              Organización
            </Text>
            <Text variant="bodySmall" style={[styles.mutedText, styles.cardSubtitle]}>
              Donde trabaja: verá y gestionará solo lo de esta organización.
            </Text>
            <Pressable
              onPress={() => setPickingOrganization(true)}
              accessibilityRole="button"
              accessibilityLabel={organization ? `Organización ${organization.name}, cambiar` : "Elegir organización"}
              style={({ pressed }) => [
                styles.organizationField,
                missingOrganization && styles.organizationMissing,
                pressed && styles.pressed,
              ]}
            >
              <MaterialCommunityIcons
                name="domain"
                size={22}
                color={missingOrganization ? "#B3261E" : COLORS.text}
              />
              <Text
                variant="bodyLarge"
                style={[styles.flex, missingOrganization ? styles.errorText : styles.valueText]}
                numberOfLines={1}
              >
                {organization?.name ?? "Elige una organización"}
              </Text>
              <MaterialCommunityIcons name="chevron-down" size={22} color={COLORS.muted} />
            </Pressable>
          </View>
        )}
      </ScrollView>

      {hasChanges && (
        <BottomActionBar>
          <Text variant="bodySmall" style={[missingOrganization ? styles.errorText : styles.mutedText, styles.center]}>
            {missingOrganization ? "Elige la organización para poder guardar." : changes.join(" ")}
          </Text>
          <View style={styles.actions}>
            <Button
              mode="outlined"
              onPress={discard}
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
              disabled={saving || selectedRoles.length === 0 || missingOrganization}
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
        title={`¿Cambiar el rol de ${user.name}?`}
        message={`${changes.join("\n")}\n\nLos cambios se aplican la próxima vez que inicie sesión o se renueve su sesión.`}
        confirmLabel="Guardar"
        destructive={currentRoles.some((role) => !selectedRoles.includes(role))}
        onConfirm={save}
        onCancel={() => setConfirming(false)}
      />
      <BottomSheet visible={pickingOrganization} onDismiss={() => setPickingOrganization(false)}>
        <View style={styles.sheetContent}>
          <Text variant="titleLarge" style={styles.cardTitle}>
            Elegir organización
          </Text>
          <ScrollView style={styles.sheetList}>
            {loadingOrganizations && !organizations ? (
              <ActivityIndicator style={styles.sheetLoading} />
            ) : (
              [...(organizations ?? [])]
                .sort((a, b) => a.name.localeCompare(b.name, "es"))
                .map((item) => {
                  const selected = item.id === organizationId;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => {
                        setOrganizationId(item.id);
                        setPickingOrganization(false);
                      }}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                      accessibilityLabel={item.name}
                      style={({ pressed }) => [styles.sheetRow, pressed && styles.pressed]}
                    >
                      <View style={styles.flex}>
                        <Text variant="titleSmall" style={styles.valueText} numberOfLines={1}>
                          {item.name}
                        </Text>
                        {!!item.address && (
                          <Text variant="bodySmall" style={styles.mutedText} numberOfLines={1}>
                            {item.address}
                          </Text>
                        )}
                      </View>
                      <MaterialCommunityIcons
                        name={selected ? "radiobox-marked" : "radiobox-blank"}
                        size={22}
                        color={selected ? "#2E5C45" : COLORS.muted}
                      />
                    </Pressable>
                  );
                })
            )}
          </ScrollView>
        </View>
      </BottomSheet>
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
  organizationField: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.divider,
  },
  organizationMissing: {
    borderColor: "#B3261E",
  },
  errorText: {
    color: "#B3261E",
  },
  sheetContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
    gap: 8,
  },
  sheetList: {
    flexGrow: 0,
  },
  sheetLoading: {
    paddingVertical: 32,
  },
  sheetRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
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
