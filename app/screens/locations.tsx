import { useFocusEffect, useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from "react-native";
import { Button, Searchbar, Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useDispatch, useSelector } from "react-redux";
import {
  errorSelector,
  loadingOrganizationsListSelector,
  organizationsListSelector,
} from "@/selectors/explorerSelector";
import { sessionDataSelector } from "@/selectors/sessionSelector";
import { Organization } from "@/types/Organization";
import { getOrganizations } from "@/slices/explorerSlice";
import { AppDispatch } from "@/store";
import { TAB_INDICES } from "@/constants/tabs";
import { getDaySchedule, isOpenAt } from "@/utils/scheduleUtils";

const COLORS = {
  screen: "#F8F6F0",
  card: "#FFFFFF",
  text: "#1C1B1F",
  muted: "#6B6B6B",
  skeleton: "#ECE9E1",
  open: "#2E7D32",
  closed: "#6B6B6B",
};

interface PlaceCardProps {
  organization: Organization;
}

const PlaceCard = ({ organization }: PlaceCardProps) => {
  const router = useRouter();
  const theme = useTheme();
  const [imageFailed, setImageFailed] = useState(false);
  const { name, description, address, image } = organization;
  const imageUrl = image?.publicUrl;
  const schedule = getDaySchedule(organization);
  const isOpen = isOpenAt(schedule);

  const handleViewDetail = () => {
    router.push({
      pathname: "/home/explorer/route/routeList",
      params: { id: organization.id },
    });
  };

  return (
    <Pressable
      onPress={handleViewDetail}
      accessibilityRole="button"
      accessibilityLabel={`Ver rutas de ${name}`}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.imageContainer}>
        {imageUrl && !imageFailed ? (
          <Image
            source={{ uri: imageUrl }}
            style={styles.image}
            resizeMode="cover"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <View style={[styles.image, styles.imagePlaceholder]}>
            <MaterialCommunityIcons
              name="image-filter-hdr"
              size={48}
              color={theme.colors.primary}
              style={{ opacity: 0.4 }}
            />
          </View>
        )}
        <View style={styles.statusBadge}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: isOpen ? COLORS.open : COLORS.closed },
            ]}
          />
          <Text variant="labelMedium" style={styles.statusText}>
            {isOpen ? "Abierto ahora" : "Cerrado ahora"}
          </Text>
        </View>
      </View>

      <View style={styles.cardBody}>
        <Text variant="titleMedium" style={styles.cardTitle} numberOfLines={1}>
          {name}
        </Text>
        <View style={styles.infoRow}>
          <MaterialCommunityIcons
            name="map-marker-outline"
            size={16}
            color={COLORS.muted}
          />
          <Text variant="bodySmall" style={styles.mutedText} numberOfLines={1}>
            {address}
          </Text>
        </View>
        {!!description && (
          <Text variant="bodyMedium" style={styles.description} numberOfLines={2}>
            {description}
          </Text>
        )}

        <View style={styles.cardFooter}>
          <View style={styles.infoRow}>
            <MaterialCommunityIcons
              name="clock-outline"
              size={16}
              color={COLORS.muted}
            />
            <Text variant="bodySmall" style={styles.mutedText}>
              {schedule
                ? `Hoy ${schedule.open} – ${schedule.close}`
                : "Hoy cerrado"}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text
              variant="labelLarge"
              style={{ color: theme.colors.primary }}
            >
              Ver rutas
            </Text>
            <MaterialCommunityIcons
              name="chevron-right"
              size={20}
              color={theme.colors.primary}
            />
          </View>
        </View>
      </View>
    </Pressable>
  );
};

const PlaceCardSkeleton = () => (
  <View style={styles.card}>
    <View style={[styles.image, { backgroundColor: COLORS.skeleton }]} />
    <View style={styles.cardBody}>
      <View style={[styles.skeletonLine, { width: "60%", height: 20 }]} />
      <View style={[styles.skeletonLine, { width: "80%" }]} />
      <View style={[styles.skeletonLine, { width: "40%" }]} />
    </View>
  </View>
);

