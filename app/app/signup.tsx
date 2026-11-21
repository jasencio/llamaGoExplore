import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import {
  Button,
  Checkbox,
  HelperText,
  Text,
  TextInput,
} from "react-native-paper";
import { Controller, ControllerRenderProps, useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { fetchSignup } from "@/slices/loginSlice";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch } from "@/store";
import { loadingSelector, sessionDataSelector } from "@/selectors/sessionSelector";
import AuthLayout, {
  AUTH_COLORS,
  AuthErrorBanner,
  authFormStyles,
} from "@/components/AuthLayout";

const userSchema = z
  .object({
    name: z.string().trim().min(2, "Ingresa tu nombre"),
    phone: z
      .string()
      .regex(/^[0-9]{10,15}$/, "Ingresa un teléfono de 10 a 15 dígitos"),
    email: z.string().email("Correo electrónico inválido"),
    password: z
      .string()
      .min(6, "La contraseña debe tener al menos 6 caracteres"),
    confirmPassword: z
      .string()
      .min(1, "Confirma tu contraseña"),
    acceptTerms: z.literal(true, {
      errorMap: () => ({ message: "Debes aceptar los términos y condiciones" }),
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

type UserFormData = z.infer<typeof userSchema>;

const SignUpScreen = () => {
  const router = useRouter();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [signupError, setSignupError] = useState<string | null>(null);

  const dispatch = useDispatch<AppDispatch>();
  const isLoading = useSelector(loadingSelector);
  const sessionData = useSelector(sessionDataSelector);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<UserFormData>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      name: "",
      phone: "",
      email: "",
      password: "",
      confirmPassword: "",
      acceptTerms: undefined,
    },
  });

  // Return to the screen that asked for an account (e.g. a route detail), or home
  const leaveSignup = React.useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/home");
    }
  }, [router]);

  const onSubmit = async (data: UserFormData) => {
    setSignupError(null);
    const signupRequest = {
      name: data.name.trim(),
      email: data.email.trim(),
      phone: data.phone,
      password: data.password,
    };
    try {
      await dispatch(fetchSignup(signupRequest)).unwrap();
    } catch {
      setSignupError(
        "No pudimos crear tu cuenta. Revisa si el correo ya está registrado e inténtalo de nuevo."
      );
    }
  };

  const submit = () => handleSubmit(onSubmit)();

  useEffect(() => {
    if (sessionData) {
      leaveSignup();
    }
  }, [sessionData, leaveSignup]);

  // Clears the server error once the user edits the form
  const withClearError =
    (onChange: ControllerRenderProps<UserFormData>["onChange"]) =>
    (text: string) => {
      setSignupError(null);
      onChange(text);
    };

  return (
    <AuthLayout
      title="Crear cuenta"
      subtitle="Regístrate para agendar visitas guiadas"
      onExplore={leaveSignup}
      isLoading={isLoading}
      compactBrand
      footer={
        <>
          <Text variant="bodyMedium" style={authFormStyles.mutedText}>
            ¿Ya tienes una cuenta?
          </Text>
          <Button
            mode="text"
            compact
            onPress={() => router.replace("/login")}
            disabled={isLoading}
          >
            Iniciar sesión
          </Button>
        </>
      }
    >
      {signupError && <AuthErrorBanner message={signupError} />}

      {/* Personal details */}
      <Text variant="labelLarge" style={styles.sectionTitle}>
        Datos personales
      </Text>

      <Controller
        control={control}
        name="name"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            label="Nombre completo"
            value={value}
            onChangeText={withClearError(onChange)}
            onBlur={onBlur}
            mode="outlined"
            // iOS wraps long text onto a second line when not focused; keep it on one line
            lineBreakModeIOS="tail"
            outlineStyle={authFormStyles.inputOutline}
            style={authFormStyles.input}
            error={!!errors.name}
            left={<TextInput.Icon icon="account-outline" />}
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
          />
        )}
      />
      <HelperText type="error" visible={!!errors.name}>
        {errors.name?.message}
      </HelperText>

      <Controller
        control={control}
        name="phone"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            label="Teléfono"
            value={value}
            onChangeText={withClearError(onChange)}
            onBlur={onBlur}
            mode="outlined"
            // iOS wraps long text onto a second line when not focused; keep it on one line
            lineBreakModeIOS="tail"
            outlineStyle={authFormStyles.inputOutline}
            style={authFormStyles.input}
            error={!!errors.phone}
            left={<TextInput.Icon icon="phone-outline" />}
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            maxLength={15}
          />
        )}
      />
      <HelperText type="error" visible={!!errors.phone}>
        {errors.phone?.message}
      </HelperText>

      {/* Account details */}
      <Text variant="labelLarge" style={[styles.sectionTitle, styles.sectionSpacing]}>
        Datos de acceso
      </Text>

      <Controller
        control={control}
        name="email"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            label="Correo"
            value={value}
            onChangeText={withClearError(onChange)}
            onBlur={onBlur}
            mode="outlined"
            // iOS wraps long text onto a second line when not focused; keep it on one line
            lineBreakModeIOS="tail"
            outlineStyle={authFormStyles.inputOutline}
            style={authFormStyles.input}
            error={!!errors.email}
            left={<TextInput.Icon icon="email-outline" />}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
          />
        )}
      />
      <HelperText type="error" visible={!!errors.email}>
        {errors.email?.message}
      </HelperText>

      <Controller
        control={control}
        name="password"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            label="Contraseña"
            value={value}
            onChangeText={withClearError(onChange)}
            onBlur={onBlur}
            secureTextEntry={!showPassword}
            mode="outlined"
            // iOS wraps long text onto a second line when not focused; keep it on one line
            lineBreakModeIOS="tail"
            outlineStyle={authFormStyles.inputOutline}
            style={authFormStyles.input}
            error={!!errors.password}
            left={<TextInput.Icon icon="lock-outline" />}
            right={
              <TextInput.Icon
                icon={showPassword ? "eye-off" : "eye"}
                onPress={() => setShowPassword(!showPassword)}
                forceTextInputFocus={false}
                accessibilityLabel={
                  showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                }
              />
            }
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
          />
        )}
      />
      <HelperText type={errors.password ? "error" : "info"} visible>
        {errors.password?.message ?? "Mínimo 6 caracteres"}
      </HelperText>

      <Controller
        control={control}
        name="confirmPassword"
        render={({ field: { onChange, onBlur, value } }) => (
          <TextInput
            label="Confirmar contraseña"
            value={value}
            onChangeText={withClearError(onChange)}
            onBlur={onBlur}
            secureTextEntry={!showConfirmPassword}
            mode="outlined"
            // iOS wraps long text onto a second line when not focused; keep it on one line
            lineBreakModeIOS="tail"
            outlineStyle={authFormStyles.inputOutline}
            style={authFormStyles.input}
            error={!!errors.confirmPassword}
            left={<TextInput.Icon icon="lock-check-outline" />}
            right={
              <TextInput.Icon
                icon={showConfirmPassword ? "eye-off" : "eye"}
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                forceTextInputFocus={false}
                accessibilityLabel={
                  showConfirmPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                }
              />
            }
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="go"
            onSubmitEditing={submit}
          />
        )}
      />
      <HelperText type="error" visible={!!errors.confirmPassword}>
        {errors.confirmPassword?.message}
      </HelperText>

      {/* Terms */}
      <Controller
        control={control}
        name="acceptTerms"
        render={({ field: { onChange, value } }) => (
          <Pressable
            style={styles.terms}
            onPress={() => onChange(!value)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: !!value }}
          >
            <Checkbox.Android
              status={value ? "checked" : "unchecked"}
              onPress={() => onChange(!value)}
            />
            <Text variant="bodySmall" style={styles.termsText}>
              Acepto los términos de uso y la política de privacidad
            </Text>
          </Pressable>
        )}
      />
      <HelperText type="error" visible={!!errors.acceptTerms}>
        {errors.acceptTerms?.message}
      </HelperText>

      <Button
        mode="contained"
        onPress={submit}
        loading={isLoading}
        disabled={isLoading}
        style={authFormStyles.submitButton}
        contentStyle={authFormStyles.submitButtonContent}
      >
        Crear cuenta
      </Button>
    </AuthLayout>
  );
};

export default SignUpScreen;

const styles = StyleSheet.create({
  sectionTitle: {
    color: AUTH_COLORS.muted,
    marginBottom: 4,
  },
  sectionSpacing: {
    marginTop: 8,
  },
  terms: {
    flexDirection: "row",
    alignItems: "center",
    marginLeft: -8,
  },
  termsText: {
    flex: 1,
    color: AUTH_COLORS.text,
  },
});
