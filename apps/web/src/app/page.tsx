import Link from 'next/link'
import { RevenueForecastWidget } from '@/components/dashboard/RevenueForecastWidget.js'

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-8">
      <div className="max-w-md w-full">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Aivio Health</h1>
        <p className="text-slate-500 mb-8">Staging-Umgebung · Ambulante Pflege – digitalisiert.</p>

        <div className="bg-white rounded-xl border border-slate-200 p-6 mb-6">
          <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">Zugangsdaten</h2>
          <div className="space-y-1 text-sm font-mono bg-slate-50 rounded-lg p-3">
            <div><span className="text-slate-400">E-Mail:&nbsp;</span><span className="text-slate-800">board@aivio.test</span></div>
            <div><span className="text-slate-400">Passwort:&nbsp;</span><span className="text-slate-800">AivioDemo2026!</span></div>
          </div>
        </div>

        {/* Dashboard Widget */}
        <div className="mb-6">
          <RevenueForecastWidget />
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">Module</h2>
          <nav className="space-y-2">
            <Link
              href="/patients"
              className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 border border-slate-100 transition-colors"
            >
              <div>
                <div className="font-medium text-slate-800">Stammdaten</div>
                <div className="text-xs text-slate-400">Patienten, Mitarbeitende, Verträge</div>
              </div>
              <span className="text-slate-300">→</span>
            </Link>
            <Link
              href="/tours"
              className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 border border-slate-100 transition-colors"
            >
              <div>
                <div className="font-medium text-slate-800">Tagesplan</div>
                <div className="text-xs text-slate-400">Touren, Check-in/out, Live-Status</div>
              </div>
              <span className="text-slate-300">→</span>
            </Link>
            <Link
              href="/docs"
              className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 border border-slate-100 transition-colors"
            >
              <div>
                <div className="font-medium text-slate-800">Dokumentation</div>
                <div className="text-xs text-slate-400">Pflegedoku, Voice-Agent</div>
              </div>
              <span className="text-slate-300">→</span>
            </Link>
            <Link
              href="/mitarbeitende"
              className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 border border-slate-100 transition-colors"
            >
              <div>
                <div className="font-medium text-slate-800">Mitarbeitende</div>
                <div className="text-xs text-slate-400">Stammdaten Pflegekräfte</div>
              </div>
              <span className="text-slate-300">→</span>
            </Link>
            <Link
              href="/vertraege"
              className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 border border-slate-100 transition-colors"
            >
              <div>
                <div className="font-medium text-slate-800">Verträge</div>
                <div className="text-xs text-slate-400">Abrechnungs- und Pflegeverträge</div>
              </div>
              <span className="text-slate-300">→</span>
            </Link>
            <Link
              href="/reporting"
              className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 border border-slate-100 transition-colors"
            >
              <div>
                <div className="font-medium text-slate-800">Reporting</div>
                <div className="text-xs text-slate-400">Umsatzvorschau, Erlösprognose</div>
              </div>
              <span className="text-slate-300">→</span>
            </Link>
          </nav>
        </div>

        <p className="text-center text-xs text-slate-400 mt-6">
          Aivio Health Staging · Stand: automatisch bei Merge auf develop
        </p>
      </div>
    </main>
  )
}
