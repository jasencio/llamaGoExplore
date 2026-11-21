import React, { useState } from "react";
import { Image, Linking, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Button, Snackbar, Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch } from "@/store";
import {
  assigningGuideSelector,
  cancellingAppointmentSelector,
  currentAppointmentSelector,
} from "@/selectors/adminCompanyAppoinmentsSelectors";
import {
  assignGuideToAppointment,
  cancelOrganizationAppointment,
  getAppointment,
} from "@/slices/adminCompanyAppoinmentsSlice";
import { Appointment, AppointmentStatus } from "@/types/Appointment";
import { User } from "@/types/Users";
import {
  formatBookingDay,
  getDaysUntil,
  getStatusColor,
  getStatusTranslation,
} from "@/utils/bookingUtils";
import { formatTime } from "@/utils/dateUtils";
import { authFormStyles } from "@/components/AuthLayout";
import BottomActionBar from "@/components/BottomActionBar";
import BottomSheet from "@/components/BottomSheet";
import ConfirmDialog from "@/components/ConfirmDialog";
import GuidePickerSheet from "@/components/GuidePickerSheet";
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

// What the admin needs to know, and do, about the appointment
const getAdminBanner = (appointment: Appointment) => {
  const isPast = getDaysUntil(appointment.eventDate) < 0;
  switch (appointment.status) {
    case AppointmentStatus.PENDING:
      return isPast
        ? {
            icon: "calendar-remove-outline" as IconName,
            title: "No se confirmó a tiempo",
            message: "La fecha pasó sin que se asignara un guía.",
            color: "#6B6B6B",
          }
        : {
            icon: "clock-alert-outline" as IconName,
            title: "Esperando tu confirmación",
            message: "Asigna un guía para confirmar la visita, o recházala si no puedes atenderla.",
            color: "#B26A00",
          };
    case AppointmentStatus.CONFIRMED:
      return isPast
        ? {
            icon: "flag-checkered" as IconName,
            title: "Visita pasada",
            message: `Fue guiada por ${appointment.touristGuide?.name ?? "un guía de tu organización"}.`,
            color: "#6B6B6B",
          }
        : {
            icon: "check-decagram" as IconName,
            title: "Confirmada",
            message: `${appointment.touristGuide?.name ?? "El guía"} guiará la visita. El visitante ya lo sabe.`,
            color: "#2E7D32",
          };
    case AppointmentStatus.CANCELLED:
      return {
        icon: "close-circle-outline" as IconName,
        title: "Cancelada",
        message: "Esta visita no se realizará.",
        color: "#B3261E",
      };
    default:
      return {
        icon: "flag-checkered" as IconName,
        title: "Visita finalizada",
        message: "Esta visita ya se realizó.",
        color: "#6B6B6B",
      };
  }
};

const DetailRow = ({ icon, label, value, last = false }: { icon: IconName; label: string; value: string; last?: boolean }) => {
  const theme = useTheme();
  return (
    <View style={[styles.detailRow, !last && styles.detailDivider]}>
      <MaterialCommunityIcons name={icon} size={20} color={theme.colors.primary} />
      <Text variant="bodyMedium" style={styles.mutedText}>
        {label}
      </Text>
      <Text variant="bodyMedium" style={styles.detailValue}>
        {value}
      </Text>
    </View>
  );
};

// Ways to reach someone; the phone number and email are not shown on screen
const getContactOptions = (person: User) => {
  const phone = person.phone?.replace(/[^\d+]/g, "");
  const options: { icon: IconName; label: string; hint: string; url: string }[] = [];
  if (phone) {
    options.push({ icon: "phone-outline", label: "Llamar", hint: "Abre el teléfono", url: `tel:${phone}` });
    options.push({ icon: "whatsapp", label: "WhatsApp", hint: "Abre un chat", url: `https://wa.me/${phone.replace("+", "")}` });
  }
  if (person.email) {
    options.push({ icon: "email-outline", label: "Correo", hint: "Abre tu app de correo", url: `mailto:${person.email}` });
  }
  return options;
};

