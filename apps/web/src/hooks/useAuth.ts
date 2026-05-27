"use client";

import { type AuthUser, getStoredUser } from "@/lib/auth";
import { useEffect, useState } from "react";

export function useAuth(): { user: AuthUser | null; loading: boolean } {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setUser(getStoredUser());
    setLoading(false);
  }, []);

  return { user, loading };
}
