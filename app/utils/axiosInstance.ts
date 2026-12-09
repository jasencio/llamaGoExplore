import type { Dispatch } from 'react';
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { ApiResponse } from '@/types/Api';
import { TokenResponse } from '@/types/Session';
import { getRefreshToken, setRefreshToken } from '@/utils/tokenStorage';

const axiosInstance = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL, // Base URL del servicio externo
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  timeout: 30000, // 30 seconds timeout
});

// Add request interceptor for logging
axiosInstance.interceptors.request.use(
  (config) => {
    console.log('🚀 API Request:', {
      url: config.url,
      method: config.method?.toUpperCase(),
      headers: config.headers,
      data: config.data instanceof FormData ? 'FormData' : config.data,
    });
    return config;
  },
  (error) => {
    console.error('❌ Request Error:', error);
    return Promise.reject(error);
  }
);

// Add response interceptor for logging
axiosInstance.interceptors.response.use(
  (response) => {
    console.log('✅ API Success:', {
      url: response.config.url,
      method: response.config.method?.toUpperCase(),
      status: response.status,
      data: response.data
    });
    return response;
  },
  (error) => {
    // A 401 the refresh interceptor will renew is not an error yet: it logs it
    // only if the renewal fails, and the retried request is logged on its own
    if (!willRefresh(error)) {
      logApiError(error);
    }
    return Promise.reject(error);
  }
);

const logApiError = (error: AxiosError) => {
  console.error('❌ API Error:', {
    url: error.config?.url,
    method: error.config?.method?.toUpperCase(),
    status: error.response?.status,
    data: error.response?.data,
    message: error.message,
  });
};

export const setAuthHeader = (token: string | null) => {
  if (token) {
    axiosInstance.defaults.headers.Authorization = `Bearer ${token}`;
  } else {
    delete axiosInstance.defaults.headers.Authorization;
  }
};

export default axiosInstance;

// Refresh ----------------------------------------------------------------

interface AuthRefreshHandlers {
  // Receives the new session without the refresh token, which goes to SecureStore
  onRefreshed: Dispatch<TokenResponse>;
  // The refresh token is missing or was rejected: the user must sign in again
  onExpired: () => void;
}

type RetriableRequest = InternalAxiosRequestConfig & { _retried?: boolean };

class SessionExpiredError extends Error {}

let refreshHandlers: AuthRefreshHandlers | null = null;
// Requests that fail together share a single refresh call
let refreshInFlight: Promise<string> | null = null;

const refreshAccessToken = async (): Promise<string> => {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) {
    throw new SessionExpiredError('No refresh token');
  }
  try {
    // Plain axios: no expired Authorization header and no interceptors
    const response = await axios.post<ApiResponse<TokenResponse>>(
      `${process.env.EXPO_PUBLIC_API_URL}/auth/refresh`,
      { refreshToken },
      { headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, timeout: 30000 }
    );
    const { refreshToken: newRefreshToken, ...session } = response.data.data;
    await setRefreshToken(newRefreshToken);
    setAuthHeader(session.token);
    refreshHandlers?.onRefreshed(session);
    return session.token;
  } catch (error) {
    if ((error as AxiosError).response?.status === 401) {
      throw new SessionExpiredError('Refresh token rejected');
    }
    // Network or server error: keep the session and let the request fail
    throw error;
  }
};

const isAuthRoute = (url?: string) =>
  !!url && (url.replace(/^\//, '').startsWith('auth/') || url.includes('user/session/logout'));

// A signed-in request rejected with 401 for the first time, once refresh is set up
const willRefresh = (error: AxiosError) => {
  const request = error.config as RetriableRequest | undefined;
  return (
    !!refreshHandlers &&
    error.response?.status === 401 &&
    !!request &&
    !request._retried &&
    !!request.headers?.Authorization &&
    !isAuthRoute(request.url)
  );
};

// Renews the access token when a request fails with 401 and retries it once.
// Call once at startup.
export const setupAuthRefresh = (handlers: AuthRefreshHandlers) => {
  if (refreshHandlers) {
    refreshHandlers = handlers;
    return;
  }
  refreshHandlers = handlers;

  axiosInstance.interceptors.response.use(undefined, async (error: AxiosError) => {
    if (!willRefresh(error)) {
      return Promise.reject(error);
    }

    const request = error.config as RetriableRequest;
    request._retried = true;
    try {
      refreshInFlight ??= refreshAccessToken().finally(() => {
        refreshInFlight = null;
      });
      const token = await refreshInFlight;
      request.headers.Authorization = `Bearer ${token}`;
      return axiosInstance(request);
    } catch (refreshError) {
      // The logging interceptor skipped this 401 expecting the renewal
      logApiError(error);
      if (refreshError instanceof SessionExpiredError) {
        refreshHandlers?.onExpired();
      }
      return Promise.reject(error);
    }
  });
};
