import { router, Stack } from "expo-router";
import { Provider } from "react-redux";
import store, { persistor } from "@/store";
import { PaperProvider } from "react-native-paper";
import { PersistGate } from 'redux-persist/integration/react';
import appTheme from '@/constants/theme';
import { useSelector } from "react-redux";
import { sessionDataSelector, sessionExpiredNoticeSelector } from "@/selectors/sessionSelector";
import { useEffect, useRef } from "react";

import { setAuthHeader, setupAuthRefresh } from "@/utils/axiosInstance";
import { sessionExpired, tokenRefreshed } from "@/slices/loginSlice";

// Renew expired access tokens silently; end the session when the refresh token is rejected
setupAuthRefresh({
  onRefreshed: (session) => store.dispatch(tokenRefreshed(session)),
  onExpired: () => store.dispatch(sessionExpired()),
});

function AppContent() {
  const sessionData = useSelector(sessionDataSelector);
  const sessionExpiredNotice = useSelector(sessionExpiredNoticeSelector);
  const hadSession = useRef(!!sessionData);

  useEffect(() => {
    if (sessionData && sessionData.token) {
      setAuthHeader(sessionData.token);
    }

    // On logout, go back to the home in guest mode
    if (!sessionData && hadSession.current) {
      if (router.canDismiss()) {
        router.dismissAll();
      }
      router.replace("/home");
      // The session expired (not a manual logout): ask the user to sign in again
      if (sessionExpiredNotice) {
        router.push("/login");
      }
    }
    hadSession.current = !!sessionData;
  }, [sessionData, sessionExpiredNotice]);

  return (
    <Stack
      screenOptions={{
        // Same back button on both platforms: chevron/arrow only, without the
        // previous screen's title that iOS shows by default
        headerBackButtonDisplayMode: "minimal",
        headerTintColor: appTheme.colors.primary,
        headerTitleAlign: "center",
        headerTitleStyle: { fontWeight: "bold", color: appTheme.colors.onSurface },
        headerStyle: { backgroundColor: appTheme.colors.surface },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: appTheme.colors.background },
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          headerShown: false,
          gestureEnabled: false,
          animation: 'none'
        }}
      />
      <Stack.Screen
        name="home"
        options={{
          headerShown: false,
          gestureEnabled: false,
          animation: 'none'
        }}
      />
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="signup" options={{ headerShown: false }} />
      <Stack.Screen
        name="forgotpassword"
        options={{ headerShown: false }}
      />

      {/*Explorer */}
      <Stack.Screen name="home/explorer/appointment/appointmentCreate" options={{ title: "Agendar visita" }} />
      <Stack.Screen name="home/explorer/appointment/appointmentDetail" options={{ title: "Tu agendamiento" }} />
      {/* Full-bleed image with its own floating back button */}
      <Stack.Screen name="home/explorer/route/routeList" options={{ headerShown: false }} />
      <Stack.Screen name="home/explorer/route/routeDetail" options={{ headerShown: false }} />

      {/*Guide */}
      <Stack.Screen name="home/guides/assignmentList" options={{ title: "Mis asignaciones" }} />
      <Stack.Screen name="home/guides/assignmentDetail" options={{ title: "Visita" }} />

      {/*Administrador de Organización */}
      <Stack.Screen name="home/admin_organization/organizationProfile" options={{ title: "Mi organización" }} />
      <Stack.Screen name="home/admin_organization/organizationProfileUpdate" options={{ title: "Editar organización" }} />
      <Stack.Screen name="home/admin_organization/routeList" options={{ title: "Rutas" }} />
      <Stack.Screen name="home/admin_organization/guideList" options={{ title: "Guías" }} />
      <Stack.Screen name="home/admin_organization/guideDetail" options={{ title: "Guía" }} />
      <Stack.Screen name="home/admin_organization/appoinmentList" options={{ title: "Agendamientos" }} />
      <Stack.Screen name="home/admin_organization/appointmentDetail" options={{ title: "Agendamiento" }} />
      <Stack.Screen name="home/admin_organization/routeCreate" options={{ title: "Nueva ruta" }} />
      <Stack.Screen name="home/admin_organization/routeEdit" options={{ title: "Editar ruta" }} />
      <Stack.Screen name="home/admin_organization/routeDetail" options={{ title: "Ruta" }} />
      {/*Admin */}
      <Stack.Screen name="home/admin/userList" options={{ title: "Usuarios" }} />
      <Stack.Screen name="home/admin/userDetail" options={{ title: "Usuario" }} />
      <Stack.Screen name="home/admin/organization/organizationList" options={{ title: "Organizaciones" }} />
      <Stack.Screen name="home/admin/organization/organizationDetail" options={{ title: "Organización" }} />
      <Stack.Screen name="home/admin/organization/organizationCreate" options={{ title: "Crear Organización" }} />
      <Stack.Screen name="home/admin/organization/organizationEdit" options={{ title: "Editar Organización" }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <PaperProvider theme={appTheme}>
      <Provider store={store}>
        <PersistGate loading={null} persistor={persistor} onBeforeLift={() => {
          console.log('PersistGate: Before lift');
        }}>
          <AppContent />
        </PersistGate>
      </Provider>
    </PaperProvider>
  );
}
