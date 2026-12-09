import { beforeEach, expect, it, jest } from "@jest/globals";
import axios, { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from "axios";

// In-memory SecureStore
const secureStore: Record<string, string> = {};
jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(async (key: string) => secureStore[key] ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => {
    secureStore[key] = value;
  }),
  deleteItemAsync: jest.fn(async (key: string) => {
    delete secureStore[key];
  }),
}));

import axiosInstance, { setAuthHeader, setupAuthRefresh } from "@/utils/axiosInstance";
import { getRefreshToken, setRefreshToken } from "@/utils/tokenStorage";

const onRefreshed = jest.fn();
const onExpired = jest.fn();
setupAuthRefresh({ onRefreshed, onExpired });

// Fake API: user endpoints accept only the "fresh" access token
const requestsSeen: string[] = [];
axiosInstance.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
  const auth = String(config.headers.Authorization ?? "");
  requestsSeen.push(`${config.url} ${auth}`);
  const response = { config, headers: {}, statusText: "", request: {} };
  if (auth === "Bearer fresh") {
    return { ...response, status: 200, data: { ok: true } } as AxiosResponse;
  }
  throw new AxiosError("Unauthorized", "ERR_BAD_REQUEST", config, {}, {
    ...response,
    status: 401,
    data: {},
  } as AxiosResponse);
};

const refreshCall = jest.spyOn(axios, "post");
const loggedErrors = jest.spyOn(globalThis.console, "error").mockImplementation(() => {});
const loggedApiErrors = () => loggedErrors.mock.calls.filter(([label]) => label === "❌ API Error:");

const refreshAnswers = (status: number) => {
  refreshCall.mockImplementation(async () => {
    // Let the other failing requests join the refresh in flight
    await new Promise((resolve) => globalThis.setTimeout(resolve, 10));
    if (status === 200) {
      return {
        status,
        data: { data: { token: "fresh", refreshToken: "refresh-2", expiresIn: 1800000 } },
      };
    }
    throw new AxiosError("Unauthorized", "ERR_BAD_REQUEST", undefined, {}, {
      status,
      data: {},
    } as AxiosResponse);
  });
};

beforeEach(async () => {
  jest.clearAllMocks();
  requestsSeen.length = 0;
  await setRefreshToken("refresh-1");
  setAuthHeader("expired");
});

it("renews the access token once and retries every request that failed with 401", async () => {
  refreshAnswers(200);

  const responses = await Promise.all([
    axiosInstance.get("explorer/appointments"),
    axiosInstance.get("user/profile/me"),
    axiosInstance.get("explorer/appointments/1"),
  ]);

  expect(responses.map((response) => response.status)).toEqual([200, 200, 200]);
  expect(refreshCall).toHaveBeenCalledTimes(1);
  expect(refreshCall.mock.calls[0][1]).toEqual({ refreshToken: "refresh-1" });
  expect(await getRefreshToken()).toBe("refresh-2");
  expect(onRefreshed).toHaveBeenCalledWith({ token: "fresh", expiresIn: 1800000 });
  expect(onExpired).not.toHaveBeenCalled();
  // The renewed 401s are not errors
  expect(loggedApiErrors()).toHaveLength(0);
});

it("ends the session when the refresh token is rejected", async () => {
  refreshAnswers(401);

  await expect(axiosInstance.get("user/profile/me")).rejects.toMatchObject({
    response: { status: 401 },
  });
  expect(onExpired).toHaveBeenCalledTimes(1);
  expect(onRefreshed).not.toHaveBeenCalled();
  // The original 401 is logged once the renewal fails
  expect(loggedApiErrors()).toHaveLength(1);
  expect(loggedApiErrors()[0][1]).toMatchObject({ url: "user/profile/me", status: 401 });
});

it("keeps the session when the refresh fails for a network or server error", async () => {
  refreshAnswers(500);

  await expect(axiosInstance.get("user/profile/me")).rejects.toBeDefined();
  expect(onExpired).not.toHaveBeenCalled();
  expect(await getRefreshToken()).toBe("refresh-1");
});

it("ends the session without calling the API when there is no refresh token", async () => {
  await setRefreshToken(null);

  await expect(axiosInstance.get("user/profile/me")).rejects.toBeDefined();
  expect(refreshCall).not.toHaveBeenCalled();
  expect(onExpired).toHaveBeenCalledTimes(1);
});

it("does not try to refresh guest requests or auth routes", async () => {
  setAuthHeader(null);
  await expect(axiosInstance.get("explorer/organizations")).rejects.toBeDefined();

  setAuthHeader("expired");
  await expect(axiosInstance.post("auth/login", {})).rejects.toBeDefined();

  expect(refreshCall).not.toHaveBeenCalled();
  expect(onExpired).not.toHaveBeenCalled();
  // Nothing renews these 401s, so they are logged right away
  expect(loggedApiErrors().map(([, details]) => (details as { url: string }).url)).toEqual([
    "explorer/organizations",
    "auth/login",
  ]);
});
