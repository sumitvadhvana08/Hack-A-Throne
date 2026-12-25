const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080"
).replace(/\/+$/, "");

const TOKEN_STORAGE_KEY = "kalasetu_access_token";

export type BackendAuthRole = "SELLER" | "BUYER" | "ADMIN";
export type BackendAuthProvider = "GOOGLE" | "EMAIL_OTP" | "BOTH";

export interface AuthUser {
  id: number;
  fullName: string | null;
  email: string;
  profilePictureUrl: string | null;
  role: BackendAuthRole | null;
  activeRole?: BackendAuthRole | null;
  availableRoles?: BackendAuthRole[];
  authProvider: BackendAuthProvider;
  emailVerified: boolean;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresInMs: number;
  needsRoleSelection: boolean;
  user: AuthUser;
}

export interface ApiMessageResponse {
  success: boolean;
  message: string;
  cooldownSeconds?: number;
  timestamp: string;
}

export function getAccessToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAccessToken(token: string): void {
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignore storage errors
  }
}

export function clearAuthSession(): void {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

async function authFetch<T>(
  path: string,
  options?: RequestInit,
  includeAuth = true
): Promise<T> {
  const token = includeAuth ? getAccessToken() : null;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options?.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: "include",
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(
      (data as { message?: string }).message || `Request failed (${res.status})`
    ) as Error & { status?: number; code?: string; retryAfterSeconds?: number };
    err.status = res.status;
    err.code = (data as { code?: string }).code;
    err.retryAfterSeconds = (data as { retryAfterSeconds?: number }).retryAfterSeconds;
    throw err;
  }
  return data as T;
}

export const authApi = {
  baseUrl: API_BASE_URL,

  getGoogleAuthUrl: (role?: "seller" | "buyer" | null) => {
    const query = role ? `?role=${role}` : "";
    return `${API_BASE_URL}/oauth2/authorization/google${query}`;
  },

  register: (payload: {
    fullName: string;
    email: string;
    password: string;
    role: "SELLER" | "BUYER";
  }) =>
    authFetch<{
      status?: string;
      requiresOtp: boolean;
      email: string;
      purpose: string;
      role?: BackendAuthRole;
      message: string;
      cooldownSeconds?: number;
    }>(
      "/api/auth/register",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      false
    ),

  login: async (payload: { email: string; password: string; role?: "SELLER" | "BUYER" }) => {
    const res = await authFetch<{
      requiresOtp: boolean;
      accessToken?: string;
      tokenType?: string;
      expiresInMs?: number;
      needsRoleSelection?: boolean;
      user?: AuthUser;
      email?: string;
      purpose?: string;
      message?: string;
      cooldownSeconds?: number;
    }>(
      "/api/auth/login",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      false
    );
    if (!res.requiresOtp && res.accessToken) {
      setAccessToken(res.accessToken);
    }
    return res;
  },

  sendOtp: (payload: { email: string; role?: "SELLER" | "BUYER"; fullName?: string }) =>
    authFetch<ApiMessageResponse>(
      "/api/auth/otp/send",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      false
    ),

  resendOtp: (payload: { email: string; role?: "SELLER" | "BUYER"; fullName?: string }) =>
    authFetch<ApiMessageResponse>(
      "/api/auth/otp/resend",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      false
    ),

  verifyOtp: async (payload: {
    email: string;
    otp: string;
    role?: "SELLER" | "BUYER";
    fullName?: string;
  }) => {
    const res = await authFetch<AuthResponse>(
      "/api/auth/otp/verify",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      false
    );
    setAccessToken(res.accessToken);
    return res;
  },

  exchangeOAuthCode: async (code: string) => {
    const res = await authFetch<AuthResponse>(
      "/api/auth/oauth2/exchange",
      {
        method: "POST",
        body: JSON.stringify({ code }),
      },
      false
    );
    setAccessToken(res.accessToken);
    return res;
  },

  selectRole: async (role: "SELLER" | "BUYER") => {
    const res = await authFetch<AuthResponse>("/api/auth/role", {
      method: "POST",
      body: JSON.stringify({ role }),
    });
    setAccessToken(res.accessToken);
    return res;
  },

  getMe: () => authFetch<AuthUser>("/api/auth/me"),

  tryRefreshToken: async (): Promise<string | null> => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });
      if (!res.ok) return null;
      const data = (await res.json().catch(() => null)) as { accessToken?: string } | null;
      if (!data?.accessToken) return null;
      setAccessToken(data.accessToken);
      return data.accessToken;
    } catch {
      return null;
    }
  },

  logout: async (): Promise<void> => {
    try {
      const token = getAccessToken();
      await fetch(`${API_BASE_URL}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
    } catch {
      // Ignore network/404 if backend uses stateless JWT logout
    }
  },
};
