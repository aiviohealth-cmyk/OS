"use client";

import { useState, useEffect } from "react";
import { getStoredUser, type AuthUser } from "@/lib/auth";

export function useAuth(): { user: AuthUser | null; loading: boolean } {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setUser(getStoredUser());
    setLoading(false);
  }, []);

  return { user, loading };
}
