import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "@/utils/axiosInstance";
import { Appointment } from "@/types/Appointment";

interface AdminCompanyAppointmentsState {
  // undefined until the first load, so the list can tell loading from empty
  appointments?: Appointment[];
  loadingAppointments: boolean;
  errorAppointments: string | null;
  currentAppointment: Appointment | null;
  loadingCurrentAppointment: boolean;
  errorCurrentAppointment: string | null;
  assigningGuide: boolean;
  cancellingAppointment: boolean;
}

const initialState: AdminCompanyAppointmentsState = {
  appointments: undefined,
  loadingAppointments: false,
  errorAppointments: null,
  currentAppointment: null,
  loadingCurrentAppointment: false,
  errorCurrentAppointment: null,
  assigningGuide: false,
  cancellingAppointment: false,
};

export const getAppointments = createAsyncThunk(
  "adminCompanyAppointments/getAppointments",
  async (_: void, thunkAPI) => {
    try {
      const response = await axiosInstance.get<Appointment[]>(
        "admin-company/appointments"
      );
      return response?.data;
    } catch {
      return thunkAPI.rejectWithValue("Error al obtener las citas");
    }
  }
);

export const getAppointment = createAsyncThunk(
  "adminCompanyAppointments/getAppointment",
  async (id: string, thunkAPI) => {
    try {
      const response = await axiosInstance.get<Appointment>(
        `admin-company/appointments/${id}`
      );
      return response?.data;
    } catch {
      return thunkAPI.rejectWithValue("Error al obtener la cita");
    }
  }
);

// Assigning a guide also confirms a pending appointment
export const assignGuideToAppointment = createAsyncThunk(
  "adminCompanyAppointments/assignGuide",
  async ({ appointmentId, guideId }: { appointmentId: string; guideId: string }, thunkAPI) => {
    try {
      const response = await axiosInstance.patch<Appointment>(
        `admin-company/appointments/${appointmentId}/assign-guide/${guideId}`);
      return response?.data;
    } catch {
      return thunkAPI.rejectWithValue("Error al asignar el guía");
    }
  }
);

export const cancelOrganizationAppointment = createAsyncThunk(
  "adminCompanyAppointments/cancel",
  async (appointmentId: string, thunkAPI) => {
    try {
      const response = await axiosInstance.patch<Appointment>(
        `admin-company/appointments/${appointmentId}/cancel`);
      return response?.data;
    } catch {
      return thunkAPI.rejectWithValue("Error al rechazar el agendamiento");
    }
  }
);

const replaceAppointment = (state: AdminCompanyAppointmentsState, appointment: Appointment) => {
  state.currentAppointment = appointment;
  state.appointments = state.appointments?.map((item) =>
    item.id === appointment.id ? appointment : item
  );
};

const adminCompanyAppointmentsSlice = createSlice({
  name: "adminCompanyAppointments",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // The current list stays while refreshing
      .addCase(getAppointments.pending, (state) => {
        state.loadingAppointments = true;
        state.errorAppointments = null;
      })
      .addCase(getAppointments.fulfilled, (state, action) => {
        state.loadingAppointments = false;
        state.appointments = action.payload ?? [];
      })
      .addCase(getAppointments.rejected, (state, action) => {
        state.loadingAppointments = false;
        state.errorAppointments = action?.error?.message || "Error al obtener las citas";
      })
      .addCase(getAppointment.pending, (state) => {
        state.loadingCurrentAppointment = true;
        state.errorCurrentAppointment = null;
      })
      .addCase(getAppointment.fulfilled, (state, action) => {
        state.loadingCurrentAppointment = false;
        state.currentAppointment = action.payload;
      })
      .addCase(getAppointment.rejected, (state, action) => {
        state.loadingCurrentAppointment = false;
        state.errorCurrentAppointment = action?.error?.message || "Error al obtener la cita";
      })
      .addCase(assignGuideToAppointment.pending, (state) => {
        state.assigningGuide = true;
      })
      .addCase(assignGuideToAppointment.fulfilled, (state, action) => {
        state.assigningGuide = false;
        replaceAppointment(state, action.payload);
      })
      .addCase(assignGuideToAppointment.rejected, (state) => {
        state.assigningGuide = false;
      })
      .addCase(cancelOrganizationAppointment.pending, (state) => {
        state.cancellingAppointment = true;
      })
      .addCase(cancelOrganizationAppointment.fulfilled, (state, action) => {
        state.cancellingAppointment = false;
        replaceAppointment(state, action.payload);
      })
      .addCase(cancelOrganizationAppointment.rejected, (state) => {
        state.cancellingAppointment = false;
      });
  },
});

export default adminCompanyAppointmentsSlice.reducer;
