'use client'

import { useQuery } from '@tanstack/react-query'

export interface StaffMember {
  id: string
  name: string
  title: string
  qualifications: string[]
  licensedNurse: boolean
  careAssistant: boolean
  updatedAt: Date
}

const mockStaff: StaffMember[] = [
  {
    id: '1',
    name: 'Anna Weber',
    title: 'Pflegefachfrau',
    qualifications: ['Altenpflege', 'Palliativpflege'],
    licensedNurse: true,
    careAssistant: false,
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
  },
  {
    id: '2',
    name: 'Klaus Mueller',
    title: 'Pflegehelfer',
    qualifications: ['Grundpflege'],
    licensedNurse: false,
    careAssistant: true,
    updatedAt: new Date(),
  },
  {
    id: '3',
    name: 'Sophia König',
    title: 'Pflegefachfrau',
    qualifications: ['Altenpflege', 'Wundmanagement', 'Palliativpflege'],
    licensedNurse: true,
    careAssistant: false,
    updatedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
  },
]

export function useStaff(search?: string) {
  const { data = mockStaff, isLoading, error } = useQuery({
    queryKey: ['staff', search],
    queryFn: async () => {
      // Replace with API call to /api/v1/staff
      return mockStaff
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  })

  const filteredStaff = search
    ? data.filter(
        (s) =>
          s.name.toLowerCase().includes(search.toLowerCase()) ||
          s.title.toLowerCase().includes(search.toLowerCase()) ||
          s.qualifications.some((q) => q.toLowerCase().includes(search.toLowerCase()))
      )
    : data

  return {
    staff: data,
    filteredStaff,
    isLoading,
    error: error as Error | null,
  }
}
