import React, { Dispatch, useEffect, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Button, HelperText, Switch, Text, TextInput, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import * as ImagePicker from "expo-image-picker";
import { Hardness, Route } from "@/types/Route";
import { authFormStyles } from "@/components/AuthLayout";
import BottomActionBar from "@/components/BottomActionBar";
import { DIFFICULTIES } from "@/components/RouteBadges";

const COLORS = {
  screen: "#F8F6F0",
  card: "#FFFFFF",
  text: "#1C1B1F",
  muted: "#6B6B6B",
  border: "#E4E0D6",
};

const createSchema = (requireImage: boolean) =>
  z
    .object({
      name: z.string().trim().min(1, "Ingresa el nombre de la ruta"),
      description: z.string().trim().min(1, "Describe la ruta para los visitantes"),
      minutes: z.string().regex(/^[1-9]\d*$/, "Ingresa los minutos (número entero)"),
      distance: z.string().regex(/^\d+([.,]\d+)?$/, "Ingresa los kilómetros (ej. 3.5)"),
      hardness: z.nativeEnum(Hardness, { errorMap: () => ({ message: "Elige la dificultad" }) }),
      isActive: z.boolean(),
      imageBase64: z.string().nullable(),
      hasImage: z.boolean(),
    })
    .superRefine((data, ctx) => {
      if (requireImage && !data.hasImage) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Agrega una foto de la ruta", path: ["hasImage"] });
      }
    });

// Older routes stored the unit with the number ("12 km"); the form only edits the number
const toNumberText = (value?: string) => value?.match(/\d+(?:[.,]\d+)?/)?.[0].replace(",", ".") ?? "";

type RouteFormValues = z.infer<ReturnType<typeof createSchema>>;
// What the form submits; imageBase64 is null when the photo did not change
export type RouteFormData = Omit<RouteFormValues, "hasImage">;

interface RouteFormProps {
  route?: Route;
  saving: boolean;
  onSubmit: Dispatch<RouteFormData>;
  submitLabel?: string;
  // New routes need a photo, the API rejects them otherwise
  requireImage?: boolean;
}

const Section = ({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) => (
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

const RouteForm = ({
  route,
  saving,
  onSubmit,
  submitLabel = "Guardar cambios",
  requireImage = false,
}: RouteFormProps) => {
  const theme = useTheme();
  const [imageUri, setImageUri] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitted },
  } = useForm<RouteFormValues>({
    resolver: zodResolver(createSchema(requireImage)),
    defaultValues: {
      name: "",
      description: "",
      minutes: "",
      distance: "",
      hardness: undefined,
      isActive: true,
      imageBase64: null,
      hasImage: false,
    },
  });

  // Load the route being edited
  useEffect(() => {
    if (!route) return;
    reset({
      name: route.name ?? "",
      description: route.description ?? "",
      minutes: toNumberText(route.minutes),
      distance: toNumberText(route.distance),
      hardness: route.hardness,
      isActive: route.isActive ?? true,
      imageBase64: null,
      hasImage: !!route.mainImage?.publicUrl,
    });
    setImageUri(route.mainImage?.publicUrl ?? null);
  }, [route, reset]);

  const isActive = watch("isActive");

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.7,
      base64: true,
    });
    const asset = result.canceled ? undefined : result.assets[0];
    if (asset?.base64) {
      setImageUri(asset.uri);
      setValue("imageBase64", asset.base64);
      setValue("hasImage", true, { shouldValidate: isSubmitted });
    }
  };

  const submit = (values: RouteFormValues) => {
    const data: Partial<RouteFormValues> = { ...values, distance: values.distance.replace(",", ".") };
    delete data.hasImage;
    onSubmit(data as RouteFormData);
  };

  const hasErrors = Object.keys(errors).length > 0;

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Photo */}
        <Section title="Foto" subtitle="La primera impresión de la ruta para los visitantes.">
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
          <Controller
            control={control}
            name="name"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                mode="outlined"
                label="Nombre"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={!!errors.name}
                left={<TextInput.Icon icon="map-marker-path" />}
                outlineStyle={authFormStyles.inputOutline}
                style={authFormStyles.input}
              />
            )}
          />
          <HelperText type="error" visible={!!errors.name}>
            {errors.name?.message}
          </HelperText>
          <Controller
            control={control}
            name="description"
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                mode="outlined"
                label="Descripción"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                multiline
                numberOfLines={4}
                error={!!errors.description}
                left={<TextInput.Icon icon="text-box-outline" />}
                outlineStyle={authFormStyles.inputOutline}
                style={[authFormStyles.input, styles.multiline]}
              />
            )}
          />
          <HelperText type="error" visible={!!errors.description}>
            {errors.description?.message}
          </HelperText>
        </Section>

        {/* Route data */}
        <Section title="Recorrido">
          <View style={styles.row}>
            {(
              [
                { name: "minutes", label: "Duración", icon: "clock-outline", suffix: "min", keyboardType: "number-pad" },
                { name: "distance", label: "Distancia", icon: "map-marker-distance", suffix: "km", keyboardType: "decimal-pad" },
              ] as const
            ).map((field) => (
              <View key={field.name} style={styles.flex}>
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
                      keyboardType={field.keyboardType}
                      error={!!errors[field.name]}
                      left={<TextInput.Icon icon={field.icon} />}
                      right={<TextInput.Affix text={field.suffix} />}
                      outlineStyle={authFormStyles.inputOutline}
                      style={authFormStyles.input}
                    />
                  )}
                />
                <HelperText type="error" visible={!!errors[field.name]}>
                  {errors[field.name]?.message}
                </HelperText>
              </View>
            ))}
          </View>

          <Text variant="titleSmall" style={styles.groupTitle}>
            Dificultad
          </Text>
          <Controller
            control={control}
            name="hardness"
            render={({ field: { onChange, value } }) => (
              <View style={styles.difficulties} accessibilityRole="radiogroup">
                {DIFFICULTIES.map((difficulty) => {
                  const selected = value === difficulty.value;
                  return (
                    <Pressable
                      key={difficulty.value}
                      onPress={() => onChange(difficulty.value)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                      accessibilityLabel={`Dificultad ${difficulty.label}`}
                      style={[
                        styles.difficulty,
                        selected && { borderColor: difficulty.color, backgroundColor: `${difficulty.color}14` },
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={difficulty.icon}
                        size={20}
                        color={selected ? difficulty.color : COLORS.muted}
                      />
                      <Text
                        variant="labelLarge"
                        style={{ color: selected ? difficulty.color : COLORS.text }}
                      >
                        {difficulty.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          />
          <HelperText type="error" visible={!!errors.hardness}>
            {errors.hardness?.message}
          </HelperText>
        </Section>

        {/* Visibility */}
        <Section title="Visibilidad">
          <View style={styles.switchRow}>
            <View style={styles.flex}>
              <Text variant="titleSmall" style={styles.groupTitle}>
                {isActive ? "Activa" : "Inactiva"}
              </Text>
              <Text variant="bodySmall" style={styles.mutedText}>
                {isActive
                  ? "Los visitantes la ven y pueden agendar visitas."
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
          loading={saving}
          disabled={saving}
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
    marginBottom: 8,
  },
  sectionSubtitle: {
    marginTop: -6,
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
  row: {
    flexDirection: "row",
    gap: 12,
  },
  groupTitle: {
    fontWeight: "600",
    color: COLORS.text,
  },
  difficulties: {
    flexDirection: "row",
    gap: 8,
    marginTop: 8,
  },
  difficulty: {
    flex: 1,
    alignItems: "center",
    gap: 4,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  errorSummary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
});

export default RouteForm;
