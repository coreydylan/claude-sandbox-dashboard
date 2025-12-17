'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatDuration, formatRelativeTime } from '@/lib/utils'
import { Server, Cpu, MemoryStick, Clock, Trash2 } from 'lucide-react'

interface Sandbox {
  sandboxId: string
  name: string
  status: 'creating' | 'running' | 'stopping' | 'stopped' | 'error'
  created: string
  cpu: string
  memory: string
  uptime_seconds: number
  taskArn?: string
  publicIp?: string
}

export default function SandboxList() {
  const [sandboxes, setSandboxes] = useState<Sandbox[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchSandboxes = async () => {
    try {
      const response = await fetch('/api/sandboxes')
      if (!response.ok) throw new Error('Failed to fetch sandboxes')
      const data = await response.json()
      setSandboxes(data.sandboxes)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (sandbox: Sandbox) => {
    if (!confirm(`Are you sure you want to destroy ${sandbox.name}?`)) return

    try {
      const response = await fetch(`/api/sandboxes/${sandbox.sandboxId}`, {
        method: 'DELETE',
      })

      if (!response.ok) throw new Error('Failed to delete sandbox')

      await fetchSandboxes()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete sandbox')
    }
  }

  useEffect(() => {
    fetchSandboxes()

    // Poll for updates every 5 seconds
    const interval = setInterval(fetchSandboxes, 5000)
    return () => clearInterval(interval)
  }, [])

  const getStatusBadge = (status: Sandbox['status']) => {
    const variants = {
      creating: 'info' as const,
      running: 'success' as const,
      stopping: 'warning' as const,
      stopped: 'default' as const,
      error: 'error' as const,
    }
    return <Badge variant={variants[status]}>{status.toUpperCase()}</Badge>
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Loading sandboxes...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-800">Error: {error}</p>
      </div>
    )
  }

  if (sandboxes.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center text-gray-500">
            <Server className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <p className="text-lg font-medium mb-2">No sandboxes found</p>
            <p className="text-sm">Create your first sandbox to get started</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {sandboxes.map((sandbox) => (
        <Card key={sandbox.sandboxId} className="hover:shadow-md transition-shadow">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <CardTitle className="text-lg">{sandbox.name}</CardTitle>
                <p className="text-sm text-gray-500 mt-1">
                  {sandbox.sandboxId}
                </p>
              </div>
              {getStatusBadge(sandbox.status)}
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-gray-400" />
                  <span className="text-gray-600">
                    {parseInt(sandbox.cpu) / 1024 || 0} vCPU
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <MemoryStick className="h-4 w-4 text-gray-400" />
                  <span className="text-gray-600">
                    {parseInt(sandbox.memory) / 1024 || 0} GB
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Clock className="h-4 w-4 text-gray-400" />
                <span>
                  Uptime: {formatDuration(sandbox.uptime_seconds)}
                </span>
              </div>

              <div className="text-xs text-gray-500">
                Created {formatRelativeTime(sandbox.created)}
              </div>

              {sandbox.publicIp && (
                <div className="text-xs text-gray-500">
                  IP: {sandbox.publicIp}
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <Link
                  href={`/sandbox/${sandbox.sandboxId}`}
                  className="flex-1"
                >
                  <Button variant="outline" size="sm" className="w-full">
                    View Details
                  </Button>
                </Link>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleDelete(sandbox)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
