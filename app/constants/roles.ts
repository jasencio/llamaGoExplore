import { RoleType } from "@/types/Session";

// Labels shown to users for each role
export const ROLE_LABELS: Record<RoleType, string> = {
  [RoleType.TOURIST]: "Turista",
  [RoleType.TOURIST_GUIDE]: "Guía",
  [RoleType.ADMIN_COMPANY]: "Admin. de organización",
  [RoleType.ADMIN_SYSTEM]: "Administrador",
};
