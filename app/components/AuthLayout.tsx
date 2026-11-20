import React, { ReactNode } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextStyle,
  View,
  ViewStyle,
} from "react-native";
import { Button, Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import CustomSafeAreaView from "./CustomSafeAreaView";

export const AUTH_COLORS = {
  screen: "#F8F6F0",
  card: "#FFFFFF",
  text: "#1C1B1F",
  muted: "#6B6B6B",
};

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
  onExplore: () => void;
  isLoading?: boolean;
  // Smaller brand header for longer forms
  compactBrand?: boolean;
}

// Shared layout for the login and sign-up screens: brand header and form card
const AuthLayout = ({
  title,
  subtitle,
  children,
  footer,
  onExplore,
  isLoading = false,
  compactBrand = false,
}: AuthLayoutProps) => {
  const theme = useTheme();
  const logoSize = compactBrand ? 72 : 96;
  // The logo has wide margins; scale it up so the emblem fills the circle
  const logoImageSize = logoSize * 1.84;
  const logoOffset = -(logoImageSize - logoSize) / 2;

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
          <View style={styles.inner}>
            {/* Guest access */}
            <View style={styles.topBar}>
              <Button mode="text" onPress={onExplore} disabled={isLoading}>
                Explorar sin cuenta
              </Button>
            </View>

            {/* Brand */}
            <View style={[styles.brand, compactBrand && styles.brandCompact]}>
              <View
                style={[
                  styles.logoContainer,
                  { width: logoSize, height: logoSize, borderRadius: logoSize / 2 },
                ]}
              >
                <Image
                  source={require("../assets/images/icon.png")}
                  style={{
                    width: logoImageSize,
                    height: logoImageSize,
                    marginLeft: logoOffset,
                    marginTop: logoOffset,
                  }}
                  accessibilityIgnoresInvertColors
                />
              </View>
              <Text
                variant="titleLarge"
                style={[styles.brandName, { color: theme.colors.primary }]}
              >
                llamaGoExplore
              </Text>
              {!compactBrand && (
                <Text variant="bodyMedium" style={styles.mutedText}>
                  Rutas y senderos para tu próxima aventura
                </Text>
              )}
            </View>

            {/* Form */}
            <View style={styles.card}>
              <Text variant="headlineSmall" style={styles.title}>
                {title}
              </Text>
              <Text variant="bodyMedium" style={[styles.mutedText, styles.subtitle]}>
                {subtitle}
              </Text>
              {children}
            </View>

            {footer && <View style={styles.footer}>{footer}</View>}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </CustomSafeAreaView>
  );
};

export const AuthErrorBanner = ({ message }: { message: string }) => {
  const theme = useTheme();
  return (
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
        {message}
      </Text>
    </View>
  );
};

// Styles shared by the form fields of the auth screens
export const authFormStyles = {
  input: {
    backgroundColor: AUTH_COLORS.card,
  },
  inputOutline: {
    borderRadius: 12,
  },
  submitButton: {
    borderRadius: 12,
  },
  submitButtonContent: {
    height: 48,
  },
  mutedText: {
    color: AUTH_COLORS.muted,
  },
} satisfies Record<string, ViewStyle | TextStyle>;

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  screen: {
    flex: 1,
    backgroundColor: AUTH_COLORS.screen,
  },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  inner: {
    // Keeps a readable width on tablets and large phones in landscape
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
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
  brandCompact: {
    marginTop: 0,
    marginBottom: 16,
  },
  logoContainer: {
    overflow: "hidden",
    marginBottom: 8,
    backgroundColor: AUTH_COLORS.card,
    shadowColor: "#2E5C45",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 3,
  },
  brandName: {
    fontWeight: "bold",
  },
  mutedText: {
    color: AUTH_COLORS.muted,
  },
  card: {
    padding: 24,
    borderRadius: 24,
    backgroundColor: AUTH_COLORS.card,
    shadowColor: "#2E5C45",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 2,
  },
  title: {
    fontWeight: "bold",
    color: AUTH_COLORS.text,
  },
  subtitle: {
    marginTop: 4,
    marginBottom: 16,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 24,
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
});

export default AuthLayout;
