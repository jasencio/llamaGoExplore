import React, { useState } from "react";
import { Snackbar } from "react-native-paper";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch } from "@/store";
import {
  loadingOrganizationActiveSelector,
  organizationSelector,
} from "@/selectors/organizationSelector";
import { getOrganization, setOrganizationActive } from "@/slices/organizationSlice";
import OrganizationDetailCard from "@/components/OrganizationDetailCard";

const OrganizationDetail = () => {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const dispatch = useDispatch<AppDispatch>();
  const storedOrganization = useSelector(organizationSelector);
  const togglingActive = useSelector(loadingOrganizationActiveSelector);
  const [message, setMessage] = useState<string | null>(null);

  // Ignore an organization left in the store by a previous screen
  const organization = storedOrganization?.id === id ? storedOrganization : undefined;

  // Fetch when the screen comes into focus (e.g. back from editing)
  useFocusEffect(
    React.useCallback(() => {
      dispatch(getOrganization(id));
    }, [dispatch, id])
  );

  const toggleActive = async (isActive: boolean) => {
    try {
      await dispatch(setOrganizationActive({ id, isActive })).unwrap();
      setMessage(isActive ? "La organización está activa" : "La organización se desactivó");
    } catch {
      setMessage("No pudimos cambiar el estado. Inténtalo de nuevo.");
    }
  };

  return (
    <>
      <OrganizationDetailCard
        organization={organization}
        onEdit={() =>
          router.push({ pathname: "/home/admin/organization/organizationEdit", params: { id } })
        }
        onToggleActive={toggleActive}
        togglingActive={togglingActive}
      />
      <Snackbar visible={!!message} onDismiss={() => setMessage(null)} duration={3000}>
        {message}
      </Snackbar>
    </>
  );
};

export default OrganizationDetail;
