import { File } from "./File";
import { RoleType } from "./Session";

export interface ProfileResponse {
    id: string;
    name: string;
    email: string;
    phone: string;
    roles?: RoleType[];
    avatar?: File | null;
  }

  export type ProfileUpdateRequest = {
    name?: string;
    email?: string;
    phone?: string;
    password?: string;
    passwordConfirmation?: string;
  };