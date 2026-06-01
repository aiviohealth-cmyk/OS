"use client";

import { getUserSettings, updateUserSettings } from "@/lib/api/user-settings";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

export default function ScreenshotSettingsPage() {
  const queryClient = useQueryClient();
  const [isEnabled, setIsEnabled] = useState(false);

  // Load user settings
  const { data: settings, isLoading } = useQuery({
    queryKey: ["userSettings"],
    queryFn: getUserSettings,
  });

  // Update settings when data loads
  useEffect(() => {
    if (settings) {
      setIsEnabled(settings.screenshotOptIn || false);
    }
  }, [settings]);

  // Mutation to update settings
  const updateMutation = useMutation({
    mutationFn: (screenshotOptIn: boolean) => updateUserSettings({ screenshotOptIn }),
    onSuccess: () => {
      // Invalidate and refetch
      queryClient.invalidateQueries({ queryKey: ["userSettings"] });
    },
  });

  const handleToggle = () => {
    const newValue = !isEnabled;
    setIsEnabled(newValue);
    updateMutation.mutate(newValue);
  };

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Screenshot Sharing</h1>
        <p className="text-gray-600 mt-1">
          Manage your screenshot sharing preferences for support requests
        </p>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <h3 className="text-lg font-medium">Allow Screenshot Sharing</h3>
            <p className="text-gray-500 mt-1">
              Enable this to allow sharing screenshots with support when reporting issues.
              Screenshots will only be shared with your explicit consent.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isEnabled}
            disabled={updateMutation.isPending}
            onClick={handleToggle}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--color-info)] focus:ring-offset-2 disabled:opacity-50 ${isEnabled ? "bg-[var(--brand-ink)]" : "bg-gray-200"}`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${isEnabled ? "translate-x-6" : "translate-x-1"}`}
            />
          </button>
        </div>
      </div>

      {isEnabled && (
        <div className="bg-[var(--brand-mist)] border border-[var(--brand-mist)] rounded-lg p-4">
          <h4 className="font-medium text-[var(--brand-ink)]">How it works</h4>
          <ul className="list-disc list-inside text-[var(--brand-slate)] text-sm mt-1 space-y-1">
            <li>Click the screenshot button in the support chat</li>
            <li>Review the screenshot and mask any sensitive information</li>
            <li>Confirm to send the screenshot with your message</li>
          </ul>
        </div>
      )}
    </div>
  );
}
