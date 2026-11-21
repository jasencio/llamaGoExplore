import { combineReducers, configureStore, UnknownAction } from '@reduxjs/toolkit';
import SessionReducer, { fetchLogin, fetchLogout, fetchSignup, sessionExpired } from '@/slices/loginSlice';
import { FLUSH, PAUSE, PERSIST, persistReducer, persistStore, PURGE, REGISTER, REHYDRATE } from 'redux-persist';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ProfileReducer from '@/slices/profileSlice';
import UsersReducer from '@/slices/usersSlice';
import OrganizationsReducer from '@/slices/organizationSlice';
import ExplorerReducer from '@/slices/explorerSlice';
import AdminCompanyReducer from '@/slices/adminCompanySlice';
import AdminCompanyRouteReducer from '@/slices/adminCompanyRouteSlice';
import AdminCompanyGuideReducer from '@/slices/adminCompanyGuideSlice';
import AdminCompanyAppointmentsReducer from '@/slices/adminCompanyAppoinmentsSlice';
import TouristGuideReducer from '@/slices/touristGuideSlice';
import { thunk } from 'redux-thunk';

const persistConfig = {
  key: 'root',
  storage: AsyncStorage,
  whitelist: ['session', 'profile', 'users', 'organizations', 'adminCompany', 'adminCompanyRoute', 'adminCompanyGuide', 'adminCompanyAppointments'],
};

const appReducer = combineReducers({
  session: SessionReducer,
  profile: ProfileReducer,
  users: UsersReducer,
  organizations: OrganizationsReducer,
  explorer: ExplorerReducer,
  adminCompany: AdminCompanyReducer,
  adminCompanyRoute: AdminCompanyRouteReducer,
  adminCompanyGuide: AdminCompanyGuideReducer,
  adminCompanyAppointments: AdminCompanyAppointmentsReducer,
  touristGuide: TouristGuideReducer,
});

// Signing out, the session expiring or an account signing in
const changesUser = (action: UnknownAction) =>
  fetchLogout.fulfilled.match(action) ||
  fetchLogout.rejected.match(action) ||
  sessionExpired.match(action) ||
  fetchLogin.fulfilled.match(action) ||
  fetchSignup.fulfilled.match(action);

// Every slice but the session starts over when the user changes, so nobody sees the previous
// user's profile, lists or visits; persisted slices are overwritten with the empty state too
export const rootReducer: typeof appReducer = (state, action) =>
  appReducer(state && changesUser(action) ? { session: state.session } : state, action);

const persistedReducer = persistReducer(persistConfig, rootReducer);

// Create store
export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        // 👇 Ignore redux-persist actions
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }),
});

// Create persistor
export const persistor = persistStore(store);
export default store;

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;