import React, { Dispatch, useEffect, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Button, HelperText, Switch, Text, TextInput, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import * as ImagePicker from "expo-image-picker";
import { Organization } from "@/types/Organization";
import { normalizeDays, WEEK_DAYS } from "@/utils/scheduleUtils";
import { authFormStyles } from "@/components/AuthLayout";
import BottomActionBar from "@/components/BottomActionBar";
import ScheduleEditor, { ScheduleTimeField, ScheduleValue } from "@/components/ScheduleEditor";

const COLORS = {
  screen: "#F8F6F0",
  card: "#FFFFFF",
  text: "#1C1B1F",
  muted: "#6B6B6B",
  border: "#E4E0D6",
  skeleton: "#ECE9E1",
};

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

// Groups of days that share opening hours in the API, used to validate the ranges
const SCHEDULE_GROUPS = [
  { label: "Lunes a viernes", days: WEEKDAYS, open: "timeOpenWeek", close: "timeCloseWeek" },
  { label: "Sábado", days: ["Saturday"], open: "timeOpenSaturday", close: "timeCloseSaturday" },
  { label: "Domingo", days: ["Sunday"], open: "timeOpenSunday", close: "timeCloseSunday" },
] as const;

const createSchema = (requireImage: boolean) =>
  z
    .object({
      name: z.string().trim().min(1, "Ingresa el nombre de la organización"),
      description: z.string().trim().min(1, "Describe brevemente la organización"),
      phone: z.string().regex(/^[0-9+\s-]{7,20}$/, "Ingresa un teléfono válido"),
      address: z.string().trim().min(1, "Ingresa la dirección"),
      isActive: z.boolean(),
      image: z.any().optional(),
      hasImage: z.boolean(),
      timeOpenWeek: z.string(),
      timeCloseWeek: z.string(),
      timeOpenSaturday: z.string(),
      timeCloseSaturday: z.string(),
      timeOpenSunday: z.string(),
      timeCloseSunday: z.string(),
      daysWeekEnabled: z.array(z.string()).min(1, "Elige al menos un día de atención"),
    })
    .superRefine((data, ctx) => {
      if (requireImage && !data.hasImage) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Agrega una foto de la organización", path: ["hasImage"] });
      }
      for (const group of SCHEDULE_GROUPS) {
        const enabled = group.days.some((day) => data.daysWeekEnabled.includes(day));
        // "HH:mm" strings compare in time order
        if (enabled && data[group.close] <= data[group.open]) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "La hora de cierre debe ser posterior a la de apertura",
            path: [group.close],
          });
        }
      }
    });

type OrganizationFormValues = z.infer<ReturnType<typeof createSchema>>;
// What the form submits; hasImage only drives the "photo required" validation
export type OrganizationFormData = Omit<OrganizationFormValues, "hasImage">;

interface OrganizationFormProps {
  organization?: Organization;
  isLoading: boolean;
  isLoadingUpdate: boolean;
  onSubmit: Dispatch<OrganizationFormData>;
  // Kept for existing screens; going back is done with the header
  onCancel?: () => void;
  showActiveToggle?: boolean;
  submitLabel?: string;
  // New organizations need a photo, the API rejects them otherwise
  requireImage?: boolean;
}