const PersonCard = ({ title, person, action }: { title: string; person: User; action?: React.ReactNode }) => {
  const theme = useTheme();
  const [contacting, setContacting] = useState(false);
  const options = getContactOptions(person);

  const open = (url: string) => {
    setContacting(false);
    Linking.openURL(url);
  };

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text variant="titleMedium" style={styles.cardTitle}>
          {title}
        </Text>
        {action}
      </View>
      <View style={styles.person}>
        <UserAvatar name={person.name} url={person.avatar?.publicUrl} size={48} />
        <Text variant="titleSmall" style={[styles.cardTitle, styles.flex]} numberOfLines={2}>
          {person.name}
        </Text>
        {options.length > 0 && (
          <Button mode="outlined" icon="message-outline" compact onPress={() => setContacting(true)}>
            Contactar
          </Button>
        )}
      </View>

      <BottomSheet visible={contacting} onDismiss={() => setContacting(false)}>
        <View style={styles.sheetContent}>
          <Text variant="titleLarge" style={styles.cardTitle}>
            Contactar a {person.name}
          </Text>
          {options.map((option) => (
            <Pressable
              key={option.label}
              onPress={() => open(option.url)}
              accessibilityRole="button"
              accessibilityLabel={option.label}
              style={({ pressed }) => [styles.contactOption, pressed && styles.pressed]}
            >
              <View style={styles.contactIcon}>
                <MaterialCommunityIcons name={option.icon} size={22} color={theme.colors.primary} />
              </View>
              <View style={styles.flex}>
                <Text variant="titleSmall" style={styles.cardTitle}>
                  {option.label}
                </Text>
                <Text variant="bodySmall" style={styles.mutedText}>
                  {option.hint}
                </Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={22} color={COLORS.muted} />
            </Pressable>
          ))}
        </View>
      </BottomSheet>
    </View>
  );
};

