import { Linking, Platform } from "react-native";

// Opens the address in the device's maps app
export const openInMaps = (address?: string) => {
  if (!address) return;
  const query = encodeURIComponent(address);
  Linking.openURL(Platform.OS === "ios" ? `http://maps.apple.com/?q=${query}` : `geo:0,0?q=${query}`);
};
