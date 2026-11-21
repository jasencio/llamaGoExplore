import BottomActionBar from "@/components/BottomActionBar";
import FloatingBackButton from "@/components/FloatingBackButton";
import HeroImage, { heroStyles, useLightStatusBar } from "@/components/HeroImage";
import { loadingRouteSelector, routeSelector } from "@/selectors/explorerSelector";
import { sessionDataSelector } from "@/selectors/sessionSelector";
import { getRoute } from "@/slices/explorerSlice";
import { AppDispatch } from "@/store";
import { getDifficultyColor, getDifficultyTranslation } from "@/types/Route";
import { MAX_VISITORS } from "@/utils/bookingUtils";
import { formatDuration } from "@/utils/dateUtils";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import { Linking, Platform, ScrollView, StyleSheet, View } from "react-native";
import { Button, Text, useTheme } from "react-native-paper";
import { useDispatch, useSelector } from "react-redux";
import { useCanBook } from "@/hooks/useCanBook";

const COLORS = {
  screen: "#F8F6F0",
  card: "#FFFFFF",
  text: "#1C1B1F",
  muted: "#6B6B6B",
  skeleton: "#ECE9E1",
};

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

const StatTile = ({
  icon,
  iconColor,
  label,
  value,
}: {
  icon: IconName;
  iconColor: string;
  label: string;
  value: string;
}) => (
  <View style={styles.statTile}>
    <MaterialCommunityIcons name={icon} size={22} color={iconColor} />
    <Text variant="titleSmall" style={styles.statValue} numberOfLines={1}>
      {value}
    </Text>
    <Text variant="labelSmall" style={styles.mutedText}>
      {label}
    </Text>
  </View>
);

const BOOKING_STEPS: { icon: IconName; title: string; description: string }[] = [
  {
    icon: "calendar-clock",
    title: "Elige fecha y horario",
    description: "Selecciona el día, la hora y cuántas personas irán.",
  },
  {
    icon: "account-check-outline",
    title: "La organización confirma",
    description: "Revisa tu solicitud y te asigna un guía profesional.",
  },
  {
    icon: "hiking",
    title: "Disfruta la ruta",
    description: "Llega al punto de encuentro a la hora elegida.",
  },
];

