import React from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { getDifficultyTranslation, Hardness } from "@/types/Route";

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

// Readable on a tinted background, unlike the saturated colors of getDifficultyColor
export const DIFFICULTIES: { value: Hardness; label: string; icon: IconName; color: string }[] = [
  { value: Hardness.LOW, label: getDifficultyTranslation(Hardness.LOW), icon: "signal-cellular-1", color: "#2E7D32" },
  { value: Hardness.MEDIUM, label: getDifficultyTranslation(Hardness.MEDIUM), icon: "signal-cellular-2", color: "#A15C00" },
  { value: Hardness.HIGH, label: getDifficultyTranslation(Hardness.HIGH), icon: "signal-cellular-3", color: "#B3261E" },
];

const STATUS_COLORS = { active: "#2E7D32", inactive: "#6B6B6B" };

type BadgeSize = "small" | "medium";

const Pill = ({ color, size, children }: { color: string; size: BadgeSize; children: React.ReactNode }) => (
  <View style={[styles.pill, size === "medium" && styles.pillMedium, { backgroundColor: `${color}1A` }]}>
    {children}
  </View>
);

export const DifficultyBadge = ({ hardness, size = "small" }: { hardness?: Hardness | null; size?: BadgeSize }) => {
  const info = DIFFICULTIES.find((difficulty) => difficulty.value === hardness);
  const color = info?.color ?? STATUS_COLORS.inactive;
  return (
    <Pill color={color} size={size}>
      <MaterialCommunityIcons name={info?.icon ?? "help"} size={size === "medium" ? 16 : 12} color={color} />
      <Text variant={size === "medium" ? "labelMedium" : "labelSmall"} style={{ color }}>
        {info ? `Dificultad ${info.label.toLowerCase()}` : "Sin dificultad"}
      </Text>
    </Pill>
  );
};

export const ActiveBadge = ({ isActive, size = "small" }: { isActive?: boolean; size?: BadgeSize }) => {
  const color = isActive ? STATUS_COLORS.active : STATUS_COLORS.inactive;
  return (
    <Pill color={color} size={size}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text variant={size === "medium" ? "labelMedium" : "labelSmall"} style={{ color }}>
        {isActive ? "Activa" : "Inactiva"}
      </Text>
    </Pill>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  pillMedium: {
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
