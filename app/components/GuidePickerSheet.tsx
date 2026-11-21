import React, { Dispatch, useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { ActivityIndicator, Button, Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch } from "@/store";
import { getGuides } from "@/slices/adminCompanyGuideSlice";
import { guidesListSelector, loadingGuidesSelector } from "@/selectors/adminCompanyGuideSelectors";
import { appointmentsSelector } from "@/selectors/adminCompanyAppoinmentsSelectors";
import { Appointment, AppointmentStatus } from "@/types/Appointment";
import { User } from "@/types/Users";
import { authFormStyles } from "@/components/AuthLayout";
import BottomSheet from "@/components/BottomSheet";
import UserAvatar from "@/components/UserAvatar";

const COLORS = {
  text: "#1C1B1F",
  muted: "#6B6B6B",
  border: "#E4E0D6",
  warning: "#B26A00",
};

// Whether the guide already leads another confirmed visit that overlaps this one
const isBusy = (guideId: string, appointment: Appointment, appointments: Appointment[] = []) => {
  const start = new Date(appointment.eventTimeInit).getTime();
  const end = new Date(appointment.eventTimeEnd).getTime();
  return appointments.some(
    (other) =>
      other.id !== appointment.id &&
      other.touristGuide?.id === guideId &&
      other.status === AppointmentStatus.CONFIRMED &&
      new Date(other.eventTimeInit).getTime() < end &&
      start < new Date(other.eventTimeEnd).getTime()
  );
};

interface GuidePickerSheetProps {
  visible: boolean;
  appointment: Appointment;
  saving: boolean;
  onDismiss: () => void;
  onSelect: Dispatch<User>;
}

// Lists the organization's guides to lead a visit; choosing one confirms it
const GuidePickerSheet = ({ visible, appointment, saving, onDismiss, onSelect }: GuidePickerSheetProps) => {
  const theme = useTheme();
  const dispatch = useDispatch<AppDispatch>();
  const guides = useSelector(guidesListSelector);
  const loadingGuides = useSelector(loadingGuidesSelector);
  const appointments = useSelector(appointmentsSelector);
  const currentGuideId = appointment.touristGuide?.id;
  const [selectedId, setSelectedId] = useState<string | undefined>(currentGuideId);
  const isPending = appointment.status === AppointmentStatus.PENDING;

  useEffect(() => {
    if (visible) {
      setSelectedId(currentGuideId);
      dispatch(getGuides());
    }
  }, [visible, currentGuideId, dispatch]);

  const sorted = useMemo(
    () => [...(guides ?? [])].sort((a, b) => (a.name ?? "").localeCompare(b.name ?? "", "es")),
    [guides]
  );
  const selected = sorted.find((guide) => guide.id === selectedId);
  const unchanged = !!currentGuideId && selectedId === currentGuideId;

  return (
    <BottomSheet visible={visible} onDismiss={onDismiss} dismissable={!saving}>
      <View style={styles.header}>
        <Text variant="titleLarge" style={styles.title}>
          {currentGuideId ? "Cambiar guía" : "Asignar guía"}
        </Text>
        <Text variant="bodySmall" style={styles.mutedText}>
          {isPending
            ? "Al asignar un guía, el agendamiento queda confirmado y el visitante lo verá."
            : "El visitante y el nuevo guía verán el cambio."}
        </Text>
      </View>

      <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
        {loadingGuides && !sorted.length ? (
          <ActivityIndicator style={styles.loading} />
        ) : !sorted.length ? (
          <View style={styles.empty}>
            <MaterialCommunityIcons name="account-tie-outline" size={40} color={theme.colors.primary} style={{ opacity: 0.5 }} />
            <Text variant="titleSmall" style={styles.title}>
              Tu organización aún no tiene guías
            </Text>
            <Text variant="bodySmall" style={[styles.mutedText, styles.center]}>
              Un administrador del sistema debe darle el rol de guía a un usuario de tu organización.
            </Text>
          </View>
        ) : (
          sorted.map((guide) => {
            const isSelected = guide.id === selectedId;
            const busy = isBusy(guide.id, appointment, appointments);
            return (
              <Pressable
                key={guide.id}
                onPress={() => setSelectedId(guide.id)}
                disabled={saving}
                accessibilityRole="radio"
                accessibilityState={{ checked: isSelected }}
                accessibilityLabel={`${guide.name}${busy ? ", tiene otra visita a esta hora" : ""}`}
                style={[
                  styles.option,
                  isSelected && { borderColor: theme.colors.primary, backgroundColor: "rgba(46, 92, 69, 0.06)" },
                ]}
              >
                <UserAvatar name={guide.name} url={guide.avatar?.publicUrl} size={44} />
                <View style={styles.flex}>
                  <Text variant="titleSmall" style={styles.title} numberOfLines={1}>
                    {guide.name}
                    {guide.id === currentGuideId ? "  · actual" : ""}
                  </Text>
                  {busy ? (
                    <View style={styles.busy}>
                      <MaterialCommunityIcons name="alert-outline" size={14} color={COLORS.warning} />
                      <Text variant="bodySmall" style={{ color: COLORS.warning }}>
                        Tiene otra visita a esta hora
                      </Text>
                    </View>
                  ) : (
                    <Text variant="bodySmall" style={styles.mutedText} numberOfLines={1}>
                      {guide.phone || guide.email}
                    </Text>
                  )}
                </View>
                <MaterialCommunityIcons
                  name={isSelected ? "radiobox-marked" : "radiobox-blank"}
                  size={24}
                  color={isSelected ? theme.colors.primary : COLORS.muted}
                />
              </Pressable>
            );
          })
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Button
          mode="contained"
          icon="check"
          onPress={() => selected && onSelect(selected)}
          loading={saving}
          disabled={saving || !selected || unchanged}
          style={authFormStyles.submitButton}
          contentStyle={authFormStyles.submitButtonContent}
        >
          {isPending ? "Asignar y confirmar" : "Cambiar guía"}
        </Button>
      </View>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
    gap: 4,
  },
  title: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  mutedText: {
    color: COLORS.muted,
  },
  center: {
    textAlign: "center",
  },
  list: {
    flexGrow: 0,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  loading: {
    paddingVertical: 32,
  },
  empty: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  busy: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
  },
});

export default GuidePickerSheet;
