import { NextResponse } from 'next/server'
import { listSchedules as listS3Schedules } from '@/lib/aws/s3'
import { createSchedule } from '@/lib/aws/scheduler'
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { AWS_CONFIG, S3_CONFIG } from '@/lib/aws/config'

const s3Client = new S3Client(AWS_CONFIG)

export async function GET() {
  try {
    const schedules = await listS3Schedules()
    return NextResponse.json({ schedules })
  } catch (error) {
    console.error('Error in GET /api/schedules:', error)
    return NextResponse.json(
      { error: 'Failed to fetch schedules' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const {
      name,
      sandbox_name,
      task,
      schedule,
      description,
      sandbox_size,
      timezone,
    } = body

    if (!name || !sandbox_name || !task || !schedule) {
      return NextResponse.json(
        { error: 'Name, sandbox_name, task, and schedule are required' },
        { status: 400 }
      )
    }

    const scheduleId = await createSchedule({
      name,
      sandbox_name,
      task,
      schedule,
      description,
      sandbox_size,
      timezone,
    })

    // Store schedule metadata in S3
    const scheduleName = `${name}-${scheduleId}`
    await s3Client.send(
      new PutObjectCommand({
        Bucket: S3_CONFIG.bucket,
        Key: `schedules/${scheduleId}/metadata.json`,
        Body: JSON.stringify({
          scheduleId,
          scheduleName,
          name,
          sandbox_name,
          task,
          schedule,
          timezone: timezone || 'America/Los_Angeles',
          created: new Date().toISOString(),
          status: 'active',
        }),
        ContentType: 'application/json',
      })
    )

    return NextResponse.json({ scheduleId, scheduleName })
  } catch (error) {
    console.error('Error in POST /api/schedules:', error)
    return NextResponse.json(
      { error: 'Failed to create schedule' },
      { status: 500 }
    )
  }
}
