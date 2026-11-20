import React, { useMemo, useRef, useState } from "react";
import {
  ActionSheetIOS,
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import {
  Button,
  Dialog,
  HelperText,
  IconButton,
  List,
  Portal,
  Snackbar,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useFocusEffect } from "expo-router";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch } from "../store";
import { sessionDataSelector } from "@/selectors/sessionSelector";
import {
  fetchDeleteAvatar,
  fetchProfile,
  fetchUpdateAvatar,
  fetchUpdateProfile,
} from "@/slices/profileSlice";
import { fetchLogin, fetchLogout } from "@/slices/loginSlice";
import {
  profileDataSelector,
  loadingProfileSelector,
  loadingUpdateSelector,
  loadingAvatarSelector,
} from "@/selectors/profileSelector";
import { appointmentsSelector } from "@/selectors/explorerSelector";
import { RoleType } from "@/types/Session";
import { TAB_INDICES } from "@/constants/tabs";
import { isUpcomingVisit } from "@/utils/bookingUtils";
import { AppointmentStatus } from "@/types/Appointment";
import { authFormStyles } from "@/components/AuthLayout";
import BottomSheet from "@/components/BottomSheet";

const COLORS = {
  screen: "#F8F6F0",
  card: "#FFFFFF",
  text: "#1C1B1F",
  muted: "#6B6B6B",
  divider: "#F0EDE6",
};

const ROLE_LABELS: Record<RoleType, string> = {
  [RoleType.TOURIST]: "Turista",
  [RoleType.TOURIST_GUIDE]: "Guía",
  [RoleType.ADMIN_COMPANY]: "Admin. de organización",
  [RoleType.ADMIN_SYSTEM]: "Administrador",
};

type EditableField = "name" | "email" | "phone";
type EditTarget = EditableField | "password";

// Each personal data field is edited on its own, with its own validation
const FIELDS: Record<
  EditableField,
  {
    label: string;
    title: string;
    hint: string;
    icon: React.ComponentProps<typeof MaterialCommunityIcons>["name"];
    schema: z.ZodType<string>;
    successMessage: string;
    inputProps: Partial<React.ComponentProps<typeof TextInput>>;
  }
> = {
  name: {
    label: "Nombre completo",
    title: "Editar nombre",
    hint: "Es el nombre que verá la organización en tus visitas.",
    icon: "account-outline",
    schema: z.string().trim().min(1, "El nombre es requerido."),
    successMessage: "Tu nombre se actualizó",
    inputProps: { autoCapitalize: "words", autoComplete: "name", textContentType: "name" },
  },
  email: {
    label: "Correo",
    title: "Editar correo",
    hint: "Usarás este correo para iniciar sesión.",
    icon: "email-outline",
    schema: z.string().trim().email("El correo electrónico no es válido."),
    successMessage: "Tu correo se actualizó",
    inputProps: {
      keyboardType: "email-address",
      autoCapitalize: "none",
      autoCorrect: false,
      autoComplete: "email",
      textContentType: "emailAddress",
    },
  },
  phone: {
    label: "Teléfono",
    title: "Editar teléfono",
    hint: "La organización puede usarlo para coordinar tu visita.",
    icon: "phone-outline",
    schema: z.string().regex(/^[0-9]{9,15}$/, "Ingresa un teléfono de 9 a 15 dígitos."),
    successMessage: "Tu teléfono se actualizó",
    inputProps: {
      keyboardType: "phone-pad",
      autoComplete: "tel",
      textContentType: "telephoneNumber",
      maxLength: 15,
    },
  },
};

const passwordSchema = z
  .object({
    password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres."),
    passwordConfirmation: z.string().min(1, "Confirma tu contraseña."),
  })
  .refine((data) => data.password === data.passwordConfirmation, {
    message: "Las contraseñas no coinciden.",
    path: ["passwordConfirmation"],
  });

type FieldForm = { value: string };
type PasswordForm = z.infer<typeof passwordSchema>;
type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

