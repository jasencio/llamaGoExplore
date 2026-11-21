import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axiosInstance from "@/utils/axiosInstance";
import { Appointment } from "@/types/Appointment";
import { fetchLogin, fetchLogout, fetchSignup, sessionExpired } from "@/slices/loginSlice";

interface TouristGuideState {
  // undefined until the first load, so the list can tell loading from empty
  assignments?: Appointment[];
  loadingAssignments: boolean;
  errorAssignments: string | null;
}

const initialState: TouristGuideState = {
  assignments: undefined,
  loadingAssignments: false,
  errorAssignments: null,
};

// Visits the signed-in guide leads
export const getAssignments = createAsyncThunk(
  "touristGuide/getAssignments",
  async (_: void, thunkAPI) => {
    try {
      const response = await axiosInstance.get<Appointment[]>("tourist-guide/appointments");
      return response?.data ?? [];
    } catch {
      return thunkAPI.rejectWithValue("Error al obtener tus asignaciones");
    }
  }
);

const touristGuideSlice = createSlice({
  name: "touristGuide",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // The current list stays while refreshing
      .addCase(getAssignments.pending, (state) => {
        state.loadingAssignments = true;
        state.errorAssignments = null;
      })
      .addCase(getAssignments.fulfilled, (state, action) => {
        state.loadingAssignments = false;
        state.assignments = action.payload;
      })
      .addCase(getAssignments.rejected, (state) => {
        state.loadingAssignments = false;
        state.errorAssignments = "Error al obtener tus asignaciones";
      })
      // Assignments belong to the signed-in guide: drop them whenever the user changes
      .addMatcher(
        (action) =>
          fetchLogout.fulfilled.match(action) ||
          fetchLogout.rejected.match(action) ||
          sessionExpired.match(action) ||
          fetchLogin.fulfilled.match(action) ||
          fetchSignup.fulfilled.match(action),
        (state) => {
          state.assignments = undefined;
        }
      );
  },
});

export default touristGuideSlice.reducer;