interface StateMessageProps {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>["name"];
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

const StateMessage = ({
  icon,
  title,
  message,
  actionLabel,
  onAction,
}: StateMessageProps) => {
  const theme = useTheme();
  return (
    <View style={styles.stateContainer}>
      <MaterialCommunityIcons
        name={icon}
        size={56}
        color={theme.colors.primary}
        style={{ opacity: 0.5 }}
      />
      <Text variant="titleMedium" style={styles.stateTitle}>
        {title}
      </Text>
      <Text variant="bodyMedium" style={styles.stateMessage}>
        {message}
      </Text>
      {actionLabel && onAction && (
        <Button mode="contained" onPress={onAction} style={styles.stateButton}>
          {actionLabel}
        </Button>
      )}
    </View>
  );
};

const GuestBanner = () => {
  const router = useRouter();
  const theme = useTheme();
  return (
    <View style={styles.guestBanner}>
      <View style={[styles.guestIcon, { backgroundColor: theme.colors.primary }]}>
        <MaterialCommunityIcons name="calendar-check" size={24} color="#FFFFFF" />
      </View>
      <View style={styles.guestTextContainer}>
        <Text variant="titleSmall" style={styles.guestTitle}>
          Agenda tu próxima aventura
        </Text>
        <Text variant="bodySmall" style={styles.mutedText}>
          Inicia sesión para reservar visitas guiadas
        </Text>
      </View>
      <Button
        mode="contained"
        compact
        onPress={() => router.push("/login")}
        style={styles.guestButton}
      >
        Ingresar
      </Button>
    </View>
  );
};

const Locations = ({ currentTab }: { currentTab: number }) => {
  const organizations = useSelector(organizationsListSelector);
  const loading = useSelector(loadingOrganizationsListSelector);
  const error = useSelector(errorSelector);
  const sessionData = useSelector(sessionDataSelector);
  const dispatch = useDispatch<AppDispatch>();
  const [query, setQuery] = useState("");

  const fetchOrganizations = React.useCallback(() => {
    dispatch(getOrganizations());
  }, [dispatch]);

  // Fetch when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      if (currentTab === TAB_INDICES.LOCATIONS) {
        fetchOrganizations();
      }
    }, [fetchOrganizations, currentTab])
  );

  const filteredOrganizations = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) {
      return organizations ?? [];
    }
    return (organizations ?? []).filter(
      (organization) =>
        organization.name?.toLowerCase().includes(term) ||
        organization.address?.toLowerCase().includes(term)
    );
  }, [organizations, query]);

  const firstName = sessionData?.name?.split(" ")[0];
  const hasError = !loading && !organizations && !!error;
  // Skeletons only on the first load; later reloads keep the current list on screen
  const firstLoad = loading && !organizations;

  const header = (
    <View>
      <View style={styles.hero}>
        <Text variant="bodyMedium" style={styles.mutedText}>
          {firstName ? `Hola, ${firstName}` : "Hola, explorador"}
        </Text>
        <Text variant="headlineSmall" style={styles.title}>
          ¿Dónde deseas explorar hoy?
        </Text>
        <Searchbar
          placeholder="Buscar lugar o dirección"
          value={query}
          onChangeText={setQuery}
          style={styles.searchbar}
          inputStyle={styles.searchInput}
          elevation={0}
        />
      </View>

      {!sessionData && <GuestBanner />}

      {!hasError && (
        <View style={styles.sectionHeader}>
          <Text variant="titleMedium" style={styles.sectionTitle}>
            Lugares para visitar
          </Text>
          {!firstLoad && (
            <Text variant="bodySmall" style={styles.mutedText}>
              {filteredOrganizations.length}{" "}
              {filteredOrganizations.length === 1 ? "lugar" : "lugares"}
            </Text>
          )}
        </View>
      )}
    </View>
  );

  const renderEmpty = () => {
    if (firstLoad) {
      return (
        <>
          <PlaceCardSkeleton />
          <PlaceCardSkeleton />
        </>
      );
    }
    if (hasError) {
      return (
        <StateMessage
          icon="cloud-off-outline"
          title="No pudimos cargar los lugares"
          message="Revisa tu conexión e inténtalo de nuevo."
          actionLabel="Reintentar"
          onAction={fetchOrganizations}
        />
      );
    }
    if (query.trim()) {
      return (
        <StateMessage
          icon="map-search-outline"
          title="Sin resultados"
          message={`No encontramos lugares para "${query.trim()}".`}
          actionLabel="Limpiar búsqueda"
          onAction={() => setQuery("")}
        />
      );
    }
    return (
      <StateMessage
        icon="map-marker-off-outline"
        title="Aún no hay lugares disponibles"
        message="Vuelve pronto para descubrir nuevas rutas y senderos."
      />
    );
  };

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={filteredOrganizations}
      keyExtractor={(organization) => organization.id}
      renderItem={({ item }) => <PlaceCard organization={item} />}
      ListHeaderComponent={header}
      ListEmptyComponent={renderEmpty}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={false} onRefresh={fetchOrganizations} />
      }
    />
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.screen,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  hero: {
    paddingTop: 16,
    paddingBottom: 16,
    gap: 4,
  },
  title: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  searchbar: {
    marginTop: 12,
    borderRadius: 12,
    backgroundColor: COLORS.card,
  },
  searchInput: {
    minHeight: 0,
  },
  mutedText: {
    color: COLORS.muted,
    flexShrink: 1,
  },
  guestBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    marginBottom: 8,
    borderRadius: 16,
    backgroundColor: "rgba(46, 92, 69, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(46, 92, 69, 0.12)",
  },
  guestIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  guestTextContainer: {
    flex: 1,
    gap: 2,
  },
  guestTitle: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  guestButton: {
    borderRadius: 8,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginTop: 16,
    marginBottom: 12,
  },
  sectionTitle: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  card: {
    marginBottom: 16,
    borderRadius: 16,
    backgroundColor: COLORS.card,
    shadowColor: "#2E5C45",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 2,
  },
  cardPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  imageContainer: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    overflow: "hidden",
  },
  image: {
    height: 176,
    width: "100%",
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  imagePlaceholder: {
    backgroundColor: COLORS.skeleton,
    alignItems: "center",
    justifyContent: "center",
  },
  statusBadge: {
    position: "absolute",
    top: 12,
    left: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
    backgroundColor: "rgba(255, 255, 255, 0.92)",
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    color: COLORS.text,
  },
  cardBody: {
    padding: 16,
    gap: 8,
  },
  cardTitle: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    flexShrink: 1,
  },
  description: {
    color: COLORS.muted,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F0EDE6",
  },
  skeletonLine: {
    height: 14,
    borderRadius: 4,
    backgroundColor: COLORS.skeleton,
  },
  stateContainer: {
    alignItems: "center",
    paddingVertical: 48,
    paddingHorizontal: 24,
    gap: 8,
  },
  stateTitle: {
    fontWeight: "bold",
    color: COLORS.text,
    textAlign: "center",
    marginTop: 8,
  },
  stateMessage: {
    color: COLORS.muted,
    textAlign: "center",
  },
  stateButton: {
    marginTop: 16,
    borderRadius: 8,
  },
});

export default Locations;
