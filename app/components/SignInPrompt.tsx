import React from "react";
import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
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

// Below this height (in dp, scaled by the font size setting) the prompt uses
// tighter spacing so it fits short screens and large text without scrolling
const COMPACT_HEIGHT = 760;

// Shown to guests in tabs that belong to a signed-in user, inviting them to sign in.
// It scrolls when it does not fit, so nothing ends up under the header or the tab bar.
const SignInPrompt = ({ icon, title, message, benefits, onExplore }: SignInPromptProps) => {
  const router = useRouter();
  const theme = useTheme();
  const { height, fontScale } = useWindowDimensions();
  const compact = height / fontScale < COMPACT_HEIGHT;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, compact && styles.contentCompact]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.inner}>
        <View
          style={[
            styles.iconCircle,
            compact && styles.iconCircleCompact,
            { backgroundColor: "rgba(46, 92, 69, 0.08)" },
          ]}
        >
          <MaterialCommunityIcons
            name={icon}
            size={compact ? 32 : 40}
            color={theme.colors.primary}
          />
        </View>
        <Text variant={compact ? "titleLarge" : "headlineSmall"} style={styles.title}>
          {title}
        </Text>
        <Text variant="bodyMedium" style={styles.message}>
          {message}
        </Text>

        <View style={[styles.benefits, compact && styles.benefitsCompact]}>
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
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F8F6F0",
  },
  content: {
    // Centered when it fits, scrollable from the top when it does not
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  contentCompact: {
    paddingVertical: 16,
  },
  inner: {
    // Keeps a readable width on tablets and large phones in landscape
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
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
  iconCircleCompact: {
    width: 64,
    height: 64,
    borderRadius: 32,
    marginBottom: 12,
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
  benefitsCompact: {
    gap: 8,
    marginTop: 16,
    marginBottom: 16,
    padding: 12,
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
