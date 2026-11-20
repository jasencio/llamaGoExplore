import React, { useState } from "react";
import { Snackbar } from "react-native-paper";
import { useRouter } from "expo-router";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch } from "@/store";
import { createOrganization } from "@/slices/organizationSlice";
import { loadingOrganizationCreateSelector } from "@/selectors/organizationSelector";
import OrganizationForm, { OrganizationFormData } from "@/components/OrganizationForm";

const OrganizationCreate = () => {
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();
  const creating = useSelector(loadingOrganizationCreateSelector);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async ({ image, ...data }: OrganizationFormData) => {
    try {
      const created = await dispatch(
        createOrganization({ organization: { ...data, image }, image })
      ).unwrap();
      // Replace the form so going back returns to the list
      router.replace({
        pathname: "/home/admin/organization/organizationDetail",
        params: { id: created.id },
      });
    } catch {
      setMessage("No pudimos crear la organización. Inténtalo de nuevo.");
    }
  };

  return (
    <>
      <OrganizationForm
        isLoading={false}
        isLoadingUpdate={creating}
        onSubmit={handleSubmit}
        submitLabel="Crear organización"
        requireImage
      />
      <Snackbar visible={!!message} onDismiss={() => setMessage(null)} duration={3000}>
        {message}
      </Snackbar>
    </>
  );
};

export default OrganizationCreate;