const RouteDetail: React.FC = () => {
  const router = useRouter();
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const dispatch = useDispatch<AppDispatch>();
  const sessionData = useSelector(sessionDataSelector);
  const canBook = useCanBook();
  const storedRoute = useSelector(routeSelector);
  const loadingRoute = useSelector(loadingRouteSelector);
  const [loadFailed, setLoadFailed] = useState(false);

  // Ignore a route left in the store by a previous visit
  const route = storedRoute?.id === id ? storedRoute : undefined;

  const getRouteData = React.useCallback(() => {
    setLoadFailed(false);
    dispatch(getRoute(id))
      .unwrap()
      .then((result) => {
        // The API answers with an empty body when the route does not exist
        if (!result) {
          setLoadFailed(true);
        }
      })
      .catch(() => setLoadFailed(true));
  }, [id, dispatch]);

  // Fetch when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      getRouteData();
    }, [getRouteData])
  );

  useLightStatusBar();

  const openMaps = () => {
    const address = route?.organization?.address;
    if (!address) return;
    const query = encodeURIComponent(address);
    Linking.openURL(
      Platform.OS === "ios"
        ? `http://maps.apple.com/?q=${query}`
        : `geo:0,0?q=${query}`
    );
  };

  if (loadFailed && !loadingRoute) {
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
          No pudimos cargar esta ruta
        </Text>
        <Text variant="bodyMedium" style={[styles.mutedText, styles.centerText]}>
          Revisa tu conexión e inténtalo de nuevo.
        </Text>
        <Button mode="contained" onPress={getRouteData} style={styles.stateButton}>
          Reintentar
        </Button>
      </View>
    );
  }

  if (!route) {
    return (
      <View style={styles.screen}>
        <View style={[styles.heroSkeleton, { backgroundColor: COLORS.skeleton }]} />
        <View style={heroStyles.sheet}>
          <View style={[styles.skeletonLine, { width: "70%", height: 24 }]} />
          <View style={[styles.skeletonLine, { width: "40%", marginTop: 12 }]} />
          <View style={styles.statsRow}>
            {[0, 1, 2].map((key) => (
              <View key={key} style={[styles.statTile, { height: 88 }]} />
            ))}
          </View>
        </View>
        <FloatingBackButton />
      </View>
    );
  }

  const duration = formatDuration(route.minutes);

  return (
    <View style={styles.screen}>
      <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
        <HeroImage uri={route.mainImage?.publicUrl} placeholderIcon="hiking" />

        <View style={[heroStyles.sheet, styles.sheetContent]}>
          {/* Overview */}
          <Text variant="headlineSmall" style={styles.title}>
            {route.name}
          </Text>
          <View style={styles.organizationRow}>
            <MaterialCommunityIcons
              name="domain"
              size={16}
              color={theme.colors.primary}
            />
            <Text variant="bodyMedium" style={{ color: theme.colors.primary }}>
              {route.organization?.name}
            </Text>
          </View>

          <View style={styles.statsRow}>
            <StatTile
              icon="clock-outline"
              iconColor={theme.colors.primary}
              label="Duración"
              value={duration || "—"}
            />
            <StatTile
              icon="signal-cellular-2"
              iconColor={getDifficultyColor(route.hardness)}
              label="Dificultad"
              value={getDifficultyTranslation(route.hardness) || "—"}
            />
            <StatTile
              icon="account-group-outline"
              iconColor={theme.colors.primary}
              label="Grupo"
              value={`Hasta ${MAX_VISITORS}`}
            />
          </View>

          {/* Description */}
          {!!route.description && (
            <>
              <Text variant="titleMedium" style={styles.sectionTitle}>
                Sobre la ruta
              </Text>
              <Text variant="bodyMedium" style={styles.bodyText}>
                {route.description}
              </Text>
            </>
          )}

          {/* Meeting point */}
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Punto de encuentro
          </Text>
          <View style={styles.card}>
            <View style={styles.infoRow}>
              <MaterialCommunityIcons
                name="map-marker-outline"
                size={20}
                color={theme.colors.primary}
              />
              <View style={styles.flex}>
                <Text variant="titleSmall" style={styles.cardTitle}>
                  {route.organization?.name}
                </Text>
                <Text variant="bodyMedium" style={styles.mutedText}>
                  {route.organization?.address}
                </Text>
              </View>
            </View>
            <Button
              mode="text"
              icon="directions"
              onPress={openMaps}
              style={styles.directionsButton}
            >
              Cómo llegar
            </Button>
          </View>

          {/* How booking works */}
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Cómo funciona
          </Text>
          <View style={styles.card}>
            {BOOKING_STEPS.map((step, index) => (
              <View
                key={step.title}
                style={[styles.step, index > 0 && styles.stepSpacing]}
              >
                <View style={styles.stepIcon}>
                  <MaterialCommunityIcons
                    name={step.icon}
                    size={20}
                    color={theme.colors.primary}
                  />
                </View>
                <View style={styles.flex}>
                  <Text variant="titleSmall" style={styles.cardTitle}>
                    {step.title}
                  </Text>
                  <Text variant="bodySmall" style={styles.mutedText}>
                    {step.description}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      <BottomActionBar>
        {!canBook ? (
          <Text variant="bodyMedium" style={[styles.mutedText, styles.centerText]}>
            Tu cuenta no puede agendar visitas: necesita el rol Turista.
          </Text>
        ) : sessionData ? (
          <Button
            mode="contained"
            icon="calendar-plus"
            onPress={() =>
              router.push("/home/explorer/appointment/appointmentCreate")
            }
            style={styles.ctaButton}
            contentStyle={styles.ctaButtonContent}
          >
            Agendar visita
          </Button>
        ) : (
          <>
            <Text variant="bodySmall" style={[styles.mutedText, styles.centerText]}>
              Inicia sesión o crea una cuenta para reservar
            </Text>
            <Button
              mode="contained"
              icon="login"
              onPress={() => router.push("/login")}
              style={styles.ctaButton}
              contentStyle={styles.ctaButtonContent}
            >
              Inicia sesión para agendar
            </Button>
          </>
        )}
      </BottomActionBar>

      <FloatingBackButton />
    </View>
  );
};

export default RouteDetail;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.screen,
  },
  flex: {
    flex: 1,
  },
  heroSkeleton: {
    width: "100%",
    height: 280,
  },
  sheetContent: {
    paddingBottom: 32,
  },
  title: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  organizationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  statsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 16,
  },
  statTile: {
    flex: 1,
    alignItems: "center",
    gap: 4,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 16,
    backgroundColor: COLORS.card,
  },
  statValue: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  sectionTitle: {
    fontWeight: "bold",
    color: COLORS.text,
    marginTop: 24,
    marginBottom: 8,
  },
  bodyText: {
    color: COLORS.text,
    lineHeight: 22,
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
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  directionsButton: {
    alignSelf: "flex-start",
    marginTop: 8,
    marginLeft: 20,
  },
  step: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  stepSpacing: {
    marginTop: 16,
  },
  stepIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(46, 92, 69, 0.08)",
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
  centerText: {
    textAlign: "center",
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
