"use client";
import { createContext, useContext, useEffect, useState } from "react";

export type Role = "admin" | "viewer";
export const DEMO_USERS = [
  { email: "admin@datastraw.demo", password: "Admin@123", role: "admin" as Role, label: "Admin (can edit)" },
  { email: "viewer@datastraw.demo", password: "Viewer@123", role: "viewer" as Role, label: "Viewer (read-only)" },
];
type User = { email: string; role: Role };
type Ctx = {
  user: User | null;
  ready: boolean;
  canEdit: boolean;
  login: (email: string, password: string) => boolean;
  logout: () => void;
};
const AuthContext = createContext<Ctx | null>(null);
const KEY = "roster-auth-v1";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const u = JSON.parse(raw) as User;
        if (DEMO_USERS.some((d) => d.email === u.email && d.role === u.role)) setUser(u);
      }
    } catch {}
    setReady(true);
  }, []);

  const login = (email: string, password: string) => {
    const found = DEMO_USERS.find(
      (d) => d.email === email.trim().toLowerCase() && d.password === password,
    );
    if (!found) return false;
    const u = { email: found.email, role: found.role };
    setUser(u);
    try {
      localStorage.setItem(KEY, JSON.stringify(u));
    } catch {}
    return true;
  };
  const logout = () => {
    setUser(null);
    try {
      localStorage.removeItem(KEY);
    } catch {}
  };

  return (
    <AuthContext.Provider value={{ user, ready, canEdit: user?.role === "admin", login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
