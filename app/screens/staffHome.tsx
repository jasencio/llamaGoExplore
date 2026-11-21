import React, { useMemo } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { Button, Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Href, useFocusEffect, useRouter } from "expo-router";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch } from "@/store";
import { sessionDataSelector } from "@/selectors/sessionSelector";
import { assignmentsSelector } from "@/selectors/touristGuideSelectors";
import { appointmentsSelector as organizationAppointmentsSelector } from "@/selectors/adminCompanyAppoinmentsSelectors";
import { usersListSelector } from "@/selectors/usersSelectors";
import { organizationsListSelector } from "@/selectors/organizationSelector";
import { getAssignments } from "@/slices/touristGuideSlice";
import { getAppointments as getOrganizationAppointments } from "@/slices/adminCompanyAppoinmentsSlice";
import { fetchUsers } from "@/slices/usersSlice";
import { getOrganizations } from "@/slices/organizationSlice";
import { RoleType } from "@/types/Session";
import { Appointment, AppointmentStatus } from "@/types/Appointment";
import { formatBookingDay, getDaysUntil, isUpcomingVisit } from "@/utils/bookingUtils";
import { formatTime } from "@/utils/dateUtils";
import { TAB_INDICES } from "@/constants/tabs";
import { useNow } from "@/hooks/useNow";
import NextVisitCard, { DateLeaf, formatPeople } from "@/components/NextVisitCard";

const COLORS = {
  screen: "#F8F6F0",
  card: "#FFFFFF",
  text: "#1C1B1F",
  muted: "#6B6B6B",
  divider: "#F0EDE6",
  pending: "#B26A00",
};

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

const SectionTitle = ({ children }: { children: string }) => (
  <Text variant="titleMedium" style={styles.sectionTitle}>
    {children}
  </Text>
);

// A number that matters, tappable to see what is behind it
const Tile = ({
  icon,
  value,
  label,
  color,
  href,
}: {
  icon: IconName;
  value: number | string;
  label: string;
  color: string;
  href: Href;
}) => {
  const router = useRouter();
  return (
    <Pressable
      onPress={() => router.push(href)}
      accessibilityRole="button"
      accessibilityLabel={`${value} ${label}`}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
    >
      <View style={[styles.tileIcon, { backgroundColor: `${color}14` }]}>
        <MaterialCommunityIcons name={icon} size={20} color={color} />
      </View>
      <Text variant="headlineMedium" style={[styles.bold, { color }]}>
        {value}
      </Text>
      <Text variant="bodySmall" style={styles.mutedText}>
        {label}
      </Text>
    </Pressable>
  );
};

const Shortcut = ({ icon, label, href }: { icon: IconName; label: string; href: Href }) => {
  const router = useRouter();
  const theme = useTheme();
  return (
    <Pressable
      onPress={() => router.push(href)}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}
    >
      <MaterialCommunityIcons name={icon} size={22} color={theme.colors.primary} />
      <Text variant="labelLarge" style={styles.shortcutLabel} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
};

const PendingRow = ({ appointment, last }: { appointment: Appointment; last: boolean }) => {
  const router = useRouter();
  return (
    <Pressable
      onPress={() =>
        router.push({ pathname: "/home/admin_organization/appointmentDetail", params: { id: appointment.id } })
      }
      accessibilityRole="button"
      accessibilityLabel={`${appointment.route?.name}, ${appointment.tourist?.name}, por confirmar`}
      style={({ pressed }) => [styles.pendingRow, !last && styles.divider, pressed && styles.pressed]}
    >
      <DateLeaf date={new Date(appointment.eventDate)} color={COLORS.pending} />
      <View style={styles.flex}>
        <Text variant="titleSmall" style={styles.bold} numberOfLines={1}>
          {appointment.route?.name}
        </Text>
        <Text variant="bodySmall" style={styles.mutedText} numberOfLines={1}>
          {formatTime(appointment.eventTimeInit)} · {appointment.tourist?.name} · {formatPeople(appointment.groupSize)}
        </Text>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={22} color={COLORS.muted} />
    </Pressable>
  );
};

