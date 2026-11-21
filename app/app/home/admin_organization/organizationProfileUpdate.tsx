import React, { useState } from "react";
import { View } from "react-native";
import { ActivityIndicator, Snackbar } from "react-native-paper";
import { useRouter } from "expo-router";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch } from "@/store";
import { loadingOrganizationUpdateSelector, organizationSelector } from "@/selectors/adminCompanySelector";
import { updateAdminCompanyOrganization } from "@/slices/adminCompanySlice";
import OrganizationForm, { OrganizationFormData } from "@/components/OrganizationForm";

const OrganizationProfileUpdate = () => {
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();
  // Loaded by the profile screen this one is opened from
  const organization = useSelector(organizationSelector);
  const saving = useSelector(loadingOrganizationUpdateSelector);
  const [error, setError] = useState<string | null>(null);

  const save = async ({ image, ...data }: OrganizationFormData) => {
    try {
      await dispatch(updateAdminCompanyOrganization({ organization: data, image })).unwrap();
      router.back();
    } catch {
      setError("No pudimos guardar los cambios. Inténtalo de nuevo.");
    }
  };

  if (!organization) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#F8F6F0" }}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <>
      {/* Activating or deactivating the organization is up to the system admin */}
      <OrganizationForm
        organization={organization}
        isLoading={false}
        isLoadingUpdate={saving}
        onSubmit={save}
        showActiveToggle={false}
      />
      <Snackbar visible={!!error} onDismiss={() => setError(null)} duration={4000}>
        {error}
      </Snackbar>
    </>
  );
};

export default OrganizationProfileUpdate;
