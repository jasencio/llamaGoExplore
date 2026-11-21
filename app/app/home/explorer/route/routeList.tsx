import BottomActionBar from "@/components/BottomActionBar";
import BottomSheet from "@/components/BottomSheet";
import FloatingBackButton from "@/components/FloatingBackButton";
import HeroImage, { HERO_HEIGHT, useLightStatusBar } from "@/components/HeroImage";
import {
  loadingOrganizationRoutesSelector,
  loadingOrganizationSelector,
  organizationRoutesSelector,
  organizationSelector,
} from "@/selectors/explorerSelector";
import { sessionDataSelector } from "@/selectors/sessionSelector";
import { getOrganization, getOrganizationRoutes, selectRoute } from "@/slices/explorerSlice";
import { AppDispatch } from "@/store";
import { Organization } from "@/types/Organization";
import { getDifficultyColor, getDifficultyTranslation, Route } from "@/types/Route";
import { formatDuration } from "@/utils/dateUtils";
import {
  getDayName,
  getScheduleForDay,
  getScheduleStatus,
  getUpcomingSchedule,
  WEEK_DAYS,
} from "@/utils/scheduleUtils";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Button, Text, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useDispatch, useSelector } from "react-redux";
import { useCanBook } from "@/hooks/useCanBook";

const COLORS = {
  screen: "#F8F6F0",
  card: "#FFFFFF",
  text: "#1C1B1F",
  muted: "#6B6B6B",
  skeleton: "#ECE9E1",
  divider: "#F0EDE6",
  border: "#E4E0D6",
  open: "#2E7D32",
  closed: "#B3261E",
  tint: "rgba(46, 92, 69, 0.08)",
};

// Short Spanish day names in week order: L M X J V S D
const DAY_SHORT: Record<string, string> = {
  Monday: "L",
  Tuesday: "M",
  Wednesday: "X",
  Thursday: "J",
  Friday: "V",
  Saturday: "S",
  Sunday: "D",
};

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

const QuickAction = ({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) => {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.quickAction, pressed && styles.pressed]}
    >
      <MaterialCommunityIcons name={icon} size={20} color={theme.colors.primary} />
      <Text variant="labelLarge" style={{ color: theme.colors.primary }}>
        {label}
      </Text>
    </Pressable>
  );
};

const RouteFacts = ({ route }: { route: Route }) => {
  const duration = formatDuration(route.minutes);
  return (
    <View style={styles.facts}>
      {!!duration && (
        <View style={styles.fact}>
          <MaterialCommunityIcons name="clock-outline" size={14} color={COLORS.muted} />
          <Text variant="labelMedium" style={styles.mutedText}>
            {duration}
          </Text>
        </View>
      )}
      {!!route.hardness && (
        <View style={styles.fact}>
          <View style={[styles.dot, { backgroundColor: getDifficultyColor(route.hardness) }]} />
          <Text variant="labelMedium" style={styles.mutedText}>
            {getDifficultyTranslation(route.hardness)}
          </Text>
        </View>
      )}
    </View>
  );
};

const RouteImage = ({ uri, style }: { uri?: string; style: object }) => {
  const theme = useTheme();
  const [failed, setFailed] = useState(false);
  if (!uri || failed) {
    return (
      <View style={[style, styles.placeholder]}>
        <MaterialCommunityIcons name="hiking" size={32} color={theme.colors.primary} style={{ opacity: 0.5 }} />
      </View>
    );
  }
  return <Image source={{ uri }} style={style} resizeMode="cover" onError={() => setFailed(true)} />;
};

// Route card whose main action is booking it; tapping the card opens its detail
const RouteCard = ({
  route,
  bookLabel,
  onBook,
  onOpen,
}: {
  route: Route;
  bookLabel: string;
  // Left out when the account cannot book
  onBook?: () => void;
  onOpen: () => void;
}) => (
  <Pressable
    onPress={onOpen}
    accessibilityRole="button"
    accessibilityLabel={`Ver ruta ${route.name ?? ""}`}
    style={({ pressed }) => [styles.routeCard, pressed && styles.pressed]}
  >
    <RouteImage uri={route.mainImage?.publicUrl} style={styles.routeImage} />
    <View style={styles.routeBody}>
      <Text variant="titleMedium" style={styles.routeTitle} numberOfLines={1}>
        {route.name}
      </Text>
      <RouteFacts route={route} />
      {!!route.description && (
        <Text variant="bodyMedium" style={styles.mutedText} numberOfLines={2}>
          {route.description}
        </Text>
      )}
      <View style={styles.routeActions}>
        <Button mode="text" onPress={onOpen} style={styles.flex}>
          Ver detalles
        </Button>
        {onBook && (
          <Button
            mode="contained"
            icon="calendar-plus"
            onPress={onBook}
            style={[styles.flex, styles.roundButton]}
          >
            {bookLabel}
          </Button>
        )}
      </View>
    </View>
  </Pressable>
);

