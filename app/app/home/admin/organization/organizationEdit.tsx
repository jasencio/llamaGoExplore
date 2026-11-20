import React, { useState } from "react";
import { Snackbar } from "react-native-paper";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch } from "@/store";
import { getOrganization, updateOrganization } from "@/slices/organizationSlice";
import {
  loadingOrganizationUpdateSelector,
  organizationSelector,
} from "@/selectors/organizationSelector";
import OrganizationForm, { OrganizationFormData } from "@/components/OrganizationForm";

const OrganizationEdit = () => {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const dispatch = useDispatch<AppDispatch>();
  const storedOrganization = useSelector(organizationSelector);
  const saving = useSelector(loadingOrganizationUpdateSelector);
  const [message, setMessage] = useState<string | null>(null);

  // Ignore an organization left in the store by a previous screen
  const organization = storedOrganization?.id === id ? storedOrganization : undefined;

  useFocusEffect(
    React.useCallback(() => {
      dispatch(getOrganization(id));
    }, [dispatch, id])
  );

  const handleSubmit = async ({ image, ...data }: OrganizationFormData) => {
    if (!organization) return;
    try {
      await dispatch(
        updateOrganization({ organization: { ...organization, ...data, image: organization.image }, image })
      ).unwrap();
      // Back to the detail, which reloads the organization
      router.back();
    } catch {
      setMessage("No pudimos guardar los cambios. Inténtalo de nuevo.");
    }
  };

  return (
    <>
      <OrganizationForm
        organization={organization}
        isLoading={!organization}
        isLoadingUpdate={saving}
        onSubmit={handleSubmit}
        submitLabel="Guardar cambios"
      />
      <Snackbar visible={!!message} onDismiss={() => setMessage(null)} duration={3000}>
        {message}
      </Snackbar>
    </>
  );
};

export default OrganizationEdit;
