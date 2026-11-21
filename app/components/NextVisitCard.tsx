import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Button, Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Appointment } from "@/types/Appointment";
import { getVisitTiming } from "@/utils/bookingUtils";
import { formatTime } from "@/utils/dateUtils";
import { openInMaps } from "@/utils/mapsUtils";
import { authFormStyles } from "@/components/AuthLayout";

const COLORS = {
  card: "#FFFFFF",
  text: "#1C1B1F",
  muted: "#6B6B6B",
  today: "#B26A00",
  live: "#2E7D32",
};

export const formatPeople = (count: number) => `${count} ${count === 1 ? "persona" : "personas"}`;

export const openVisitDetail = (router: ReturnType<typeof useRouter>, appointment: Appointment) =>
  router.push({ pathname: "/home/guides/assignmentDetail", params: { id: appointment.id } });

// Day of the visit as a calendar leaf: "SÁB / 21 / NOV"
export const DateLeaf = ({ date, large = false, color }: { date: Date; large?: boolean; color: string }) => (
  <View style={[styles.leaf, large && styles.leafLarge, { backgroundColor: `${color}14` }]}>
    <Text variant="labelSmall" style={[styles.leafSmall, { color }]}>
      {date.toLocaleDateString("es-ES", { weekday: "short" }).replace(".", "").toUpperCase()}
    </Text>
    <Text variant={large ? "headlineMedium" : "titleLarge"} style={[styles.leafDay, { color }]}>
      {date.getDate()}
    </Text>
    <Text variant="labelSmall" style={[styles.leafSmall, { color }]}>
      {date.toLocaleDateString("es-ES", { month: "short" }).replace(".", "").toUpperCase()}
    </Text>
  </View>
);

// The next visit, front and center: when, where and who
const NextVisitCard = ({ appointment, now }: { appointment: Appointment; now: Date }) => {
  const router = useRouter();
  const theme = useTheme();
  const timing = getVisitTiming(appointment, now);
  const accent = timing.inProgress ? COLORS.live : timing.isToday ? COLORS.today : theme.colors.primary;
  const { route, tourist } = appointment;

  return (
    <View style={styles.hero}>
      <Text variant="labelLarge" style={styles.heroEyebrow}>
        {timing.inProgress ? "Visita en curso" : "Tu próxima visita"}
      </Text>
      <Pressable
        onPress={() => openVisitDetail(router, appointment)}
        accessibilityRole="button"
        accessibilityLabel={`Ver detalle de ${route?.name}, ${timing.label}`}
        style={({ pressed }) => [styles.heroCard, pressed && styles.pressed]}
      >
        <View style={[styles.timingBar, { backgroundColor: accent }]}>
          {timing.inProgress && <View style={styles.liveDot} />}
          <MaterialCommunityIcons name={timing.inProgress ? "walk" : "clock-outline"} size={18} color="#FFFFFF" />
          <Text variant="titleSmall" style={styles.timingText}>
            {timing.label}
          </Text>
        </View>

        <View style={styles.heroBody}>
          <View style={styles.heroWhen}>
            <DateLeaf date={new Date(appointment.eventDate)} large color={accent} />
            <View style={styles.flex}>
              <Text variant="headlineSmall" style={styles.bold}>
                {formatTime(appointment.eventTimeInit)} – {formatTime(appointment.eventTimeEnd)}
              </Text>
              <Text variant="titleMedium" style={styles.bold} numberOfLines={2}>
                {route?.name}
              </Text>
            </View>
          </View>

          {!!route?.organization?.address && (
            <View style={styles.infoLine}>
              <MaterialCommunityIcons name="map-marker-outline" size={18} color={theme.colors.primary} />
              <Text variant="bodyMedium" style={[styles.infoText, styles.flex]} numberOfLines={2}>
                {route.organization.address}
              </Text>
            </View>
          )}
          {tourist && (
            <View style={styles.infoLine}>
              <MaterialCommunityIcons name="account-group-outline" size={18} color={theme.colors.primary} />
              <Text variant="bodyMedium" style={[styles.infoText, styles.flex]} numberOfLines={1}>
                {tourist.name} · {formatPeople(appointment.groupSize)}
              </Text>
            </View>
          )}

          <View style={styles.heroActions}>
            {!!route?.organization?.address && (
              <Button
                mode="outlined"
                icon="directions"
                onPress={() => openInMaps(route.organization.address)}
                style={[authFormStyles.submitButton, styles.flex]}
              >
                Cómo llegar
              </Button>
            )}
            <Button
              mode="contained"
              icon="chevron-right"
              contentStyle={styles.iconRight}
              onPress={() => openVisitDetail(router, appointment)}
              style={[authFormStyles.submitButton, styles.flex]}
            >
              Ver detalle
            </Button>
          </View>
        </View>
      </Pressable>
    </View>
  );
};

export default NextVisitCard;

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  bold: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  infoText: {
    color: COLORS.text,
  },
  pressed: {
    opacity: 0.85,
  },
  hero: {
    marginTop: 16,
    gap: 8,
  },
  heroEyebrow: {
    color: COLORS.muted,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  // No border: the colored timing bar is the card's header and fills its top corners
  heroCard: {
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: COLORS.card,
    shadowColor: "#2E5C45",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 3,
  },
  timingBar: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#FFFFFF",
  },
  timingText: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  heroBody: {
    padding: 16,
    gap: 12,
  },
  heroWhen: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  infoLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  heroActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 4,
  },
  iconRight: {
    flexDirection: "row-reverse",
    height: 48,
  },
  leaf: {
    width: 56,
    paddingVertical: 6,
    borderRadius: 12,
    alignItems: "center",
  },
  leafLarge: {
    width: 72,
    paddingVertical: 8,
    borderRadius: 16,
  },
  leafSmall: {
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
  leafDay: {
    fontWeight: "bold",
  },
});
