import * as SecureStore from "expo-secure-store";

// The refresh token lives in the Keychain (iOS) / Keystore (Android), not in the
// redux-persist store, because it keeps the session alive for weeks.
const REFRESH_TOKEN_KEY = "llamagoexplore.refreshToken";

export const getRefreshToken = async (): Promise<string | null> => {
  try {
    return await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
};

export const setRefreshToken = async (token: string | null | undefined) => {
  if (!token) {
    await clearRefreshToken();
    return;
  }
  await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token);
};

export const clearRefreshToken = async () => {
  try {
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
  } catch {
    // Nothing stored
  }
};
