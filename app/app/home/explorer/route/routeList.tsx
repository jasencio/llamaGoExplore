import FloatingBackButton from "@/components/FloatingBackButton";
import {
  loadingOrganizationRoutesSelector,
  loadingOrganizationSelector,
  organizationRoutesSelector,
  organizationSelector,
} from "@/selectors/explorerSelector";
import { getOrganization, getOrganizationRoutes } from "@/slices/explorerSlice";
import { AppDispatch } from "@/store";
import { Organization } from "@/types/Organization";
import { getDifficultyColor, getDifficultyTranslation, Route } from "@/types/Route";
import { formatDuration } from "@/utils/dateUtils";
import {
  getDayName,
  getDaySchedule,
  getScheduleForDay,
  isOpenAt,
  WEEK_DAYS,
} from "@/utils/scheduleUtils";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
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

const HERO_HEIGHT = 280;

const COLORS = {
  screen: "#F8F6F0",
  card: "#FFFFFF",
  text: "#1C1B1F",
  muted: "#6B6B6B",
  skeleton: "#ECE9E1",
  divider: "#F0EDE6",
  open: "#2E7D32",
  closed: "#B3261E",
};

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

const HeroImage = ({ uri }: { uri?: string }) => {
  const theme = useTheme();
  const [failed, setFailed] = useState(false);

  if (!uri || failed) {
    return (
      <View style={[styles.hero, styles.heroPlaceholder]}>
        <MaterialCommunityIcons
          name="image-filter-hdr"
          size={64}
          color={theme.colors.primary}
          style={{ opacity: 0.4 }}
        />
      </View>
    );
  }
  return (
    <Image
      source={{ uri }}
      style={styles.hero}
      resizeMode="cover"
      onError={() => setFailed(true)}
    />
  );
};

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

const RouteCard = ({ route }: { route: Route }) => {
  const router = useRouter();
  const theme = useTheme();
  const [imageFailed, setImageFailed] = useState(false);
  const imageUrl = route.mainImage?.publicUrl;
  const duration = formatDuration(route.minutes);

  return (
    <Pressable
      onPress={() =>
        router.push({
          pathname: "/home/explorer/route/routeDetail",
          params: { id: route.id },
        })
      }
      accessibilityRole="button"
      accessibilityLabel={`Ver ruta ${route.name ?? ""}`}
      style={({ pressed }) => [styles.routeCard, pressed && styles.pressed]}
    >
      {imageUrl && !imageFailed ? (
        <Image
          source={{ uri: imageUrl }}
          style={styles.routeImage}
          onError={() => setImageFailed(true)}
        />
      ) : (
        <View style={[styles.routeImage, styles.heroPlaceholder]}>
          <MaterialCommunityIcons
            name="hiking"
            size={28}
            color={theme.colors.primary}
            style={{ opacity: 0.5 }}
          />
        </View>
      )}
      <View style={styles.routeBody}>
        <Text variant="titleSmall" style={styles.routeTitle} numberOfLines={1}>
          {route.name}
        </Text>
        {!!route.description && (
          <Text variant="bodySmall" style={styles.mutedText} numberOfLines={2}>
            {route.description}
          </Text>
        )}
        <View style={styles.routeMeta}>
          {!!duration && (
            <View style={styles.metaItem}>
              <MaterialCommunityIcons
                name="clock-outline"
                size={14}
                color={COLORS.muted}
              />
              <Text variant="labelSmall" style={styles.mutedText}>
                {duration}
              </Text>
            </View>
          )}
          {!!route.hardness && (
            <View style={styles.metaItem}>
              <View
                style={[
                  styles.dot,
                  { backgroundColor: getDifficultyColor(route.hardness) },
                ]}
              />
              <Text variant="labelSmall" style={styles.mutedText}>
                {getDifficultyTranslation(route.hardness)}
              </Text>
            </View>
          )}
        </View>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={24} color={COLORS.muted} />
    </Pressable>
  );
};

const RouteSkeleton = () => (
  <View style={styles.routeCard}>
    <View style={[styles.routeImage, { backgroundColor: COLORS.skeleton }]} />
    <View style={styles.routeBody}>
      <View style={[styles.skeletonLine, { width: "70%" }]} />
      <View style={[styles.skeletonLine, { width: "90%" }]} />
    </View>
  </View>
);

