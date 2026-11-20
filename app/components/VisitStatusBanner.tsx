import React from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Appointment, AppointmentStatus } from "@/types/Appointment";
import { getDaysUntil } from "@/utils/bookingUtils";

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

interface BannerContent {
  icon: IconName;
  title: string;
  message: string;
  color: string;
  background: string;
}

// Tells the visitor in plain words whether the visit is authorized to go ahead
const getBannerContent = (appointment: Appointment): BannerContent => {
  const isPast = getDaysUntil(appointment.eventDate) < 0;
  const guideName = appointment.touristGuide?.name;

  switch (appointment.status) {
    case AppointmentStatus.CONFIRMED:
      if (isPast) break;
      return {
        icon: "check-decagram",
        title: "Confirmada: puedes viajar",
        message: guideName
          ? `Tu guía será ${guideName}. Llega al punto de encuentro unos minutos antes.`
          : "Todo listo. Llega al punto de encuentro unos minutos antes.",
        color: "#2E7D32",
        background: "rgba(46, 125, 50, 0.08)",
      };
    case AppointmentStatus.PENDING:
      if (isPast) {
        return {
          icon: "calendar-remove-outline",
          title: "No fue confirmada",
          message: "La fecha pasó sin que la organización confirmara esta visita.",
          color: "#6B6B6B",
          background: "rgba(107, 107, 107, 0.08)",
        };
      }
      return {
        icon: "clock-alert-outline",
        title: "Pendiente de confirmación",
        message:
          "La organización aún no confirma tu visita. Espera la confirmación antes de viajar.",
        color: "#B26A00",
        background: "rgba(178, 106, 0, 0.08)",
      };
    case AppointmentStatus.CANCELLED:
      return {
        icon: "close-circle-outline",
        title: "Cancelada",
        message: "Esta visita no se realizará.",
        color: "#B3261E",
        background: "rgba(179, 38, 30, 0.06)",
      };
    default:
      break;
  }

  return {
    icon: "flag-checkered",
    title: "Visita pasada",
    message: "Esperamos que hayas disfrutado la ruta.",
    color: "#6B6B6B",
    background: "rgba(107, 107, 107, 0.08)",
  };
};

const VisitStatusBanner = ({
  appointment,
  compact = false,
}: {
  appointment: Appointment;
  compact?: boolean;
}) => {
  const content = getBannerContent(appointment);

  return (
    <View
      style={[styles.banner, { backgroundColor: content.background }]}
      accessibilityRole="summary"
    >
      <MaterialCommunityIcons
        name={content.icon}
        size={compact ? 20 : 24}
        color={content.color}
      />
      <View style={styles.text}>
        <Text variant="titleSmall" style={[styles.title, { color: content.color }]}>
          {content.title}
        </Text>
        {!compact && (
          <Text variant="bodySmall" style={styles.message}>
            {content.message}
          </Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 12,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontWeight: "bold",
  },
  message: {
    color: "#1C1B1F",
  },
});

export default VisitStatusBanner;
