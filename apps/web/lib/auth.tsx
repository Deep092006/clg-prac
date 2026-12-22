// auth state: who is logged in, login/logout, role home
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { api, setAccessToken, get } from "./api";

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: "SUPER_ADMIN" | "STUDENT" | "COLLEGE_DEPARTMENT" | "COMPANY";
  college_id: string | null;
  company_id: string | null;
  must_change_password?: boolean;
}

interface AuthState {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

// where each role lands after login
export function roleHome(role: User["role"]) {
  if (role === "STUDENT") return "/student";
  if (role === "COLLEGE_DEPARTMENT") return "/dept";
  if (role === "COMPANY") return "/company";
  return "/admin";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // on first load, try the refresh cookie
  useEffect(() => {
    async function boot() {
      try {
        const res = await api.post("/auth/refresh");
        setAccessToken(res.data.data.access_token);
        const me = await get<{ user: User }>("/auth/me");
        setUser(me.user);
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    }
    boot();
  }, []);

  async function login(email: string, password: string) {
    const res = await api.post("/auth/signin", { email, password });
    setAccessToken(res.data.data.access_token);
    const me = await get<{ user: User }>("/auth/me");
    setUser(me.user);
    return me.user;
  }

  async function logout() {
    try {
      await api.post("/auth/signout");
    } catch {
      // cookie may already be gone, still log out locally
    }
    setAccessToken(null);
    setUser(null);
    router.push("/login");
  }

  async function refreshUser() {
    const me = await get<{ user: User }>("/auth/me");
    setUser(me.user);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
