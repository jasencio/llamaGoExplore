import React, { Dispatch, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Button, Switch, Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import BottomSheet from "@/components/BottomSheet";
import { normalizeDays } from "@/utils/scheduleUtils";

const COLORS = {
  text: "#1C1B1F",
  muted: "#6B6B6B",
  border: "#E4E0D6",
  divider: "#F0EDE6",
  tint: "rgba(46, 92, 69, 0.08)",
  disabled: "#C9C5BC",
};

export type ScheduleTimeField =
  | "timeOpenWeek"
  | "timeCloseWeek"
  | "timeOpenSaturday"
  | "timeCloseSaturday"
  | "timeOpenSunday"
  | "timeCloseSunday";

export type ScheduleValue = Record<ScheduleTimeField, string> & { daysWeekEnabled: string[] };

const WEEKDAYS = [
  { value: "Monday", short: "L", label: "Lunes" },
  { value: "Tuesday", short: "M", label: "Martes" },
  { value: "Wednesday", short: "X", label: "Miércoles" },
  { value: "Thursday", short: "J", label: "Jueves" },
  { value: "Friday", short: "V", label: "Viernes" },
];

// The API keeps one opening time per group of days
const GROUPS = [
  { key: "week", label: "Lunes a viernes", short: "L–V", days: WEEKDAYS.map((day) => day.value), open: "timeOpenWeek", close: "timeCloseWeek" },
  { key: "saturday", label: "Sábado", short: "Sáb", days: ["Saturday"], open: "timeOpenSaturday", close: "timeCloseSaturday" },
  { key: "sunday", label: "Domingo", short: "Dom", days: ["Sunday"], open: "timeOpenSunday", close: "timeCloseSunday" },
] as const;

type Group = (typeof GROUPS)[number];

const DEFAULT_TIMES: Record<Group["key"], [string, string]> = {
  week: ["09:00", "18:00"],
  saturday: ["09:00", "14:00"],
  sunday: ["09:00", "14:00"],
};

const toMinutes = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  return (hours || 0) * 60 + (minutes || 0);
};
const toTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

// Every 30 minutes from 05:00 to 23:30, plus any saved value off that grid
const timeOptions = (extra: string[]) => {
  const options = new Set<string>();
  for (let minutes = 5 * 60; minutes <= 23 * 60 + 30; minutes += 30) {
    options.add(toTime(minutes));
  }
  extra.filter(Boolean).forEach((time) => options.add(time));
  return [...options].sort((a, b) => toMinutes(a) - toMinutes(b));
};

const formatDuration = (open: string, close: string) => {
  const minutes = toMinutes(close) - toMinutes(open);
  if (minutes <= 0) return "";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
};

const tapFeedback = () => {
  Haptics.selectionAsync().catch(() => undefined);
};

// Summary of the week, e.g. "L–V 09:00–18:00 · Sáb 09:00–14:00 · Dom cerrado"
const summarize = (value: ScheduleValue) => {
  const openDays = normalizeDays(value.daysWeekEnabled);
  const parts = GROUPS.map((group) => {
    const days = group.days.filter((day) => openDays.includes(day));
    if (days.length === 0) return `${group.short} cerrado`;
    const label =
      group.key === "week" && days.length < WEEKDAYS.length
        ? WEEKDAYS.filter((day) => days.includes(day.value)).map((day) => day.short).join(" ")
        : group.short;
    return `${label} ${value[group.open]}–${value[group.close]}`;
  });
  return { openDays: openDays.length, text: parts.join(" · ") };
};

interface RangeSheetProps {
  group: Group | null;
  value: ScheduleValue;
  onChange: Dispatch<Partial<ScheduleValue>>;
  onClose: () => void;
}

