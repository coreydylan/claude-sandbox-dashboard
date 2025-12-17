export const AWS_CONFIG = {
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
  },
}

export const ECS_CONFIG = {
  cluster: process.env.ECS_CLUSTER || 'claude-sandbox-cluster',
  taskDefinition: process.env.TASK_DEFINITION || 'claude-sandbox-task',
  subnets: (process.env.SUBNETS || '').split(',').filter(Boolean),
  securityGroups: (process.env.SECURITY_GROUPS || '').split(',').filter(Boolean),
}

export const S3_CONFIG = {
  bucket: process.env.S3_BUCKET || 'claude-sandbox-workspaces-790856971687',
}

export const CLOUDWATCH_CONFIG = {
  logGroupName: process.env.LOG_GROUP_NAME || '/ecs/claude-sandbox',
}

export const SCHEDULER_CONFIG = {
  scheduleGroup: process.env.SCHEDULE_GROUP || 'claude-sandbox-schedules',
}
