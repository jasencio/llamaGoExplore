import React, { useState } from "react";
import { Image, ScrollView, StyleSheet, View } from "react-native";
import { Button, Snackbar, Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch } from "@/store";
import { selectLoadingRouteActive, selectRoute } from "@/selectors/adminCompanyRouteSelector";
import { getRoute, setRouteActive } from "@/slices/adminCompanyRouteSlice";
import { getDifficultyTranslation } from "@/types/Route";
import { ActiveBadge, DIFFICULTIES } from "@/components/RouteBadges";
import { authFormStyles } from "@/components/AuthLayout";
import BottomActionBar from "@/components/BottomActionBar";
import ConfirmDialog from "@/components/ConfirmDialog";

const COLORS = {
  screen: "#F8F6F0",
  card: "#FFFFFF",
  text: "#1C1B1F",
  muted: "#6B6B6B",
  divider: "#F0EDE6",
  skeleton: "#ECE9E1",
};

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

const Fact = ({ icon, label, value, color }: { icon: IconName; label: string; value: string; color?: string }) => {
  const theme = useTheme();
  return (
    <View style={styles.fact}>
      <MaterialCommunityIcons name={icon} size={22} color={color ?? theme.colors.primary} />
      <Text variant="titleSmall" style={[styles.factValue, color && { color }]}>
        {value}
      </Text>
      <Text variant="bodySmall" style={styles.mutedText}>
        {label}
      </Text>
    </View>
  );
};

const RouteDetailScreen = () => {
  const router = useRouter();
  const theme = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const dispatch = useDispatch<AppDispatch>();
  const storedRoute = useSelector(selectRoute);
  const togglingActive = useSelector(selectLoadingRouteActive);
  const [imageFailed, setImageFailed] = useState(false);
  const [confirmingDeactivate, setConfirmingDeactivate] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // Ignore a route left in the store by a previous screen
  const route = storedRoute?.id === id ? storedRoute : undefined;

  // Fetch when the screen comes into focus (e.g. back from editing)
  useFocusEffect(
    React.useCallback(() => {
      dispatch(getRoute(id));
    }, [dispatch, id])
  );

  if (!route) {
    return (
      <View style={[styles.screen, styles.content]}>
        <View style={[styles.image, { backgroundColor: COLORS.skeleton }]} />
        <View style={[styles.skeletonLine, { width: "60%", height: 24 }]} />
        <View style={[styles.skeletonLine, { width: "90%" }]} />
        <View style={[styles.skeletonLine, { height: 88 }]} />
      </View>
    );
  }

  const { name, description, minutes, distance, hardness, isActive, mainImage } = route;
  const difficulty = DIFFICULTIES.find((item) => item.value === hardness);

  const changeActive = async (active: boolean) => {
    setConfirmingDeactivate(false);
    try {
      await dispatch(setRouteActive({ id, isActive: active })).unwrap();
      setMessage(active ? "La ruta está activa" : "La ruta se desactivó");
    } catch {
      setMessage("No pudimos cambiar el estado. Inténtalo de nuevo.");
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {mainImage?.publicUrl && !imageFailed ? (
          <Image
            source={{ uri: mainImage.publicUrl }}
            style={styles.image}
            resizeMode="cover"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <View style={[styles.image, styles.imagePlaceholder]}>
            <MaterialCommunityIcons name="image-filter-hdr" size={48} color={theme.colors.primary} style={{ opacity: 0.4 }} />
          </View>
        )}

        {/* Overview */}
        <View>
          <View style={styles.titleRow}>
            <Text variant="headlineSmall" style={[styles.title, styles.flex]}>
              {name}
            </Text>
            <ActiveBadge isActive={isActive} size="medium" />
          </View>
          <Text variant="bodySmall" style={styles.mutedText}>
            {isActive
              ? "Visible para los visitantes y abierta a agendamientos."
              : "Oculta para los visitantes; no recibe agendamientos."}
          </Text>
          {!!description && (
            <Text variant="bodyMedium" style={styles.description}>
              {description}
            </Text>
          )}
        </View>

        {/* Facts */}
        <View style={[styles.card, styles.facts]}>
          <Fact icon="clock-outline" label="Duración" value={minutes ? `${minutes} min` : "—"} />
          <View style={styles.factDivider} />
          <Fact icon="map-marker-distance" label="Distancia" value={distance ? `${distance} km` : "—"} />
          <View style={styles.factDivider} />
          <Fact
            icon={difficulty?.icon ?? "help"}
            label="Dificultad"
            value={difficulty ? getDifficultyTranslation(hardness) : "—"}
            color={difficulty?.color}
          />
        </View>
      </ScrollView>

      <BottomActionBar>
        <View style={styles.actions}>
          <Button
            mode="outlined"
            icon={isActive ? "eye-off-outline" : "eye-outline"}
            onPress={() => (isActive ? setConfirmingDeactivate(true) : changeActive(true))}
            loading={togglingActive}
            disabled={togglingActive}
            style={[authFormStyles.submitButton, styles.flex]}
            contentStyle={authFormStyles.submitButtonContent}
          >
            {isActive ? "Desactivar" : "Activar"}
          </Button>
          <Button
            mode="contained"
            icon="pencil"
            onPress={() => router.push({ pathname: "/home/admin_organization/routeEdit", params: { id } })}
            style={[authFormStyles.submitButton, styles.flex]}
            contentStyle={authFormStyles.submitButtonContent}
          >
            Editar
          </Button>
        </View>
      </BottomActionBar>

      <ConfirmDialog
        visible={confirmingDeactivate}
        icon="eye-off-outline"
        title="¿Desactivar ruta?"
        message={`${name} dejará de verse para los visitantes y no recibirá nuevos agendamientos. Los ya agendados se mantienen. Puedes activarla de nuevo cuando quieras.`}
        confirmLabel="Desactivar"
        destructive
        onConfirm={() => changeActive(false)}
        onCancel={() => setConfirmingDeactivate(false)}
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
  content: {
    padding: 16,
    paddingBottom: 32,
    gap: 16,
  },
  image: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderRadius: 16,
  },
  imagePlaceholder: {
    backgroundColor: COLORS.skeleton,
    alignItems: "center",
    justifyContent: "center",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 4,
  },
  title: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  description: {
    color: COLORS.text,
    marginTop: 12,
  },
  mutedText: {
    color: COLORS.muted,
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
  facts: {
    flexDirection: "row",
    alignItems: "center",
  },
  fact: {
    flex: 1,
    alignItems: "center",
    gap: 2,
  },
  factValue: {
    fontWeight: "bold",
    color: COLORS.text,
    marginTop: 4,
  },
  factDivider: {
    width: 1,
    alignSelf: "stretch",
    backgroundColor: COLORS.divider,
  },
  actions: {
    flexDirection: "row",
    gap: 12,
  },
  skeletonLine: {
    height: 14,
    borderRadius: 8,
    backgroundColor: COLORS.skeleton,
  },
});

export default RouteDetailScreen;
