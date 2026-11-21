import Layout from "@/components/layout";
import Appoinments from "@/screens/appointments";
import Locations from "@/screens/locations";
import Profile from "@/screens/profile";
import React, { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { TAB_INDICES } from "@/constants/tabs";
import LoadingOverlay from "@/components/LoadingOverlay";
import HomeTabBar, { HomeTab } from "@/components/HomeTabBar";
import SignInPrompt from "@/components/SignInPrompt";
import { useDispatch, useSelector } from "react-redux";
import { loadingSelector, sessionDataSelector } from "@/selectors/sessionSelector";
import { appointmentsSelector } from "@/selectors/explorerSelector";
import { getAppointments } from "@/slices/explorerSlice";
import { AppDispatch } from "@/store";
import { isUpcomingVisit } from "@/utils/bookingUtils";
import { useFocusEffect, useLocalSearchParams } from "expo-router";

const HomePage = () => {
  const dispatch = useDispatch<AppDispatch>();
  const isLoading = useSelector(loadingSelector);
  const sessionData = useSelector(sessionDataSelector);
  const appointments = useSelector(appointmentsSelector);
  // "at" changes on every request, so asking for the same tab again still switches to it
  const { tab, at } = useLocalSearchParams<{ tab?: string; at?: string }>();
  const [index, setIndex] = React.useState<number>(TAB_INDICES.LOCATIONS);

  // Other screens can open the home on a tab, e.g. after booking a visit or from the side menu
  React.useEffect(() => {
    if (tab === "appointments") {
      setIndex(TAB_INDICES.APPOINTMENTS);
    } else if (tab === "profile") {
      setIndex(TAB_INDICES.PROFILE);
    }
  }, [tab, at]);

  // Keep the upcoming visits badge fresh; the appointments tab loads them itself
  useFocusEffect(
    React.useCallback(() => {
      if (sessionData && index !== TAB_INDICES.APPOINTMENTS) {
        dispatch(getAppointments());
      }
    }, [sessionData, index, dispatch])
  );

  const upcomingVisits = useMemo(() => {
    if (!sessionData) return 0;
    return (appointments ?? []).filter(isUpcomingVisit).length;
  }, [appointments, sessionData]);

  // Same order for guests and users so TAB_INDICES apply to both
  const tabs: HomeTab[] = [
    {
      key: "appointments",
      label: "Mis visitas",
      icon: "calendar-blank-outline",
      focusedIcon: "calendar-check",
      badge: upcomingVisits,
    },
    {
      key: "locations",
      label: "Explorar",
      icon: "compass-outline",
      focusedIcon: "compass",
      primary: true,
    },
    sessionData
      ? {
          key: "profile",
          label: "Perfil",
          icon: "account-outline",
          focusedIcon: "account",
        }
      : {
          key: "profile",
          label: "Ingresar",
          icon: "login",
          focusedIcon: "login",
        },
  ];

  const goExplore = () => setIndex(TAB_INDICES.LOCATIONS);

  // Tabs stay mounted once opened, so switching back is instant and keeps the scroll.
  // They are reset when the user changes, so no screen keeps another session's data.
  const sessionKey = sessionData?.id ?? "guest";
  const [visited, setVisited] = React.useState({ sessionKey, tabs: [index] });
  const visitedTabs = visited.sessionKey === sessionKey ? visited.tabs : [];
  if (visited.sessionKey !== sessionKey || !visitedTabs.includes(index)) {
    setVisited({ sessionKey, tabs: [...visitedTabs, index] });
  }

  const renderTab = (tabIndex: number) => {
    if (tabIndex === TAB_INDICES.LOCATIONS) {
      return <Locations currentTab={index} />;
    }
    // Guests only see an invitation to sign in in the user tabs
    if (!sessionData) {
      return tabIndex === TAB_INDICES.APPOINTMENTS ? (
        <SignInPrompt
          icon="calendar-heart"
          title="Tus visitas, en un solo lugar"
          message="Inicia sesión para agendar rutas guiadas y seguir el estado de tus visitas."
          benefits={[
            "Reserva en pocos pasos",
            "Un guía profesional asignado a tu grupo",
            "Sigue y cancela tus visitas desde la app",
          ]}
          onExplore={goExplore}
        />
      ) : (
        <SignInPrompt
          icon="account-circle-outline"
          title="Únete a llamaGoExplore"
          message="Crea tu cuenta para reservar visitas guiadas a los mejores senderos."
          benefits={[
            "Agenda visitas en los lugares que te gustan",
            "Elige día, horario y tamaño de tu grupo",
            "Consulta la confirmación y el guía de cada visita",
          ]}
          onExplore={goExplore}
        />
      );
    }
    return tabIndex === TAB_INDICES.APPOINTMENTS ? (
      <Appoinments currentTab={index} onExplore={goExplore} />
    ) : (
      <Profile
        currentTab={index}
        onOpenVisits={() => setIndex(TAB_INDICES.APPOINTMENTS)}
      />
    );
  };

  return (
    <Layout safeAreaEdges={["top", "left", "right"]}>
      <LoadingOverlay visible={isLoading} message="Espere..." />
      <View style={styles.scene} key={sessionKey}>
        {[TAB_INDICES.APPOINTMENTS, TAB_INDICES.LOCATIONS, TAB_INDICES.PROFILE]
          .filter((tabIndex) => visitedTabs.includes(tabIndex))
          .map((tabIndex) => (
            // Inactive tabs are hidden, not unmounted
            <View
              key={tabIndex}
              style={[StyleSheet.absoluteFill, tabIndex !== index && styles.hidden]}
            >
              {renderTab(tabIndex)}
            </View>
          ))}
      </View>
      <HomeTabBar tabs={tabs} index={index} onIndexChange={setIndex} />
    </Layout>
  );
};

const styles = StyleSheet.create({
  scene: {
    flex: 1,
  },
  hidden: {
    display: "none",
  },
});

export default HomePage;
