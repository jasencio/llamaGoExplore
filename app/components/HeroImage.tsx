import React, { useState } from "react";
import { Image, StyleSheet, View, ViewStyle } from "react-native";
import { useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "react-native-paper";

export const HERO_HEIGHT = 280;

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

// Full-width cover image for screens without a header, with a placeholder when
// the image is missing or fails to load
const HeroImage = ({
  uri,
  placeholderIcon = "image-filter-hdr",
}: {
  uri?: string;
  placeholderIcon?: IconName;
}) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [failed, setFailed] = useState(false);

  return (
    <View>
      {uri && !failed ? (
        <Image
          source={{ uri }}
          style={styles.hero}
          resizeMode="cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <View style={[styles.hero, styles.placeholder]}>
          <MaterialCommunityIcons
            name={placeholderIcon}
            size={64}
            color={theme.colors.primary}
            style={{ opacity: 0.4 }}
          />
        </View>
      )}
      {/* Darkens the status bar area so its light text stays readable */}
      <View style={[styles.statusBarScrim, { height: insets.top + 8 }]} />
    </View>
  );
};

// Light status bar text while the screen is focused, restored when leaving it
export const useLightStatusBar = () => {
  useFocusEffect(
    React.useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle("dark");
    }, [])
  );
};

export const heroStyles = {
  // Content sheet with rounded corners that overlaps the bottom of the hero
  sheet: {
    marginTop: -24,
    paddingHorizontal: 16,
    paddingTop: 24,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: "#F8F6F0",
  },
} satisfies Record<string, ViewStyle>;

const styles = StyleSheet.create({
  hero: {
    width: "100%",
    height: HERO_HEIGHT,
  },
  placeholder: {
    backgroundColor: "#ECE9E1",
    alignItems: "center",
    justifyContent: "center",
  },
  statusBarScrim: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(0, 0, 0, 0.25)",
  },
});

export default HeroImage;
