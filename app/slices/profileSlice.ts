import { ApiResponse } from "@/types/Api";
import { ProfileResponse, ProfileUpdateRequest } from "@/types/Profile";
import axiosInstance from "@/utils/axiosInstance";
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

interface ProfileState {
  profileData?: ProfileResponse;
  loading: boolean;
  loadingUpdate: boolean;
  loadingAvatar: boolean;
  error: string | null;
  successUpdate: boolean;
}

const initialState: ProfileState = {
  profileData: undefined,
  loading: false,
  loadingUpdate: false,
  loadingAvatar: false,
  error: null,
  successUpdate: false,
};

export const fetchProfile = createAsyncThunk(
  "profile/fetchProfile",
  async (_: void, thunkAPI) => {
    try {
      const response = await axiosInstance.get<ApiResponse<ProfileResponse>>(
        "user/profile/me"
      );
      return response?.data?.data;
    } catch (error: any) {
      return thunkAPI.rejectWithValue("Credenciales inválidas");
    }
  }
);

export const fetchUpdateProfile = createAsyncThunk(
  "profile/fetchUpdateProfile",
  async (profileUpdateRequest: ProfileUpdateRequest, thunkAPI) => {
    try {
      // Filter out empty values
      const filteredRequest = Object.entries(profileUpdateRequest).reduce(
        (acc, [key, value]) => {
          if (value !== undefined && value !== null && value !== "") {
            acc[key as keyof ProfileUpdateRequest] = value;
          }
          return acc;
        },
        {} as Partial<ProfileUpdateRequest>
      );

      const response = await axiosInstance.put<ApiResponse<ProfileResponse>>(
        "user/profile/me",
        filteredRequest
      );
      return response?.data?.data;
    } catch (error: any) {
      console.log(error);
      return thunkAPI.rejectWithValue("Credenciales inválidas");
    }
  }
);

// imageBase64: JPEG data without the "data:" prefix
export const fetchUpdateAvatar = createAsyncThunk(
  "profile/fetchUpdateAvatar",
  async (imageBase64: string, thunkAPI) => {
    try {
      const response = await axiosInstance.put<ApiResponse<ProfileResponse>>(
        "user/profile/me/avatar",
        { imageBase64 }
      );
      return response?.data?.data;
    } catch {
      return thunkAPI.rejectWithValue("No se pudo guardar la foto");
    }
  }
);

export const fetchDeleteAvatar = createAsyncThunk(
  "profile/fetchDeleteAvatar",
  async (_: void, thunkAPI) => {
    try {
      const response = await axiosInstance.delete<ApiResponse<ProfileResponse>>(
        "user/profile/me/avatar"
      );
      return response?.data?.data;
    } catch {
      return thunkAPI.rejectWithValue("No se pudo eliminar la foto");
    }
  }
);

export const profileSlice = createSlice({
  name: "profile",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchProfile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProfile.fulfilled, (state, action) => {
        state.loading = false;
        state.profileData = action.payload;
      })
      .addCase(fetchProfile.rejected, (state, action) => {
        state.loading = false;
        state.error = action?.error?.message || "Something went wrong";
      })
      .addCase(fetchUpdateProfile.pending, (state) => {
        state.loadingUpdate = true;
        state.error = null;
        state.successUpdate = false;
      })
      .addCase(fetchUpdateProfile.fulfilled, (state, action) => {
        state.loadingUpdate = false;
        state.profileData = action.payload;
        state.successUpdate = true;
      })
      .addCase(fetchUpdateProfile.rejected, (state, action) => {
        state.loadingUpdate = false;
        state.error = action?.error?.message || "Something went wrong";
        state.successUpdate = false;
      })
      .addCase(fetchUpdateAvatar.pending, (state) => {
        state.loadingAvatar = true;
      })
      .addCase(fetchUpdateAvatar.fulfilled, (state, action) => {
        state.loadingAvatar = false;
        state.profileData = action.payload;
      })
      .addCase(fetchUpdateAvatar.rejected, (state) => {
        state.loadingAvatar = false;
      })
      .addCase(fetchDeleteAvatar.pending, (state) => {
        state.loadingAvatar = true;
      })
      .addCase(fetchDeleteAvatar.fulfilled, (state, action) => {
        state.loadingAvatar = false;
        state.profileData = action.payload;
      })
      .addCase(fetchDeleteAvatar.rejected, (state) => {
        state.loadingAvatar = false;
      });
  },
});
export default profileSlice.reducer;
