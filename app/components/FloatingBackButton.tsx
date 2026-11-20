import React from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { BlurView } from "expo-blur";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "react-native-paper";

// Round back button that floats over a full-bleed image, for screens without a header.
// Follows each platform's convention: a chevron on iOS and an arrow on Android.
const FloatingBackButton = () => {
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/home");
    }
  };

  const icon = (
    <MaterialCommunityIcons
      name={Platform.OS === "ios" ? "chevron-left" : "arrow-left"}
      size={Platform.OS === "ios" ? 30 : 24}
      color={theme.colors.primary}
    />
  );

  return (
    <Pressable
      onPress={handleBack}
      accessibilityRole="button"
      accessibilityLabel="Volver"
      hitSlop={8}
      android_ripple={{ color: "rgba(46, 92, 69, 0.2)", borderless: true, radius: 22 }}
      style={({ pressed }) => [
        styles.button,
        { top: insets.top + 8 },
        pressed && Platform.OS === "ios" && styles.pressed,
      ]}
    >
      {Platform.OS === "ios" ? (
        <BlurView intensity={60} tint="light" style={styles.surface}>
          {icon}
        </BlurView>
      ) : (
        <View style={[styles.surface, styles.androidSurface]}>{icon}</View>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    position: "absolute",
    left: 16,
    zIndex: 10,
    width: 44,
    height: 44,
    borderRadius: 22,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  surface: {
    flex: 1,
    borderRadius: 22,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.7)",
  },
  androidSurface: {
    backgroundColor: "#FFFFFF",
  },
  pressed: {
    opacity: 0.7,
  },
});

export default FloatingBackButton;
