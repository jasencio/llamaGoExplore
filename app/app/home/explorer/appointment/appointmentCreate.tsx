import BottomActionBar from "@/components/BottomActionBar";
import { creatingAppointmentSelector, routeSelector } from "@/selectors/explorerSelector";
import { createAppointment } from "@/slices/explorerSlice";
import { AppDispatch } from "@/store";
import { getDifficultyColor, getDifficultyTranslation } from "@/types/Route";
import {
  BookingDay,
  formatBookingDay,
  getBookingDays,
  getTimeSlots,
  MAX_VISITORS,
  TimeSlot,
  toEventDate,
} from "@/utils/bookingUtils";
import { formatDuration } from "@/utils/dateUtils";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Button, IconButton, Text, useTheme } from "react-native-paper";
import { useDispatch, useSelector } from "react-redux";

const COLORS = {
  screen: "#F8F6F0",
  card: "#FFFFFF",
  text: "#1C1B1F",
  muted: "#6B6B6B",
  border: "#E4E0D6",
  disabled: "#B9B5AC",
  skeleton: "#ECE9E1",
};

const tapFeedback = () => {
  Haptics.selectionAsync().catch(() => undefined);
};

const StepHeader = ({
  step,
  title,
  done,
}: {
  step: number;
  title: string;
  done: boolean;
}) => {
  const theme = useTheme();
  return (
    <View style={styles.stepHeader}>
      <View
        style={[
          styles.stepBadge,
          { backgroundColor: done ? theme.colors.primary : "rgba(46, 92, 69, 0.12)" },
        ]}
      >
        {done ? (
          <MaterialCommunityIcons name="check" size={16} color="#FFFFFF" />
        ) : (
          <Text variant="labelLarge" style={{ color: theme.colors.primary }}>
            {step}
          </Text>
        )}
      </View>
      <Text variant="titleMedium" style={styles.stepTitle}>
        {title}
      </Text>
    </View>
  );
};

const DayPill = ({
  day,
  selected,
  onPress,
}: {
  day: BookingDay;
  selected: boolean;
  onPress: () => void;
}) => {
  const theme = useTheme();
  const weekday = day.date
    .toLocaleDateString("es-ES", { weekday: "short" })
    .replace(".", "");
  const month = day.date
    .toLocaleDateString("es-ES", { month: "short" })
    .replace(".", "");
  const textColor = selected
    ? "#FFFFFF"
    : day.enabled
      ? COLORS.text
      : COLORS.disabled;

  return (
    <Pressable
      onPress={onPress}
      disabled={!day.enabled}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled: !day.enabled }}
      accessibilityLabel={`${formatBookingDay(day.date)}${day.enabled ? "" : ", cerrado"}`}
      style={[
        styles.dayPill,
        selected && { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
        !day.enabled && styles.dayPillDisabled,
      ]}
    >
      <Text variant="labelMedium" style={{ color: textColor, textTransform: "capitalize" }}>
        {weekday}
      </Text>
      <Text variant="titleLarge" style={[styles.dayNumber, { color: textColor }]}>
        {day.date.getDate()}
      </Text>
      <Text variant="labelSmall" style={{ color: textColor }}>
        {day.enabled ? month : "Cerrado"}
      </Text>
    </Pressable>
  );
};

const SlotChip = ({
  slot,
  selected,
  onPress,
}: {
  slot: TimeSlot;
  selected: boolean;
  onPress: () => void;
}) => {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!slot.available}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled: !slot.available }}
      accessibilityLabel={`De ${slot.start} a ${slot.end}${slot.available ? "" : ", no disponible"}`}
      style={[
        styles.slotChip,
        selected && { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
        !slot.available && styles.dayPillDisabled,
      ]}
    >
      <Text
        variant="labelLarge"
        style={{
          color: selected ? "#FFFFFF" : slot.available ? COLORS.text : COLORS.disabled,
          textDecorationLine: slot.available ? "none" : "line-through",
        }}
      >
        {slot.start} – {slot.end}
      </Text>
    </Pressable>
  );
};

