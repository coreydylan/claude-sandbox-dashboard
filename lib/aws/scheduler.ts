import {
  SchedulerClient,
  CreateScheduleCommand,
  DeleteScheduleCommand,
  GetScheduleCommand,
  ListSchedulesCommand,
} from '@aws-sdk/client-scheduler'
import { AWS_CONFIG, SCHEDULER_CONFIG, ECS_CONFIG } from './config'

const schedulerClient = new SchedulerClient(AWS_CONFIG)

export interface CreateScheduleParams {
  name: string
  sandbox_name: string
  task: string
  schedule: string
  description?: string
  sandbox_size?: 'small' | 'medium' | 'large'
  timezone?: string
}

export async function createSchedule(params: CreateScheduleParams): Promise<string> {
  const scheduleId = `sched-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  const scheduleName = `${params.name}-${scheduleId}`

  const sizeConfig = {
    small: { cpu: '512', memory: '1024' },
    medium: { cpu: '1024', memory: '2048' },
    large: { cpu: '2048', memory: '4096' },
  }
  const config = sizeConfig[params.sandbox_size || 'small']

  // Get AWS account ID from the region
  const accountId = '790856971687' // Hardcoded for now

  const command = new CreateScheduleCommand({
    Name: scheduleName,
    GroupName: SCHEDULER_CONFIG.scheduleGroup,
    Description: params.description || `Scheduled task: ${params.name}`,
    ScheduleExpression: params.schedule,
    ScheduleExpressionTimezone: params.timezone || 'America/Los_Angeles',
    FlexibleTimeWindow: { Mode: 'OFF' },
    Target: {
      Arn: `arn:aws:ecs:${AWS_CONFIG.region}:${accountId}:cluster/${ECS_CONFIG.cluster}`,
      RoleArn: `arn:aws:iam::${accountId}:role/claude-sandbox-scheduler-role`,
      EcsParameters: {
        TaskDefinitionArn: `arn:aws:ecs:${AWS_CONFIG.region}:${accountId}:task-definition/${ECS_CONFIG.taskDefinition}`,
        LaunchType: 'FARGATE',
        NetworkConfiguration: {
          awsvpcConfiguration: {
            Subnets: ECS_CONFIG.subnets,
            SecurityGroups: ECS_CONFIG.securityGroups,
            AssignPublicIp: 'ENABLED',
          },
        },
        TaskCount: 1,
        PlatformVersion: 'LATEST',
      },
      Input: JSON.stringify({
        containerOverrides: [
          {
            name: 'claude-sandbox',
            environment: [
              { name: 'SANDBOX_ID', value: `scheduled-${scheduleId}` },
              { name: 'SANDBOX_NAME', value: params.sandbox_name },
              { name: 'S3_BUCKET', value: process.env.S3_BUCKET || '' },
              { name: 'SCHEDULED_TASK', value: params.task },
              { name: 'SCHEDULE_ID', value: scheduleId },
            ],
          },
        ],
        cpu: config.cpu,
        memory: config.memory,
      }),
    },
    State: 'ENABLED',
  })

  await schedulerClient.send(command)
  return scheduleId
}

export async function deleteSchedule(scheduleName: string): Promise<void> {
  const command = new DeleteScheduleCommand({
    Name: scheduleName,
    GroupName: SCHEDULER_CONFIG.scheduleGroup,
  })

  await schedulerClient.send(command)
}

export async function getSchedule(scheduleName: string) {
  const command = new GetScheduleCommand({
    Name: scheduleName,
    GroupName: SCHEDULER_CONFIG.scheduleGroup,
  })

  return await schedulerClient.send(command)
}

export async function listSchedules() {
  const command = new ListSchedulesCommand({
    GroupName: SCHEDULER_CONFIG.scheduleGroup,
  })

  const result = await schedulerClient.send(command)
  return result.Schedules || []
}
