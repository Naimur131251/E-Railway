"use client";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { authClient, useSession } from "@/lib/auth-client";
import type { Role, User } from "@/lib/types";

interface AuthCtx {
  user: User | null;
  loading: boolean;
  setUser: (u: User | null) => void;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}
const Ctx = createContext<AuthCtx>({
  user: null, loading: true, setUser: () => {}, refresh: async () => {}, logout: async () => {},
});
export const useAuth = () => useContext(Ctx);

function mapUser(u: {
  id: string; name: string; email: string;
  role?: string | null; phoneNumber?: string | null;
}): User {
  const synthetic = u.email?.endsWith("@passenger.erailway.local");
  return {
    id: u.id,
    name: u.name,
    phone: u.phoneNumber || "",
    email: synthetic ? "" : u.email || "",
    role: ((u.role as Role) || "passenger") as Role,
  };
}

export default function AuthProvider({ children }: { children: ReactNode }) {
  const { data: session, isPending, refetch } = useSession();
  const [override, setOverride] = useState<User | null | undefined>(undefined);

  const user = useMemo<User | null>(() => {
    if (override !== undefined) return override;
    return session?.user ? mapUser(session.user) : null;
  }, [override, session]);

  const refresh = useCallback(async () => {
    setOverride(undefined);
    await refetch();
  }, [refetch]);

  const setUser = useCallback((u: User | null) => setOverride(u), []);

  const logout = useCallback(async () => {
    try { await authClient.signOut(); } catch { /* ignore */ }
    setOverride(null);
    await refetch().catch(() => {});
  }, [refetch]);

  return (
    <Ctx.Provider value={{ user, loading: isPending && override === undefined, setUser, refresh, logout }}>
      {children}
    </Ctx.Provider>
  );
}
