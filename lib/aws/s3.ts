import {
  S3Client,
  ListObjectsV2Command,
  GetObjectCommand,
  PutObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3'
import { AWS_CONFIG, S3_CONFIG } from './config'

const s3Client = new S3Client(AWS_CONFIG)

export interface S3File {
  key: string
  name: string
  size: number
  lastModified: Date
  type: 'file' | 'folder'
}

export async function listFiles(sandboxId: string, prefix: string = ''): Promise<S3File[]> {
  try {
    const fullPrefix = `sandboxes/${sandboxId}/${prefix}`
    const command = new ListObjectsV2Command({
      Bucket: S3_CONFIG.bucket,
      Prefix: fullPrefix,
      Delimiter: '/',
    })

    const result = await s3Client.send(command)
    const files: S3File[] = []

    // Add folders
    if (result.CommonPrefixes) {
      for (const prefix of result.CommonPrefixes) {
        const name = prefix.Prefix?.split('/').filter(Boolean).pop() || ''
        files.push({
          key: prefix.Prefix || '',
          name,
          size: 0,
          lastModified: new Date(),
          type: 'folder',
        })
      }
    }

    // Add files
    if (result.Contents) {
      for (const object of result.Contents) {
        const name = object.Key?.split('/').pop() || ''
        if (name) {
          // Skip the folder itself
          files.push({
            key: object.Key || '',
            name,
            size: object.Size || 0,
            lastModified: object.LastModified || new Date(),
            type: 'file',
          })
        }
      }
    }

    return files.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'folder' ? -1 : 1
      return a.name.localeCompare(b.name)
    })
  } catch (error) {
    console.error('Error listing files:', error)
    return []
  }
}

export async function getFileContent(key: string): Promise<string> {
  try {
    const command = new GetObjectCommand({
      Bucket: S3_CONFIG.bucket,
      Key: key,
    })

    const result = await s3Client.send(command)
    return await result.Body?.transformToString() || ''
  } catch (error) {
    console.error('Error getting file content:', error)
    throw error
  }
}

export async function uploadFile(key: string, content: string): Promise<void> {
  const command = new PutObjectCommand({
    Bucket: S3_CONFIG.bucket,
    Key: key,
    Body: content,
  })

  await s3Client.send(command)
}

export async function deleteFile(key: string): Promise<void> {
  const command = new DeleteObjectCommand({
    Bucket: S3_CONFIG.bucket,
    Key: key,
  })

  await s3Client.send(command)
}

export interface Schedule {
  scheduleId: string
  name: string
  schedule: string
  sandbox_name: string
  task: string
  status: string
  created: string
  timezone?: string
}

export async function listSchedules(): Promise<Schedule[]> {
  try {
    const command = new ListObjectsV2Command({
      Bucket: S3_CONFIG.bucket,
      Prefix: 'schedules/',
      Delimiter: '/',
    })

    const result = await s3Client.send(command)
    const schedules: Schedule[] = []

    if (result.CommonPrefixes) {
      for (const prefix of result.CommonPrefixes) {
        const scheduleId = prefix.Prefix?.split('/')[1]
        if (scheduleId) {
          try {
            const metadataCommand = new GetObjectCommand({
              Bucket: S3_CONFIG.bucket,
              Key: `schedules/${scheduleId}/metadata.json`,
            })
            const metadataResult = await s3Client.send(metadataCommand)
            const metadata = JSON.parse(await metadataResult.Body!.transformToString())
            schedules.push(metadata)
          } catch {
            // Skip invalid schedules
          }
        }
      }
    }

    return schedules
  } catch (error) {
    console.error('Error listing schedules:', error)
    return []
  }
}

export async function getSchedule(scheduleId: string): Promise<Schedule | null> {
  try {
    const command = new GetObjectCommand({
      Bucket: S3_CONFIG.bucket,
      Key: `schedules/${scheduleId}/metadata.json`,
    })

    const result = await s3Client.send(command)
    return JSON.parse(await result.Body!.transformToString())
  } catch (error) {
    console.error('Error getting schedule:', error)
    return null
  }
}
