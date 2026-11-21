import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Image,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { Href, usePathname, useRouter } from "expo-router";
import { Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch } from "@/store";
import { sessionDataSelector } from "@/selectors/sessionSelector";
import { profileDataSelector } from "@/selectors/profileSelector";
import { fetchLogout } from "@/slices/loginSlice";
import { RoleType } from "@/types/Session";
import { ROLE_LABELS } from "@/constants/roles";
import ConfirmDialog from "./ConfirmDialog";

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

interface MenuItem {
  label: string;
  icon: IconName;
  href: Href;
}

interface MenuSection {
  title: string;
  items: MenuItem[];
}

const COLORS = {
  text: "#1C1B1F",
  muted: "#6B6B6B",
  divider: "#F0EDE6",
  activeBackground: "rgba(46, 92, 69, 0.10)",
  iconBackground: "rgba(46, 92, 69, 0.08)",
  error: "#B3261E",
};
const OPEN_DURATION = 260;
const CLOSE_DURATION = 200;

// Options of each role; tourists and guests have none (see Layout)
export const getMenuSections = (roles: RoleType[]): MenuSection[] => {
  const sections: MenuSection[] = [];
  if (roles.includes(RoleType.ADMIN_SYSTEM)) {
    sections.push({
      title: "Administración",
      items: [
        { label: "Usuarios", icon: "account-multiple-outline", href: "/home/admin/userList" },
        { label: "Organizaciones", icon: "domain", href: "/home/admin/organization/organizationList" },
      ],
    });
  }
  if (roles.includes(RoleType.ADMIN_COMPANY)) {
    sections.push({
      title: "Mi organización",
      items: [
        { label: "Perfil de la organización", icon: "office-building-outline", href: "/home/admin_organization/organizationProfile" },
        { label: "Rutas", icon: "map-marker-path", href: "/home/admin_organization/routeList" },
        { label: "Guías", icon: "account-tie-outline", href: "/home/admin_organization/guideList" },
        { label: "Agendamientos", icon: "calendar-multiple-check", href: "/home/admin_organization/appoinmentList" },
      ],
    });
  }
  if (roles.includes(RoleType.TOURIST_GUIDE)) {
    sections.push({
      title: "Guía",
      items: [{ label: "Mis asignaciones", icon: "calendar-account-outline", href: "/home/guides/assignmentList" }],
    });
  }
  return sections;
};

