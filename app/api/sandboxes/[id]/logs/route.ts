import { NextResponse } from 'next/server'
import { getSandboxLogs } from '@/lib/aws/cloudwatch'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '100')
    const nextToken = searchParams.get('nextToken') || undefined

    // Extract task ID from sandbox ID or use sandbox ID as task ID
    const taskId = id.includes('/') ? id.split('/').pop()! : id

    const result = await getSandboxLogs(taskId, limit, nextToken)

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error in GET /api/sandboxes/[id]/logs:', error)
    return NextResponse.json(
      { error: 'Failed to fetch logs' },
      { status: 500 }
    )
  }
}