// Sheet to pick opening and closing times; closing times before the opening are disabled
const RangeSheet = ({ group, value, onChange, onClose }: RangeSheetProps) => {
  const theme = useTheme();
  const [editing, setEditing] = useState<"open" | "close">("open");
  // The last group stays rendered while the sheet slides down
  const [shown, setShown] = useState<Group | null>(group);
  if (group && group !== shown) {
    setShown(group);
    setEditing("open");
  }

  const open = shown ? value[shown.open] : "";
  const close = shown ? value[shown.close] : "";
  const options = useMemo(() => timeOptions([open, close]), [open, close]);

  const pick = (time: string) => {
    if (!shown) return;
    tapFeedback();
    if (editing === "open") {
      const changes: Partial<ScheduleValue> = { [shown.open]: time };
      // Keep the range valid: push the closing time past the new opening
      if (toMinutes(close) <= toMinutes(time)) {
        changes[shown.close] = toTime(Math.min(toMinutes(time) + 60, 23 * 60 + 30));
      }
      onChange(changes);
      setEditing("close");
    } else {
      onChange({ [shown.close]: time });
    }
  };

  const selected = editing === "open" ? open : close;

  return (
    <BottomSheet visible={!!group} onDismiss={onClose}>
      <View style={styles.sheetHeader}>
        <Text variant="titleLarge" style={styles.sheetTitle}>
          Horario · {shown?.label}
        </Text>
        <Text variant="bodySmall" style={styles.mutedText}>
          Elige la hora de apertura y luego la de cierre.
        </Text>
      </View>

      {/* Opening / closing tabs */}
      <View style={styles.rangeTabs}>
        {(
          [
            ["open", "Abre", open],
            ["close", "Cierra", close],
          ] as const
        ).map(([key, label, time]) => {
          const active = editing === key;
          return (
            <Pressable
              key={key}
              onPress={() => setEditing(key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={[
                styles.rangeTab,
                active && { borderColor: theme.colors.primary, backgroundColor: COLORS.tint },
              ]}
            >
              <Text variant="labelMedium" style={{ color: active ? theme.colors.primary : COLORS.muted }}>
                {label}
              </Text>
              <Text variant="headlineSmall" style={[styles.rangeTabTime, active && { color: theme.colors.primary }]}>
                {time}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={styles.timeGrid} style={styles.timeGridScroll}>
        {options.map((time) => {
          const disabled = editing === "close" && toMinutes(time) <= toMinutes(open);
          const isSelected = time === selected;
          return (
            <Pressable
              key={time}
              onPress={() => pick(time)}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected, disabled }}
              style={[
                styles.timeChip,
                isSelected && { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
                disabled && styles.timeChipDisabled,
              ]}
            >
              <Text
                variant="labelLarge"
                style={{ color: isSelected ? "#FFFFFF" : disabled ? COLORS.disabled : COLORS.text }}
              >
                {time}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.sheetFooter}>
        <Text variant="bodyMedium" style={styles.mutedText}>
          {formatDuration(open, close) ? `Abierto ${formatDuration(open, close)}` : ""}
        </Text>
        <Button mode="contained" onPress={onClose} style={styles.doneButton} contentStyle={styles.doneButtonContent}>
          Listo
        </Button>
      </View>
    </BottomSheet>
  );
};

interface ScheduleEditorProps {
  value: ScheduleValue;
  onChange: Dispatch<Partial<ScheduleValue>>;
  error?: string;
}

// Opening hours editor: an on/off switch per group of days, single weekdays that can be
// closed, and the hours as one tappable range edited in a sheet
const ScheduleEditor = ({ value, onChange, error }: ScheduleEditorProps) => {
  const theme = useTheme();
  const [editingGroup, setEditingGroup] = useState<Group | null>(null);
  const openDays = normalizeDays(value.daysWeekEnabled);
  const summary = summarize(value);

  const setDays = (days: string[]) => onChange({ daysWeekEnabled: normalizeDays(days) });

  const toggleGroup = (group: Group, open: boolean) => {
    tapFeedback();
    if (open) {
      const changes: Partial<ScheduleValue> = { daysWeekEnabled: normalizeDays([...openDays, ...group.days]) };
      // Start from sensible hours if the saved ones are not a valid range
      if (toMinutes(value[group.close]) <= toMinutes(value[group.open])) {
        changes[group.open] = DEFAULT_TIMES[group.key][0];
        changes[group.close] = DEFAULT_TIMES[group.key][1];
      }
      onChange(changes);
    } else {
      setDays(openDays.filter((day) => !(group.days as readonly string[]).includes(day)));
    }
  };

  const toggleWeekday = (day: string) => {
    tapFeedback();
    setDays(openDays.includes(day) ? openDays.filter((value) => value !== day) : [...openDays, day]);
  };

  return (
    <View>
      {/* Week at a glance */}
      <View style={styles.summary}>
        <MaterialCommunityIcons name="calendar-week" size={20} color={theme.colors.primary} />
        <View style={styles.flex}>
          <Text variant="titleSmall" style={{ color: theme.colors.primary }}>
            {summary.openDays === 0
              ? "Sin días de atención"
              : `Abierto ${summary.openDays} ${summary.openDays === 1 ? "día" : "días"} a la semana`}
          </Text>
          <Text variant="bodySmall" style={styles.summaryText}>
            {summary.text}
          </Text>
        </View>
      </View>
      {!!error && (
        <Text variant="bodySmall" style={[styles.error, { color: theme.colors.error }]}>
          {error}
        </Text>
      )}

      {GROUPS.map((group, index) => {
        const groupDays = group.days.filter((day) => openDays.includes(day));
        const isOpen = groupDays.length > 0;
        const open = value[group.open];
        const close = value[group.close];
        const sameAsWeek =
          open === value.timeOpenWeek && close === value.timeCloseWeek;

        return (
          <View key={group.key} style={[styles.group, index > 0 && styles.groupDivider]}>
            <View style={styles.groupHeader}>
              <View style={styles.flex}>
                <Text variant="titleSmall" style={styles.groupTitle}>
                  {group.label}
                </Text>
                <Text variant="bodySmall" style={styles.mutedText}>
                  {isOpen ? "Abierto" : "Cerrado"}
                </Text>
              </View>
              <Switch
                value={isOpen}
                onValueChange={(next) => toggleGroup(group, next)}
                color={theme.colors.primary}
                accessibilityLabel={`${group.label}: ${isOpen ? "abierto" : "cerrado"}`}
              />
            </View>

            {isOpen && (
              <>
                {group.key === "week" && (
                  <View style={styles.weekdays}>
                    {WEEKDAYS.map((day) => {
                      const selected = openDays.includes(day.value);
                      return (
                        <Pressable
                          key={day.value}
                          onPress={() => toggleWeekday(day.value)}
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: selected }}
                          accessibilityLabel={day.label}
                          style={[
                            styles.weekday,
                            selected && { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
                          ]}
                        >
                          <Text variant="labelLarge" style={{ color: selected ? "#FFFFFF" : COLORS.muted }}>
                            {day.short}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                )}

                <Pressable
                  onPress={() => setEditingGroup(group)}
                  accessibilityRole="button"
                  accessibilityLabel={`Horario de ${group.label}: de ${open} a ${close}. Cambiar`}
                  style={({ pressed }) => [styles.range, pressed && styles.pressed]}
                >
                  <MaterialCommunityIcons name="clock-outline" size={20} color={theme.colors.primary} />
                  <Text variant="titleMedium" style={styles.rangeText}>
                    {open} – {close}
                  </Text>
                  <Text variant="bodySmall" style={[styles.mutedText, styles.flex]}>
                    {formatDuration(open, close)}
                  </Text>
                  <MaterialCommunityIcons name="pencil-outline" size={18} color={COLORS.muted} />
                </Pressable>

                {group.key !== "week" && openDays.some((day) => WEEKDAYS.some((weekday) => weekday.value === day)) && !sameAsWeek && (
                  <Button
                    mode="text"
                    compact
                    icon="content-copy"
                    onPress={() =>
                      onChange({ [group.open]: value.timeOpenWeek, [group.close]: value.timeCloseWeek })
                    }
                    style={styles.copyButton}
                  >
                    Usar el horario de lunes a viernes
                  </Button>
                )}
              </>
            )}
          </View>
        );
      })}

      <RangeSheet
        group={editingGroup}
        value={value}
        onChange={onChange}
        onClose={() => setEditingGroup(null)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  mutedText: {
    color: COLORS.muted,
  },
  summary: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    marginTop: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.tint,
  },
  summaryText: {
    color: COLORS.text,
    marginTop: 2,
  },
  error: {
    marginTop: 8,
  },
  group: {
    paddingVertical: 12,
  },
  groupDivider: {
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  groupHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  groupTitle: {
    fontWeight: "600",
    color: COLORS.text,
  },
  weekdays: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  weekday: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  range: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 12,
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rangeText: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  pressed: {
    opacity: 0.7,
  },
  copyButton: {
    alignSelf: "flex-start",
    marginTop: 4,
  },
  sheetHeader: {
    paddingHorizontal: 24,
    paddingTop: 20,
    gap: 4,
  },
  sheetTitle: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  rangeTabs: {
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  rangeTab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: COLORS.border,
  },
  rangeTabTime: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  timeGridScroll: {
    maxHeight: 280,
    marginTop: 16,
  },
  timeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingHorizontal: 24,
    paddingBottom: 8,
  },
  timeChip: {
    width: "23%",
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  timeChipDisabled: {
    borderStyle: "dashed",
  },
  sheetFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  doneButton: {
    borderRadius: 12,
  },
  doneButtonContent: {
    height: 48,
    paddingHorizontal: 16,
  },
});

export default ScheduleEditor;
