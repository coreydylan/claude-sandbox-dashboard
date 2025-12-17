import { NextResponse } from 'next/server'
import { getSchedule, deleteSchedule } from '@/lib/aws/scheduler'
import { DeleteObjectsCommand, GetObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { AWS_CONFIG, S3_CONFIG } from '@/lib/aws/config'

const s3Client = new S3Client(AWS_CONFIG)

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // Get metadata from S3
    const command = new GetObjectCommand({
      Bucket: S3_CONFIG.bucket,
      Key: `schedules/${id}/metadata.json`,
    })

    const result = await s3Client.send(command)
    const metadata = JSON.parse(await result.Body!.transformToString())

    return NextResponse.json({ schedule: metadata })
  } catch (error) {
    console.error('Error in GET /api/schedules/[id]:', error)
    return NextResponse.json(
      { error: 'Failed to fetch schedule' },
      { status: 404 }
    )
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // Get metadata to find the schedule name
    const metadataCommand = new GetObjectCommand({
      Bucket: S3_CONFIG.bucket,
      Key: `schedules/${id}/metadata.json`,
    })
    const metadataResult = await s3Client.send(metadataCommand)
    const metadata = JSON.parse(await metadataResult.Body!.transformToString())

    // Delete from EventBridge Scheduler
    await deleteSchedule(metadata.scheduleName)

    // Delete S3 metadata
    await s3Client.send(
      new DeleteObjectsCommand({
        Bucket: S3_CONFIG.bucket,
        Delete: {
          Objects: [
            { Key: `schedules/${id}/metadata.json` },
            { Key: `schedules/${id}/config.json` },
          ],
        },
      })
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error in DELETE /api/schedules/[id]:', error)
    return NextResponse.json(
      { error: 'Failed to delete schedule' },
      { status: 500 }
    )
  }
}
