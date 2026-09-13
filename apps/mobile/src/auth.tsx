import { ApiError, createApiClient, type ApiClient } from "@starter/api-client";
import {
  TokenResponseSchema,
  type TokenResponse,
  type User
} from "@starter/contracts";
import * as SecureStore from "expo-secure-store";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode
} from "react";

const storageKey = "signal-desk-session";

export type AuthSession = Pick<
  TokenResponse,
  "accessToken" | "refreshToken" | "user"
>;

export type AuthStorage = {
  read: () => Promise<AuthSession | null>;
  replace: (session: AuthSession) => Promise<void>;
  clear: () => Promise<void>;
};

export const secureAuthStorage: AuthStorage = {
  async read() {
    const value = await SecureStore.getItemAsync(storageKey);
    if (!value) return null;
    try {
      const parsed = TokenResponseSchema.safeParse(JSON.parse(value));
      if (parsed.success) return parsed.data;
    } catch {
      // Fall through to remove malformed credentials.
    }
    await SecureStore.deleteItemAsync(storageKey);
    return null;
  },
  replace: (session) =>
    SecureStore.setItemAsync(storageKey, JSON.stringify(session)),
  clear: () => SecureStore.deleteItemAsync(storageKey)
};

export type AuthApi = Pick<
  ApiClient,
  | "login"
  | "register"
  | "logout"
  | "me"
  | "refresh"
  | "listAnnouncements"
  | "publishAnnouncement"
>;
type AuthStatus = "loading" | "ready";

type AuthContextValue = {
  api: AuthApi;
  session: AuthSession | null;
  status: AuthStatus;
  login: (input: { email: string; password: string }) => Promise<void>;
  register: (input: { email: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
  request: <T>(operation: () => Promise<T>) => Promise<T>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const isTokenResponse = (value: unknown): value is TokenResponse =>
  typeof value === "object" &&
  value !== null &&
  "accessToken" in value &&
  "refreshToken" in value;

const asSession = (
  tokens: TokenResponse,
  user: User = tokens.user
): AuthSession => ({
  accessToken: tokens.accessToken,
  refreshToken: tokens.refreshToken,
  user
});

export function AuthProvider({
  children,
  api: injectedApi,
  storage = secureAuthStorage,
  baseUrl = process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://localhost:3000"
}: {
  children: ReactNode;
  api?: AuthApi;
  storage?: AuthStorage;
  baseUrl?: string;
}) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const sessionRef = useRef<AuthSession | null>(null);
  const refreshRef = useRef<Promise<void> | null>(null);
  const getAccessToken = useCallback(() => sessionRef.current?.accessToken, []);
  const api = useMemo<AuthApi>(
    () =>
      injectedApi ??
      // eslint-disable-next-line react-hooks/refs -- createApiClient stores the getter; it never invokes it during render.
      createApiClient({
        baseUrl,
        clientPlatform: "mobile",
        getAccessToken
      }),
    [baseUrl, getAccessToken, injectedApi]
  );

  const replace = useCallback(
    async (next: AuthSession) => {
      await storage.replace(next);
      sessionRef.current = next;
      setSession(next);
    },
    [storage]
  );

  const clear = useCallback(async () => {
    await storage.clear();
    sessionRef.current = null;
    setSession(null);
  }, [storage]);

  const refresh = useCallback(async () => {
    if (refreshRef.current) return refreshRef.current;
    const current = sessionRef.current;
    if (!current)
      throw new ApiError(401, "unauthorized", "Authentication required");
    const pending = (async () => {
      try {
        await replace(
          asSession(await api.refresh({ refreshToken: current.refreshToken }))
        );
      } catch (error) {
        await clear();
        throw error;
      } finally {
        refreshRef.current = null;
      }
    })();
    refreshRef.current = pending;
    return pending;
  }, [api, clear, replace]);

  useEffect(() => {
    let active = true;
    const restore = async () => {
      try {
        const saved = await storage.read();
        if (!saved) return;
        sessionRef.current = saved;
        if (active) setSession(saved);
        try {
          const { user } = await api.me();
          await replace({ ...saved, user });
        } catch (error) {
          if (!(error instanceof ApiError) || error.status !== 401) throw error;
          await refresh();
          const { user } = await api.me();
          const refreshed = sessionRef.current;
          if (refreshed) await replace({ ...refreshed, user });
        }
      } catch {
        await clear();
      } finally {
        if (active) setStatus("ready");
      }
    };
    void restore();
    return () => {
      active = false;
    };
  }, [api, clear, refresh, replace, storage]);

  const login = useCallback(
    async (input: { email: string; password: string }) => {
      const result = await api.login(input);
      if (!isTokenResponse(result))
        throw new Error("Mobile sign-in did not return session tokens.");
      await replace(asSession(result));
    },
    [api, replace]
  );

  const register = useCallback(
    async (input: { email: string; password: string }) => {
      const result = await api.register(input);
      if (!isTokenResponse(result))
        throw new Error("Mobile registration did not return session tokens.");
      await replace(asSession(result));
    },
    [api, replace]
  );

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      await clear();
    }
  }, [api, clear]);

  const request = useCallback(
    async <T,>(operation: () => Promise<T>) => {
      try {
        return await operation();
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 401) throw error;
        await refresh();
        try {
          return await operation();
        } catch (retryError) {
          if (retryError instanceof ApiError && retryError.status === 401)
            await clear();
          throw retryError;
        }
      }
    },
    [clear, refresh]
  );

  const value = useMemo(
    () => ({ api, session, status, login, register, logout, request }),
    [api, login, logout, register, request, session, status]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
};
