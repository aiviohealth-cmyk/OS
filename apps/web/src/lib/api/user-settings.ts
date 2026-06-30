import { apiClient } from "./client";

export interface UserSettings {
  screenshotOptIn?: boolean;
  language?: string;
  notifications?: {
    email?: boolean;
    push?: boolean;
    sms?: boolean;
  };
  [key: string]: unknown;
}

interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  active: boolean;
  settings: UserSettings | null;
  lastLoginAt: string | null;
  createdAt: string;
}

export async function getUserSettings(): Promise<UserSettings> {
  const response = await apiClient.get<{ data: UserProfile }>("/api/v1/users/me");
  return response.data.settings ?? {};
}

export async function updateUserSettings(patch: Partial<UserSettings>): Promise<UserSettings> {
  const response = await apiClient.patch<{
    data: { id: string; settings: UserSettings };
  }>("/api/v1/users/me/settings", patch);
  return response.data.settings ?? {};
}

export interface ProfileUpdate {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
}

export async function updateUserProfile(patch: ProfileUpdate): Promise<UserProfile> {
  const response = await apiClient.patch<{ data: UserProfile }>(
    "/api/v1/users/me",
    patch,
  );
  return response.data;
}
