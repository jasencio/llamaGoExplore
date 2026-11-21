import React from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { roleDisplayNames, UserRole } from "@/types/Users";

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

export interface UserRoleInfo {
  value: UserRole;
  label: string;
  description: string;
  icon: IconName;
  color: string;
}

// Roles from most to least privileged, with what each one lets the user do
export const USER_ROLES: UserRoleInfo[] = [
  {
    value: UserRole.ADMIN_SYSTEM,
    label: roleDisplayNames[UserRole.ADMIN_SYSTEM],
    description: "Acceso completo: usuarios, organizaciones y configuración.",
    icon: "shield-crown-outline",
    color: "#B3261E",
  },
  {
    value: UserRole.ADMIN_COMPANY,
    label: roleDisplayNames[UserRole.ADMIN_COMPANY],
    description: "Gestiona su organización, rutas, guías y agendamientos.",
    icon: "domain",
    color: "#A15C00",
  },
  {
    value: UserRole.TOURIST_GUIDE,
    label: roleDisplayNames[UserRole.TOURIST_GUIDE],
    description: "Atiende las visitas que le asignan.",
    icon: "hiking",
    color: "#2E7D32",
  },
  {
    value: UserRole.TOURIST,
    label: roleDisplayNames[UserRole.TOURIST],
    description: "Explora rutas y agenda visitas.",
    icon: "account-outline",
    color: "#1565C0",
  },
];

// The only roles that can be combined, and the ones that need an organization
export const ORGANIZATION_ROLES: UserRole[] = [UserRole.ADMIN_COMPANY, UserRole.TOURIST_GUIDE];

export const isOrganizationRole = (role: UserRole) => ORGANIZATION_ROLES.includes(role);

export const getRoleInfo = (role: UserRole) => USER_ROLES.find((info) => info.value === role);

// Sorts roles from most to least privileged
export const sortRoles = (roles: UserRole[] = []) =>
  [...roles].sort(
    (a, b) =>
      USER_ROLES.findIndex((info) => info.value === a) - USER_ROLES.findIndex((info) => info.value === b)
  );

const UserRoleBadge = ({ role, size = "small" }: { role: UserRole; size?: "small" | "medium" }) => {
  const info = getRoleInfo(role);
  const color = info?.color ?? "#6B6B6B";
  const medium = size === "medium";

  return (
    <View style={[styles.badge, medium && styles.badgeMedium, { backgroundColor: `${color}1A` }]}>
      <MaterialCommunityIcons name={info?.icon ?? "account-outline"} size={medium ? 16 : 12} color={color} />
      <Text variant={medium ? "labelMedium" : "labelSmall"} style={{ color }}>
        {info?.label ?? role}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  badgeMedium: {
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
  },
});

export default UserRoleBadge;
