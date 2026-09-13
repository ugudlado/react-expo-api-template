import {
  fireEvent,
  render,
  screen,
  waitFor
} from "@testing-library/react-native";
import { Text, Pressable } from "react-native";

import { ApiError } from "@starter/api-client";
import type { User } from "@starter/contracts";
import * as SecureStore from "expo-secure-store";

import {
  AuthProvider,
  secureAuthStorage,
  type AuthApi,
  type AuthSession,
  type AuthStorage,
  useAuth
} from "../src/auth";

jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn()
}));

const user: User = {
  id: "00000000-0000-4000-8000-000000000001",
  email: "user@example.com",
  role: "user",
  createdAt: "2026-01-01T00:00:00.000Z"
};
const saved: AuthSession = {
  accessToken: "old-access",
  refreshToken: "old-refresh",
  user
};

const memoryStorage = (
  initial: AuthSession | null
): AuthStorage & { value: AuthSession | null } => ({
  value: initial,
  read: jest.fn(async () => initial),
  replace: jest.fn(async function (
    this: { value: AuthSession | null },
    value: AuthSession
  ) {
    this.value = value;
  }),
  clear: jest.fn(async function (this: { value: AuthSession | null }) {
    this.value = null;
  })
});

const api = (overrides: Partial<AuthApi> = {}): AuthApi => ({
  login: jest.fn(async () => ({ ...saved })),
  register: jest.fn(async () => ({ ...saved })) as AuthApi["register"],
  logout: jest.fn(async () => undefined),
  me: jest.fn(async () => ({ user })),
  refresh: jest.fn(async () => ({
    accessToken: "new-access",
    refreshToken: "new-refresh",
    user
  })),
  listAnnouncements: jest.fn(async () => ({ announcements: [] })),
  publishAnnouncement: jest.fn(),
  ...overrides
});

function Status() {
  const { status, session, login, register } = useAuth();
  return (
    <>
      <Text>
        {status}:{session?.accessToken ?? "none"}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Run login"
        onPress={() => void login({ email: user.email, password: "password1" })}
      >
        <Text>Run login</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Run register"
        onPress={() =>
          void register({ email: user.email, password: "password1" })
        }
      >
        <Text>Run register</Text>
      </Pressable>
    </>
  );
}

describe("AuthProvider", () => {
  it("restores, refreshes once on expiry, and atomically replaces stored credentials", async () => {
    const storage = memoryStorage(saved);
    const client = api({
      me: jest
        .fn()
        .mockRejectedValueOnce(new ApiError(401, "unauthorized", "expired"))
        .mockResolvedValue({ user })
    });
    await render(
      <AuthProvider api={client} storage={storage}>
        <Status />
      </AuthProvider>
    );

    await waitFor(() =>
      expect(screen.getByText("ready:new-access")).toBeOnTheScreen()
    );
    expect(client.refresh).toHaveBeenCalledTimes(1);
    expect(client.me).toHaveBeenCalledTimes(2);
    expect(storage.value).toEqual({
      accessToken: "new-access",
      refreshToken: "new-refresh",
      user
    });
  });

  it("persists mobile tokens after login", async () => {
    const storage = memoryStorage(null);
    await render(
      <AuthProvider api={api()} storage={storage}>
        <Status />
      </AuthProvider>
    );
    await waitFor(() =>
      expect(screen.getByText("ready:none")).toBeOnTheScreen()
    );
    await fireEvent.press(screen.getByRole("button", { name: "Run login" }));
    await waitFor(() =>
      expect(screen.getByText("ready:old-access")).toBeOnTheScreen()
    );
    expect(storage.value).toEqual(saved);
  });

  it("persists mobile tokens after registration", async () => {
    const storage = memoryStorage(null);
    await render(
      <AuthProvider api={api()} storage={storage}>
        <Status />
      </AuthProvider>
    );
    await waitFor(() =>
      expect(screen.getByText("ready:none")).toBeOnTheScreen()
    );
    await fireEvent.press(screen.getByRole("button", { name: "Run register" }));
    await waitFor(() =>
      expect(screen.getByText("ready:old-access")).toBeOnTheScreen()
    );
    expect(storage.value).toEqual(saved);
  });

  it("removes malformed SecureStore JSON", async () => {
    jest.mocked(SecureStore.getItemAsync).mockResolvedValueOnce("not-json");
    await expect(secureAuthStorage.read()).resolves.toBeNull();
    expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith(
      "signal-desk-session"
    );
  });
});
