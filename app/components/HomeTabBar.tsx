import React, { useEffect, useRef } from "react";
import { Animated, Easing, Platform, Pressable, StyleSheet, View } from "react-native";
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
const INDICATOR_COLOR = "rgba(46, 92, 69, 0.12)";
const ANIMATION_DURATION = 200;

const TabItem = ({
  tab,
  focused,
  onPress,
}: {
  tab: HomeTab;
  focused: boolean;
  onPress: () => void;
}) => {
  const theme = useTheme();
  const focus = useRef(new Animated.Value(focused ? 1 : 0)).current;

  // The pill indicator grows from the center and fades in when the tab is selected
  useEffect(() => {
    Animated.timing(focus, {
      toValue: focused ? 1 : 0,
      duration: ANIMATION_DURATION,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [focused, focus]);

  const color = focused ? theme.colors.primary : INACTIVE_COLOR;
  const iconName = focused ? tab.focusedIcon : tab.icon;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={tab.badge ? `${tab.label}, ${tab.badge} pendientes` : tab.label}
      style={styles.tab}
    >
      {({ pressed }) => (
        <>
          {tab.primary ? (
            // Ring around the circle when selected; no opacity on the shadowed
            // circle, since Android draws a square shadow behind translucent views
            <View
              style={[
                styles.primaryRing,
                { borderColor: focused ? INDICATOR_COLOR : "transparent" },
              ]}
            >
              <View
                style={[
                  styles.primaryIcon,
                  { backgroundColor: theme.colors.primary },
                  pressed && styles.pressedScale,
                ]}
              >
                <MaterialCommunityIcons name={iconName} size={26} color="#FFFFFF" />
              </View>
            </View>
          ) : (
            <View style={[styles.iconContainer, pressed && styles.pressedScale]}>
              <Animated.View
                style={[
                  styles.indicator,
                  { opacity: focus, transform: [{ scaleX: focus }] },
                ]}
              />
              {/* Rounded press feedback in the indicator's shape */}
              {pressed && !focused && <View style={[styles.indicator, styles.pressedIndicator]} />}
              <MaterialCommunityIcons name={iconName} size={24} color={color} />
              {!!tab.badge && (
                <View style={[styles.badge, { backgroundColor: theme.colors.secondary }]}>
                  <Text style={styles.badgeText}>{tab.badge > 9 ? "9+" : tab.badge}</Text>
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
        </>
      )}
    </Pressable>
  );
};

// Bottom tab bar of the home. Labels are always visible, the selected tab shows an
// animated pill behind a filled icon with a bold label, and the primary tab is a
// filled circle that stands out. iOS adds a light haptic on selection.
const HomeTabBar = ({ tabs, index, onIndexChange }: HomeTabBarProps) => {
  const insets = useSafeAreaInsets();

  const handlePress = (tabIndex: number) => {
    if (Platform.OS === "ios" && tabIndex !== index) {
      Haptics.selectionAsync().catch(() => undefined);
    }
    onIndexChange(tabIndex);
  };

  return (
    <View
      style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}
      accessibilityRole="tablist"
    >
      {tabs.map((tab, tabIndex) => (
        <TabItem
          key={tab.key}
          tab={tab}
          focused={tabIndex === index}
          onPress={() => handlePress(tabIndex)}
        />
      ))}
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
  iconContainer: {
    width: 64,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  indicator: {
    position: "absolute",
    top: 0,
    left: 0,
    width: 64,
    height: 32,
    borderRadius: 16,
    backgroundColor: INDICATOR_COLOR,
  },
  pressedIndicator: {
    backgroundColor: "rgba(46, 92, 69, 0.06)",
  },
  pressedScale: {
    transform: [{ scale: 0.92 }],
  },
  primaryRing: {
    padding: 3,
    borderRadius: 32,
    borderWidth: 3,
  },
  primaryIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#2E5C45",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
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
