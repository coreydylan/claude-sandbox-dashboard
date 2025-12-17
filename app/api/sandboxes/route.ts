import { NextResponse } from 'next/server'
import { listSandboxes, createSandbox } from '@/lib/aws/ecs'

export async function GET() {
  try {
    const sandboxes = await listSandboxes()
    return NextResponse.json({ sandboxes })
  } catch (error) {
    console.error('Error in GET /api/sandboxes:', error)
    return NextResponse.json(
      { error: 'Failed to fetch sandboxes' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { name, size, timeout_minutes } = body

    if (!name) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 })
    }

    const result = await createSandbox({
      name,
      size: size || 'small',
      timeout_minutes: timeout_minutes || 60,
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error in POST /api/sandboxes:', error)
    return NextResponse.json(
      { error: 'Failed to create sandbox' },
      { status: 500 }
    )
  }
}