interface ProfileProps {
  currentTab: number;
  // Opens the "Mis visitas" tab
  onOpenVisits?: () => void;
}

const getInitials = (name?: string) =>
  (name ?? "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

const SectionCard = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <>
    <Text variant="labelLarge" style={styles.sectionLabel}>
      {title}
    </Text>
    <View style={styles.card}>{children}</View>
  </>
);

const InfoRow = ({
  icon,
  label,
  value,
  onPress,
  last = false,
}: {
  icon: IconName;
  label: string;
  value: string;
  onPress: () => void;
  last?: boolean;
}) => {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}. Editar`}
      android_ripple={{ color: "rgba(46, 92, 69, 0.08)" }}
      style={({ pressed }) => [
        styles.infoRow,
        !last && styles.rowDivider,
        pressed && Platform.OS === "ios" && styles.pressed,
      ]}
    >
      <MaterialCommunityIcons name={icon} size={22} color={theme.colors.primary} />
      <View style={styles.flex}>
        <Text variant="bodySmall" style={styles.mutedText}>
          {label}
        </Text>
        <Text variant="bodyLarge" style={styles.valueText} numberOfLines={1}>
          {value || "—"}
        </Text>
      </View>
      <MaterialCommunityIcons name="chevron-right" size={22} color={COLORS.muted} />
    </Pressable>
  );
};

export default function Profile({ currentTab, onOpenVisits }: ProfileProps) {
  const theme = useTheme();
  const dispatch = useDispatch<AppDispatch>();
  const sessionData = useSelector(sessionDataSelector);
  const profileData = useSelector(profileDataSelector);
  const appointments = useSelector(appointmentsSelector);
  const isLoadingProfile = useSelector(loadingProfileSelector);
  const isSaving = useSelector(loadingUpdateSelector);
  const isSavingAvatar = useSelector(loadingAvatarSelector);
  // The target is kept while the sheet slides down, so its content does not vanish
  const [editTarget, setEditTarget] = useState<EditTarget>("name");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [showPhotoOptions, setShowPhotoOptions] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const fetchProfileData = React.useCallback(() => {
    if (sessionData) {
      dispatch(fetchProfile());
    }
  }, [sessionData, dispatch]);

  // Fetch when the screen comes into focus on the profile tab
  useFocusEffect(
    React.useCallback(() => {
      if (currentTab === TAB_INDICES.PROFILE) {
        fetchProfileData();
      }
    }, [currentTab, fetchProfileData])
  );

  // Validates the single field being edited
  const fieldSchema = useRef<z.ZodType<string>>(FIELDS.name.schema);
  const fieldForm = useForm<FieldForm>({
    resolver: (values, context, options) =>
      zodResolver(z.object({ value: fieldSchema.current }))(values, context, options),
    defaultValues: { value: "" },
  });
  const passwordForm = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { password: "", passwordConfirmation: "" },
  });

  const visitStats = useMemo(() => {
    const all = appointments ?? [];
    return {
      upcoming: all.filter(isUpcomingVisit).length,
      done: all.filter(
        (appointment) =>
          !isUpcomingVisit(appointment) &&
          appointment.status !== AppointmentStatus.CANCELLED &&
          appointment.status !== AppointmentStatus.PENDING
      ).length,
    };
  }, [appointments]);

  const name = profileData?.name ?? sessionData?.name ?? "";
  const email = profileData?.email ?? sessionData?.email ?? "";
  const roles = profileData?.roles ?? sessionData?.roles ?? [];
  const avatarUrl = profileData?.avatar?.publicUrl;

  const openEdit = (target: EditTarget) => {
    if (target === "password") {
      passwordForm.reset({ password: "", passwordConfirmation: "" });
      setShowPassword(false);
    } else {
      fieldSchema.current = FIELDS[target].schema;
      fieldForm.reset({ value: profileData?.[target] ?? "" });
    }
    setEditTarget(target);
    setSheetOpen(true);
  };

  const closeSheet = () => {
    if (!isSaving) setSheetOpen(false);
  };

  const saveProfile = async (
    request: Partial<Record<EditableField, string>> & { password?: string },
    successMessage: string
  ): Promise<boolean> => {
    try {
      await dispatch(fetchUpdateProfile(request)).unwrap();
      setSheetOpen(false);
      setMessage(successMessage);
      return true;
    } catch {
      setMessage("No pudimos guardar los cambios. Inténtalo de nuevo.");
      return false;
    }
  };

  const onSubmitField = ({ value }: FieldForm) => {
    if (editTarget === "password") return;
    const newValue = value.trim();
    // Nothing to save when the value did not change
    if (newValue === (profileData?.[editTarget] ?? "")) {
      setSheetOpen(false);
      return;
    }
    saveProfile({ [editTarget]: newValue }, FIELDS[editTarget].successMessage);
  };

  // Changing the password ends every session, this one included, so sign in again
  // with the new password to keep the user signed in on this device
  const onSubmitPassword = async (data: PasswordForm) => {
    const saved = await saveProfile({ password: data.password }, "Tu contraseña se actualizó");
    if (saved && profileData?.email) {
      dispatch(fetchLogin({ email: profileData.email, password: data.password }));
    }
  };

  // Photo -----------------------------------------------------------------

  const uploadPhoto = async (result: ImagePicker.ImagePickerResult) => {
    const base64 = !result.canceled ? result.assets[0]?.base64 : undefined;
    if (!base64) return;
    try {
      await dispatch(fetchUpdateAvatar(base64)).unwrap();
      setMessage("Tu foto de perfil se actualizó");
    } catch {
      setMessage("No pudimos guardar tu foto. Inténtalo de nuevo.");
    }
  };

  const askForSettings = (what: string) => {
    Alert.alert(
      "Permiso necesario",
      `Permite el acceso a ${what} en los ajustes para cambiar tu foto de perfil.`,
      [
        { text: "Ahora no", style: "cancel" },
        { text: "Abrir ajustes", onPress: () => Linking.openSettings() },
      ]
    );
  };

  // Square crop and moderate quality keep the upload small
  const pickerOptions: ImagePicker.ImagePickerOptions = {
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.5,
    base64: true,
  };

  const takePhoto = async () => {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) {
      askForSettings("la cámara");
      return;
    }
    uploadPhoto(await ImagePicker.launchCameraAsync(pickerOptions));
  };

  const choosePhoto = async () => {
    const { granted } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!granted) {
      askForSettings("tus fotos");
      return;
    }
    uploadPhoto(await ImagePicker.launchImageLibraryAsync(pickerOptions));
  };

  const removePhoto = async () => {
    try {
      await dispatch(fetchDeleteAvatar()).unwrap();
      setMessage("Se eliminó tu foto de perfil");
    } catch {
      setMessage("No pudimos eliminar tu foto. Inténtalo de nuevo.");
    }
  };

  // Native action sheet on iOS, a dialog with the same options on Android
  const openPhotoOptions = () => {
    if (isSavingAvatar) return;
    if (Platform.OS === "ios") {
      const options = ["Tomar foto", "Elegir de la galería"];
      if (avatarUrl) options.push("Eliminar foto");
      options.push("Cancelar");
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: "Foto de perfil",
          options,
          cancelButtonIndex: options.length - 1,
          destructiveButtonIndex: avatarUrl ? 2 : undefined,
        },
        (buttonIndex) => {
          if (buttonIndex === 0) takePhoto();
          else if (buttonIndex === 1) choosePhoto();
          else if (avatarUrl && buttonIndex === 2) removePhoto();
        }
      );
    } else {
      setShowPhotoOptions(true);
    }
  };

  const runPhotoOption = (action: () => void) => {
    setShowPhotoOptions(false);
    action();
  };

  // -----------------------------------------------------------------------

  const fieldError = fieldForm.formState.errors.value;
  const passwordErrors = passwordForm.formState.errors;

  return (
    <>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={false} onRefresh={fetchProfileData} />
        }
      >
        {/* Identity */}
        <View style={styles.identity}>
          <Pressable
            onPress={openPhotoOptions}
            accessibilityRole="button"
            accessibilityLabel={avatarUrl ? "Cambiar foto de perfil" : "Agregar foto de perfil"}
            style={styles.avatarWrapper}
          >
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, { backgroundColor: theme.colors.primary }]}>
                <Text variant="headlineMedium" style={styles.initials}>
                  {getInitials(name) || "?"}
                </Text>
              </View>
            )}
            {isSavingAvatar && (
              <View style={[styles.avatar, styles.avatarLoading]}>
                <ActivityIndicator color="#FFFFFF" />
              </View>
            )}
            <View style={[styles.cameraBadge, { backgroundColor: theme.colors.secondary }]}>
              <MaterialCommunityIcons name="camera" size={16} color="#FFFFFF" />
            </View>
          </Pressable>

          <Text variant="headlineSmall" style={styles.name} numberOfLines={1}>
            {name}
          </Text>
          <Text variant="bodyMedium" style={styles.mutedText} numberOfLines={1}>
            {email}
          </Text>
          <View style={styles.roles}>
            {roles.map((role) => (
              <View key={role} style={styles.roleChip}>
                <Text variant="labelMedium" style={{ color: theme.colors.primary }}>
                  {ROLE_LABELS[role] ?? role}
                </Text>
              </View>
            ))}
          </View>
          {!avatarUrl && (
            <Button mode="text" compact icon="camera-plus-outline" onPress={openPhotoOptions}>
              Agregar foto de perfil
            </Button>
          )}
        </View>

        {/* Visits */}
        <Pressable
          onPress={onOpenVisits}
          disabled={!onOpenVisits}
          accessibilityRole="button"
          accessibilityLabel={`${visitStats.upcoming} visitas próximas, ${visitStats.done} realizadas. Ver mis visitas`}
          style={({ pressed }) => [styles.card, styles.stats, pressed && styles.pressed]}
        >
          <View style={styles.stat}>
            <Text variant="headlineSmall" style={[styles.statValue, { color: theme.colors.primary }]}>
              {visitStats.upcoming}
            </Text>
            <Text variant="bodySmall" style={styles.mutedText}>
              Próximas
            </Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text variant="headlineSmall" style={[styles.statValue, { color: theme.colors.primary }]}>
              {visitStats.done}
            </Text>
            <Text variant="bodySmall" style={styles.mutedText}>
              Realizadas
            </Text>
          </View>
          <View style={styles.statDivider} />
          <View style={[styles.stat, styles.statLink]}>
            <Text variant="labelLarge" style={{ color: theme.colors.primary }}>
              Mis visitas
            </Text>
            <MaterialCommunityIcons name="chevron-right" size={20} color={theme.colors.primary} />
          </View>
        </Pressable>

        {/* Personal data */}
        <SectionCard title="INFORMACIÓN PERSONAL">
          {isLoadingProfile && !profileData ? (
            <ActivityIndicator style={styles.loading} color={theme.colors.primary} />
          ) : (
            <>
              <InfoRow icon="account-outline" label="Nombre" value={profileData?.name ?? ""} onPress={() => openEdit("name")} />
              <InfoRow icon="email-outline" label="Correo" value={profileData?.email ?? ""} onPress={() => openEdit("email")} />
              <InfoRow icon="phone-outline" label="Teléfono" value={profileData?.phone ?? ""} onPress={() => openEdit("phone")} last />
            </>
          )}
        </SectionCard>

        {/* Security */}
        <SectionCard title="SEGURIDAD">
          <List.Item
            title="Cambiar contraseña"
            left={(props) => <List.Icon {...props} icon="lock-reset" color={theme.colors.primary} />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={() => openEdit("password")}
          />
        </SectionCard>

        {/* Session */}
        <SectionCard title="SESIÓN">
          <List.Item
            title="Cerrar sesión"
            titleStyle={{ color: theme.colors.error }}
            left={(props) => <List.Icon {...props} icon="logout" color={theme.colors.error} />}
            onPress={() => setConfirmLogout(true)}
          />
        </SectionCard>
      </ScrollView>

      {/* Edit one personal data field, or the password */}
      <BottomSheet visible={sheetOpen} onDismiss={closeSheet} dismissable={!isSaving}>
        <View style={styles.sheetHeader}>
          <View style={styles.flex}>
            <Text variant="titleLarge" style={styles.sheetTitle}>
              {editTarget === "password" ? "Cambiar contraseña" : FIELDS[editTarget].title}
            </Text>
            <Text variant="bodySmall" style={styles.mutedText}>
              {editTarget === "password"
                ? "Usa al menos 6 caracteres."
                : FIELDS[editTarget].hint}
            </Text>
          </View>
          <IconButton
            icon="close"
            onPress={closeSheet}
            disabled={isSaving}
            accessibilityLabel="Cerrar"
            style={styles.sheetClose}
          />
        </View>

        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.sheetBody}>
          {editTarget !== "password" ? (
            <>
              <Controller
                control={fieldForm.control}
                name="value"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    mode="outlined"
                    label={FIELDS[editTarget].label}
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    error={!!fieldError}
                    left={<TextInput.Icon icon={FIELDS[editTarget].icon} />}
                    outlineStyle={authFormStyles.inputOutline}
                    style={authFormStyles.input}
                    autoFocus
                    returnKeyType="done"
                    onSubmitEditing={() => fieldForm.handleSubmit(onSubmitField)()}
                    {...FIELDS[editTarget].inputProps}
                  />
                )}
              />
              <HelperText type="error" visible={!!fieldError}>
                {fieldError?.message}
              </HelperText>

              <Button
                mode="contained"
                onPress={() => fieldForm.handleSubmit(onSubmitField)()}
                loading={isSaving}
                disabled={isSaving}
                style={authFormStyles.submitButton}
                contentStyle={authFormStyles.submitButtonContent}
              >
                Guardar
              </Button>
            </>
          ) : (
            <>
              <Controller
                control={passwordForm.control}
                name="password"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    mode="outlined"
                    label="Nueva contraseña"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    secureTextEntry={!showPassword}
                    error={!!passwordErrors.password}
                    left={<TextInput.Icon icon="lock-outline" />}
                    right={
                      <TextInput.Icon
                        icon={showPassword ? "eye-off" : "eye"}
                        onPress={() => setShowPassword(!showPassword)}
                        forceTextInputFocus={false}
                        accessibilityLabel={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                      />
                    }
                    outlineStyle={authFormStyles.inputOutline}
                    style={authFormStyles.input}
                    autoCapitalize="none"
                    autoComplete="new-password"
                    textContentType="newPassword"
                  />
                )}
              />
              <HelperText type="error" visible={!!passwordErrors.password}>
                {passwordErrors.password?.message}
              </HelperText>

              <Controller
                control={passwordForm.control}
                name="passwordConfirmation"
                render={({ field: { onChange, onBlur, value } }) => (
                  <TextInput
                    mode="outlined"
                    label="Confirmar contraseña"
                    value={value}
                    onChangeText={onChange}
                    onBlur={onBlur}
                    secureTextEntry={!showPassword}
                    error={!!passwordErrors.passwordConfirmation}
                    left={<TextInput.Icon icon="lock-check-outline" />}
                    outlineStyle={authFormStyles.inputOutline}
                    style={authFormStyles.input}
                    autoCapitalize="none"
                    autoComplete="new-password"
                    textContentType="newPassword"
                  />
                )}
              />
              <HelperText type="error" visible={!!passwordErrors.passwordConfirmation}>
                {passwordErrors.passwordConfirmation?.message}
              </HelperText>

              <Button
                mode="contained"
                onPress={() => passwordForm.handleSubmit(onSubmitPassword)()}
                loading={isSaving}
                disabled={isSaving}
                style={authFormStyles.submitButton}
                contentStyle={authFormStyles.submitButtonContent}
              >
                Actualizar contraseña
              </Button>
            </>
          )}
        </ScrollView>
      </BottomSheet>

      <Portal>
        {/* Photo options (Android) */}
        <Dialog visible={showPhotoOptions} onDismiss={() => setShowPhotoOptions(false)}>
          <Dialog.Title>Foto de perfil</Dialog.Title>
          <Dialog.Content style={styles.dialogList}>
            <List.Item
              title="Tomar foto"
              left={(props) => <List.Icon {...props} icon="camera-outline" />}
              onPress={() => runPhotoOption(takePhoto)}
            />
            <List.Item
              title="Elegir de la galería"
              left={(props) => <List.Icon {...props} icon="image-outline" />}
              onPress={() => runPhotoOption(choosePhoto)}
            />
            {!!avatarUrl && (
              <List.Item
                title="Eliminar foto"
                titleStyle={{ color: theme.colors.error }}
                left={(props) => <List.Icon {...props} icon="delete-outline" color={theme.colors.error} />}
                onPress={() => runPhotoOption(removePhoto)}
              />
            )}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowPhotoOptions(false)}>Cancelar</Button>
          </Dialog.Actions>
        </Dialog>

        {/* Logout confirmation */}
        <Dialog visible={confirmLogout} onDismiss={() => setConfirmLogout(false)}>
          <Dialog.Title>¿Cerrar sesión?</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              Podrás seguir explorando lugares. Para agendar tendrás que volver a iniciar sesión.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setConfirmLogout(false)}>Cancelar</Button>
            <Button
              textColor={theme.colors.error}
              onPress={() => {
                setConfirmLogout(false);
                dispatch(fetchLogout());
              }}
            >
              Cerrar sesión
            </Button>
          </Dialog.Actions>
        </Dialog>

        <Snackbar visible={!!message} onDismiss={() => setMessage(null)} duration={3000}>
          {message}
        </Snackbar>
      </Portal>
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.screen,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  flex: {
    flex: 1,
  },
  pressed: {
    opacity: 0.7,
  },
  identity: {
    alignItems: "center",
    gap: 4,
    paddingTop: 8,
    paddingBottom: 16,
  },
  avatarWrapper: {
    marginBottom: 12,
  },
  avatar: {
    width: 104,
    height: 104,
    borderRadius: 52,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: COLORS.card,
  },
  avatarLoading: {
    position: "absolute",
    backgroundColor: "rgba(0, 0, 0, 0.4)",
  },
  initials: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  cameraBadge: {
    position: "absolute",
    right: 0,
    bottom: 4,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: COLORS.card,
  },
  name: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  roles: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
    marginTop: 8,
  },
  roleChip: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
    backgroundColor: "rgba(46, 92, 69, 0.08)",
  },
  card: {
    borderRadius: 16,
    backgroundColor: COLORS.card,
    overflow: "hidden",
    shadowColor: "#2E5C45",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 1,
  },
  stats: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
  },
  stat: {
    flex: 1,
    alignItems: "center",
  },
  statLink: {
    flexDirection: "row",
    justifyContent: "center",
  },
  statValue: {
    fontWeight: "bold",
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: COLORS.divider,
  },
  sectionLabel: {
    color: COLORS.muted,
    letterSpacing: 0.8,
    marginTop: 24,
    marginBottom: 8,
    marginLeft: 4,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  valueText: {
    color: COLORS.text,
  },
  mutedText: {
    color: COLORS.muted,
  },
  loading: {
    paddingVertical: 24,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingLeft: 24,
    paddingRight: 12,
    paddingTop: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  sheetTitle: {
    fontWeight: "bold",
    color: COLORS.text,
    marginBottom: 4,
  },
  sheetClose: {
    margin: 0,
  },
  sheetBody: {
    padding: 24,
    paddingBottom: 40,
  },
  dialogList: {
    paddingHorizontal: 8,
  },
});
