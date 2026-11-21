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
import { useCanBook } from "@/hooks/useCanBook";

const HomePage = () => {
  const dispatch = useDispatch<AppDispatch>();
  const isLoading = useSelector(loadingSelector);
  const sessionData = useSelector(sessionDataSelector);
  const appointments = useSelector(appointmentsSelector);
  // "at" changes on every request, so asking for the same tab again still switches to it
  const { tab, at } = useLocalSearchParams<{ tab?: string; at?: string }>();
  const [index, setIndex] = React.useState<number>(TAB_INDICES.LOCATIONS);
  // "Mis visitas" is for accounts that book; staff without the tourist role don't see it
  const showVisits = useCanBook();

  // Other screens can open the home on a tab, e.g. after booking a visit or from the side menu
  React.useEffect(() => {
    if (tab === "appointments" && showVisits) {
      setIndex(TAB_INDICES.APPOINTMENTS);
    } else if (tab === "profile") {
      setIndex(TAB_INDICES.PROFILE);
    }
  }, [tab, at, showVisits]);

  // Leave the visits tab if the account stops being able to see it (e.g. another user signs in)
  if (!showVisits && index === TAB_INDICES.APPOINTMENTS) {
    setIndex(TAB_INDICES.LOCATIONS);
  }

  // Keep the upcoming visits badge fresh; the appointments tab loads them itself
  useFocusEffect(
    React.useCallback(() => {
      if (sessionData && showVisits && index !== TAB_INDICES.APPOINTMENTS) {
        dispatch(getAppointments());
      }
    }, [sessionData, showVisits, index, dispatch])
  );

  const upcomingVisits = useMemo(() => {
    if (!sessionData || !showVisits) return 0;
    return (appointments ?? []).filter(isUpcomingVisit).length;
  }, [appointments, sessionData, showVisits]);

  // Every tab keeps its TAB_INDICES id; the bar only shows the ones this account uses
  const allTabs: (HomeTab & { id: number })[] = [
    {
      id: TAB_INDICES.APPOINTMENTS,
      key: "appointments",
      label: "Mis visitas",
      icon: "calendar-blank-outline",
      focusedIcon: "calendar-check",
      badge: upcomingVisits,
    },
    {
      id: TAB_INDICES.LOCATIONS,
      key: "locations",
      label: "Explorar",
      icon: "compass-outline",
      focusedIcon: "compass",
      primary: true,
    },
    sessionData
      ? {
          id: TAB_INDICES.PROFILE,
          key: "profile",
          label: "Perfil",
          icon: "account-outline",
          focusedIcon: "account",
        }
      : {
          id: TAB_INDICES.PROFILE,
          key: "profile",
          label: "Ingresar",
          icon: "login",
          focusedIcon: "login",
        },
  ];
  const tabs = allTabs.filter((item) => item.id !== TAB_INDICES.APPOINTMENTS || showVisits);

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
        onOpenVisits={showVisits ? () => setIndex(TAB_INDICES.APPOINTMENTS) : undefined}
      />
    );
  };

  return (
    <Layout safeAreaEdges={["top", "left", "right"]}>
      <LoadingOverlay visible={isLoading} message="Espere..." />
      <View style={styles.scene} key={sessionKey}>
        {tabs
          .map((item) => item.id)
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
      <HomeTabBar
        tabs={tabs}
        index={tabs.findIndex((item) => item.id === index)}
        onIndexChange={(position) => setIndex(tabs[position].id)}
      />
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
