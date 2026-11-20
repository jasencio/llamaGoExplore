import React, { Dispatch, useState } from "react";
import { Image, ScrollView, StyleSheet, View } from "react-native";
import { Button, Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Organization } from "@/types/Organization";
import { getDayName, getScheduleForDay, WEEK_DAYS } from "@/utils/scheduleUtils";
import { formatDate } from "@/utils/dateUtils";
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
  active: "#2E7D32",
  inactive: "#6B6B6B",
};

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

export interface OrganizationDetailCardProps {
  organization?: Organization;
  onEdit?: () => void;
  // Shows an activate / deactivate action when provided
  onToggleActive?: Dispatch<boolean>;
  togglingActive?: boolean;
}

const InfoRow = ({ icon, label, value }: { icon: IconName; label: string; value?: string }) => {
  const theme = useTheme();
  return (
    <View style={styles.infoRow}>
      <MaterialCommunityIcons name={icon} size={20} color={theme.colors.primary} />
      <View style={styles.flex}>
        <Text variant="bodySmall" style={styles.mutedText}>
          {label}
        </Text>
        <Text variant="bodyLarge" style={styles.valueText}>
          {value || "—"}
        </Text>
      </View>
    </View>
  );
};

// Organization overview: photo, status, contact, opening hours and record dates
const OrganizationDetailCard: React.FC<OrganizationDetailCardProps> = ({
  organization,
  onEdit,
  onToggleActive,
  togglingActive = false,
}) => {
  const theme = useTheme();
  const [imageFailed, setImageFailed] = useState(false);
  const [confirmingDeactivate, setConfirmingDeactivate] = useState(false);

  if (!organization) {
    return (
      <View style={[styles.screen, styles.content]}>
        <View style={[styles.image, { backgroundColor: COLORS.skeleton }]} />
        <View style={[styles.skeletonLine, { width: "60%", height: 24 }]} />
        <View style={[styles.skeletonLine, { width: "90%" }]} />
      </View>
    );
  }

  const { name, description, phone, address, isActive, createdAt, updatedAt, image } = organization;
  const statusColor = isActive ? COLORS.active : COLORS.inactive;
  const today = getDayName();
  const hasActions = !!onEdit || !!onToggleActive;

  const toggleActive = () => {
    if (isActive) {
      setConfirmingDeactivate(true);
    } else {
      onToggleActive?.(true);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {image?.publicUrl && !imageFailed ? (
          <Image
            source={{ uri: image.publicUrl }}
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
            <View style={[styles.statusPill, { backgroundColor: `${statusColor}1A` }]}>
              <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
              <Text variant="labelMedium" style={{ color: statusColor }}>
                {isActive ? "Activa" : "Inactiva"}
              </Text>
            </View>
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

        {/* Contact */}
        <View style={styles.card}>
          <InfoRow icon="map-marker-outline" label="Dirección" value={address} />
          <View style={styles.divider} />
          <InfoRow icon="phone-outline" label="Teléfono" value={phone} />
        </View>

        {/* Opening hours */}
        <View style={styles.card}>
          <Text variant="titleMedium" style={styles.cardTitle}>
            Horario de atención
          </Text>
          {WEEK_DAYS.map((day) => {
            const schedule = getScheduleForDay(organization, day.value);
            const isToday = day.value === today;
            return (
              <View key={day.value} style={[styles.scheduleRow, isToday && styles.scheduleToday]}>
                <Text
                  variant="bodyMedium"
                  style={[styles.valueText, isToday && { color: theme.colors.primary, fontWeight: "bold" }]}
                >
                  {day.label}
                </Text>
                <Text variant="bodyMedium" style={schedule ? styles.valueText : styles.mutedText}>
                  {schedule ? `${schedule.open} – ${schedule.close}` : "Cerrado"}
                </Text>
              </View>
            );
          })}
        </View>

        {/* Record */}
        <View style={styles.card}>
          <InfoRow icon="calendar-plus" label="Creada" value={formatDate(createdAt)} />
          <View style={styles.divider} />
          <InfoRow icon="calendar-edit" label="Última actualización" value={formatDate(updatedAt)} />
        </View>
      </ScrollView>

      {hasActions && (
        <BottomActionBar>
          <View style={styles.actions}>
            {onToggleActive && (
              <Button
                mode="outlined"
                icon={isActive ? "eye-off-outline" : "eye-outline"}
                onPress={toggleActive}
                loading={togglingActive}
                disabled={togglingActive}
                style={[authFormStyles.submitButton, styles.flex]}
                contentStyle={authFormStyles.submitButtonContent}
              >
                {isActive ? "Desactivar" : "Activar"}
              </Button>
            )}
            {onEdit && (
              <Button
                mode="contained"
                icon="pencil"
                onPress={onEdit}
                style={[authFormStyles.submitButton, styles.flex]}
                contentStyle={authFormStyles.submitButtonContent}
              >
                Editar
              </Button>
            )}
          </View>
        </BottomActionBar>
      )}

      <ConfirmDialog
        visible={confirmingDeactivate}
        icon="eye-off-outline"
        title="¿Desactivar organización?"
        message={`${name} dejará de verse para los visitantes y no recibirá nuevos agendamientos. Puedes activarla de nuevo cuando quieras.`}
        confirmLabel="Desactivar"
        destructive
        onConfirm={() => {
          setConfirmingDeactivate(false);
          onToggleActive?.(false);
        }}
        onCancel={() => setConfirmingDeactivate(false)}
      />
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
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  description: {
    color: COLORS.text,
    marginTop: 12,
    lineHeight: 22,
  },
  card: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: COLORS.card,
  },
  cardTitle: {
    fontWeight: "bold",
    color: COLORS.text,
    marginBottom: 8,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.divider,
    marginVertical: 12,
  },
  mutedText: {
    color: COLORS.muted,
  },
  valueText: {
    color: COLORS.text,
  },
  scheduleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  scheduleToday: {
    backgroundColor: "rgba(46, 92, 69, 0.06)",
  },
  actions: {
    flexDirection: "row",
    gap: 12,
  },
  skeletonLine: {
    height: 14,
    borderRadius: 4,
    backgroundColor: COLORS.skeleton,
  },
});

export default OrganizationDetailCard;
