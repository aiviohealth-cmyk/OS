"use client";

import { useEffect, useState } from "react";
import { getStoredUser } from "@/lib/auth";

export function useDemoMode(): boolean {
  const [isDemo, setIsDemo] = useState(false);

  useEffect(() => {
    const user = getStoredUser();
    setIsDemo(user?.isDemoTenant === true);
  }, []);

  return isDemo;
}
