import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { ActivityIndicator, Snackbar } from "react-native-paper";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch } from "@/store";
import { selectLoadingRouteUpdate, selectRoute } from "@/selectors/adminCompanyRouteSelector";
import { getRoute, updateRoute } from "@/slices/adminCompanyRouteSlice";
import RouteForm, { RouteFormData } from "@/components/RouteForm";

const RouteEditScreen = () => {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const dispatch = useDispatch<AppDispatch>();
  const storedRoute = useSelector(selectRoute);
  const saving = useSelector(selectLoadingRouteUpdate);
  const [error, setError] = useState<string | null>(null);

  // Ignore a route left in the store by a previous screen
  const route = storedRoute?.id === id ? storedRoute : undefined;

  useEffect(() => {
    dispatch(getRoute(id));
  }, [dispatch, id]);

  const save = async (data: RouteFormData) => {
    try {
      await dispatch(updateRoute({ ...data, id })).unwrap();
      router.back();
    } catch {
      setError("No pudimos guardar los cambios. Inténtalo de nuevo.");
    }
  };

  if (!route) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#F8F6F0" }}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <>
      <RouteForm route={route} saving={saving} onSubmit={save} />
      <Snackbar visible={!!error} onDismiss={() => setError(null)} duration={4000}>
        {error}
      </Snackbar>
    </>
  );
};

export default RouteEditScreen;
