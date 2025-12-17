'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatRelativeTime } from '@/lib/utils'
import { Server, Calendar, Plus, Trash2, ArrowLeft } from 'lucide-react'

interface Schedule {
  scheduleId: string
  name: string
  schedule: string
  sandbox_name: string
  task: string
  status: string
  created: string
  timezone?: string
}

export default function SchedulesPage() {
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    sandbox_name: '',
    task: '',
    schedule: '',
    description: '',
    sandbox_size: 'small' as 'small' | 'medium' | 'large',
    timezone: 'America/Los_Angeles',
  })

  const fetchSchedules = async () => {
    try {
      const response = await fetch('/api/schedules')
      if (!response.ok) throw new Error('Failed to fetch schedules')
      const data = await response.json()
      setSchedules(data.schedules)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      const response = await fetch('/api/schedules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      if (!response.ok) throw new Error('Failed to create schedule')

      setShowCreateModal(false)
      setFormData({
        name: '',
        sandbox_name: '',
        task: '',
        schedule: '',
        description: '',
        sandbox_size: 'small',
        timezone: 'America/Los_Angeles',
      })
      await fetchSchedules()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to create schedule')
    }
  }

  const handleDelete = async (schedule: Schedule) => {
    if (!confirm(`Are you sure you want to delete schedule "${schedule.name}"?`))
      return

    try {
      const response = await fetch(`/api/schedules/${schedule.scheduleId}`, {
        method: 'DELETE',
      })

      if (!response.ok) throw new Error('Failed to delete schedule')

      await fetchSchedules()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete schedule')
    }
  }

  useEffect(() => {
    fetchSchedules()

    // Poll for updates every 30 seconds
    const interval = setInterval(fetchSchedules, 30000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              <Link href="/">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back
                </Button>
              </Link>
              <Calendar className="h-8 w-8 text-blue-600" />
              <h1 className="text-xl font-bold text-gray-900">
                Scheduled Tasks
              </h1>
            </div>
            <nav className="flex items-center gap-4">
              <Link
                href="/"
                className="text-gray-600 hover:text-gray-900 flex items-center gap-2"
              >
                <Server className="h-4 w-4" />
                Sandboxes
              </Link>
              <Link
                href="/schedules"
                className="text-blue-600 hover:text-blue-700 font-medium"
              >
                Schedules
              </Link>
            </nav>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Schedules</h2>
            <p className="text-gray-600 mt-1">
              Manage scheduled sandbox tasks
            </p>
          </div>
          <Button onClick={() => setShowCreateModal(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Create Schedule
          </Button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-gray-500">Loading schedules...</div>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-800">Error: {error}</p>
          </div>
        ) : schedules.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center text-gray-500">
                <Calendar className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <p className="text-lg font-medium mb-2">No schedules found</p>
                <p className="text-sm">
                  Create your first scheduled task to automate sandbox operations
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {schedules.map((schedule) => (
              <Card key={schedule.scheduleId}>
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold">
                          {schedule.name}
                        </h3>
                        <Badge variant="success">{schedule.status}</Badge>
                      </div>

                      <div className="space-y-2 text-sm">
                        <div>
                          <span className="text-gray-600">Sandbox:</span>{' '}
                          <span className="font-medium">
                            {schedule.sandbox_name}
                          </span>
                        </div>

                        <div>
                          <span className="text-gray-600">Schedule:</span>{' '}
                          <code className="bg-gray-100 px-2 py-0.5 rounded text-xs">
                            {schedule.schedule}
                          </code>
                        </div>

                        {schedule.timezone && (
                          <div>
                            <span className="text-gray-600">Timezone:</span>{' '}
                            {schedule.timezone}
                          </div>
                        )}

                        <div>
                          <span className="text-gray-600">Task:</span>
                          <div className="mt-1 bg-gray-50 p-2 rounded text-xs">
                            {schedule.task}
                          </div>
                        </div>

                        <div className="text-xs text-gray-500">
                          Created {formatRelativeTime(schedule.created)}
                        </div>
                      </div>
                    </div>

                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDelete(schedule)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>

      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-semibold mb-4">Create Schedule</h2>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Schedule Name
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="daily-backup"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Sandbox Name
                </label>
                <input
                  type="text"
                  required
                  value={formData.sandbox_name}
                  onChange={(e) =>
                    setFormData({ ...formData, sandbox_name: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="backup-sandbox"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Schedule Expression
                </label>
                <input
                  type="text"
                  required
                  value={formData.schedule}
                  onChange={(e) =>
                    setFormData({ ...formData, schedule: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="cron(0 9 * * ? *) or at(2024-12-25T10:00:00)"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Examples: cron(0 9 * * ? *) for daily at 9am, rate(1 hour) for
                  hourly
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Task Description
                </label>
                <textarea
                  required
                  value={formData.task}
                  onChange={(e) =>
                    setFormData({ ...formData, task: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={4}
                  placeholder="Run backup script and upload to S3"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Sandbox Size
                  </label>
                  <select
                    value={formData.sandbox_size}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        sandbox_size: e.target.value as
                          | 'small'
                          | 'medium'
                          | 'large',
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="small">Small (0.5 vCPU, 1GB)</option>
                    <option value="medium">Medium (1 vCPU, 2GB)</option>
                    <option value="large">Large (2 vCPU, 4GB)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Timezone
                  </label>
                  <input
                    type="text"
                    value={formData.timezone}
                    onChange={(e) =>
                      setFormData({ ...formData, timezone: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="America/Los_Angeles"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description (Optional)
                </label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Additional details about this schedule"
                />
              </div>

              <div className="flex gap-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button type="submit" className="flex-1">
                  Create Schedule
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
