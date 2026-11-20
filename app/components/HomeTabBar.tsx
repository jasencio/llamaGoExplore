import React from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

export interface HomeTab {
  key: string;
  label: string;
  icon: IconName;
  focusedIcon: IconName;
  // Number shown on the icon, e.g. upcoming visits
  badge?: number;
  // Highlighted main action (filled circle), used to lead users to book
  primary?: boolean;
}

interface HomeTabBarProps {
  tabs: HomeTab[];
  index: number;
  onIndexChange: React.Dispatch<number>;
}

const INACTIVE_COLOR = "#6B6B6B";

// Bottom tab bar of the home. Labels are always visible (iOS guidelines), the active
// tab shows a pill indicator on Android (Material 3) and a tint change with a light
// haptic on iOS, and the primary tab is a filled circle that stands out.
const HomeTabBar = ({ tabs, index, onIndexChange }: HomeTabBarProps) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const handlePress = (tabIndex: number) => {
    if (Platform.OS === "ios") {
      Haptics.selectionAsync().catch(() => undefined);
    }
    onIndexChange(tabIndex);
  };

  return (
    <View
      style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}
      accessibilityRole="tablist"
    >
      {tabs.map((tab, tabIndex) => {
        const focused = tabIndex === index;
        const color = focused ? theme.colors.primary : INACTIVE_COLOR;
        const iconName = focused ? tab.focusedIcon : tab.icon;

        return (
          <Pressable
            key={tab.key}
            onPress={() => handlePress(tabIndex)}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={
              tab.badge ? `${tab.label}, ${tab.badge} pendientes` : tab.label
            }
            android_ripple={{ color: "rgba(46, 92, 69, 0.12)", borderless: true, radius: 40 }}
            style={({ pressed }) => [
              styles.tab,
              pressed && Platform.OS === "ios" && styles.pressed,
            ]}
          >
            {tab.primary ? (
              <View
                style={[
                  styles.primaryIcon,
                  { backgroundColor: theme.colors.primary },
                  !focused && styles.primaryIconIdle,
                ]}
              >
                <MaterialCommunityIcons name={iconName} size={26} color="#FFFFFF" />
              </View>
            ) : (
              <View
                style={[
                  styles.iconContainer,
                  // Material 3 active indicator on Android
                  focused &&
                    Platform.OS === "android" && {
                      backgroundColor: "rgba(46, 92, 69, 0.12)",
                    },
                ]}
              >
                <MaterialCommunityIcons name={iconName} size={24} color={color} />
                {!!tab.badge && (
                  <View style={[styles.badge, { backgroundColor: theme.colors.secondary }]}>
                    <Text style={styles.badgeText}>
                      {tab.badge > 9 ? "9+" : tab.badge}
                    </Text>
                  </View>
                )}
              </View>
            )}
            <Text
              variant="labelSmall"
              style={[styles.label, { color }, focused && styles.labelFocused]}
              numberOfLines={1}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingTop: 8,
    backgroundColor: "#FFFFFF",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#E4E0D6",
    shadowColor: "#2E5C45",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 8,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 4,
    minHeight: 48,
  },
  pressed: {
    opacity: 0.6,
  },
  iconContainer: {
    width: 64,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#2E5C45",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryIconIdle: {
    opacity: 0.85,
  },
  badge: {
    position: "absolute",
    top: 0,
    right: 14,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "bold",
  },
  label: {
    textAlign: "center",
  },
  labelFocused: {
    fontWeight: "bold",
  },
});

export default HomeTabBar;
