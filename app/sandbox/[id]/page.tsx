'use client'

import { useEffect, useState } from 'react'
import { use } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatDuration, formatRelativeTime } from '@/lib/utils'
import {
  Server,
  ArrowLeft,
  Terminal,
  FileText,
  Activity,
  Trash2,
} from 'lucide-react'

interface Sandbox {
  sandboxId: string
  name: string
  status: 'creating' | 'running' | 'stopping' | 'stopped' | 'error'
  created: string
  cpu: string
  memory: string
  uptime_seconds: number
  taskArn?: string
  taskId?: string
  publicIp?: string
  privateIp?: string
}

interface LogEvent {
  timestamp: number
  message: string
}

interface S3File {
  key: string
  name: string
  size: number
  lastModified: Date
  type: 'file' | 'folder'
}

export default function SandboxDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const [sandbox, setSandbox] = useState<Sandbox | null>(null)
  const [logs, setLogs] = useState<LogEvent[]>([])
  const [files, setFiles] = useState<S3File[]>([])
  const [currentPath, setCurrentPath] = useState('')
  const [activeTab, setActiveTab] = useState<'logs' | 'files' | 'metrics'>('logs')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchSandbox = async () => {
    try {
      const response = await fetch(`/api/sandboxes/${id}`)
      if (!response.ok) throw new Error('Sandbox not found')
      const data = await response.json()
      setSandbox(data.sandbox)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }

  const fetchLogs = async () => {
    try {
      const taskId = sandbox?.taskId || id
      const response = await fetch(`/api/sandboxes/${taskId}/logs`)
      if (response.ok) {
        const data = await response.json()
        setLogs(data.events)
      }
    } catch (err) {
      console.error('Error fetching logs:', err)
    }
  }

  const fetchFiles = async () => {
    try {
      const response = await fetch(
        `/api/sandboxes/${id}/files?prefix=${currentPath}`
      )
      if (response.ok) {
        const data = await response.json()
        setFiles(data.files)
      }
    } catch (err) {
      console.error('Error fetching files:', err)
    }
  }

  useEffect(() => {
    fetchSandbox()
  }, [id])

  useEffect(() => {
    if (!sandbox) return

    if (activeTab === 'logs') {
      fetchLogs()
      const interval = setInterval(fetchLogs, 5000)
      return () => clearInterval(interval)
    } else if (activeTab === 'files') {
      fetchFiles()
    }
  }, [sandbox, activeTab, currentPath])

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to destroy ${sandbox?.name}?`)) return

    try {
      const response = await fetch(`/api/sandboxes/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) throw new Error('Failed to delete sandbox')

      window.location.href = '/'
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete sandbox')
    }
  }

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
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-500">Loading sandbox...</div>
      </div>
    )
  }

  if (error || !sandbox) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">Error: {error || 'Sandbox not found'}</p>
        </div>
      </div>
    )
  }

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
              <Server className="h-8 w-8 text-blue-600" />
              <div>
                <h1 className="text-xl font-bold text-gray-900">
                  {sandbox.name}
                </h1>
                <p className="text-xs text-gray-500">{sandbox.sandboxId}</p>
              </div>
              {getStatusBadge(sandbox.status)}
            </div>
            <Button variant="destructive" onClick={handleDelete}>
              <Trash2 className="h-4 w-4 mr-2" />
              Destroy
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid gap-6 md:grid-cols-3 mb-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">
                CPU
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {parseInt(sandbox.cpu) / 1024 || 0} vCPU
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">
                Memory
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {parseInt(sandbox.memory) / 1024 || 0} GB
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600">
                Uptime
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatDuration(sandbox.uptime_seconds)}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <div className="flex border-b border-gray-200">
              <button
                onClick={() => setActiveTab('logs')}
                className={`px-4 py-2 font-medium text-sm ${
                  activeTab === 'logs'
                    ? 'text-blue-600 border-b-2 border-blue-600'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Terminal className="inline h-4 w-4 mr-2" />
                Logs
              </button>
              <button
                onClick={() => setActiveTab('files')}
                className={`px-4 py-2 font-medium text-sm ${
                  activeTab === 'files'
                    ? 'text-blue-600 border-b-2 border-blue-600'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <FileText className="inline h-4 w-4 mr-2" />
                Files
              </button>
              <button
                onClick={() => setActiveTab('metrics')}
                className={`px-4 py-2 font-medium text-sm ${
                  activeTab === 'metrics'
                    ? 'text-blue-600 border-b-2 border-blue-600'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Activity className="inline h-4 w-4 mr-2" />
                Metrics
              </button>
            </div>
          </CardHeader>
          <CardContent>
            {activeTab === 'logs' && (
              <div className="bg-black rounded-lg p-4 h-96 overflow-auto">
                {logs.length === 0 ? (
                  <div className="text-gray-400 text-sm">
                    No logs available yet...
                  </div>
                ) : (
                  <div className="font-mono text-xs space-y-1">
                    {logs.map((log, i) => (
                      <div key={i} className="text-gray-300">
                        <span className="text-gray-500">
                          {new Date(log.timestamp).toISOString()}{' '}
                        </span>
                        {log.message}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'files' && (
              <div className="space-y-2">
                {files.length === 0 ? (
                  <div className="text-gray-500 text-sm">No files found</div>
                ) : (
                  files.map((file) => (
                    <div
                      key={file.key}
                      className="flex items-center justify-between p-2 hover:bg-gray-50 rounded"
                    >
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-gray-400" />
                        <span className="text-sm">{file.name}</span>
                      </div>
                      <div className="text-xs text-gray-500">
                        {file.type === 'file' &&
                          `${(file.size / 1024).toFixed(1)} KB`}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'metrics' && (
              <div className="space-y-4">
                <div>
                  <div className="text-sm font-medium text-gray-600 mb-2">
                    Network
                  </div>
                  <div className="space-y-1 text-sm">
                    {sandbox.publicIp && (
                      <div>
                        <span className="text-gray-600">Public IP:</span>{' '}
                        {sandbox.publicIp}
                      </div>
                    )}
                    {sandbox.privateIp && (
                      <div>
                        <span className="text-gray-600">Private IP:</span>{' '}
                        {sandbox.privateIp}
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <div className="text-sm font-medium text-gray-600 mb-2">
                    Task Info
                  </div>
                  <div className="space-y-1 text-sm">
                    <div>
                      <span className="text-gray-600">Task ARN:</span>
                      <div className="font-mono text-xs break-all text-gray-800">
                        {sandbox.taskArn}
                      </div>
                    </div>
                    <div>
                      <span className="text-gray-600">Created:</span>{' '}
                      {formatRelativeTime(sandbox.created)}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
