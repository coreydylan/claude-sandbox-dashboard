import { NextResponse } from 'next/server'
import { getSandboxById, destroySandbox } from '@/lib/aws/ecs'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const sandbox = await getSandboxById(id)

    if (!sandbox) {
      return NextResponse.json({ error: 'Sandbox not found' }, { status: 404 })
    }

    return NextResponse.json({ sandbox })
  } catch (error) {
    console.error('Error in GET /api/sandboxes/[id]:', error)
    return NextResponse.json(
      { error: 'Failed to fetch sandbox' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const sandbox = await getSandboxById(id)

    if (!sandbox || !sandbox.taskArn) {
      return NextResponse.json({ error: 'Sandbox not found' }, { status: 404 })
    }

    await destroySandbox(sandbox.taskArn)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error in DELETE /api/sandboxes/[id]:', error)
    return NextResponse.json(
      { error: 'Failed to destroy sandbox' },
      { status: 500 }
    )
  }
}
