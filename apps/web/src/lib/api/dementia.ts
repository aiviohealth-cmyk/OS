import type { DementiaProfile, Biography, CareContinuity } from "@/types/dementia";

const BASE_URL = "/api/v1";

export async function getDementiaProfile(clientId: string): Promise<DementiaProfile | null> {
  try {
    const response = await fetch(`${BASE_URL}/clients/${clientId}/dementia-profile`);
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

export async function saveDementiaProfile(
  clientId: string,
  data: Omit<DementiaProfile, "id" | "clientId" | "createdAt" | "updatedAt">
): Promise<DementiaProfile> {
  const response = await fetch(`${BASE_URL}/clients/${clientId}/dementia-profile`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    throw new Error("Failed to save dementia profile");
  }
  return await response.json();
}

export async function getBiography(clientId: string): Promise<Biography | null> {
  try {
    const response = await fetch(`${BASE_URL}/clients/${clientId}/biography`);
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

export async function saveBiography(clientId: string, content: string): Promise<Biography> {
  const response = await fetch(`${BASE_URL}/clients/${clientId}/biography`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content }),
  });
  if (!response.ok) {
    throw new Error("Failed to save biography");
  }
  return await response.json();
}

export async function updateCareContinuity(
  tourAssignmentId: string,
  data: Partial<CareContinuity>
): Promise<CareContinuity> {
  const response = await fetch(`${BASE_URL}/tour-assignments/${tourAssignmentId}/care-continuity`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    throw new Error("Failed to update care continuity");
  }
  return await response.json();
}

export async function saveDementiaDocumentation(
  tourAssignmentId: string,
  data: { moodStatus?: string; dementiaNote?: string }
): Promise<void> {
  const response = await fetch(`${BASE_URL}/tour-assignments/${tourAssignmentId}/dementia`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    throw new Error("Failed to save dementia documentation");
  }
}
