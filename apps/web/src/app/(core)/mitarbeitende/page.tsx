import { Metadata } from 'next'
import { StaffList } from '@/components/screens/StaffList'

export const metadata: Metadata = {
  title: 'Stammdaten - Mitarbeitende',
  description: 'Mitarbeitendenverwaltung und Qualifikationen',
}

export default function StaffPage() {
  return (
    <StaffList
      onStaffSelect={(staffId) => {
        console.log('Selected staff:', staffId)
      }}
    />
  )
}
