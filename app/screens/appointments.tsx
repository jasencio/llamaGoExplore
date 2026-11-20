import React, { useMemo, useState } from "react";
import {
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Button, SegmentedButtons, Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useDispatch, useSelector } from "react-redux";
import { getAppointments } from "@/slices/explorerSlice";
import { AppDispatch } from "@/store";
import {
  appointmentsSelector,
  loadingAppointmentsSelector,
} from "@/selectors/explorerSelector";
import { Appointment, AppointmentStatus } from "@/types/Appointment";
import { TAB_INDICES } from "@/constants/tabs";
import { formatTime } from "@/utils/dateUtils";
import {
  formatBookingDay,
  formatDaysUntil,
  getDaysUntil,
  getStatusColor,
  getStatusIcon,
  getStatusTranslation,
  isUpcomingVisit,
} from "@/utils/bookingUtils";
import VisitStatusBanner from "@/components/VisitStatusBanner";

const COLORS = {
  screen: "#F8F6F0",
  card: "#FFFFFF",
  text: "#1C1B1F",
  muted: "#6B6B6B",
  skeleton: "#ECE9E1",
};

type Segment = "upcoming" | "history";

interface AppointmentsProps {
  currentTab: number;
  // Opens the places list so the user can book a visit
  onExplore?: () => void;
}

const byVisitTime = (a: Appointment, b: Appointment) =>
  new Date(a.eventTimeInit).getTime() - new Date(b.eventTimeInit).getTime();

const getVisitStatus = (appointment: Appointment) => {
  // A pending visit whose day passed was never confirmed
  if (
    appointment.status === AppointmentStatus.PENDING &&
    getDaysUntil(appointment.eventDate) < 0
  ) {
    return { label: "No confirmada", color: COLORS.muted, icon: "calendar-remove-outline" as const };
  }
  return {
    label: getStatusTranslation(appointment.status),
    color: getStatusColor(appointment.status),
    icon: getStatusIcon(appointment.status),
  };
};

const useOpenVisit = () => {
  const router = useRouter();
  return (appointment: Appointment) =>
    router.push({
      pathname: "/home/explorer/appointment/appointmentDetail",
      params: { id: appointment.id },
    });
};

const StatusPill = ({ appointment }: { appointment: Appointment }) => {
  const { label, color, icon } = getVisitStatus(appointment);
  return (
    <View style={[styles.statusPill, { backgroundColor: `${color}1A` }]}>
      <MaterialCommunityIcons name={icon} size={14} color={color} />
      <Text variant="labelMedium" style={{ color }}>
        {label}
      </Text>
    </View>
  );
};

const visitTimeRange = (appointment: Appointment) =>
  `${formatTime(appointment.eventTimeInit)} – ${formatTime(appointment.eventTimeEnd)}`;

