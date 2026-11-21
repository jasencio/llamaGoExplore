import { useSelector } from "react-redux";
import { sessionDataSelector } from "@/selectors/sessionSelector";
import { RoleType } from "@/types/Session";

// Booking and "Mis visitas" are for tourists. Guests can too: they are asked to sign in.
// Tourist is a role of its own, so staff (guides, admins) never book.
export const useCanBook = () => {
  const sessionData = useSelector(sessionDataSelector);
  return !sessionData || !!sessionData.roles?.includes(RoleType.TOURIST);
};
