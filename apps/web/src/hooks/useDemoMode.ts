"use client";

import { getStoredUser } from "@/lib/auth";
import { useEffect, useState } from "react";

export function useDemoMode(): boolean {
  const [isDemo, setIsDemo] = useState(false);

  useEffect(() => {
    const user = getStoredUser();
    setIsDemo(user?.isDemoTenant === true);
  }, []);

  return isDemo;
}
