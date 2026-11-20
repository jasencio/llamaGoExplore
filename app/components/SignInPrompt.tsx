import React from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Button, Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

interface SignInPromptProps {
  icon: IconName;
  title: string;
  message: string;
  benefits: string[];
  onExplore: () => void;
}

// Shown to guests in tabs that belong to a signed-in user, inviting them to sign in
const SignInPrompt = ({ icon, title, message, benefits, onExplore }: SignInPromptProps) => {
  const router = useRouter();
  const theme = useTheme();

  return (
    <View style={styles.container}>
      <View style={[styles.iconCircle, { backgroundColor: "rgba(46, 92, 69, 0.08)" }]}>
        <MaterialCommunityIcons name={icon} size={40} color={theme.colors.primary} />
      </View>
      <Text variant="headlineSmall" style={styles.title}>
        {title}
      </Text>
      <Text variant="bodyMedium" style={styles.message}>
        {message}
      </Text>

      <View style={styles.benefits}>
        {benefits.map((benefit) => (
          <View key={benefit} style={styles.benefitRow}>
            <MaterialCommunityIcons
              name="check-circle"
              size={20}
              color={theme.colors.primary}
            />
            <Text variant="bodyMedium" style={styles.benefitText}>
              {benefit}
            </Text>
          </View>
        ))}
      </View>

      <Button
        mode="contained"
        onPress={() => router.push("/login")}
        style={styles.button}
        contentStyle={styles.buttonContent}
      >
        Iniciar sesión
      </Button>
      <Button
        mode="outlined"
        onPress={() => router.push("/signup")}
        style={styles.button}
        contentStyle={styles.buttonContent}
      >
        Crear cuenta gratis
      </Button>
      <Button mode="text" icon="compass-outline" onPress={onExplore}>
        Seguir explorando
      </Button>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 32,
    backgroundColor: "#F8F6F0",
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 16,
  },
  title: {
    fontWeight: "bold",
    color: "#1C1B1F",
    textAlign: "center",
  },
  message: {
    color: "#6B6B6B",
    textAlign: "center",
    marginTop: 8,
  },
  benefits: {
    gap: 12,
    marginTop: 24,
    marginBottom: 24,
    padding: 16,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
  },
  benefitRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  benefitText: {
    flex: 1,
    color: "#1C1B1F",
  },
  button: {
    borderRadius: 12,
    marginBottom: 8,
  },
  buttonContent: {
    height: 48,
  },
});

export default SignInPrompt;
