import { LoginRequest, SignupRequest, TokenResponse } from "@/types/Session";
import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import axiosInstance, { setAuthHeader } from "@/utils/axiosInstance";
import { clearRefreshToken, getRefreshToken, setRefreshToken } from "@/utils/tokenStorage";
import { ApiResponse } from "@/types/Api";

interface SessionState {
  sessionData?: TokenResponse;
  loading: boolean;
  error: string | null;
  // Set when the session ended because the refresh token was no longer valid
  sessionExpiredNotice?: boolean;
}
const initialState: SessionState = {
  sessionData: undefined,
  loading: false,
  error: null,
  sessionExpiredNotice: false,
};

// Keeps the refresh token in SecureStore and returns the session without it
export const storeSession = async (session: TokenResponse): Promise<TokenResponse> => {
  const { refreshToken, ...sessionData } = session;
  await setRefreshToken(refreshToken);
  return sessionData;
};

export const fetchSignup = createAsyncThunk(
  "session/fetchSignup",
  async (request: SignupRequest, thunkAPI) => {
    try {
      const response = await axiosInstance.post<ApiResponse<TokenResponse>>(
        "/auth/signup",
        {
          ...request,
        }
      );
      return await storeSession(response.data.data);
    } catch (error: any) {
      return thunkAPI.rejectWithValue("Something went wrong during signup.");
    }
  }
);

export const fetchLogin = createAsyncThunk(
  "session/fetchLogin",
  async (request: LoginRequest, thunkAPI) => {
    try {
      const { email, password } = request;
      const response = await axiosInstance.post<ApiResponse<TokenResponse>>(
        "auth/login",
        {
          email,
          password,
        }
      );
      return await storeSession(response.data.data);
    } catch (error: any) {
      return thunkAPI.rejectWithValue("Credenciales inválidas");
    }
  }
);

export const fetchLogout = createAsyncThunk(
  "session/logout",
  async (_, thunkAPI) => {
    // The API revokes the refresh token; it is removed from the device even if the call fails
    const refreshToken = await getRefreshToken();
    try {
      await axiosInstance.post("/user/session/logout", { refreshToken });
      return;
    } catch (error: any) {
      return thunkAPI.rejectWithValue("Something went wrong during logout.");
    } finally {
      await clearRefreshToken();
    }
  }
);

export const sessionSlice = createSlice({
  name: "session",
  initialState,
  reducers: {
    // A refresh issued a new access token (and possibly updated user data)
    tokenRefreshed: (state, action: PayloadAction<TokenResponse>) => {
      state.sessionData = action.payload;
      setAuthHeader(action.payload.token);
    },
    // The refresh token was rejected: the user must sign in again
    sessionExpired: (state) => {
      state.sessionData = undefined;
      state.sessionExpiredNotice = true;
      setAuthHeader(null);
    },
    clearSessionExpiredNotice: (state) => {
      state.sessionExpiredNotice = false;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSignup.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSignup.fulfilled, (state, action) => {
        state.loading = false;
        state.sessionData = action.payload;
        state.sessionExpiredNotice = false;
        setAuthHeader(action.payload.token);
      })
      .addCase(fetchSignup.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Something went wrong";
      })
      .addCase(fetchLogin.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchLogin.fulfilled, (state, action) => {
        state.loading = false;
        state.sessionData = action.payload;
        state.sessionExpiredNotice = false;
        setAuthHeader(action.payload.token);
      })
      .addCase(fetchLogin.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || "Something went wrong";
      })
      .addCase(fetchLogout.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchLogout.fulfilled, (state) => {
        state.loading = false;
        state.sessionData = undefined;
        setAuthHeader(null);
      })
      .addCase(fetchLogout.rejected, (state, action) => {
        state.loading = false;
        state.sessionData = undefined;
        setAuthHeader(null);
        state.error = action.error.message || "Something went wrong";
      });
  },
});
export const { tokenRefreshed, sessionExpired, clearSessionExpiredNotice } = sessionSlice.actions;
export default sessionSlice.reducer;
