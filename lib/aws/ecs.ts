import {
  ECSClient,
  ListTasksCommand,
  DescribeTasksCommand,
  RunTaskCommand,
  StopTaskCommand,
  Task,
} from '@aws-sdk/client-ecs'
import { AWS_CONFIG, ECS_CONFIG } from './config'

const ecsClient = new ECSClient(AWS_CONFIG)

export interface SandboxInfo {
  sandboxId: string
  name: string
  status: 'creating' | 'running' | 'stopping' | 'stopped' | 'error'
  created: string
  taskArn?: string
  taskId?: string
  cpu: string
  memory: string
  uptime_seconds: number
  publicIp?: string
  privateIp?: string
}

export async function listSandboxes(): Promise<SandboxInfo[]> {
  try {
    // List all tasks in the cluster
    const listCommand = new ListTasksCommand({
      cluster: ECS_CONFIG.cluster,
      desiredStatus: 'RUNNING',
    })
    const listResult = await ecsClient.send(listCommand)

    if (!listResult.taskArns || listResult.taskArns.length === 0) {
      return []
    }

    // Get detailed info for each task
    const describeCommand = new DescribeTasksCommand({
      cluster: ECS_CONFIG.cluster,
      tasks: listResult.taskArns,
    })
    const describeResult = await ecsClient.send(describeCommand)

    return (describeResult.tasks || []).map(taskToSandboxInfo)
  } catch (error) {
    console.error('Error listing sandboxes:', error)
    return []
  }
}

export async function getSandboxById(sandboxId: string): Promise<SandboxInfo | null> {
  try {
    const sandboxes = await listSandboxes()
    return sandboxes.find(s => s.sandboxId === sandboxId) || null
  } catch (error) {
    console.error('Error getting sandbox:', error)
    return null
  }
}

export async function getSandboxByTaskArn(taskArn: string): Promise<SandboxInfo | null> {
  try {
    const describeCommand = new DescribeTasksCommand({
      cluster: ECS_CONFIG.cluster,
      tasks: [taskArn],
    })
    const result = await ecsClient.send(describeCommand)

    if (!result.tasks || result.tasks.length === 0) {
      return null
    }

    return taskToSandboxInfo(result.tasks[0])
  } catch (error) {
    console.error('Error getting sandbox by task ARN:', error)
    return null
  }
}

export async function createSandbox(params: {
  name: string
  size?: 'small' | 'medium' | 'large'
  timeout_minutes?: number
}): Promise<{ sandboxId: string; taskArn: string }> {
  const sandboxId = `sandbox-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

  const sizeConfig = {
    small: { cpu: '512', memory: '1024' },
    medium: { cpu: '1024', memory: '2048' },
    large: { cpu: '2048', memory: '4096' },
  }
  const size = params.size || 'small'
  const config = sizeConfig[size]

  const runTaskCommand = new RunTaskCommand({
    cluster: ECS_CONFIG.cluster,
    taskDefinition: ECS_CONFIG.taskDefinition,
    launchType: 'FARGATE',
    networkConfiguration: {
      awsvpcConfiguration: {
        subnets: ECS_CONFIG.subnets,
        securityGroups: ECS_CONFIG.securityGroups,
        assignPublicIp: 'ENABLED',
      },
    },
    overrides: {
      containerOverrides: [
        {
          name: 'claude-sandbox',
          environment: [
            { name: 'SANDBOX_ID', value: sandboxId },
            { name: 'SANDBOX_NAME', value: params.name },
            { name: 'S3_BUCKET', value: process.env.S3_BUCKET || '' },
            { name: 'TIMEOUT_MINUTES', value: String(params.timeout_minutes || 60) },
          ],
        },
      ],
      cpu: config.cpu,
      memory: config.memory,
    },
    enableExecuteCommand: true,
    tags: [
      { key: 'SandboxId', value: sandboxId },
      { key: 'SandboxName', value: params.name },
    ],
  })

  const result = await ecsClient.send(runTaskCommand)
  const taskArn = result.tasks?.[0]?.taskArn

  if (!taskArn) {
    throw new Error('Failed to create sandbox: no task ARN returned')
  }

  return { sandboxId, taskArn }
}

export async function destroySandbox(taskArn: string): Promise<void> {
  const stopCommand = new StopTaskCommand({
    cluster: ECS_CONFIG.cluster,
    task: taskArn,
    reason: 'Sandbox destroyed by user',
  })

  await ecsClient.send(stopCommand)
}

function taskToSandboxInfo(task: Task): SandboxInfo {
  const sandboxId = task.tags?.find(t => t.key === 'SandboxId')?.value || 'unknown'
  const name = task.tags?.find(t => t.key === 'SandboxName')?.value || 'Unnamed Sandbox'
  const taskId = task.taskArn?.split('/').pop() || ''

  const created = task.createdAt || new Date()
  const uptimeSeconds = Math.floor((Date.now() - new Date(created).getTime()) / 1000)

  let status: SandboxInfo['status'] = 'stopped'
  if (task.lastStatus === 'RUNNING') {
    status = 'running'
  } else if (task.lastStatus === 'PENDING' || task.lastStatus === 'PROVISIONING') {
    status = 'creating'
  } else if (task.lastStatus === 'STOPPING') {
    status = 'stopping'
  } else if (task.lastStatus === 'STOPPED') {
    status = 'stopped'
  }

  // Extract networking info
  const networkInterface = task.attachments
    ?.find(a => a.type === 'ElasticNetworkInterface')
    ?.details

  const publicIp = networkInterface?.find(d => d.name === 'publicIPv4Address')?.value
  const privateIp = networkInterface?.find(d => d.name === 'privateIPv4Address')?.value

  return {
    sandboxId,
    name,
    status,
    created: created.toISOString(),
    taskArn: task.taskArn,
    taskId,
    cpu: task.cpu || '0',
    memory: task.memory || '0',
    uptime_seconds: uptimeSeconds,
    publicIp,
    privateIp,
  }
}