// What a guide, organization admin or system admin needs to see first; the side menu has the rest
const StaffHome = ({ currentTab }: { currentTab: number }) => {
  const router = useRouter();
  const theme = useTheme();
  const dispatch = useDispatch<AppDispatch>();
  const sessionData = useSelector(sessionDataSelector);
  const assignments = useSelector(assignmentsSelector);
  const organizationAppointments = useSelector(organizationAppointmentsSelector);
  const users = useSelector(usersListSelector);
  const organizations = useSelector(organizationsListSelector);
  const now = useNow();

  const roles = sessionData?.roles ?? [];
  const isGuide = roles.includes(RoleType.TOURIST_GUIDE);
  const isOrganizationAdmin = roles.includes(RoleType.ADMIN_COMPANY);
  const isSystemAdmin = roles.includes(RoleType.ADMIN_SYSTEM);

  const refresh = React.useCallback(() => {
    if (isGuide) dispatch(getAssignments());
    if (isOrganizationAdmin) dispatch(getOrganizationAppointments());
    if (isSystemAdmin) {
      dispatch(fetchUsers());
      dispatch(getOrganizations());
    }
  }, [dispatch, isGuide, isOrganizationAdmin, isSystemAdmin]);

  // Fresh every time the tab is shown
  useFocusEffect(
    React.useCallback(() => {
      if (currentTab === TAB_INDICES.WORK) refresh();
    }, [currentTab, refresh])
  );

  const guide = useMemo(() => {
    const upcoming = (assignments ?? [])
      .filter((appointment) => isUpcomingVisit(appointment) && new Date(appointment.eventTimeEnd) > now)
      .sort((a, b) => new Date(a.eventTimeInit).getTime() - new Date(b.eventTimeInit).getTime());
    return { next: upcoming[0], count: upcoming.length };
  }, [assignments, now]);

  const organization = useMemo(() => {
    const all = organizationAppointments ?? [];
    const pending = all
      .filter((appointment) => appointment.status === AppointmentStatus.PENDING && getDaysUntil(appointment.eventDate) >= 0)
      .sort((a, b) => new Date(a.eventTimeInit).getTime() - new Date(b.eventTimeInit).getTime());
    const today = all.filter(
      (appointment) => appointment.status === AppointmentStatus.CONFIRMED && getDaysUntil(appointment.eventDate) === 0
    );
    return { pending, today: today.length };
  }, [organizationAppointments]);

  const firstName = sessionData?.name?.split(" ")[0] ?? "";
  const today = formatBookingDay(now);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} />}
      showsVerticalScrollIndicator={false}
    >
      <View>
        <Text variant="headlineSmall" style={styles.bold}>
          Hola, {firstName}
        </Text>
        <Text variant="bodyMedium" style={styles.mutedText}>
          {today.charAt(0).toUpperCase() + today.slice(1)}
        </Text>
      </View>

      {/* Guide: the next visit to lead */}
      {isGuide && (
        <View style={styles.section}>
          {guide.next ? (
            <NextVisitCard appointment={guide.next} now={now} />
          ) : (
            <>
              <SectionTitle>Tus visitas</SectionTitle>
              <View style={[styles.card, styles.emptyCard]}>
                <MaterialCommunityIcons name="calendar-check-outline" size={32} color={theme.colors.primary} style={{ opacity: 0.5 }} />
                <Text variant="bodyMedium" style={[styles.mutedText, styles.center]}>
                  No tienes visitas próximas. Cuando tu organización te asigne una, aparecerá aquí.
                </Text>
              </View>
            </>
          )}
          <Button mode="text" icon="chevron-right" contentStyle={styles.iconRight} onPress={() => router.push("/home/guides/assignmentList")}>
            {guide.count > 1 ? `Ver mis ${guide.count} asignaciones` : "Ver mis asignaciones"}
          </Button>
        </View>
      )}

      {/* Organization admin: what is waiting for them */}
      {isOrganizationAdmin && (
        <View style={styles.section}>
          <SectionTitle>Tu organización</SectionTitle>
          <View style={styles.tiles}>
            <Tile
              icon="clock-alert-outline"
              value={organizationAppointments ? organization.pending.length : "–"}
              label="Por confirmar"
              color={organization.pending.length ? COLORS.pending : theme.colors.primary}
              href="/home/admin_organization/appoinmentList"
            />
            <Tile
              icon="calendar-today"
              value={organizationAppointments ? organization.today : "–"}
              label="Visitas hoy"
              color={theme.colors.primary}
              href="/home/admin_organization/appoinmentList"
            />
          </View>
          {organization.pending.length > 0 && (
            <View style={styles.card}>
              <Text variant="titleSmall" style={[styles.bold, styles.cardTitle]}>
                Esperan tu confirmación
              </Text>
              {organization.pending.slice(0, 3).map((appointment, index, shown) => (
                <PendingRow key={appointment.id} appointment={appointment} last={index === shown.length - 1} />
              ))}
              {organization.pending.length > 3 && (
                <Button mode="text" onPress={() => router.push("/home/admin_organization/appoinmentList")}>
                  {`Ver las ${organization.pending.length}`}
                </Button>
              )}
            </View>
          )}
          <View style={styles.shortcuts}>
            <Shortcut icon="map-marker-path" label="Rutas" href="/home/admin_organization/routeList" />
            <Shortcut icon="account-tie-outline" label="Guías" href="/home/admin_organization/guideList" />
            <Shortcut icon="office-building-outline" label="Perfil" href="/home/admin_organization/organizationProfile" />
          </View>
        </View>
      )}

      {/* System admin: the size of the platform and its two lists */}
      {isSystemAdmin && (
        <View style={styles.section}>
          <SectionTitle>Administración</SectionTitle>
          <View style={styles.tiles}>
            <Tile
              icon="account-multiple-outline"
              value={users ? users.length : "–"}
              label="Usuarios"
              color={theme.colors.primary}
              href="/home/admin/userList"
            />
            <Tile
              icon="domain"
              value={organizations ? organizations.filter((item) => item.isActive).length : "–"}
              label="Organizaciones activas"
              color={theme.colors.primary}
              href="/home/admin/organization/organizationList"
            />
          </View>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.screen,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
    gap: 24,
  },
  flex: {
    flex: 1,
  },
  bold: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  mutedText: {
    color: COLORS.muted,
  },
  center: {
    textAlign: "center",
  },
  pressed: {
    opacity: 0.85,
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontWeight: "bold",
    color: COLORS.text,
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
    marginBottom: 4,
  },
  emptyCard: {
    alignItems: "center",
    gap: 8,
  },
  iconRight: {
    flexDirection: "row-reverse",
  },
  tiles: {
    flexDirection: "row",
    gap: 12,
  },
  tile: {
    flex: 1,
    padding: 16,
    gap: 4,
    borderRadius: 16,
    backgroundColor: COLORS.card,
    shadowColor: "#2E5C45",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 1,
  },
  tileIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  pendingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  shortcuts: {
    flexDirection: "row",
    gap: 12,
  },
  shortcut: {
    flex: 1,
    alignItems: "center",
    gap: 6,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: COLORS.card,
  },
  shortcutLabel: {
    color: COLORS.text,
  },
});

export default StaffHome;