// Highlighted card for the closest upcoming visit
const NextVisitCard = ({ appointment }: { appointment: Appointment }) => {
  const theme = useTheme();
  const openVisit = useOpenVisit();
  const [imageFailed, setImageFailed] = useState(false);
  const { route } = appointment;
  const daysUntil = getDaysUntil(appointment.eventDate);
  const imageUrl = route?.mainImage?.publicUrl;

  return (
    <Pressable
      onPress={() => openVisit(appointment)}
      accessibilityRole="button"
      accessibilityLabel={`Próxima visita: ${route?.name}, ${formatDaysUntil(daysUntil)}`}
      style={({ pressed }) => [styles.nextCard, pressed && styles.pressed]}
    >
      <View style={styles.nextImageContainer}>
        {imageUrl && !imageFailed ? (
          <Image
            source={{ uri: imageUrl }}
            style={styles.nextImage}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <View style={[styles.nextImage, styles.placeholder]}>
            <MaterialCommunityIcons name="hiking" size={40} color={theme.colors.primary} />
          </View>
        )}
        <View style={[styles.countdown, { backgroundColor: theme.colors.primary }]}>
          <MaterialCommunityIcons name="calendar-clock" size={14} color="#FFFFFF" />
          <Text variant="labelLarge" style={styles.countdownText}>
            {formatDaysUntil(daysUntil)}
          </Text>
        </View>
      </View>

      <View style={styles.nextBody}>
        <Text variant="titleMedium" style={styles.cardTitle} numberOfLines={1}>
          {route?.name}
        </Text>
        <Text variant="bodySmall" style={styles.mutedText} numberOfLines={1}>
          {route?.organization?.name}
        </Text>

        <View style={styles.nextFacts}>
          <View style={styles.fact}>
            <MaterialCommunityIcons name="calendar" size={16} color={theme.colors.primary} />
            <Text variant="bodySmall" style={styles.factText}>
              {formatBookingDay(new Date(appointment.eventDate))}
            </Text>
          </View>
          <View style={styles.fact}>
            <MaterialCommunityIcons name="clock-outline" size={16} color={theme.colors.primary} />
            <Text variant="bodySmall" style={styles.factText}>
              {visitTimeRange(appointment)}
            </Text>
          </View>
          <View style={styles.fact}>
            <MaterialCommunityIcons
              name="account-group-outline"
              size={16}
              color={theme.colors.primary}
            />
            <Text variant="bodySmall" style={styles.factText}>
              {appointment.groupSize} {appointment.groupSize === 1 ? "persona" : "personas"}
            </Text>
          </View>
        </View>

        <VisitStatusBanner appointment={appointment} />

        <View style={styles.nextFooter}>
          <Text variant="labelLarge" style={{ color: theme.colors.primary }}>
            Ver detalles
          </Text>
          <MaterialCommunityIcons name="chevron-right" size={20} color={theme.colors.primary} />
        </View>
      </View>
    </Pressable>
  );
};

