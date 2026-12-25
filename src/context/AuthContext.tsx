import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  authApi,
  clearAuthSession,
  getAccessToken,
  setAccessToken,
  type AuthUser,
} from "../lib/authApi.ts";
import type { UserRole } from "../types/index.ts";

const ROLE_STORAGE_KEY = "kalasetu_role";
const TOKEN_STORAGE_KEY = "kalasetu_access_token";

function toAppRole(user: AuthUser | null): UserRole {
  if (!user) return "guest";
  const r = user.activeRole ?? user.role;
  if (r === "BUYER") return "buyer";
  if (r === "SELLER") return "seller";
  if (r === "ADMIN") return "admin";
  return "guest";
}

export interface AuthContextValue {
  user: AuthUser | null;
  role: UserRole;
  activeRole: "SELLER" | "BUYER" | "ADMIN" | null;
  availableRoles: Array<"SELLER" | "BUYER" | "ADMIN">;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (accessToken: string, user: AuthUser) => void;
  logout: () => Promise<void>;
  refreshUser: () => Promise<AuthUser | null>;
  setFallbackRole: (role: UserRole) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [fallbackRole, setFallbackRoleState] = useState<UserRole>(() => {
    try {
      const saved = window.localStorage.getItem(ROLE_STORAGE_KEY) as UserRole | null;
      return saved === "buyer" || saved === "seller" || saved === "admin" ? saved : "guest";
    } catch {
      return "guest";
    }
  });
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(getAccessToken()));

  const persistRole = useCallback((nextRole: UserRole) => {
    setFallbackRoleState(nextRole);
    try {
      if (nextRole === "guest") {
        window.localStorage.removeItem(ROLE_STORAGE_KEY);
      } else {
        window.localStorage.setItem(ROLE_STORAGE_KEY, nextRole);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const clearLocalAuth = useCallback(() => {
    clearAuthSession();
    setUser(null);
    persistRole("guest");
  }, [persistRole]);

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    const token = getAccessToken();
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return null;
    }

    setIsLoading(true);
    try {
      const me = await authApi.getMe();
      setUser(me);
      persistRole(toAppRole(me));
      return me;
    } catch (err) {
      const status = (err as { status?: number }).status;
      if (status === 401) {
        // Best-effort single refresh attempt if backend provides /api/auth/refresh
        const refreshed = await authApi.tryRefreshToken();
        if (refreshed) {
          try {
            const me = await authApi.getMe();
            setUser(me);
            persistRole(toAppRole(me));
            return me;
          } catch {
            clearLocalAuth();
            return null;
          }
        }
        clearLocalAuth();
        return null;
      }
      // Network/transient failure: keep token so a retry works, don't crash UI
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [clearLocalAuth, persistRole]);

  useEffect(() => {
    if (getAccessToken()) {
      void refreshUser();
    } else {
      setIsLoading(false);
    }
  }, [refreshUser]);

  // Cross-tab synchronization via "storage" event
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === TOKEN_STORAGE_KEY) {
        if (!e.newValue) {
          setUser(null);
          setFallbackRoleState("guest");
        } else {
          void refreshUser();
        }
      } else if (e.key === ROLE_STORAGE_KEY) {
        const next = e.newValue as UserRole | null;
        if (!next || next === "guest") {
          setFallbackRoleState("guest");
        } else if (next === "buyer" || next === "seller" || next === "admin") {
          setFallbackRoleState(next);
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [refreshUser]);

  const login = useCallback(
    (accessToken: string, authUser: AuthUser) => {
      setAccessToken(accessToken);
      setUser(authUser);
      persistRole(toAppRole(authUser));
      setIsLoading(false);
    },
    [persistRole]
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Best-effort server logout; always clear client session
    } finally {
      clearLocalAuth();
    }
  }, [clearLocalAuth]);

  const role: UserRole = user ? toAppRole(user) : getAccessToken() ? fallbackRole : "guest";
  const activeRole = user ? (user.activeRole ?? user.role ?? null) : null;
  const availableRoles = user?.availableRoles ?? (activeRole ? [activeRole] : []);
  const isAuthenticated = Boolean(user) || (Boolean(getAccessToken()) && role !== "guest");

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      role,
      activeRole,
      availableRoles,
      isAuthenticated,
      isLoading,
      login,
      logout,
      refreshUser,
      setFallbackRole: persistRole,
    }),
    [user, role, activeRole, availableRoles, isAuthenticated, isLoading, login, logout, refreshUser, persistRole]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return ctx;
}
