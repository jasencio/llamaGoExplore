import { describe, expect, it, jest } from "@jest/globals";

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock")
);
jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

import { rootReducer } from "@/store";
import { fetchLogin, fetchLogout, sessionExpired } from "@/slices/loginSlice";
import { getAssignments } from "@/slices/touristGuideSlice";
import { fetchUsers } from "@/slices/usersSlice";

const session = { id: "user-1", name: "Ana", email: "ana@example.com", roles: [], token: "t", expiresIn: 60 };

// A signed-in user with data loaded in a few slices
const signedInState = () => {
  let state = rootReducer(undefined, { type: "@@init" });
  state = rootReducer(state, { type: fetchLogin.fulfilled.type, payload: session });
  state = rootReducer(state, {
    type: fetchUsers.fulfilled.type,
    payload: [{ id: "u2", name: "Otro", email: "otro@example.com", phone: "" }],
  });
  state = rootReducer(state, { type: getAssignments.fulfilled.type, payload: [{ id: "a1" }] });
  return state;
};

describe("rootReducer", () => {
  it("clears every slice but the session when signing out", () => {
    const state = rootReducer(signedInState(), { type: fetchLogout.fulfilled.type });
    const empty = rootReducer(undefined, { type: "@@init" });

    expect(state.users).toEqual(empty.users);
    expect(state.touristGuide).toEqual(empty.touristGuide);
    expect(state.session.sessionData).toBeUndefined();
  });

  it("clears the data and keeps the expiry notice when the session expires", () => {
    const state = rootReducer(signedInState(), sessionExpired());

    expect(state.users.usersList).toBeUndefined();
    expect(state.touristGuide.assignments).toBeUndefined();
    expect(state.session.sessionExpiredNotice).toBe(true);
  });

  it("starts fresh when another account signs in", () => {
    const state = rootReducer(signedInState(), {
      type: fetchLogin.fulfilled.type,
      payload: { ...session, id: "user-2" },
    });

    expect(state.users.usersList).toBeUndefined();
    expect(state.session.sessionData?.id).toBe("user-2");
  });

  it("keeps the data on other actions", () => {
    const state = rootReducer(signedInState(), { type: "something/else" });

    expect(state.users.usersList).toHaveLength(1);
    expect(state.touristGuide.assignments).toHaveLength(1);
  });
});
