"use client";

import { apiClient } from "@/lib/api/client";
import { useState } from "react";

export interface StaffMember {
  id: string;
  name: string;
  title: string;
  qualifications: string[];
  licensedNurse: boolean;
  careAssistant: boolean;
  active: boolean;
  updatedAt: Date;
  role: "GF" | "PDL" | "PFK" | null;
}

const mockStaff: StaffMember[] = [
  {
    id: "1",
    name: "Anna Weber",
    title: "Pflegefachfrau",
    qualifications: ["Altenpflege", "Palliativpflege"],
    licensedNurse: true,
    careAssistant: false,
    active: true,
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    role: "GF",
  },
  {
    id: "2",
    name: "Klaus Mueller",
    title: "Pflegehelfer",
    qualifications: ["Grundpflege"],
    licensedNurse: false,
    careAssistant: true,
    active: true,
    updatedAt: new Date(),
    role: "PDL",
  },
  {
    id: "3",
    name: "Sophia König",
    title: "Pflegefachfrau",
    qualifications: ["Altenpflege", "Wundmanagement", "Palliativpflege"],
    licensedNurse: true,
    careAssistant: false,
    active: true,
    updatedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    role: "PFK",
  },
];

export function useStaff(search?: string) {
  const [data, setData] = useState<StaffMember[]>(mockStaff);
  const isLoading = false;
  const error: Error | null = null;

  const filteredStaff = search
    ? data.filter(
        (s) =>
          s.name.toLowerCase().includes(search.toLowerCase()) ||
          s.title.toLowerCase().includes(search.toLowerCase()) ||
          s.qualifications.some((q) => q.toLowerCase().includes(search.toLowerCase()))
      )
    : data;

  async function updateQualifications(
    id: string,
    qualifications: string[],
    licensedNurse: boolean,
    careAssistant: boolean
  ): Promise<void> {
    setData((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...s,
              qualifications,
              licensedNurse,
              careAssistant,
              updatedAt: new Date(),
            }
          : s
      )
    );

    const allQuals = [
      ...(licensedNurse ? ["Pflegefachkraft"] : []),
      ...(careAssistant ? ["Pflegehelfer"] : []),
      ...qualifications,
    ];
    apiClient.patch(`/api/v1/staff/${id}`, { qualifications: allQuals }).catch(() => {});
  }

  return {
    staff: data,
    filteredStaff,
    isLoading,
    error,
    updateQualifications,
  };
}
