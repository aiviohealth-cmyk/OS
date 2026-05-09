"use client";

import { useState } from "react";
import { apiClient } from "@/lib/api/client";

export interface StaffMember {
  id: string;
  name: string;
  title: string;
  qualifications: string[];
  licensedNurse: boolean;
  careAssistant: boolean;
  updatedAt: Date;
}

const mockStaff: StaffMember[] = [
  {
    id: "1",
    name: "Anna Weber",
    title: "Pflegefachfrau",
    qualifications: ["Altenpflege", "Palliativpflege"],
    licensedNurse: true,
    careAssistant: false,
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
  },
  {
    id: "2",
    name: "Klaus Mueller",
    title: "Pflegehelfer",
    qualifications: ["Grundpflege"],
    licensedNurse: false,
    careAssistant: true,
    updatedAt: new Date(),
  },
  {
    id: "3",
    name: "Sophia König",
    title: "Pflegefachfrau",
    qualifications: ["Altenpflege", "Wundmanagement", "Palliativpflege"],
    licensedNurse: true,
    careAssistant: false,
    updatedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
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
<<<<<<< HEAD
          ? { ...s, qualifications, licensedNurse, careAssistant, updatedAt: new Date() }
=======
          ? {
              ...s,
              qualifications,
              licensedNurse,
              careAssistant,
              updatedAt: new Date(),
            }
>>>>>>> develop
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
