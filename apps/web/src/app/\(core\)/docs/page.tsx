import { Metadata } from 'next'
import { DocumentationEditor } from '@/components/screens/DocumentationEditor'

export const metadata: Metadata = {
  title: 'Dokumentation - Pflegekraft',
  description: 'Pflege- und Besuchsdokumentation',
}

export default function DocsPage() {
  return (
    <DocumentationEditor
      patientName="Maria Schmidt"
      visitId="visit-123"
      patientId="patient-1"
      onSave={(entryId) => {
        console.log('Entry saved:', entryId)
      }}
      onCancel={() => {
        console.log('Cancelled')
      }}
    />
  )
}
