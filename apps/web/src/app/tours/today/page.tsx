'use client'

import { useEffect, useState, useCallback } from 'react'
import { TourHeader, VisitList, NavigationFAB } from '@/components/tours'
import type { Visit } from '@/components/tours'

// Mock data for now - will be replaced with API calls
const MOCK_VISITS: Visit[] = [
  {
    id: 'visit-1',
    patientName: 'Maria Schmidt',
    patientAddress: 'Hauptstr. 123, 10115 Berlin',
    plannedStart: '09:00',
    plannedDurationMin: 45,
    services: ['Grundpflege', 'Wundbehandlung'],
    status: 'completed',
  },
  {
    id: 'visit-2',
    patientName: 'Hans Müller',
    patientAddress: 'Dorfstr. 45, 10115 Berlin',
    plannedStart: '10:00',
    plannedDurationMin: 30,
    services: ['Toilettenpflege'],
    status: 'active',
    actualStart: new Date().toISOString(),
  },
  {
    id: 'visit-3',
    patientName: 'Greta Werner',
    patientAddress: 'Parkweg 78, 10115 Berlin',
    plannedStart: '11:00',
    plannedDurationMin: 60,
    services: ['Grundpflege', 'Medikamentengabe', 'Wundversorgung'],
    status: 'pending',
  },
  {
    id: 'visit-4',
    patientName: 'Wilhelm König',
    patientAddress: 'Blütenstr. 12, 10115 Berlin',
    plannedStart: '13:00',
    plannedDurationMin: 40,
    services: ['Toilettenpflege'],
    status: 'pending',
  },
]

export default function TodayTourPage() {
  const [visits, setVisits] = useState<Visit[]>(MOCK_VISITS)
  const [isOffline, setIsOffline] = useState(false)
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'error'>('idle')
  const [loadingVisitId, setLoadingVisitId] = useState<string | null>(null)

  // Monitor network status
  useEffect(() => {
    const handleOnline = () => setIsOffline(false)
    const handleOffline = () => setIsOffline(true)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  const handleCheckIn = useCallback(async (visitId: string) => {
    setLoadingVisitId(visitId)
    setSyncStatus('syncing')

    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 500))

      setVisits((prev) =>
        prev.map((v) =>
          v.id === visitId
            ? { ...v, status: 'active', actualStart: new Date().toISOString() }
            : v
        )
      )

      setSyncStatus('idle')
    } catch (error) {
      console.error('Check-in failed:', error)
      setSyncStatus('error')
    } finally {
      setLoadingVisitId(null)
    }
  }, [])

  const handleCheckOut = useCallback(async (visitId: string) => {
    setLoadingVisitId(visitId)
    setSyncStatus('syncing')

    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 500))

      setVisits((prev) =>
        prev.map((v) =>
          v.id === visitId
            ? { ...v, status: 'completed', actualEnd: new Date().toISOString() }
            : v
        )
      )

      setSyncStatus('idle')
    } catch (error) {
      console.error('Check-out failed:', error)
      setSyncStatus('error')
    } finally {
      setLoadingVisitId(null)
    }
  }, [])

  const handleNavigate = useCallback(async () => {
    const activeVisit = visits.find((v) => v.status === 'active')
    if (!activeVisit) return

    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const url = `https://maps.google.com/?q=${activeVisit.patientAddress}`
          window.open(url, '_blank')
        },
        (error) => {
          console.error('Geolocation error:', error)
          const url = `https://maps.google.com/?q=${activeVisit.patientAddress}`
          window.open(url, '_blank')
        }
      )
    } else {
      const url = `https://maps.google.com/?q=${activeVisit.patientAddress}`
      window.open(url, '_blank')
    }
  }, [visits])

  const completedCount = visits.filter((v) => v.status === 'completed').length
  const activeVisit = visits.find((v) => v.status === 'active')
  const nextVisit = visits.find((v) => v.status === 'pending')

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-20 sm:pb-8">
      <TourHeader
        date={new Date()}
        nurseName="Maria Schmidt"
        completedCount={completedCount}
        totalCount={visits.length}
        isOffline={isOffline}
        syncStatus={syncStatus}
      />

      <VisitList
        visits={visits}
        onCheckIn={handleCheckIn}
        onCheckOut={handleCheckOut}
        loadingVisitId={loadingVisitId}
      />

      {activeVisit && (
        <NavigationFAB
          targetAddress={activeVisit.patientAddress}
          nextAddressPreview={nextVisit?.patientAddress}
          onClick={handleNavigate}
        />
      )}
    </div>
  )
}
