import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { Button, Checkbox, HelperText, Text, TextInput } from "react-native-paper";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { LoginRequest } from "@/types/Session";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch } from "@/store";
import { fetchLogin } from "@/slices/loginSlice";
import { loadingSelector, sessionDataSelector } from "@/selectors/sessionSelector";
import AuthLayout, { AuthErrorBanner, authFormStyles } from "@/components/AuthLayout";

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
    <AuthLayout
      title="Iniciar sesión"
      subtitle="Ingresa para agendar y gestionar tus visitas"
      onExplore={leaveLogin}
      isLoading={isLoading}
      footer={
        <>
          <Text variant="bodyMedium" style={authFormStyles.mutedText}>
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
        </>
      }
    >
      {loginError && <AuthErrorBanner message={loginError} />}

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
            onChangeText={(text) => {
              setLoginError(null);
              onChange(text);
            }}
            onBlur={onBlur}
            secureTextEntry={!showPassword}
            mode="outlined"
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
        style={authFormStyles.submitButton}
        contentStyle={authFormStyles.submitButtonContent}
      >
        Iniciar sesión
      </Button>
    </AuthLayout>
  );
};

const styles = StyleSheet.create({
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
});

export default LoginScreen;
