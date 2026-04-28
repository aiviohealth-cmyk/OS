import { Metadata } from 'next'
import { ContractList } from '@/components/screens/ContractList'

export const metadata: Metadata = {
  title: 'Stammdaten - Verträge',
  description: 'Vertragsverwaltung und Leistungsübersicht',
}

export default function ContractsPage() {
  return (
    <ContractList
      onContractSelect={(contractId) => {
        console.log('Selected contract:', contractId)
      }}
    />
  )
}
