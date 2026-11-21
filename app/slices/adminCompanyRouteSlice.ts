import {
  Route,
  RouteListResponse,
  RouteCreate,
  RouteUpdate,
} from "@/types/Route";
import axiosInstance from "@/utils/axiosInstance";
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

interface RouteState {
  routesList?: RouteListResponse;
  route?: Route;
  loadingRoutesList: boolean;
  loadingRoute: boolean;
  loadingRouteUpdate: boolean;
  loadingRouteCreate: boolean;
  loadingRouteActive: boolean;
  error: string | null;
}

const initialState: RouteState = {
  routesList: undefined,
  route: undefined,
  loadingRoutesList: false,
  loadingRoute: false,
  loadingRouteUpdate: false,
  loadingRouteCreate: false,
  loadingRouteActive: false,
  error: null,
};

// Creating and updating answer with { status, data }
const unwrapRoute = (body: Route | { data: Route }) =>
  "data" in body ? body.data : body;

export const getRoutes = createAsyncThunk(
  "routes/getAll",
  async (_: void, thunkAPI) => {
    try {
      const response = await axiosInstance.get<RouteListResponse>(
        "admin-company/route"
      );
      return response?.data;
    } catch {
      return thunkAPI.rejectWithValue("Error al obtener las rutas");
    }
  }
);

export const getRoute = createAsyncThunk(
  "routes/getOne",
  async (idRoute: string, thunkAPI) => {
    try {
      const response = await axiosInstance.get<Route>(
        `admin-company/route/${idRoute}`
      );
      return response?.data;
    } catch {
      return thunkAPI.rejectWithValue("Error al obtener la ruta");
    }
  }
);

export const createRoute = createAsyncThunk(
  "routes/createRoute",
  async (route: RouteCreate, thunkAPI) => {
    try {
      const response = await axiosInstance.post<Route | { data: Route }>(
        "admin-company/route",
        route
      );
      return unwrapRoute(response.data);
    } catch {
      return thunkAPI.rejectWithValue("Error al crear la ruta");
    }
  }
);

export const updateRoute = createAsyncThunk(
  "routes/updateRoute",
  async ({ id, imageBase64, ...route }: RouteUpdate, thunkAPI) => {
    try {
      // The API keeps the current photo when no new one is sent
      const response = await axiosInstance.put<Route | { data: Route }>(
        `admin-company/route/${id}`,
        imageBase64 ? { ...route, imageBase64 } : route
      );
      return unwrapRoute(response.data);
    } catch {
      return thunkAPI.rejectWithValue("Error al actualizar la ruta");
    }
  }
);

export const setRouteActive = createAsyncThunk(
  "routes/setRouteActive",
  async ({ id, isActive }: { id: string; isActive: boolean }, thunkAPI) => {
    try {
      const response = await axiosInstance.put<Route | { data: Route }>(
        `admin-company/route/${id}`,
        { isActive }
      );
      return unwrapRoute(response.data);
    } catch {
      return thunkAPI.rejectWithValue("Error al cambiar el estado de la ruta");
    }
  }
);

const replaceInList = (state: RouteState, route: Route) => {
  state.route = route;
  state.routesList = state.routesList?.map((item) =>
    item.id === route.id ? route : item
  );
};

export const routeSlice = createSlice({
  name: "routes",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // Fetch Routes List; the current list stays while refreshing
      .addCase(getRoutes.pending, (state) => {
        state.loadingRoutesList = true;
        state.error = null;
      })
      .addCase(getRoutes.fulfilled, (state, action) => {
        state.loadingRoutesList = false;
        state.routesList = action.payload;
      })
      .addCase(getRoutes.rejected, (state, action) => {
        state.loadingRoutesList = false;
        state.error = action?.error?.message || "Error al obtener las rutas";
      })
      // Fetch Single Route
      .addCase(getRoute.pending, (state) => {
        state.loadingRoute = true;
        state.error = null;
      })
      .addCase(getRoute.fulfilled, (state, action) => {
        state.loadingRoute = false;
        state.route = action.payload;
      })
      .addCase(getRoute.rejected, (state, action) => {
        state.loadingRoute = false;
        state.error = action?.error?.message || "Error al obtener la ruta";
      })
      // Create Route
      .addCase(createRoute.pending, (state) => {
        state.loadingRouteCreate = true;
        state.error = null;
      })
      .addCase(createRoute.fulfilled, (state, action) => {
        state.loadingRouteCreate = false;
        state.route = action.payload;
        state.routesList = state.routesList && [...state.routesList, action.payload];
      })
      .addCase(createRoute.rejected, (state, action) => {
        state.loadingRouteCreate = false;
        state.error = action?.error?.message || "Error al crear la ruta";
      })
      // Update Route
      .addCase(updateRoute.pending, (state) => {
        state.loadingRouteUpdate = true;
        state.error = null;
      })
      .addCase(updateRoute.fulfilled, (state, action) => {
        state.loadingRouteUpdate = false;
        replaceInList(state, action.payload);
      })
      .addCase(updateRoute.rejected, (state, action) => {
        state.loadingRouteUpdate = false;
        state.error = action?.error?.message || "Error al actualizar la ruta";
      })
      // Activate / deactivate
      .addCase(setRouteActive.pending, (state) => {
        state.loadingRouteActive = true;
        state.error = null;
      })
      .addCase(setRouteActive.fulfilled, (state, action) => {
        state.loadingRouteActive = false;
        replaceInList(state, action.payload);
      })
      .addCase(setRouteActive.rejected, (state, action) => {
        state.loadingRouteActive = false;
        state.error = action?.error?.message || "Error al cambiar el estado de la ruta";
      });
  },
});

export default routeSlice.reducer;
