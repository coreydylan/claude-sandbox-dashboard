# Claude Sandbox Dashboard

A Next.js 14 web application for monitoring and managing Claude Code sandboxes running on AWS ECS Fargate.

## Features

- **Sandbox Management**: Create, monitor, and destroy sandbox environments
- **Real-time Monitoring**: Live updates of sandbox status, resource usage, and uptime
- **Log Streaming**: View CloudWatch logs from running sandboxes in real-time
- **File Explorer**: Browse and manage files in sandbox workspaces stored in S3
- **Scheduled Tasks**: Create and manage recurring sandbox tasks using AWS EventBridge
- **Resource Metrics**: Monitor CPU, memory, network, and other resource usage

## Tech Stack

- **Framework**: Next.js 14 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **AWS SDKs**:
  - `@aws-sdk/client-ecs` - ECS task management
  - `@aws-sdk/client-s3` - S3 file operations
  - `@aws-sdk/client-cloudwatch-logs` - Log streaming
  - `@aws-sdk/client-scheduler` - Scheduled tasks
- **UI Components**: Custom components with Tailwind
- **Icons**: Lucide React

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- AWS account with appropriate permissions
- ECS cluster running the Claude sandbox tasks
- S3 bucket for sandbox workspaces
- CloudWatch log group for sandbox logs

### Installation

1. Install dependencies:

```bash
npm install
```

2. Configure environment variables:

Copy `.env.example` to `.env.local` and fill in your AWS credentials:

```bash
cp .env.example .env.local
```

Edit `.env.local` with your values:

```env
# AWS Configuration
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_access_key_id
AWS_SECRET_ACCESS_KEY=your_secret_access_key

# ECS Configuration
ECS_CLUSTER=claude-sandbox-cluster
TASK_DEFINITION=claude-sandbox-task

# S3 Configuration
S3_BUCKET=claude-sandbox-workspaces-790856971687

# CloudWatch Configuration
LOG_GROUP_NAME=/ecs/claude-sandbox

# Scheduler Configuration
SCHEDULE_GROUP=claude-sandbox-schedules

# Network Configuration (comma-separated)
SUBNETS=subnet-xxxxx,subnet-yyyyy
SECURITY_GROUPS=sg-xxxxx
```

### Running Locally

1. Start the development server:

```bash
npm run dev
```

2. Open [http://localhost:3000](http://localhost:3000) in your browser

### Building for Production

```bash
npm run build
npm start
```

## Application Structure

```
dashboard/
├── app/
│   ├── api/                    # API routes
│   │   ├── sandboxes/         # Sandbox CRUD operations
│   │   │   └── [id]/
│   │   │       ├── route.ts   # Get/delete sandbox
│   │   │       ├── logs/      # CloudWatch logs
│   │   │       └── files/     # S3 file operations
│   │   └── schedules/         # Schedule management
│   │       ├── route.ts       # List/create schedules
│   │       └── [id]/route.ts  # Get/delete schedule
│   ├── sandbox/
│   │   └── [id]/
│   │       └── page.tsx       # Sandbox detail page
│   ├── schedules/
│   │   └── page.tsx           # Schedules management page
│   └── page.tsx               # Dashboard home page
├── components/
│   ├── ui/                    # Reusable UI components
│   │   ├── badge.tsx
│   │   ├── button.tsx
│   │   └── card.tsx
│   ├── SandboxList.tsx        # Sandbox list component
│   └── CreateSandboxModal.tsx # Create sandbox modal
└── lib/
    ├── aws/                   # AWS SDK utilities
    │   ├── config.ts          # AWS configuration
    │   ├── ecs.ts             # ECS operations
    │   ├── s3.ts              # S3 operations
    │   ├── cloudwatch.ts      # CloudWatch Logs
    │   └── scheduler.ts       # EventBridge Scheduler
    └── utils.ts               # Utility functions
```

## API Routes

### Sandboxes

- `GET /api/sandboxes` - List all sandboxes
- `POST /api/sandboxes` - Create a new sandbox
- `GET /api/sandboxes/[id]` - Get sandbox details
- `DELETE /api/sandboxes/[id]` - Destroy a sandbox
- `GET /api/sandboxes/[id]/logs` - Get CloudWatch logs
- `GET /api/sandboxes/[id]/files` - List files in sandbox
- `POST /api/sandboxes/[id]/files` - Upload file to sandbox
- `DELETE /api/sandboxes/[id]/files` - Delete file from sandbox

### Schedules

- `GET /api/schedules` - List all schedules
- `POST /api/schedules` - Create a new schedule
- `GET /api/schedules/[id]` - Get schedule details
- `DELETE /api/schedules/[id]` - Delete a schedule

## Features in Detail

### Sandbox List

The main dashboard displays all running and stopped sandboxes with:
- Status badges (creating, running, stopping, stopped)
- Resource allocation (CPU, memory)
- Uptime tracking
- Quick actions (view details, destroy)
- Auto-refresh every 5 seconds

### Sandbox Detail View

Individual sandbox pages show:
- **Logs Tab**: Real-time CloudWatch logs with auto-refresh
- **Files Tab**: S3 file browser for sandbox workspace
- **Metrics Tab**: Network info, task ARN, and metadata
- Resource cards showing CPU, memory, and uptime

### Scheduled Tasks

Manage recurring sandbox tasks:
- Create schedules with cron expressions or one-time triggers
- View all scheduled tasks with their configurations
- Delete schedules when no longer needed
- Supports timezone-aware scheduling

### Real-time Updates

- Sandbox list refreshes every 5 seconds
- Logs stream every 5 seconds when viewing sandbox
- Schedules refresh every 30 seconds

## AWS Permissions Required

Your AWS credentials need the following permissions:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "ecs:ListTasks",
        "ecs:DescribeTasks",
        "ecs:RunTask",
        "ecs:StopTask",
        "s3:ListBucket",
        "s3:GetObject",
        "s3:PutObject",
        "s3:DeleteObject",
        "logs:GetLogEvents",
        "logs:DescribeLogStreams",
        "logs:FilterLogEvents",
        "scheduler:CreateSchedule",
        "scheduler:DeleteSchedule",
        "scheduler:GetSchedule",
        "scheduler:ListSchedules"
      ],
      "Resource": "*"
    }
  ]
}
```

## Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import the project in Vercel
3. Configure environment variables in Vercel dashboard
4. Deploy

### Docker

```bash
# Build
docker build -t claude-sandbox-dashboard .

# Run
docker run -p 3000:3000 --env-file .env.local claude-sandbox-dashboard
```

### Traditional Node.js

```bash
npm run build
PORT=3000 npm start
```

## Security Considerations

- Never commit `.env.local` to version control
- Use IAM roles with least privilege
- Consider using AWS SSO or temporary credentials
- Enable HTTPS in production
- Add authentication/authorization if exposing publicly

## Troubleshooting

### Sandboxes not showing up

- Check AWS credentials are correct
- Verify ECS cluster name matches configuration
- Ensure sandboxes have the correct tags (`SandboxId`, `SandboxName`)

### Logs not loading

- Verify CloudWatch log group name is correct
- Check log stream naming convention matches `ecs/claude-sandbox/{taskId}`
- Ensure AWS credentials have CloudWatch Logs permissions

### File browser empty

- Verify S3 bucket name is correct
- Check file paths follow pattern `sandboxes/{sandboxId}/...`
- Ensure AWS credentials have S3 read permissions

## Contributing

This is a private project. For questions or issues, contact the project maintainer.

## License

Private - All rights reserved
