import React, { useState } from "react";
import { Snackbar } from "react-native-paper";
import { useRouter } from "expo-router";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch } from "@/store";
import { selectLoadingRouteCreate } from "@/selectors/adminCompanyRouteSelector";
import { createRoute } from "@/slices/adminCompanyRouteSlice";
import RouteForm, { RouteFormData } from "@/components/RouteForm";

const RouteCreateScreen = () => {
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();
  const saving = useSelector(selectLoadingRouteCreate);
  const [error, setError] = useState<string | null>(null);

  const create = async (data: RouteFormData) => {
    try {
      const route = await dispatch(createRoute(data)).unwrap();
      // Show the new route instead of going back to the list
      router.replace({ pathname: "/home/admin_organization/routeDetail", params: { id: route.id } });
    } catch {
      setError("No pudimos crear la ruta. Inténtalo de nuevo.");
    }
  };

  return (
    <>
      <RouteForm saving={saving} onSubmit={create} submitLabel="Crear ruta" requireImage />
      <Snackbar visible={!!error} onDismiss={() => setError(null)} duration={4000}>
        {error}
      </Snackbar>
    </>
  );
};

export default RouteCreateScreen;
