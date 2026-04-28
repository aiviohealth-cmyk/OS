'use client'

import { useQuery } from '@tanstack/react-query'

export interface Contract {
  id: string
  patientName: string
  sgbType: 'SGB XI' | 'SGB V' | 'SGB XII' | 'Privatversichert'
  status: 'Aktiv' | 'Auslaufend' | 'Beendet'
  startDate: string
  endDate?: string
  updatedAt: Date
}

const mockContracts: Contract[] = [
  {
    id: '1',
    patientName: 'Maria Schmidt',
    sgbType: 'SGB XI',
    status: 'Aktiv',
    startDate: '2025-01-15',
    updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
  },
  {
    id: '2',
    patientName: 'Hans Mueller',
    sgbType: 'SGB V',
    status: 'Aktiv',
    startDate: '2024-06-01',
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
  },
  {
    id: '3',
    patientName: 'Grete Hoffman',
    sgbType: 'SGB XI',
    status: 'Auslaufend',
    startDate: '2024-03-01',
    endDate: '2026-06-30',
    updatedAt: new Date(),
  },
]

export function useContracts(search?: string) {
  const { data = mockContracts, isLoading, error } = useQuery({
    queryKey: ['contracts', search],
    queryFn: async () => {
      // Replace with API call to /api/v1/contracts
      return mockContracts
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  })

  const filteredContracts = search
    ? data.filter(
        (c) =>
          c.patientName.toLowerCase().includes(search.toLowerCase()) ||
          c.sgbType.toLowerCase().includes(search.toLowerCase()) ||
          c.status.toLowerCase().includes(search.toLowerCase())
      )
    : data

  return {
    contracts: data,
    filteredContracts,
    isLoading,
    error: error as Error | null,
  }
}
