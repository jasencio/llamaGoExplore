import React, { ReactNode, useState } from "react";
import {
  StyleSheet,
  View,
  TouchableWithoutFeedback,
  Keyboard,
  Platform,
} from "react-native";
import { Appbar, Drawer, useTheme } from "react-native-paper";
import CustomSafeAreaView from "./CustomSafeAreaView";
import { useRouter } from "expo-router";
// import { usePathname } from "expo-router";
import { useSelector } from "react-redux";
import { sessionDataSelector } from "@/selectors/sessionSelector";
import { RoleType, TokenResponse } from "@/types/Session";
import { useDispatch } from "react-redux";
import { fetchLogout } from "@/slices/loginSlice";
import { AppDispatch } from "@/store";

import { Edges } from "react-native-safe-area-context";

export interface Props {
  children: ReactNode;
  isHeaderAvailable?: boolean;
  safeAreaEdges?: Edges;
}

const Layout: React.FC<Props> = ({ children, isHeaderAvailable = true, safeAreaEdges }) => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const theme = useTheme();
  // const pathname = usePathname();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [active, setActive] = useState("home");
  const sessionData = useSelector(sessionDataSelector);

  // Close drawer when clicking outside
  const handleOutsidePress = () => {
    if (isDrawerOpen) {
      setIsDrawerOpen(false);
    }
    Keyboard.dismiss(); // Hide keyboard if open
  };

  // useEffect(() => {
  //   if (pathname.includes("/users")) setActive("users");
  //   else if (pathname.includes("/routes")) setActive("routes");
  //   else if (pathname.includes("/guides")) setActive("guides");
  //   else if (pathname.includes("/scheduling")) setActive("scheduling");
  //   else if (pathname.includes("/assignmentList")) setActive("assignments");
  //   else setActive("home"); // Default
  // }, [pathname]);

  return (
    <CustomSafeAreaView edges={safeAreaEdges}>
      {/* Detects outside taps, but allows scrolling inside children */}
      <TouchableWithoutFeedback onPress={handleOutsidePress} accessible={false}>
        <View style={styles.container}>
          {/* Header with Drawer Toggle */}
          {isHeaderAvailable && (
            <Appbar.Header
              statusBarHeight={Platform.OS === "ios" ? 0 : undefined}
              style={styles.header}
            >
              <Appbar.Action
                icon="menu"
                onPress={() => setIsDrawerOpen(!isDrawerOpen)}
              />
              <Appbar.Content
                title="llamaGoExplore"
                titleStyle={[styles.headerTitle, { color: theme.colors.primary }]}
              />
              {!sessionData && (
                <Appbar.Action
                  icon="login"
                  accessibilityLabel="Iniciar sesión"
                  onPress={() => router.push("/login")}
                />
              )}
            </Appbar.Header>
          )}
          {/* Ensures children can scroll while keeping touch detection */}
          <View style={styles.content}>{children}</View>

          {/* Overlay to detect clicks outside */}
          {isDrawerOpen && <View style={styles.overlay} />}

          {/* Drawer Menu (Visible when open) */}
          {isDrawerOpen && (
            <View style={styles.drawerContainer}>



              {sessionData?.roles.includes(RoleType.ADMIN_SYSTEM) && (<>
                <Drawer.Section title="Administrador">
                  <Drawer.Item
                    label="Usuarios"
                    icon="account-multiple"
                    active={active === "users"}
                    onPress={() => {
                      //setActive("users");
                      setIsDrawerOpen(false);
                      router.push("/home/admin/userList");
                    }}
                  />
                  <Drawer.Item
                    label="Organizaciones"
                    icon="domain"
                    active={active === "organizations"}
                    onPress={() => {
                      //setActive("organizations");
                      setIsDrawerOpen(false);
                      router.push("/home/admin/organization/organizationList");
                    }}
                  />
                </Drawer.Section>
                <Drawer.Section title="Gestión de organización">
                  <Drawer.Item
                    label="Organización"
                    icon="domain"
                    active={active === "organizations"}
                    onPress={() => {
                      //setActive("organizations");
                      setIsDrawerOpen(false);
                      router.push("/home/admin_organization/organizationProfile");
                    }}
                  />
                  <Drawer.Item
                    label="Rutas"
                    icon="compass"
                    active={active === "routes"}
                    onPress={() => {
                      //setActive("routes");
                      setIsDrawerOpen(false);
                      router.push("/home/admin_organization/routeList");
                    }}
                  />

                  <Drawer.Item
                    label="Guías"
                    icon="account-multiple"
                    active={active === "guides"}
                    onPress={() => {
                      //setActive("guides");
                      setIsDrawerOpen(false);
                      router.push("/home/admin_organization/guideList");
                    }}
                  />
                  <Drawer.Item
                    label="Agendamientos"
                    icon="calendar-blank-multiple"
                    active={active === "scheduling"}
                    onPress={() => {
                      //setActive("scheduling");
                      setIsDrawerOpen(false);
                      router.push("/home/admin_organization/appoinmentList");
                    }}
                  />
                </Drawer.Section>
              </>
              )}
              {sessionData?.roles.includes(RoleType.TOURIST_GUIDE) && (<>
                <Drawer.Section title="Guía">
                  <Drawer.Item
                    label="Asignaciones"
                    icon="calendar-alert"
                    active={active === "assignments"}
                    onPress={() => {
                      //setActive("assignments");
                      setIsDrawerOpen(false);
                      router.push("/home/guides/assignmentList");

                    }}
                  />
                </Drawer.Section>
              </>
              )}
              {sessionData ? (
                <Drawer.Item
                  label="Cerrar sesión"
                  icon="logout"
                  onPress={() => {
                    setIsDrawerOpen(false);
                    dispatch(fetchLogout());
                  }}
                />
              ) : (<>
                <Drawer.Item
                  label="Iniciar sesión"
                  icon="login"
                  onPress={() => {
                    setIsDrawerOpen(false);
                    router.push("/login");
                  }}
                />
                <Drawer.Item
                  label="Crear cuenta"
                  icon="account-plus"
                  onPress={() => {
                    setIsDrawerOpen(false);
                    router.push("/signup");
                  }}
                />
              </>
              )}
            </View>
          )}
        </View>
      </TouchableWithoutFeedback>
    </CustomSafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "white",
  },
  content: {
    flex: 1, // Allows children to expand & scroll properly
  },
  drawerContainer: {
    position: "absolute",
    left: 0,
    width: 250,
    backgroundColor: "white",
    height: "100%",
    zIndex: 2,
    elevation: 4,
    paddingTop: 20,
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    backgroundColor: "rgba(0, 0, 0, 0.3)", // Semi-transparent background
    zIndex: 1,
  },
  header: {
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#F0EDE6",
  },
  headerTitle: {
    fontWeight: "bold",
  },
});

export default Layout;