export default function AppointmentCreate() {
  const router = useRouter();
  const theme = useTheme();
  const dispatch = useDispatch<AppDispatch>();
  const route = useSelector(routeSelector);
  const isCreatingAppointment = useSelector(creatingAppointmentSelector);
  const organization = route?.organization;
  const routeMinutes = Number(route?.minutes) || 60;

  const days = useMemo(() => getBookingDays(organization), [organization]);
  const [selectedDayKey, setSelectedDayKey] = useState<string | undefined>(
    () => days.find((day) => day.enabled)?.key
  );
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | undefined>();
  const [visitors, setVisitors] = useState(1);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const selectedDay = days.find((day) => day.key === selectedDayKey);
  const slots = useMemo(
    () => getTimeSlots(organization, selectedDay, routeMinutes),
    [organization, selectedDay, routeMinutes]
  );
  const hasAvailableSlots = slots.some((slot) => slot.available);
  const isComplete = !!selectedDay && !!selectedSlot && visitors > 0;

  const selectDay = (day: BookingDay) => {
    tapFeedback();
    setSubmitError(null);
    setSelectedDayKey(day.key);
    setSelectedSlot(undefined);
  };

  const selectSlot = (slot: TimeSlot) => {
    tapFeedback();
    setSubmitError(null);
    setSelectedSlot(slot);
  };

  const changeVisitors = (delta: number) => {
    tapFeedback();
    setVisitors((current) => Math.min(MAX_VISITORS, Math.max(1, current + delta)));
  };

  const onSubmit = async () => {
    if (!route?.id || !selectedDay || !selectedSlot) return;
    setSubmitError(null);
    try {
      const appointment = await dispatch(
        createAppointment({
          routeId: route.id,
          eventDate: toEventDate(selectedDay),
          eventTimeInit: selectedSlot.start,
          eventTimeEnd: selectedSlot.end,
          groupSize: visitors,
        })
      ).unwrap();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => undefined
      );
      // Replace the form so going back does not reopen a booking already sent
      router.replace({
        pathname: "/home/explorer/appointment/appointmentDetail",
        params: { id: appointment?.id, created: "1" },
      });
    } catch {
      setSubmitError("No pudimos agendar tu visita. Inténtalo de nuevo en unos segundos.");
    }
  };

  if (!route) {
    return (
      <View style={[styles.screen, styles.stateContainer]}>
        <MaterialCommunityIcons
          name="map-search-outline"
          size={56}
          color={theme.colors.primary}
          style={{ opacity: 0.5 }}
        />
        <Text variant="titleMedium" style={styles.stepTitle}>
          Elige una ruta para agendar
        </Text>
        <Button mode="contained" onPress={() => router.replace("/home")}>
          Ver lugares
        </Button>
      </View>
    );
  }

  const duration = formatDuration(route.minutes);

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Route summary */}
        <View style={[styles.card, styles.routeSummary]}>
          {route.mainImage?.publicUrl ? (
            <Image source={{ uri: route.mainImage.publicUrl }} style={styles.routeImage} />
          ) : (
            <View style={[styles.routeImage, styles.routeImagePlaceholder]}>
              <MaterialCommunityIcons name="hiking" size={24} color={theme.colors.primary} />
            </View>
          )}
          <View style={styles.flex}>
            <Text variant="titleSmall" style={styles.cardTitle} numberOfLines={1}>
              {route.name}
            </Text>
            <Text variant="bodySmall" style={styles.mutedText} numberOfLines={1}>
              {organization?.name}
            </Text>
            <View style={styles.metaRow}>
              {!!duration && (
                <Text variant="labelSmall" style={styles.mutedText}>
                  {duration}
                </Text>
              )}
              {!!route.hardness && (
                <View style={styles.metaItem}>
                  <View
                    style={[styles.dot, { backgroundColor: getDifficultyColor(route.hardness) }]}
                  />
                  <Text variant="labelSmall" style={styles.mutedText}>
                    {getDifficultyTranslation(route.hardness)}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* Step 1: day */}
        <StepHeader step={1} title="¿Qué día quieres ir?" done={!!selectedDay} />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.daysRow}
          style={styles.daysScroll}
        >
          {days.map((day) => (
            <DayPill
              key={day.key}
              day={day}
              selected={day.key === selectedDayKey}
              onPress={() => selectDay(day)}
            />
          ))}
        </ScrollView>
        {!days.some((day) => day.enabled) && (
          <Text variant="bodySmall" style={styles.hint}>
            Este lugar no tiene días de atención en las próximas dos semanas.
          </Text>
        )}

        {/* Step 2: time */}
        <StepHeader step={2} title="Elige un horario" done={!!selectedSlot} />
        {!selectedDay ? (
          <Text variant="bodySmall" style={styles.hint}>
            Primero elige un día para ver los horarios.
          </Text>
        ) : !hasAvailableSlots ? (
          <View style={[styles.card, styles.emptySlots]}>
            <MaterialCommunityIcons name="clock-alert-outline" size={24} color={COLORS.muted} />
            <Text variant="bodyMedium" style={[styles.mutedText, styles.flex]}>
              No quedan horarios disponibles este día. Prueba con otra fecha.
            </Text>
          </View>
        ) : (
          <>
            <Text variant="bodySmall" style={styles.hint}>
              Cada horario dura lo que dura la ruta{duration ? ` (${duration})` : ""}.
            </Text>
            <View style={styles.slotsGrid}>
              {slots.map((slot) => (
                <SlotChip
                  key={slot.start}
                  slot={slot}
                  selected={selectedSlot?.start === slot.start}
                  onPress={() => selectSlot(slot)}
                />
              ))}
            </View>
          </>
        )}

        {/* Step 3: visitors */}
        <StepHeader step={3} title="¿Cuántas personas irán?" done />
        <View style={[styles.card, styles.visitorsRow]}>
          <View style={styles.flex}>
            <Text variant="titleSmall" style={styles.cardTitle}>
              Visitantes
            </Text>
            <Text variant="bodySmall" style={styles.mutedText}>
              Máximo {MAX_VISITORS} por grupo
            </Text>
          </View>
          <IconButton
            icon="minus"
            mode="contained-tonal"
            onPress={() => changeVisitors(-1)}
            disabled={visitors <= 1}
            accessibilityLabel="Quitar una persona"
          />
          <Text variant="titleLarge" style={styles.visitorsCount}>
            {visitors}
          </Text>
          <IconButton
            icon="plus"
            mode="contained-tonal"
            onPress={() => changeVisitors(1)}
            disabled={visitors >= MAX_VISITORS}
            accessibilityLabel="Agregar una persona"
          />
        </View>
      </ScrollView>

      <BottomActionBar>
        {submitError ? (
          <View style={styles.errorRow}>
            <MaterialCommunityIcons
              name="alert-circle-outline"
              size={18}
              color={theme.colors.error}
            />
            <Text variant="bodySmall" style={[styles.flex, { color: theme.colors.error }]}>
              {submitError}
            </Text>
          </View>
        ) : (
          <Text variant="bodySmall" style={styles.summaryText} numberOfLines={2}>
            {isComplete
              ? `${formatBookingDay(selectedDay.date)} · ${selectedSlot.start} – ${selectedSlot.end} · ${visitors} ${visitors === 1 ? "persona" : "personas"}`
              : "Elige día y horario para continuar"}
          </Text>
        )}
        <Button
          mode="contained"
          icon="calendar-check"
          onPress={onSubmit}
          disabled={!isComplete || isCreatingAppointment}
          loading={isCreatingAppointment}
          style={styles.ctaButton}
          contentStyle={styles.ctaButtonContent}
        >
          Confirmar agendamiento
        </Button>
      </BottomActionBar>
    </View>
  );
}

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
  routeSummary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
  },
  routeImage: {
    width: 64,
    height: 64,
    borderRadius: 12,
  },
  routeImagePlaceholder: {
    backgroundColor: COLORS.skeleton,
    alignItems: "center",
    justifyContent: "center",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 4,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  stepHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 32,
    marginBottom: 12,
  },
  stepBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  stepTitle: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  daysScroll: {
    marginHorizontal: -16,
  },
  daysRow: {
    gap: 8,
    paddingHorizontal: 16,
  },
  dayPill: {
    width: 64,
    alignItems: "center",
    gap: 2,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  dayPillDisabled: {
    backgroundColor: "transparent",
    borderStyle: "dashed",
  },
  dayNumber: {
    fontWeight: "bold",
  },
  hint: {
    color: COLORS.muted,
    marginTop: 4,
    marginBottom: 8,
  },
  slotsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  slotChip: {
    flexBasis: "47%",
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  emptySlots: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  visitorsRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
  },
  visitorsCount: {
    minWidth: 32,
    textAlign: "center",
    fontWeight: "bold",
    color: COLORS.text,
  },
  summaryText: {
    color: COLORS.text,
    textAlign: "center",
    textTransform: "none",
  },
  errorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  ctaButton: {
    borderRadius: 12,
  },
  ctaButtonContent: {
    height: 48,
  },
  mutedText: {
    color: COLORS.muted,
  },
  stateContainer: {
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    padding: 24,
  },
});