const RouteSkeleton = () => (
  <View style={styles.routeCard}>
    <View style={[styles.routeImage, { backgroundColor: COLORS.skeleton }]} />
    <View style={styles.routeBody}>
      <View style={[styles.skeletonLine, { width: "60%", height: 18 }]} />
      <View style={[styles.skeletonLine, { width: "40%" }]} />
      <View style={[styles.skeletonLine, { width: "90%" }]} />
    </View>
  </View>
);

// Compact opening hours: status with the next change, a L–D strip and an
// expandable list with the hours of each day
const ScheduleSummary = ({ organization }: { organization: Organization }) => {
  const theme = useTheme();
  const [expanded, setExpanded] = useState(false);
  const status = getScheduleStatus(organization);
  const upcoming = getUpcomingSchedule(organization);
  const today = getDayName();
  const statusColor = status.isOpen ? COLORS.open : COLORS.closed;

  return (
    <View style={styles.card}>
      <View style={styles.statusRow}>
        <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
        <Text variant="titleSmall" style={[styles.flex, { color: statusColor }]}>
          {status.label}
        </Text>
      </View>

      {/* The hours that matter now, without opening the full schedule */}
      {upcoming && (
        <View style={styles.upcoming}>
          <MaterialCommunityIcons name="clock-outline" size={20} color={theme.colors.primary} />
          <Text variant="titleMedium" style={styles.upcomingDay}>
            {upcoming.dayLabel}
          </Text>
          <Text variant="titleMedium" style={styles.upcomingHours}>
            {upcoming.open} – {upcoming.close}
          </Text>
        </View>
      )}

      <View style={styles.weekStrip}>
        {WEEK_DAYS.map((day) => {
          const open = !!getScheduleForDay(organization, day.value);
          const isToday = day.value === today;
          return (
            <View
              key={day.value}
              accessibilityLabel={`${day.label}: ${open ? "abierto" : "cerrado"}${isToday ? ", hoy" : ""}`}
              style={[
                styles.weekDay,
                open && { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
                isToday && styles.weekDayToday,
                isToday && { borderColor: open ? COLORS.text : theme.colors.primary },
              ]}
            >
              <Text variant="labelLarge" style={{ color: open ? "#FFFFFF" : COLORS.muted }}>
                {DAY_SHORT[day.value]}
              </Text>
            </View>
          );
        })}
      </View>

      <Pressable
        onPress={() => setExpanded(!expanded)}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        style={styles.expandRow}
      >
        <Text variant="labelLarge" style={{ color: theme.colors.primary }}>
          {expanded ? "Ocultar horario" : "Ver horario completo"}
        </Text>
        <MaterialCommunityIcons
          name={expanded ? "chevron-up" : "chevron-down"}
          size={20}
          color={theme.colors.primary}
        />
      </Pressable>

      {expanded &&
        WEEK_DAYS.map((day) => {
          const schedule = getScheduleForDay(organization, day.value);
          const isToday = day.value === today;
          return (
            <View key={day.value} style={[styles.scheduleRow, isToday && styles.scheduleToday]}>
              <Text
                variant="bodyMedium"
                style={[styles.valueText, isToday && { color: theme.colors.primary, fontWeight: "bold" }]}
              >
                {day.label}
                {isToday ? " · Hoy" : ""}
              </Text>
              <Text variant="bodyMedium" style={schedule ? styles.valueText : styles.mutedText}>
                {schedule ? `${schedule.open} – ${schedule.close}` : "Cerrado"}
              </Text>
            </View>
          );
        })}
    </View>
  );
};

const LoadingSkeleton = () => (
  <View style={styles.screen}>
    <View style={[styles.hero, { backgroundColor: COLORS.skeleton }]} />
    <View style={styles.sheet}>
      <View style={[styles.skeletonLine, { width: "60%", height: 24 }]} />
      <View style={[styles.skeletonLine, { width: "80%", marginTop: 12 }]} />
      <View style={{ marginTop: 24 }}>
        <RouteSkeleton />
      </View>
    </View>
  </View>
);

const OrganizationScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const sessionData = useSelector(sessionDataSelector);
  const canBook = useCanBook();
  const storedOrganization = useSelector(organizationSelector);
  const isLoadingOrganization = useSelector(loadingOrganizationSelector);
  const organizationRoutes = useSelector(organizationRoutesSelector);
  const isLoadingRoutes = useSelector(loadingOrganizationRoutesSelector);
  const [loadFailed, setLoadFailed] = useState(false);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [choosingRoute, setChoosingRoute] = useState(false);

  // Ignore an organization left in the store by a previous visit
  const organization =
    storedOrganization?.id === id ? storedOrganization : undefined;

  const getOrganizationData = React.useCallback(() => {
    setLoadFailed(false);
    dispatch(getOrganization(id))
      .unwrap()
      .then((result) => {
        // The API answers with an empty body when the organization does not exist
        if (!result) {
          setLoadFailed(true);
        }
      })
      .catch(() => setLoadFailed(true));
  }, [id, dispatch]);

  // Fetch when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      getOrganizationData();
    }, [getOrganizationData])
  );

  useLightStatusBar();

  useEffect(() => {
    if (organization?.id) {
      dispatch(getOrganizationRoutes(organization.id));
    }
  }, [organization?.id, dispatch]);

  const openRoute = (route: Route) =>
    router.push({ pathname: "/home/explorer/route/routeDetail", params: { id: route.id } });

  // Booking starts right here: the route from the list already has its organization
  const bookRoute = (route: Route) => {
    setChoosingRoute(false);
    if (!sessionData) {
      router.push("/login");
      return;
    }
    dispatch(selectRoute(route));
    router.push("/home/explorer/appointment/appointmentCreate");
  };

  const openPhone = () => {
    if (organization?.phone) {
      Linking.openURL(`tel:${organization.phone}`);
    }
  };

  const openMaps = () => {
    if (!organization?.address) return;
    const query = encodeURIComponent(organization.address);
    Linking.openURL(
      Platform.OS === "ios"
        ? `http://maps.apple.com/?q=${query}`
        : `geo:0,0?q=${query}`
    );
  };

  if (loadFailed && !isLoadingOrganization) {
    return (
      <View style={[styles.screen, styles.stateContainer]}>
        <FloatingBackButton />
        <MaterialCommunityIcons
          name="cloud-off-outline"
          size={56}
          color={theme.colors.primary}
          style={{ opacity: 0.5 }}
        />
        <Text variant="titleMedium" style={styles.stateTitle}>
          No pudimos cargar este lugar
        </Text>
        <Text variant="bodyMedium" style={[styles.mutedText, styles.centerText]}>
          Revisa tu conexión e inténtalo de nuevo.
        </Text>
        <Button
          mode="contained"
          onPress={getOrganizationData}
          style={styles.stateButton}
        >
          Reintentar
        </Button>
      </View>
    );
  }

  if (!organization) {
    return (
      <>
        <LoadingSkeleton />
        <FloatingBackButton />
      </>
    );
  }

  const routes = organizationRoutes ?? [];
  const status = getScheduleStatus(organization);
  const bookLabel = sessionData ? "Agendar" : "Ingresar";

  const handleMainAction = () => {
    if (!sessionData) {
      router.push("/login");
    } else if (routes.length === 1) {
      bookRoute(routes[0]);
    } else {
      setChoosingRoute(true);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
        <HeroImage uri={organization.image?.publicUrl} />

        <View style={[styles.sheet, styles.sheetContent]}>
          {/* Overview */}
          <Text variant="headlineSmall" style={styles.title}>
            {organization.name}
          </Text>
          <View style={styles.addressRow}>
            <MaterialCommunityIcons name="map-marker-outline" size={16} color={COLORS.muted} />
            <Text variant="bodyMedium" style={[styles.mutedText, styles.flex]} numberOfLines={1}>
              {organization.address}
            </Text>
          </View>
          {!!organization.description && (
            <Pressable
              onPress={() => setDescriptionExpanded(!descriptionExpanded)}
              accessibilityRole="button"
              accessibilityState={{ expanded: descriptionExpanded }}
            >
              <Text
                variant="bodyMedium"
                style={styles.description}
                numberOfLines={descriptionExpanded ? undefined : 2}
              >
                {organization.description}
              </Text>
              {organization.description.length > 90 && (
                <Text variant="labelLarge" style={[styles.moreText, { color: theme.colors.primary }]}>
                  {descriptionExpanded ? "Ver menos" : "Ver más"}
                </Text>
              )}
            </Pressable>
          )}

          {/* Opening hours */}
          <ScheduleSummary organization={organization} />

          {/* Routes to book */}
          <View style={styles.sectionHeader}>
            <Text variant="titleLarge" style={styles.sectionTitle}>
              Elige tu ruta
            </Text>
            {!isLoadingRoutes && (
              <Text variant="bodySmall" style={styles.mutedText}>
                {routes.length} {routes.length === 1 ? "ruta" : "rutas"}
              </Text>
            )}
          </View>
          {isLoadingRoutes ? (
            <RouteSkeleton />
          ) : routes.length > 0 ? (
            routes.map((route) => (
              <RouteCard
                key={route.id}
                route={route}
                bookLabel={bookLabel}
                onBook={canBook ? () => bookRoute(route) : undefined}
                onOpen={() => openRoute(route)}
              />
            ))
          ) : (
            <View style={[styles.card, styles.emptyRoutes]}>
              <MaterialCommunityIcons name="map-marker-path" size={32} color={COLORS.muted} />
              <Text variant="bodyMedium" style={[styles.mutedText, styles.centerText]}>
                Este lugar aún no tiene rutas disponibles.
              </Text>
            </View>
          )}

          {/* How to get there */}
          <Text variant="titleMedium" style={[styles.sectionTitle, styles.contactTitle]}>
            Cómo llegar
          </Text>
          <View style={styles.card}>
            <View style={styles.infoRow}>
              <MaterialCommunityIcons name="map-marker-outline" size={20} color={theme.colors.primary} />
              <Text variant="bodyMedium" style={styles.infoText}>
                {organization.address}
              </Text>
            </View>
            {!!organization.phone && (
              <View style={[styles.infoRow, styles.infoRowSpacing]}>
                <MaterialCommunityIcons name="phone-outline" size={20} color={theme.colors.primary} />
                <Text variant="bodyMedium" style={styles.infoText}>
                  {organization.phone}
                </Text>
              </View>
            )}
            <View style={styles.quickActions}>
              <QuickAction icon="directions" label="Cómo llegar" onPress={openMaps} />
              {!!organization.phone && (
                <QuickAction icon="phone" label="Llamar" onPress={openPhone} />
              )}
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Main action, always within reach */}
      <BottomActionBar>
        {!canBook ? (
          <Text variant="bodyMedium" style={[styles.mutedText, styles.centerText]}>
            Tu cuenta no puede agendar visitas: necesita el rol Turista.
          </Text>
        ) : (
          <>
            {sessionData && routes.length > 0 && !status.isOpen && (
              <Text variant="bodySmall" style={[styles.mutedText, styles.centerText]}>
                Puedes agendar para los días que abre
              </Text>
            )}
            {sessionData && !isLoadingRoutes && routes.length === 0 && (
              <Text variant="bodySmall" style={[styles.mutedText, styles.centerText]}>
                Aún no hay rutas para agendar en este lugar
              </Text>
            )}
            <Button
              mode="contained"
              icon={sessionData ? "calendar-plus" : "login"}
              onPress={handleMainAction}
              disabled={!!sessionData && (isLoadingRoutes || routes.length === 0)}
              style={styles.roundButton}
              contentStyle={styles.ctaContent}
            >
              {sessionData ? "Agendar visita" : "Inicia sesión para agendar"}
            </Button>
          </>
        )}
      </BottomActionBar>

      {/* Route picker when there is more than one route */}
      <BottomSheet visible={choosingRoute} onDismiss={() => setChoosingRoute(false)}>
        <View style={[styles.pickerContent, { paddingBottom: insets.bottom ? 8 : 16 }]}>
          <Text variant="titleLarge" style={styles.sectionTitle}>
            ¿Qué ruta quieres hacer?
          </Text>
          <Text variant="bodySmall" style={[styles.mutedText, styles.pickerSubtitle]}>
            Luego eliges el día, la hora y cuántas personas van.
          </Text>
          <ScrollView style={styles.pickerList}>
            {routes.map((route) => (
              <Pressable
                key={route.id}
                onPress={() => bookRoute(route)}
                accessibilityRole="button"
                accessibilityLabel={`Agendar ${route.name ?? ""}`}
                style={({ pressed }) => [styles.pickerRow, pressed && styles.pressed]}
              >
                <RouteImage uri={route.mainImage?.publicUrl} style={styles.pickerImage} />
                <View style={styles.flex}>
                  <Text variant="titleSmall" style={styles.routeTitle} numberOfLines={1}>
                    {route.name}
                  </Text>
                  <RouteFacts route={route} />
                </View>
                <MaterialCommunityIcons name="chevron-right" size={24} color={COLORS.muted} />
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </BottomSheet>

      <FloatingBackButton />
    </View>
  );
};

export default OrganizationScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.screen,
  },
  flex: {
    flex: 1,
  },
  pressed: {
    opacity: 0.85,
  },
  hero: {
    width: "100%",
    height: HERO_HEIGHT,
  },
  placeholder: {
    backgroundColor: COLORS.skeleton,
    alignItems: "center",
    justifyContent: "center",
  },
  sheet: {
    marginTop: -24,
    paddingHorizontal: 16,
    paddingTop: 24,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: COLORS.screen,
  },
  sheetContent: {
    paddingBottom: 32,
  },
  title: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  description: {
    color: COLORS.text,
    marginTop: 12,
    lineHeight: 22,
  },
  moreText: {
    marginTop: 4,
  },
  card: {
    marginTop: 16,
    padding: 16,
    borderRadius: 16,
    backgroundColor: COLORS.card,
    shadowColor: "#2E5C45",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 1,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  upcoming: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: COLORS.tint,
  },
  upcomingDay: {
    flex: 1,
    color: COLORS.text,
  },
  upcomingHours: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  weekStrip: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 16,
  },
  weekDay: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  weekDayToday: {
    borderWidth: 2,
  },
  expandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    marginTop: 12,
    minHeight: 32,
  },
  scheduleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  scheduleToday: {
    backgroundColor: COLORS.tint,
  },
  valueText: {
    color: COLORS.text,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginTop: 32,
    marginBottom: 4,
  },
  sectionTitle: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  contactTitle: {
    marginTop: 32,
  },
  routeCard: {
    marginTop: 12,
    borderRadius: 16,
    backgroundColor: COLORS.card,
    overflow: "hidden",
    shadowColor: "#2E5C45",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 2,
  },
  routeImage: {
    width: "100%",
    aspectRatio: 16 / 9,
  },
  routeBody: {
    padding: 16,
    gap: 8,
  },
  routeTitle: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  routeActions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  roundButton: {
    borderRadius: 12,
  },
  ctaContent: {
    height: 48,
  },
  facts: {
    flexDirection: "row",
    gap: 12,
  },
  fact: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  mutedText: {
    color: COLORS.muted,
  },
  centerText: {
    textAlign: "center",
  },
  emptyRoutes: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 24,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  infoRowSpacing: {
    marginTop: 12,
  },
  infoText: {
    flex: 1,
    color: COLORS.text,
  },
  quickActions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 16,
  },
  quickAction: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.tint,
  },
  pickerContent: {
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  pickerSubtitle: {
    marginTop: 4,
  },
  pickerList: {
    maxHeight: 360,
    marginTop: 12,
  },
  pickerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  pickerImage: {
    width: 64,
    height: 64,
    borderRadius: 12,
  },
  skeletonLine: {
    height: 14,
    borderRadius: 4,
    backgroundColor: COLORS.skeleton,
  },
  stateContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    gap: 8,
  },
  stateTitle: {
    fontWeight: "bold",
    color: COLORS.text,
    marginTop: 8,
  },
  stateButton: {
    marginTop: 16,
    borderRadius: 8,
  },
});
