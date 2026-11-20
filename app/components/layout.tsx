import React, { ReactNode, useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { Appbar, useTheme } from "react-native-paper";
import { useRouter } from "expo-router";
import { useSelector } from "react-redux";
import { Edges } from "react-native-safe-area-context";
import CustomSafeAreaView from "./CustomSafeAreaView";
import SideMenu, { getMenuSections } from "./SideMenu";
import { sessionDataSelector } from "@/selectors/sessionSelector";

export interface Props {
  children: ReactNode;
  isHeaderAvailable?: boolean;
  safeAreaEdges?: Edges;
}

const Layout: React.FC<Props> = ({ children, isHeaderAvailable = true, safeAreaEdges }) => {
  const router = useRouter();
  const theme = useTheme();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const sessionData = useSelector(sessionDataSelector);
  // Tourists and guests reach everything from the bottom tabs, so they get no menu
  const hasMenu = getMenuSections(sessionData?.roles ?? []).length > 0;

  return (
    <CustomSafeAreaView edges={safeAreaEdges}>
      <View style={styles.container}>
        {isHeaderAvailable && (
          <Appbar.Header
            statusBarHeight={Platform.OS === "ios" ? 0 : undefined}
            style={styles.header}
          >
            {hasMenu && (
              <Appbar.Action
                icon="menu"
                accessibilityLabel="Abrir menú"
                onPress={() => setIsMenuOpen(true)}
              />
            )}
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
        <View style={styles.content}>{children}</View>
      </View>

      {hasMenu && <SideMenu visible={isMenuOpen} onClose={() => setIsMenuOpen(false)} />}
    </CustomSafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "white",
  },
  content: {
    flex: 1,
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
