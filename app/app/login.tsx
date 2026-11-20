import React, { useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import {
  Button,
  Checkbox,
  HelperText,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { LoginRequest } from "@/types/Session";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch } from "@/store";
import { fetchLogin } from "@/slices/loginSlice";
import { loadingSelector, sessionDataSelector } from "@/selectors/sessionSelector";
import CustomSafeAreaView from "@/components/CustomSafeAreaView";

const COLORS = {
  screen: "#F8F6F0",
  card: "#FFFFFF",
  text: "#1C1B1F",
  muted: "#6B6B6B",
};

// Define the form schema with Zod
const loginSchema = z.object({
  email: z.string().email("Correo electrónico inválido"),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres"),
  rememberMe: z.boolean(),
});

const LoginScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const sessionData = useSelector(sessionDataSelector);
  const isLoading = useSelector(loadingSelector);
  const router = useRouter();
  const theme = useTheme();
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginRequest>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      rememberMe: false,
    },
  });

  // Return to the screen that asked for login (e.g. a route detail), or home
  const leaveLogin = React.useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/home");
    }
  }, [router]);

  useFocusEffect(
    React.useCallback(() => {
      if (sessionData) {
        leaveLogin();
      }
    }, [sessionData, leaveLogin])
  );

  const onSubmit = async (data: LoginRequest) => {
    setLoginError(null);
    try {
      await dispatch(fetchLogin(data)).unwrap();
    } catch (error) {
      console.error("Login failed:", error);
      setLoginError("Correo o contraseña incorrectos. Inténtalo de nuevo.");
    }
  };

  const submit = () => handleSubmit(onSubmit)();

  return (
    <CustomSafeAreaView>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          style={styles.screen}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Guest access */}
          <View style={styles.topBar}>
            <Button mode="text" onPress={leaveLogin} disabled={isLoading}>
              Explorar sin cuenta
            </Button>
          </View>

          {/* Brand */}
          <View style={styles.brand}>
            <View style={styles.logoContainer}>
              <Image
                source={require("../assets/images/icon.png")}
                style={styles.logo}
                accessibilityIgnoresInvertColors
              />
            </View>
            <Text
              variant="titleLarge"
              style={[styles.brandName, { color: theme.colors.primary }]}
            >
              llamaGoExplore
            </Text>
            <Text variant="bodyMedium" style={styles.mutedText}>
              Rutas y senderos para tu próxima aventura
            </Text>
          </View>

          {/* Form */}
          <View style={styles.card}>
            <Text variant="headlineSmall" style={styles.title}>
              Iniciar sesión
            </Text>
            <Text variant="bodyMedium" style={[styles.mutedText, styles.subtitle]}>
              Ingresa para agendar y gestionar tus visitas
            </Text>

            {loginError && (
              <View style={[styles.errorBanner, { borderColor: theme.colors.error }]}>
                <MaterialCommunityIcons
                  name="alert-circle-outline"
                  size={20}
                  color={theme.colors.error}
                />
                <Text
                  variant="bodySmall"
                  style={[styles.errorBannerText, { color: theme.colors.error }]}
                >
                  {loginError}
                </Text>
              </View>
            )}

            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, onBlur, value } }) => (
                <TextInput
                  label="Correo"
                  value={value}
                  onChangeText={(text) => {
                    setLoginError(null);
                    onChange(text);
                  }}
                  onBlur={onBlur}
                  mode="outlined"
                  outlineStyle={styles.inputOutline}
                  style={styles.input}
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
                  onChangeText={(text) => {
                    setLoginError(null);
                    onChange(text);
                  }}
                  onBlur={onBlur}
                  secureTextEntry={!showPassword}
                  mode="outlined"
                  outlineStyle={styles.inputOutline}
                  style={styles.input}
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
                  autoComplete="password"
                  textContentType="password"
                  returnKeyType="go"
                  onSubmitEditing={submit}
                />
              )}
            />
            <HelperText type="error" visible={!!errors.password}>
              {errors.password?.message}
            </HelperText>

            {/* Remember Me & Forgot Password */}
            <View style={styles.optionsRow}>
              <Controller
                control={control}
                name="rememberMe"
                render={({ field: { onChange, value } }) => (
                  <Pressable
                    style={styles.rememberMe}
                    onPress={() => onChange(!value)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: value }}
                  >
                    <Checkbox.Android
                      status={value ? "checked" : "unchecked"}
                      onPress={() => onChange(!value)}
                    />
                    <Text variant="bodyMedium">Recuérdame</Text>
                  </Pressable>
                )}
              />
              <Button
                mode="text"
                compact
                onPress={() => router.push("/forgotpassword")}
              >
                ¿Olvidaste tu contraseña?
              </Button>
            </View>

            <Button
              mode="contained"
              onPress={submit}
              loading={isLoading}
              disabled={isLoading}
              style={styles.submitButton}
              contentStyle={styles.submitButtonContent}
            >
              Iniciar sesión
            </Button>
          </View>

          {/* Sign-up Link */}
          <View style={styles.footer}>
            <Text variant="bodyMedium" style={styles.mutedText}>
              ¿No tienes una cuenta?
            </Text>
            <Button
              mode="text"
              compact
              onPress={() => router.replace("/signup")}
              disabled={isLoading}
            >
              Crear cuenta
            </Button>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </CustomSafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  screen: {
    flex: 1,
    backgroundColor: COLORS.screen,
  },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  topBar: {
    alignItems: "flex-end",
    paddingTop: 8,
  },
  brand: {
    alignItems: "center",
    gap: 4,
    marginTop: 8,
    marginBottom: 24,
  },
  logoContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    overflow: "hidden",
    marginBottom: 8,
    backgroundColor: COLORS.card,
    shadowColor: "#2E5C45",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 3,
  },
  logo: {
    // The logo has wide margins; scale it up so the emblem fills the circle
    width: 176,
    height: 176,
    marginLeft: -40,
    marginTop: -40,
  },
  brandName: {
    fontWeight: "bold",
  },
  mutedText: {
    color: COLORS.muted,
  },
  card: {
    padding: 24,
    borderRadius: 24,
    backgroundColor: COLORS.card,
    shadowColor: "#2E5C45",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 2,
  },
  title: {
    fontWeight: "bold",
    color: COLORS.text,
  },
  subtitle: {
    marginTop: 4,
    marginBottom: 16,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    marginBottom: 12,
    borderRadius: 12,
    borderWidth: 1,
    backgroundColor: "rgba(179, 38, 30, 0.06)",
  },
  errorBannerText: {
    flex: 1,
  },
  input: {
    backgroundColor: COLORS.card,
  },
  inputOutline: {
    borderRadius: 12,
  },
  optionsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  rememberMe: {
    flexDirection: "row",
    alignItems: "center",
    marginLeft: -8,
  },
  submitButton: {
    borderRadius: 12,
  },
  submitButtonContent: {
    height: 48,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 24,
  },
});

export default LoginScreen;