const WeekSchedule = ({ organization }: { organization: Organization }) => {
  const theme = useTheme();
  const today = getDayName();

  return (
    <View style={styles.card}>
      {WEEK_DAYS.map((day, index) => {
        const schedule = getScheduleForDay(organization, day.value);
        const isToday = day.value === today;
        return (
          <View
            key={day.value}
            style={[
              styles.scheduleRow,
              index < WEEK_DAYS.length - 1 && styles.scheduleDivider,
              isToday && styles.scheduleToday,
            ]}
          >
            <View style={styles.metaItem}>
              <Text
                variant="bodyMedium"
                style={[styles.dayText, isToday && { color: theme.colors.primary }]}
              >
                {day.label}
              </Text>
              {isToday && (
                <Text variant="labelSmall" style={{ color: theme.colors.primary }}>
                  · Hoy
                </Text>
              )}
            </View>
            <Text
              variant="bodyMedium"
              style={schedule ? styles.timeText : styles.closedText}
            >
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
      <View style={[styles.skeletonLine, { width: "40%", marginTop: 12 }]} />
      <View style={[styles.skeletonLine, { width: "80%", marginTop: 12 }]} />
      <View style={{ marginTop: 32 }}>
        <RouteSkeleton />
        <RouteSkeleton />
      </View>
    </View>
  </View>
);

const OrganizationScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const storedOrganization = useSelector(organizationSelector);
  const isLoadingOrganization = useSelector(loadingOrganizationSelector);
  const organizationRoutes = useSelector(organizationRoutesSelector);
  const isLoadingRoutes = useSelector(loadingOrganizationRoutesSelector);
  const [loadFailed, setLoadFailed] = useState(false);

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

  // Light status bar text over the hero image, restored when leaving the screen
  useFocusEffect(
    React.useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle("dark");
    }, [])
  );

  useEffect(() => {
    if (organization?.id) {
      dispatch(getOrganizationRoutes(organization.id));
    }
  }, [organization?.id, dispatch]);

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

  const todaySchedule = getDaySchedule(organization);
  const isOpen = isOpenAt(todaySchedule);
  const routes = organizationRoutes ?? [];

  return (
    <View style={styles.screen}>
      <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
        <View>
          <HeroImage uri={organization.image?.publicUrl} />
          {/* Darkens the status bar area so its light text stays readable */}
          <View style={[styles.statusBarScrim, { height: insets.top + 8 }]} />
        </View>

        <View style={[styles.sheet, { paddingBottom: insets.bottom + 32 }]}>
          {/* Overview */}
          <Text variant="headlineSmall" style={styles.title}>
            {organization.name}
          </Text>
          <View style={[styles.metaItem, styles.statusRow]}>
            <View
              style={[
                styles.dot,
                { backgroundColor: isOpen ? COLORS.open : COLORS.closed },
              ]}
            />
            <Text
              variant="labelLarge"
              style={{ color: isOpen ? COLORS.open : COLORS.closed }}
            >
              {isOpen ? "Abierto ahora" : "Cerrado ahora"}
            </Text>
            <Text variant="bodySmall" style={styles.mutedText}>
              {todaySchedule
                ? `· Hoy ${todaySchedule.open} – ${todaySchedule.close}`
                : "· Hoy no abre"}
            </Text>
          </View>
          {!!organization.description && (
            <Text variant="bodyMedium" style={styles.description}>
              {organization.description}
            </Text>
          )}

          {/* Contact */}
          <View style={styles.card}>
            <View style={styles.infoRow}>
              <MaterialCommunityIcons
                name="map-marker-outline"
                size={20}
                color={theme.colors.primary}
              />
              <Text variant="bodyMedium" style={styles.infoText}>
                {organization.address}
              </Text>
            </View>
            {!!organization.phone && (
              <View style={[styles.infoRow, styles.infoRowSpacing]}>
                <MaterialCommunityIcons
                  name="phone-outline"
                  size={20}
                  color={theme.colors.primary}
                />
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

          {/* Routes */}
          <View style={styles.sectionHeader}>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              Rutas disponibles
            </Text>
            {!isLoadingRoutes && (
              <Text variant="bodySmall" style={styles.mutedText}>
                {routes.length} {routes.length === 1 ? "ruta" : "rutas"}
              </Text>
            )}
          </View>
          {isLoadingRoutes ? (
            <>
              <RouteSkeleton />
              <RouteSkeleton />
            </>
          ) : routes.length > 0 ? (
            routes.map((route) => <RouteCard key={route.id} route={route} />)
          ) : (
            <View style={[styles.card, styles.emptyRoutes]}>
              <MaterialCommunityIcons
                name="map-marker-path"
                size={32}
                color={COLORS.muted}
              />
              <Text variant="bodyMedium" style={[styles.mutedText, styles.centerText]}>
                Este lugar aún no tiene rutas disponibles.
              </Text>
            </View>
          )}

          {/* Opening hours */}
          <View style={styles.sectionHeader}>
            <Text variant="titleMedium" style={styles.sectionTitle}>
              Horario de atención
            </Text>
          </View>
          <WeekSchedule organization={organization} />
        </View>
      </ScrollView>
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
  hero: {
    width: "100%",
    height: HERO_HEIGHT,
  },
  heroPlaceholder: {
    backgroundColor: COLORS.skeleton,
    alignItems: "center",
    justifyContent: "center",
  },
  statusBarScrim: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(0, 0, 0, 0.25)",
  },
  sheet: {
    marginTop: -24,
    paddingHorizontal: 16,
    paddingTop: 24,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: COLORS.screen,
  },
  title: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  statusRow: {
    marginTop: 8,
  },
  description: {
    color: COLORS.muted,
    marginTop: 12,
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
    backgroundColor: "rgba(46, 92, 69, 0.08)",
  },
  pressed: {
    opacity: 0.7,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginTop: 32,
  },
  sectionTitle: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  routeCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 12,
    padding: 12,
    borderRadius: 16,
    backgroundColor: COLORS.card,
    shadowColor: "#2E5C45",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 1,
  },
  routeImage: {
    width: 72,
    height: 72,
    borderRadius: 12,
  },
  routeBody: {
    flex: 1,
    gap: 4,
  },
  routeTitle: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  routeMeta: {
    flexDirection: "row",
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
  scheduleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  scheduleDivider: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  scheduleToday: {
    borderRadius: 8,
    backgroundColor: "rgba(46, 92, 69, 0.06)",
  },
  dayText: {
    color: COLORS.text,
  },
  timeText: {
    color: COLORS.text,
  },
  closedText: {
    color: COLORS.muted,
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
