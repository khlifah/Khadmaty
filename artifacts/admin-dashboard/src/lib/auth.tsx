import React, { createContext, useContext, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { translateAuthError } from "@/lib/locale";

interface AdminProfile {
  id: string;
  fullName: string;
  email: string;
  role: string;
}

interface AuthCtx {
  profile: AdminProfile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthCtx | null>(null);

interface ProfileRow {
  id: string;
  full_name: string;
  email: string;
  role: string;
  is_active: boolean;
}

function toAdminProfile(row: ProfileRow): AdminProfile {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    role: row.role,
  };
}

async function readAdminProfile(userId: string): Promise<AdminProfile | null> {
  const [{ data: profileRow, error: profileError }, { data: adminRow, error: adminError }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, email, role, is_active")
      .eq("id", userId)
      .maybeSingle(),
    supabase.from("admins").select("id").eq("user_id", userId).maybeSingle(),
  ]);

  if (profileError) {
    throw new Error(profileError.message);
  }

  if (adminError && adminError.code !== "PGRST116") {
    throw new Error(adminError.message);
  }

  const profile = profileRow as ProfileRow | null;

  if (!profile || !adminRow) {
    return null;
  }

  if (profile.role !== "admin" || profile.is_active === false) {
    return null;
  }

  return toAdminProfile(profile);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function syncProfile(session: Session | null) {
      if (!mounted) return;

      if (!session?.user) {
        setProfile(null);
        setLoading(false);
        return;
      }

      try {
        const adminProfile = await readAdminProfile(session.user.id);
        if (!mounted) return;

        if (!adminProfile) {
          await supabase.auth.signOut();
          if (!mounted) return;
          setProfile(null);
        } else {
          setProfile(adminProfile);
        }
      } catch {
        if (!mounted) return;
        setProfile(null);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    void supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        if (mounted) {
          setProfile(null);
          setLoading(false);
        }
        return;
      }

      void syncProfile(data.session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      void syncProfile(session);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function signIn(email: string, password: string): Promise<string | null> {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return translateAuthError(error.message);
    }

    const userId = data.user?.id ?? data.session?.user.id;
    if (!userId) {
      return "فشل تسجيل الدخول";
    }

    const adminProfile = await readAdminProfile(userId);
    if (!adminProfile) {
      await supabase.auth.signOut();
      setProfile(null);
      return "تم رفض الوصول: الحساب ليس حساب أدمن";
    }

    setProfile(adminProfile);
    return null;
  }

  async function signOut() {
    await supabase.auth.signOut();
    setProfile(null);
  }

  return <Ctx.Provider value={{ profile, loading, signIn, signOut }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be within AuthProvider");
  return ctx;
}