const AppointmentDetail = () => {
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const dispatch = useDispatch<AppDispatch>();
  const storedAppointment = useSelector(currentAppointmentSelector);
  const assigningGuide = useSelector(assigningGuideSelector);
  const cancelling = useSelector(cancellingAppointmentSelector);
  const [pickingGuide, setPickingGuide] = useState(false);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // Ignore an appointment left in the store by a previous screen
  const appointment = storedAppointment?.id === id ? storedAppointment : null;

  useFocusEffect(
    React.useCallback(() => {
      if (id) dispatch(getAppointment(id));
    }, [dispatch, id])
  );

  if (!appointment) {
    return (
      <View style={[styles.screen, styles.content]}>
        <View style={[styles.skeleton, { height: 160 }]} />
        <View style={[styles.skeleton, { height: 120 }]} />
        <View style={[styles.skeleton, { height: 140 }]} />
      </View>
    );
  }

  const { route, status, tourist, touristGuide } = appointment;
  const statusColor = getStatusColor(status);
  const banner = getAdminBanner(appointment);
  const isPending = status === AppointmentStatus.PENDING;
  const isOpen =
    (isPending || status === AppointmentStatus.CONFIRMED) && getDaysUntil(appointment.eventDate) >= 0;

  const assignGuide = async (guide: User) => {
    try {
      await dispatch(assignGuideToAppointment({ appointmentId: appointment.id, guideId: guide.id })).unwrap();
      setPickingGuide(false);
      setMessage(isPending ? `Confirmada con ${guide.name}` : `${guide.name} guiará la visita`);
    } catch {
      setMessage("No pudimos asignar el guía. Inténtalo de nuevo.");
    }
  };

  const cancel = async () => {
    setConfirmingCancel(false);
    try {
      await dispatch(cancelOrganizationAppointment(appointment.id)).unwrap();
      setMessage(isPending ? "Agendamiento rechazado" : "Visita cancelada");
    } catch {
      setMessage("No pudimos cambiar el agendamiento. Inténtalo de nuevo.");
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Summary */}
        <View style={styles.card}>
          <View style={styles.routeHeader}>
            {route?.mainImage?.publicUrl ? (
              <Image source={{ uri: route.mainImage.publicUrl }} style={styles.routeImage} />
            ) : (
              <View style={[styles.routeImage, styles.routeImagePlaceholder]}>
                <MaterialCommunityIcons name="hiking" size={24} color={theme.colors.primary} />
              </View>
            )}
            <View style={styles.flex}>
              <Text variant="titleMedium" style={styles.cardTitle} numberOfLines={2}>
                {route?.name}
              </Text>
              <View style={[styles.statusPill, { backgroundColor: `${statusColor}1A` }]}>
                <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
                <Text variant="labelMedium" style={{ color: statusColor }}>
                  {getStatusTranslation(status)}
                </Text>
              </View>
            </View>
          </View>

          <View style={[styles.banner, { backgroundColor: `${banner.color}14` }]}>
            <MaterialCommunityIcons name={banner.icon} size={22} color={banner.color} />
            <View style={styles.flex}>
              <Text variant="titleSmall" style={{ color: banner.color, fontWeight: "bold" }}>
                {banner.title}
              </Text>
              <Text variant="bodySmall" style={{ color: COLORS.text }}>
                {banner.message}
              </Text>
            </View>
          </View>

          <DetailRow
            icon="calendar"
            label="Fecha"
            value={appointment.eventDate ? formatBookingDay(new Date(appointment.eventDate)) : "—"}
          />
          <DetailRow
            icon="clock-outline"
            label="Horario"
            value={`${formatTime(appointment.eventTimeInit)} – ${formatTime(appointment.eventTimeEnd)}`}
          />
          <DetailRow
            icon="account-group-outline"
            label="Visitantes"
            value={`${appointment.groupSize} ${appointment.groupSize === 1 ? "persona" : "personas"}`}
            last
          />
        </View>

        {/* People */}
        {tourist && <PersonCard title="Visitante" person={tourist} />}
        {touristGuide ? (
          <PersonCard
            title="Guía"
            person={touristGuide}
            action={
              isOpen && (
                <Button compact onPress={() => setPickingGuide(true)}>
                  Cambiar
                </Button>
              )
            }
          />
        ) : (
          <View style={[styles.card, styles.noGuide]}>
            <MaterialCommunityIcons name="account-question-outline" size={28} color={COLORS.muted} />
            <View style={styles.flex}>
              <Text variant="titleSmall" style={styles.cardTitle}>
                Sin guía asignado
              </Text>
              <Text variant="bodySmall" style={styles.mutedText}>
                {isOpen ? "Elige quién guiará esta visita para confirmarla." : "Esta visita no tuvo guía."}
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      {isOpen && (
        <BottomActionBar>
          <View style={styles.actions}>
            <Button
              mode="outlined"
              onPress={() => setConfirmingCancel(true)}
              loading={cancelling}
              disabled={cancelling || assigningGuide}
              textColor={theme.colors.error}
              style={[authFormStyles.submitButton, styles.flex]}
              contentStyle={authFormStyles.submitButtonContent}
            >
              {isPending ? "Rechazar" : "Cancelar visita"}
            </Button>
            <Button
              mode="contained"
              icon={isPending ? "account-check" : "account-switch"}
              onPress={() => setPickingGuide(true)}
              disabled={cancelling || assigningGuide}
              style={[authFormStyles.submitButton, styles.flexWide]}
              contentStyle={authFormStyles.submitButtonContent}
            >
              {isPending ? "Asignar guía" : "Cambiar guía"}
            </Button>
          </View>
        </BottomActionBar>
      )}

      <GuidePickerSheet
        visible={pickingGuide}
        appointment={appointment}
        saving={assigningGuide}
        onDismiss={() => setPickingGuide(false)}
        onSelect={assignGuide}
      />
      <ConfirmDialog
        visible={confirmingCancel}
        icon="calendar-remove-outline"
        title={isPending ? "¿Rechazar agendamiento?" : "¿Cancelar visita?"}
        message={`${tourist?.name ?? "El visitante"} verá la visita del ${formatBookingDay(
          new Date(appointment.eventDate)
        )} como cancelada. Esta acción no se puede deshacer.`}
        confirmLabel={isPending ? "Rechazar" : "Cancelar visita"}
        cancelLabel="Volver"
        destructive
        onConfirm={cancel}
        onCancel={() => setConfirmingCancel(false)}
      />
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
  flexWide: {
    flex: 1.4,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
    gap: 16,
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
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  cardTitle: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  mutedText: {
    color: COLORS.muted,
  },
  routeHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  routeImage: {
    width: 64,
    height: 64,
    borderRadius: 12,
  },
  routeImagePlaceholder: {
    backgroundColor: "rgba(46, 92, 69, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    marginTop: 4,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 12,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  banner: {
    flexDirection: "row",
    gap: 12,
    padding: 12,
    borderRadius: 12,
    marginVertical: 16,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },
  detailDivider: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  detailValue: {
    flex: 1,
    textAlign: "right",
    color: COLORS.text,
    fontWeight: "600",
  },
  person: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  pressed: {
    opacity: 0.7,
  },
  sheetContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
    gap: 8,
  },
  contactOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },
  contactIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(46, 92, 69, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  noGuide: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  actions: {
    flexDirection: "row",
    gap: 12,
  },
  skeleton: {
    borderRadius: 16,
    backgroundColor: COLORS.skeleton,
  },
});

export default AppointmentDetail;
