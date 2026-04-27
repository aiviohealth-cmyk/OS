'use client'

import { Button } from '@/components/atoms/Button'
import { Badge } from '@/components/atoms/Badge'
import { Input } from '@/components/atoms/Input'
import { StatusBadge } from '@/components/atoms/StatusBadge'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/molecules/Card'

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-900 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <section className="mb-12">
          <h1 className="text-h1 font-bold text-primary-600 dark:text-primary-400 mb-2">
            Aivio Health
          </h1>
          <p className="text-body-lg text-slate-600 dark:text-slate-400">
            Ambulante Pflege – digitalisiert.
          </p>
          <p className="text-caption text-slate-500 dark:text-slate-400 mt-4">
            Design System: Components, colors, typography, and touch targets ready for mobile-first implementation
          </p>
        </section>

        <section className="space-y-12">
          <div>
            <h2 className="text-h2 font-semibold mb-6">Buttons (44×44pt touch targets)</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Button>Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="danger">Danger</Button>
              <Button variant="ghost">Ghost</Button>
              <Button size="sm">Small</Button>
              <Button size="md">Medium</Button>
              <Button size="lg">Large</Button>
              <Button disabled>Disabled</Button>
            </div>
          </div>

          <div>
            <h2 className="text-h2 font-semibold mb-6">Status Indicators</h2>
            <div className="flex flex-wrap gap-3">
              <StatusBadge status="draft" />
              <StatusBadge status="pending" />
              <StatusBadge status="complete" />
              <StatusBadge status="sync-pending" />
              <StatusBadge status="error" />
            </div>
          </div>

          <div>
            <h2 className="text-h2 font-semibold mb-6">Input Fields</h2>
            <div className="space-y-4 max-w-sm">
              <Input label="Name" placeholder="Enter your name" />
              <Input
                label="Email"
                type="email"
                placeholder="your@email.com"
                helperText="Helper text"
              />
              <Input
                label="Error State"
                placeholder="Invalid input"
                error="This field is required"
              />
            </div>
          </div>

          <div>
            <h2 className="text-h2 font-semibold mb-6">Cards (60×80pt touch targets)</h2>
            <div className="grid md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <h3 className="text-h3 font-semibold">Care Task</h3>
                </CardHeader>
                <CardContent>
                  <p className="text-body text-slate-600 dark:text-slate-400">
                    Review documentation for patient #1234.
                  </p>
                </CardContent>
                <CardFooter className="flex gap-2 justify-end">
                  <Button variant="ghost" size="sm">Cancel</Button>
                  <Button size="sm">Start</Button>
                </CardFooter>
              </Card>

              <Card interactive hoverable>
                <CardContent className="py-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-h3 font-semibold">Patient: Maria</h3>
                      <p className="text-caption text-slate-500 dark:text-slate-400 mt-1">
                        Grade III • 2 visits
                      </p>
                    </div>
                    <StatusBadge status="complete" />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          <div>
            <h2 className="text-h2 font-semibold mb-6">Color Palette</h2>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div>
                <div className="w-full h-20 rounded-md bg-primary-500 mb-2" />
                <p className="text-caption font-medium">Primary</p>
                <p className="text-caption text-slate-500">#2563EB</p>
              </div>
              <div>
                <div className="w-full h-20 rounded-md bg-secondary-500 mb-2" />
                <p className="text-caption font-medium">Secondary</p>
                <p className="text-caption text-slate-500">#10B981</p>
              </div>
              <div>
                <div className="w-full h-20 rounded-md bg-accent-500 mb-2" />
                <p className="text-caption font-medium">Accent</p>
                <p className="text-caption text-slate-500">#F59E0B</p>
              </div>
              <div>
                <div className="w-full h-20 rounded-md bg-success-500 mb-2" />
                <p className="text-caption font-medium">Success</p>
                <p className="text-caption text-slate-500">#34D399</p>
              </div>
              <div>
                <div className="w-full h-20 rounded-md bg-error-500 mb-2" />
                <p className="text-caption font-medium">Error</p>
                <p className="text-caption text-slate-500">#EF4444</p>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-16 pt-8 border-t border-slate-200 dark:border-slate-800">
          <p className="text-caption text-slate-600 dark:text-slate-400">
            Design System v1.0 • Ready for component implementation
          </p>
        </section>
      </div>
    </main>
  )
}
