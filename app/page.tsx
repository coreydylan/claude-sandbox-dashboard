'use client'

import { useState } from 'react'
import Link from 'next/link'
import SandboxList from '@/components/SandboxList'
import CreateSandboxModal from '@/components/CreateSandboxModal'
import { Server, Calendar, Settings } from 'lucide-react'

export default function DashboardPage() {
  const [refreshKey, setRefreshKey] = useState(0)

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <Server className="h-8 w-8 text-blue-600" />
              <h1 className="text-xl font-bold text-gray-900">
                Claude Sandbox Dashboard
              </h1>
            </div>
            <nav className="flex items-center gap-4">
              <Link
                href="/"
                className="text-blue-600 hover:text-blue-700 font-medium"
              >
                Sandboxes
              </Link>
              <Link
                href="/schedules"
                className="text-gray-600 hover:text-gray-900 flex items-center gap-2"
              >
                <Calendar className="h-4 w-4" />
                Schedules
              </Link>
            </nav>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Sandboxes</h2>
            <p className="text-gray-600 mt-1">
              Manage your Claude Code sandbox environments
            </p>
          </div>
          <CreateSandboxModal onCreated={() => setRefreshKey(refreshKey + 1)} />
        </div>

        <SandboxList key={refreshKey} />
      </main>
    </div>
  )
}
