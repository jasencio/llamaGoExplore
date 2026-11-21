import React, { useEffect, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { Text, useTheme } from "react-native-paper";

export const getInitials = (name?: string) =>
  (name ?? "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("") || "?";

// Profile photo, or the user's initials when there is none or it fails to load
const UserAvatar = ({ name, url, size = 48 }: { name?: string; url?: string; size?: number }) => {
  const theme = useTheme();
  const [imageFailed, setImageFailed] = useState(false);
  const shape = { width: size, height: size, borderRadius: size / 2 };

  // Try again when the photo changes
  useEffect(() => setImageFailed(false), [url]);

  if (url && !imageFailed) {
    return (
      <Image
        source={{ uri: url }}
        style={[shape, styles.image]}
        onError={() => setImageFailed(true)}
        accessibilityIgnoresInvertColors
      />
    );
  }

  return (
    <View style={[shape, styles.initials]}>
      <Text style={{ color: theme.colors.primary, fontWeight: "bold", fontSize: size * 0.36 }}>
        {getInitials(name)}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  image: {
    backgroundColor: "#ECE9E1",
  },
  initials: {
    backgroundColor: "rgba(46, 92, 69, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
});

export default UserAvatar;