const Section = ({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) => (
  <View style={styles.section}>
    <Text variant="titleMedium" style={styles.sectionTitle}>
      {title}
    </Text>
    {!!subtitle && (
      <Text variant="bodySmall" style={[styles.mutedText, styles.sectionSubtitle]}>
        {subtitle}
      </Text>
    )}
    {children}
  </View>
);

const OrganizationForm = ({
  organization,
  isLoading,
  isLoadingUpdate,
  onSubmit,
  showActiveToggle = true,
  submitLabel = "Guardar cambios",
  requireImage = false,
}: OrganizationFormProps) => {
  const theme = useTheme();
  const [imageUri, setImageUri] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitted },
  } = useForm<OrganizationFormValues>({
    resolver: zodResolver(createSchema(requireImage)),
    defaultValues: {
      name: "",
      description: "",
      phone: "",
      address: "",
      isActive: true,
      hasImage: false,
      timeOpenWeek: "09:00",
      timeCloseWeek: "18:00",
      timeOpenSaturday: "09:00",
      timeCloseSaturday: "14:00",
      timeOpenSunday: "09:00",
      timeCloseSunday: "14:00",
      daysWeekEnabled: WEEK_DAYS.map((day) => day.value),
    },
  });

  // Load the organization being edited
  useEffect(() => {
    if (!organization || isLoading) return;
    reset({
      name: organization.name ?? "",
      description: organization.description ?? "",
      phone: organization.phone ?? "",
      address: organization.address ?? "",
      isActive: organization.isActive ?? true,
      hasImage: !!organization.image?.publicUrl,
      timeOpenWeek: organization.timeOpenWeek ?? "09:00",
      timeCloseWeek: organization.timeCloseWeek ?? "18:00",
      timeOpenSaturday: organization.timeOpenSaturday ?? "09:00",
      timeCloseSaturday: organization.timeCloseSaturday ?? "14:00",
      timeOpenSunday: organization.timeOpenSunday ?? "09:00",
      timeCloseSunday: organization.timeCloseSunday ?? "14:00",
      daysWeekEnabled: normalizeDays(organization.daysWeekEnabled),
    });
    setImageUri(organization.image?.publicUrl ?? null);
  }, [organization, isLoading, reset]);

  const isActive = watch("isActive");
  const schedule: ScheduleValue = {
    daysWeekEnabled: watch("daysWeekEnabled"),
    timeOpenWeek: watch("timeOpenWeek"),
    timeCloseWeek: watch("timeCloseWeek"),
    timeOpenSaturday: watch("timeOpenSaturday"),
    timeCloseSaturday: watch("timeCloseSaturday"),
    timeOpenSunday: watch("timeOpenSunday"),
    timeCloseSunday: watch("timeCloseSunday"),
  };

  const changeSchedule = (changes: Partial<ScheduleValue>) => {
    Object.entries(changes).forEach(([field, value]) =>
      setValue(field as ScheduleTimeField | "daysWeekEnabled", value, { shouldValidate: isSubmitted })
    );
  };

  const scheduleError =
    errors.daysWeekEnabled?.message ??
    SCHEDULE_GROUPS.map((group) => errors[group.close]?.message).find(Boolean);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.7,
    });
    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
      setValue("image", result.assets[0]);
      setValue("hasImage", true, { shouldValidate: isSubmitted });
    }
  };

  const submit = (values: OrganizationFormValues) => {
    const data: Partial<OrganizationFormValues> = { ...values };
    delete data.hasImage;
    onSubmit(data as OrganizationFormData);
  };

  if (isLoading) {
    return null;
  }

  const hasErrors = Object.keys(errors).length > 0;

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Photo */}
        <Section title="Foto" subtitle="Es la imagen que verán los visitantes en el inicio.">
          <Pressable
            onPress={pickImage}
            accessibilityRole="button"
            accessibilityLabel={imageUri ? "Cambiar foto" : "Agregar foto"}
            style={[
              styles.imagePicker,
              errors.hasImage && { borderColor: theme.colors.error, borderStyle: "solid" },
            ]}
          >
            {imageUri ? (
              <>
                <Image source={{ uri: imageUri }} style={styles.image} resizeMode="cover" />
                <View style={styles.changePhoto}>
                  <MaterialCommunityIcons name="camera-outline" size={16} color="#FFFFFF" />
                  <Text variant="labelMedium" style={styles.changePhotoText}>
                    Cambiar foto
                  </Text>
                </View>
              </>
            ) : (
              <View style={styles.imageEmpty}>
                <MaterialCommunityIcons name="image-plus" size={40} color={theme.colors.primary} />
                <Text variant="titleSmall" style={{ color: theme.colors.primary }}>
                  Agregar foto
                </Text>
                <Text variant="bodySmall" style={styles.mutedText}>
                  Formato horizontal 16:9
                </Text>
              </View>
            )}
          </Pressable>
          <HelperText type="error" visible={!!errors.hasImage}>
            {errors.hasImage?.message}
          </HelperText>
        </Section>

        {/* General information */}
        <Section title="Información">
          {(
            [
              { name: "name", label: "Nombre", icon: "domain", props: { autoCapitalize: "words" } },
              {
                name: "description",
                label: "Descripción",
                icon: "text-box-outline",
                props: { multiline: true, numberOfLines: 4, style: [authFormStyles.input, styles.multiline] },
              },
              { name: "address", label: "Dirección", icon: "map-marker-outline", props: { autoComplete: "street-address" } },
              { name: "phone", label: "Teléfono", icon: "phone-outline", props: { keyboardType: "phone-pad", autoComplete: "tel" } },
            ] as const
          ).map((field) => (
            <View key={field.name}>
              <Controller
                control={control}
                name={field.name}
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    mode="outlined"
                    label={field.label}
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={!!errors[field.name]}
                    left={<TextInput.Icon icon={field.icon} />}
                    outlineStyle={authFormStyles.inputOutline}
                    style={authFormStyles.input}
                    {...field.props}
                  />
                )}
              />
              <HelperText type="error" visible={!!errors[field.name]}>
                {errors[field.name]?.message}
              </HelperText>
            </View>
          ))}
        </Section>

        {/* Opening hours */}
        <Section
          title="Horario de atención"
          subtitle="Activa los días que abres y toca el horario para cambiarlo."
        >
          <ScheduleEditor value={schedule} onChange={changeSchedule} error={scheduleError} />
        </Section>

        {/* Visibility */}
        {showActiveToggle && (
          <Section title="Visibilidad">
            <View style={styles.switchRow}>
              <View style={styles.flex}>
                <Text variant="titleSmall" style={styles.groupTitle}>
                  {isActive ? "Activa" : "Inactiva"}
                </Text>
                <Text variant="bodySmall" style={styles.mutedText}>
                  {isActive
                    ? "Los visitantes la ven y pueden agendar en sus rutas."
                    : "Oculta para los visitantes; no recibe agendamientos."}
                </Text>
              </View>
              <Controller
                control={control}
                name="isActive"
                render={({ field: { onChange, value } }) => (
                  <Switch value={value} onValueChange={onChange} color={theme.colors.primary} />
                )}
              />
            </View>
          </Section>
        )}
      </ScrollView>

      <BottomActionBar>
        {hasErrors && (
          <View style={styles.errorSummary}>
            <MaterialCommunityIcons name="alert-circle-outline" size={18} color={theme.colors.error} />
            <Text variant="bodySmall" style={{ color: theme.colors.error }}>
              Revisa los campos marcados
            </Text>
          </View>
        )}
        <Button
          mode="contained"
          onPress={() => handleSubmit(submit)()}
          loading={isLoadingUpdate}
          disabled={isLoadingUpdate}
          style={authFormStyles.submitButton}
          contentStyle={authFormStyles.submitButtonContent}
        >
          {submitLabel}
        </Button>
      </BottomActionBar>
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
  section: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: COLORS.card,
  },
  sectionTitle: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  sectionSubtitle: {
    marginTop: 2,
  },
  mutedText: {
    color: COLORS.muted,
  },
  imagePicker: {
    marginTop: 12,
    aspectRatio: 16 / 9,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: COLORS.border,
    backgroundColor: COLORS.screen,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  imageEmpty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  changePhoto: {
    position: "absolute",
    right: 8,
    bottom: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
  },
  changePhotoText: {
    color: "#FFFFFF",
  },
  multiline: {
    minHeight: 96,
  },
  groupTitle: {
    fontWeight: "600",
    color: COLORS.text,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 8,
  },
  errorSummary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
});

export default OrganizationForm;