// Compact card with a calendar tile, for the rest of the visits
const VisitRow = ({ appointment, past = false }: { appointment: Appointment; past?: boolean }) => {
  const theme = useTheme();
  const openVisit = useOpenVisit();
  const date = new Date(appointment.eventDate);
  const weekday = date.toLocaleDateString("es-ES", { weekday: "short" }).replace(".", "");
  const month = date.toLocaleDateString("es-ES", { month: "short" }).replace(".", "");

  return (
    <Pressable
      onPress={() => openVisit(appointment)}
      accessibilityRole="button"
      accessibilityLabel={`${appointment.route?.name}, ${formatBookingDay(date)}, ${getVisitStatus(appointment).label}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View
        style={[
          styles.dateTile,
          { backgroundColor: past ? COLORS.screen : "rgba(46, 92, 69, 0.08)" },
        ]}
      >
        <Text
          variant="labelSmall"
          style={[styles.dateTileText, { color: past ? COLORS.muted : theme.colors.primary }]}
        >
          {weekday}
        </Text>
        <Text
          variant="titleLarge"
          style={[styles.dateTileDay, { color: past ? COLORS.muted : theme.colors.primary }]}
        >
          {date.getDate()}
        </Text>
        <Text
          variant="labelSmall"
          style={[styles.dateTileText, { color: past ? COLORS.muted : theme.colors.primary }]}
        >
          {month}
        </Text>
      </View>
      <View style={styles.rowBody}>
        <Text
          variant="titleSmall"
          style={[styles.cardTitle, past && styles.pastText]}
          numberOfLines={1}
        >
          {appointment.route?.name}
        </Text>
        <Text variant="bodySmall" style={styles.mutedText} numberOfLines={1}>
          {appointment.route?.organization?.name} · {visitTimeRange(appointment)}
        </Text>
        <StatusPill appointment={appointment} />
      </View>
      <MaterialCommunityIcons name="chevron-right" size={24} color={COLORS.muted} />
    </Pressable>
  );
};

const VisitsSkeleton = () => (
  <>
    <View style={[styles.nextCard, { height: 280, backgroundColor: COLORS.skeleton }]} />
    <View style={[styles.row, { height: 88, backgroundColor: COLORS.skeleton }]} />
  </>
);

const EmptyState = ({
  icon,
  title,
  message,
  onExplore,
}: {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>["name"];
  title: string;
  message: string;
  onExplore?: () => void;
}) => {
  const theme = useTheme();
  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyIcon}>
        <MaterialCommunityIcons name={icon} size={40} color={theme.colors.primary} />
      </View>
      <Text variant="titleMedium" style={styles.emptyTitle}>
        {title}
      </Text>
      <Text variant="bodyMedium" style={styles.emptyMessage}>
        {message}
      </Text>
      {onExplore && (
        <Button
          mode="contained"
          icon="compass-outline"
          onPress={onExplore}
          style={styles.emptyButton}
          contentStyle={styles.emptyButtonContent}
        >
          Explorar lugares
        </Button>
      )}
    </View>
  );
};

const Appoinments = ({ currentTab, onExplore }: AppointmentsProps) => {
  const dispatch = useDispatch<AppDispatch>();
  const appointments = useSelector(appointmentsSelector);
  const loading = useSelector(loadingAppointmentsSelector);
  const [segment, setSegment] = useState<Segment>("upcoming");

  const fetchAppointments = React.useCallback(() => {
    dispatch(getAppointments());
  }, [dispatch]);

  // Fetch when the screen comes into focus on this tab (e.g. back from a visit detail)
  useFocusEffect(
    React.useCallback(() => {
      if (currentTab === TAB_INDICES.APPOINTMENTS) {
        fetchAppointments();
      }
    }, [currentTab, fetchAppointments])
  );

  const { upcoming, history } = useMemo(() => {
    const all = appointments ?? [];
    return {
      // Closest first
      upcoming: all.filter(isUpcomingVisit).sort(byVisitTime),
      // Most recent first
      history: all
        .filter((appointment) => !isUpcomingVisit(appointment))
        .sort((a, b) => byVisitTime(b, a)),
    };
  }, [appointments]);

  const confirmedCount = upcoming.filter(
    (appointment) => appointment.status === AppointmentStatus.CONFIRMED
  ).length;
  const pendingCount = upcoming.length - confirmedCount;
  const [nextVisit, ...laterVisits] = upcoming;

  const renderUpcoming = () => {
    if (!nextVisit) {
      return (
        <EmptyState
          icon="calendar-heart"
          title="No tienes visitas próximas"
          message="Explora los lugares disponibles y reserva tu próxima ruta guiada."
          onExplore={onExplore}
        />
      );
    }
    return (
      <>
        <Text variant="labelLarge" style={styles.sectionLabel}>
          PRÓXIMA VISITA
        </Text>
        <NextVisitCard appointment={nextVisit} />
        {laterVisits.length > 0 && (
          <>
            <Text variant="labelLarge" style={styles.sectionLabel}>
              MÁS ADELANTE
            </Text>
            {laterVisits.map((appointment) => (
              <VisitRow key={appointment.id} appointment={appointment} />
            ))}
          </>
        )}
      </>
    );
  };

  const renderHistory = () =>
    history.length === 0 ? (
      <EmptyState
        icon="history"
        title="Sin visitas pasadas"
        message="Aquí verás tus visitas realizadas y canceladas."
      />
    ) : (
      history.map((appointment) => (
        <VisitRow key={appointment.id} appointment={appointment} past />
      ))
    );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={false} onRefresh={fetchAppointments} />}
    >
      <View style={styles.header}>
        <Text variant="headlineSmall" style={styles.headerTitle}>
          Mis visitas
        </Text>
        {onExplore && (
          <Button mode="text" compact icon="plus" onPress={onExplore}>
            Agendar
          </Button>
        )}
      </View>

      {/* At-a-glance status of upcoming visits */}
      {upcoming.length > 0 && (
        <View style={styles.summary}>
          {confirmedCount > 0 && (
            <View style={[styles.summaryChip, { backgroundColor: "rgba(46, 125, 50, 0.08)" }]}>
              <MaterialCommunityIcons name="check-circle" size={16} color="#2E7D32" />
              <Text variant="labelLarge" style={{ color: "#2E7D32" }}>
                {confirmedCount} {confirmedCount === 1 ? "confirmada" : "confirmadas"}
              </Text>
            </View>
          )}
          {pendingCount > 0 && (
            <View style={[styles.summaryChip, { backgroundColor: "rgba(178, 106, 0, 0.08)" }]}>
              <MaterialCommunityIcons name="clock-outline" size={16} color="#B26A00" />
              <Text variant="labelLarge" style={{ color: "#B26A00" }}>
                {pendingCount} {pendingCount === 1 ? "pendiente" : "pendientes"}
              </Text>
            </View>
          )}
        </View>
      )}

      <SegmentedButtons
        value={segment}
        onValueChange={(value) => setSegment(value as Segment)}
        style={styles.segments}
        buttons={[
          {
            value: "upcoming",
            label: `Próximas (${upcoming.length})`,
            icon: "calendar-arrow-right",
          },
          {
            value: "history",
            label: `Historial (${history.length})`,
            icon: "history",
          },
        ]}
      />

      {loading && !appointments
        ? <VisitsSkeleton />
        : segment === "upcoming"
          ? renderUpcoming()
          : renderHistory()}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.screen,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTitle: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  summary: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
  },
  summaryChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  segments: {
    marginTop: 16,
    marginBottom: 8,
  },
  sectionLabel: {
    color: COLORS.muted,
    letterSpacing: 0.8,
    marginTop: 16,
    marginBottom: 8,
  },
  pressed: {
    opacity: 0.85,
  },
  nextCard: {
    borderRadius: 16,
    backgroundColor: COLORS.card,
    shadowColor: "#2E5C45",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 2,
  },
  nextImageContainer: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    overflow: "hidden",
  },
  nextImage: {
    width: "100%",
    height: 140,
  },
  placeholder: {
    backgroundColor: COLORS.skeleton,
    alignItems: "center",
    justifyContent: "center",
  },
  countdown: {
    position: "absolute",
    top: 12,
    left: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
  },
  countdownText: {
    color: "#FFFFFF",
  },
  nextBody: {
    padding: 16,
    gap: 4,
  },
  nextFacts: {
    gap: 8,
    marginTop: 8,
    marginBottom: 12,
  },
  fact: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  factText: {
    color: COLORS.text,
  },
  nextFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    marginTop: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
    padding: 12,
    borderRadius: 16,
    backgroundColor: COLORS.card,
    shadowColor: "#2E5C45",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 1,
  },
  dateTile: {
    width: 56,
    alignItems: "center",
    paddingVertical: 8,
    borderRadius: 12,
  },
  dateTileText: {
    textTransform: "capitalize",
  },
  dateTileDay: {
    fontWeight: "bold",
  },
  rowBody: {
    flex: 1,
    gap: 4,
  },
  cardTitle: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  pastText: {
    color: COLORS.muted,
  },
  mutedText: {
    color: COLORS.muted,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    marginTop: 2,
  },
  emptyState: {
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 48,
    gap: 8,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
    backgroundColor: "rgba(46, 92, 69, 0.08)",
  },
  emptyTitle: {
    fontWeight: "bold",
    textAlign: "center",
    color: COLORS.text,
  },
  emptyMessage: {
    color: COLORS.muted,
    textAlign: "center",
  },
  emptyButton: {
    marginTop: 16,
    borderRadius: 12,
  },
  emptyButtonContent: {
    height: 48,
  },
});

export default Appoinments;