const getInitials = (name?: string) =>
  (name ?? "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

interface SideMenuProps {
  visible: boolean;
  onClose: () => void;
}

// Side menu that slides in from the left over a fading backdrop. It closes with the
// backdrop, the close button, Android back, or by swiping it to the left.
const SideMenu = ({ visible, onClose }: SideMenuProps) => {
  const theme = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useDispatch<AppDispatch>();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const sessionData = useSelector(sessionDataSelector);
  const profileData = useSelector(profileDataSelector);

  const panelWidth = Math.min(320, screenWidth * 0.85);
  const [mounted, setMounted] = useState(visible);
  const [confirmingLogout, setConfirmingLogout] = useState(false);
  const progress = useRef(new Animated.Value(0)).current;
  const drag = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      drag.setValue(0);
      Animated.timing(progress, {
        toValue: 1,
        duration: OPEN_DURATION,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else if (mounted) {
      Animated.timing(progress, {
        toValue: 0,
        duration: CLOSE_DURATION,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setMounted(false);
      });
    }
  }, [visible, mounted, progress, drag]);

  // Swipe left to close; a short swipe springs back
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          gesture.dx < -8 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
        onPanResponderMove: (_, gesture) => drag.setValue(Math.min(0, gesture.dx)),
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dx < -panelWidth / 3 || gesture.vx < -0.5) {
            onClose();
          } else {
            Animated.spring(drag, { toValue: 0, useNativeDriver: true, bounciness: 0 }).start();
          }
        },
        onPanResponderTerminate: () =>
          Animated.spring(drag, { toValue: 0, useNativeDriver: true, bounciness: 0 }).start(),
      }),
    [drag, onClose, panelWidth]
  );

  const roles = sessionData?.roles ?? [];
  const sections = getMenuSections(roles);
  const name = profileData?.name ?? sessionData?.name ?? "";
  const email = profileData?.email ?? sessionData?.email ?? "";
  const avatarUrl = profileData?.avatar?.publicUrl;

  const openItem = (item: MenuItem) => {
    onClose();
    router.push(item.href);
  };

  // Back to the home, on the profile tab
  const openProfile = () => {
    onClose();
    router.navigate({ pathname: "/home", params: { tab: "profile", at: String(Date.now()) } });
  };

  const logout = () => {
    setConfirmingLogout(false);
    onClose();
    dispatch(fetchLogout());
  };

  const translateX = Animated.add(
    progress.interpolate({ inputRange: [0, 1], outputRange: [-panelWidth, 0] }),
    drag
  );

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Animated.View style={[styles.backdrop, { opacity: progress }]}>
        <Pressable
          style={styles.fill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Cerrar menú"
        />
      </Animated.View>

      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.panel,
          {
            width: panelWidth,
            paddingTop: insets.top + 8,
            paddingBottom: Math.max(insets.bottom, 12),
            transform: [{ translateX }],
          },
        ]}
        accessibilityViewIsModal
      >
        {/* User: opens the profile */}
        <View style={styles.userHeader}>
          <Pressable
            onPress={openProfile}
            accessibilityRole="button"
            accessibilityLabel={`${name}, ver mi perfil`}
            style={({ pressed }) => [styles.userLink, pressed && styles.pressed]}
          >
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, { backgroundColor: theme.colors.primary }]}>
                <Text variant="titleMedium" style={styles.initials}>
                  {getInitials(name) || "?"}
                </Text>
              </View>
            )}
            <View style={styles.flex}>
              <Text variant="titleMedium" style={styles.userName} numberOfLines={1}>
                {name}
              </Text>
              <Text variant="bodySmall" style={styles.mutedText} numberOfLines={1}>
                {email}
              </Text>
              <View style={styles.roles}>
                {roles.map((role) => (
                  <View key={role} style={styles.roleChip}>
                    <Text variant="labelSmall" style={{ color: theme.colors.primary }}>
                      {ROLE_LABELS[role] ?? role}
                    </Text>
                  </View>
                ))}
              </View>
              <View style={styles.profileHint}>
                <Text variant="labelMedium" style={{ color: theme.colors.primary }}>
                  Ver mi perfil
                </Text>
                <MaterialCommunityIcons name="chevron-right" size={16} color={theme.colors.primary} />
              </View>
            </View>
          </Pressable>
          <Pressable
            onPress={onClose}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Cerrar menú"
            style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
          >
            <MaterialCommunityIcons name="close" size={22} color={COLORS.muted} />
          </Pressable>
        </View>

        {/* Options */}
        <ScrollView style={styles.flex} contentContainerStyle={styles.sections}>
          {sections.map((section) => (
            <View key={section.title} style={styles.section}>
              <Text variant="labelMedium" style={styles.sectionTitle}>
                {section.title.toUpperCase()}
              </Text>
              {section.items.map((item) => {
                const active = pathname === item.href;
                return (
                  <Pressable
                    key={item.label}
                    onPress={() => openItem(item)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    android_ripple={{ color: COLORS.activeBackground }}
                    style={({ pressed }) => [
                      styles.item,
                      active && { backgroundColor: COLORS.activeBackground },
                      pressed && Platform.OS === "ios" && styles.itemPressed,
                    ]}
                  >
                    <View style={styles.itemIcon}>
                      <MaterialCommunityIcons name={item.icon} size={20} color={theme.colors.primary} />
                    </View>
                    <Text
                      variant="bodyLarge"
                      style={[styles.itemLabel, active && { color: theme.colors.primary, fontWeight: "bold" }]}
                      numberOfLines={1}
                    >
                      {item.label}
                    </Text>
                    <MaterialCommunityIcons name="chevron-right" size={20} color={COLORS.muted} />
                  </Pressable>
                );
              })}
            </View>
          ))}
        </ScrollView>

        {/* Session */}
        <View style={styles.footer}>
          <Pressable
            onPress={() => setConfirmingLogout(true)}
            accessibilityRole="button"
            android_ripple={{ color: "rgba(179, 38, 30, 0.08)" }}
            style={({ pressed }) => [styles.item, pressed && Platform.OS === "ios" && styles.itemPressed]}
          >
            <View style={[styles.itemIcon, styles.logoutIcon]}>
              <MaterialCommunityIcons name="logout" size={20} color={COLORS.error} />
            </View>
            <Text variant="bodyLarge" style={[styles.itemLabel, { color: COLORS.error }]}>
              Cerrar sesión
            </Text>
          </Pressable>
        </View>
      </Animated.View>

      <ConfirmDialog
        visible={confirmingLogout}
        icon="logout"
        title="¿Cerrar sesión?"
        message="Podrás seguir explorando lugares. Para gestionar tendrás que volver a iniciar sesión."
        confirmLabel="Salir"
        destructive
        onConfirm={logout}
        onCancel={() => setConfirmingLogout(false)}
      />
    </Modal>
  );
};

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
  },
  panel: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "#FFFFFF",
    borderTopRightRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: "#000000",
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 16,
  },
  userLink: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  profileHint: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
  },
  userHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  initials: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  userName: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  mutedText: {
    color: COLORS.muted,
  },
  roles: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
    marginTop: 6,
  },
  roleChip: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    backgroundColor: COLORS.iconBackground,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.6,
  },
  sections: {
    paddingVertical: 8,
  },
  section: {
    paddingTop: 12,
  },
  sectionTitle: {
    color: COLORS.muted,
    letterSpacing: 0.8,
    paddingHorizontal: 20,
    marginBottom: 4,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 48,
    marginHorizontal: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    overflow: "hidden",
  },
  itemPressed: {
    backgroundColor: COLORS.iconBackground,
  },
  itemIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.iconBackground,
  },
  logoutIcon: {
    backgroundColor: "rgba(179, 38, 30, 0.08)",
  },
  itemLabel: {
    flex: 1,
    color: COLORS.text,
  },
  footer: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
});

export default SideMenu;
