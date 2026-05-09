"use client";

import { useEffect } from "react";
import { useFeatureOverlay } from "@/components/providers/FeatureOverlayProvider";
import { useDemoMode } from "@/hooks/useDemoMode";

interface FeatureOverlayTriggerProps {
  id: string;
  title: string;
  body: string;
  ctaLabel?: string;
  ctaHref?: string;
}

/**
 * Drop this component anywhere in a page to auto-show a feature overlay
 * the first time a demo-mode user lands there.
 */
export function FeatureOverlayTrigger({
  id,
  title,
  body,
  ctaLabel,
  ctaHref,
}: FeatureOverlayTriggerProps) {
  const isDemo = useDemoMode();
  const { show } = useFeatureOverlay();

  useEffect(() => {
    if (!isDemo) return;
    show({ id, title, body, ctaLabel, ctaHref });
  }, [isDemo, id, title, body, ctaLabel, ctaHref, show]);

  return null;
}
