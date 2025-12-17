import { NextResponse } from 'next/server'
import { listFiles, getFileContent, uploadFile, deleteFile } from '@/lib/aws/s3'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const { searchParams } = new URL(request.url)
    const prefix = searchParams.get('prefix') || ''
    const fileKey = searchParams.get('key')

    if (fileKey) {
      // Get specific file content
      const content = await getFileContent(fileKey)
      return NextResponse.json({ content })
    } else {
      // List files
      const files = await listFiles(id, prefix)
      return NextResponse.json({ files })
    }
  } catch (error) {
    console.error('Error in GET /api/sandboxes/[id]/files:', error)
    return NextResponse.json(
      { error: 'Failed to fetch files' },
      { status: 500 }
    )
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { key, content } = body

    if (!key || content === undefined) {
      return NextResponse.json(
        { error: 'Key and content are required' },
        { status: 400 }
      )
    }

    await uploadFile(key, content)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error in POST /api/sandboxes/[id]/files:', error)
    return NextResponse.json(
      { error: 'Failed to upload file' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { searchParams } = new URL(request.url)
    const key = searchParams.get('key')

    if (!key) {
      return NextResponse.json({ error: 'Key is required' }, { status: 400 })
    }

    await deleteFile(key)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error in DELETE /api/sandboxes/[id]/files:', error)
    return NextResponse.json(
      { error: 'Failed to delete file' },
      { status: 500 }
    )
  }
}
