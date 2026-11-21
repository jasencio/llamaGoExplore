import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Snackbar, Text, useTheme } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch } from "@/store";
import {
  errorSelector,
  loadingSelector,
  organizationSelector,
  successOrganizationUpdateSelector,
} from "@/selectors/adminCompanySelector";
import { acknowledgeOrganizationUpdate, getAdminCompanyOrganization } from "@/slices/adminCompanySlice";
import OrganizationDetailCard from "@/components/OrganizationDetailCard";

const OrganizationProfileScreen = () => {
  const router = useRouter();
  const theme = useTheme();
  const dispatch = useDispatch<AppDispatch>();
  const organization = useSelector(organizationSelector);
  const loading = useSelector(loadingSelector);
  const error = useSelector(errorSelector);
  const savedChanges = useSelector(successOrganizationUpdateSelector);
  const [message, setMessage] = useState<string | null>(null);

  const fetchOrganization = React.useCallback(() => {
    dispatch(getAdminCompanyOrganization());
  }, [dispatch]);

  // Fetch when the screen comes into focus (e.g. back from editing)
  useFocusEffect(
    React.useCallback(() => {
      fetchOrganization();
    }, [fetchOrganization])
  );

  // Confirm the changes made in the editor once we are back here
  useEffect(() => {
    if (savedChanges) {
      setMessage("Cambios guardados");
      dispatch(acknowledgeOrganizationUpdate());
    }
  }, [savedChanges, dispatch]);

  if (!organization && error && !loading) {
    return (
      <View style={styles.state}>
        <MaterialCommunityIcons name="cloud-off-outline" size={56} color={theme.colors.primary} style={{ opacity: 0.5 }} />
        <Text variant="titleMedium" style={styles.stateTitle}>
          No pudimos cargar tu organización
        </Text>
        <Button mode="contained" onPress={fetchOrganization}>
          Reintentar
        </Button>
      </View>
    );
  }

  return (
    <>
      <OrganizationDetailCard
        organization={organization}
        onEdit={() => router.push("/home/admin_organization/organizationProfileUpdate")}
      />
      <Snackbar visible={!!message} onDismiss={() => setMessage(null)} duration={3000}>
        {message}
      </Snackbar>
    </>
  );
};

const styles = StyleSheet.create({
  state: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 24,
    backgroundColor: "#F8F6F0",
  },
  stateTitle: {
    fontWeight: "bold",
    color: "#1C1B1F",
    textAlign: "center",
  },
});

export default OrganizationProfileScreen;
