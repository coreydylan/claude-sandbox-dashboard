# Quick Start Guide

Get the Claude Sandbox Dashboard up and running in 5 minutes.

## Prerequisites

1. AWS account with ECS, S3, and CloudWatch access
2. Node.js 18+ installed
3. Your AWS credentials (Access Key ID and Secret Access Key)

## Step 1: Configure Environment

1. Copy the example environment file:

```bash
cp .env.example .env.local
```

2. Edit `.env.local` with your AWS credentials:

```env
# REQUIRED: Your AWS credentials
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=AKIA...YOUR_KEY...
AWS_SECRET_ACCESS_KEY=your_secret_key_here

# REQUIRED: ECS Configuration
ECS_CLUSTER=claude-sandbox-cluster
TASK_DEFINITION=claude-sandbox-task

# REQUIRED: S3 Bucket
S3_BUCKET=claude-sandbox-workspaces-790856971687

# OPTIONAL: Defaults are provided
LOG_GROUP_NAME=/ecs/claude-sandbox
SCHEDULE_GROUP=claude-sandbox-schedules

# REQUIRED: Your VPC subnets and security groups (comma-separated)
SUBNETS=subnet-0abc123,subnet-0def456
SECURITY_GROUPS=sg-0xyz789
```

### How to find your AWS values:

**Subnets and Security Groups:**
```bash
# List subnets
aws ec2 describe-subnets --query 'Subnets[*].[SubnetId,AvailabilityZone]' --output table

# List security groups
aws ec2 describe-security-groups --query 'SecurityGroups[*].[GroupId,GroupName]' --output table
```

Or check your existing ECS task definition:
```bash
aws ecs describe-task-definition --task-definition claude-sandbox-task --query 'taskDefinition.networkMode'
```

## Step 2: Install Dependencies

```bash
npm install
```

## Step 3: Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Step 4: Test the Dashboard

### Create Your First Sandbox

1. Click "Create Sandbox" button
2. Enter a name (e.g., "test-sandbox")
3. Select size (Small for testing)
4. Click "Create"

The sandbox will appear in the list with status "CREATING" then "RUNNING".

### View Sandbox Details

1. Click "View Details" on any sandbox
2. Check the following tabs:
   - **Logs**: Real-time CloudWatch logs
   - **Files**: Browse S3 workspace files
   - **Metrics**: Network info and metadata

### Create a Schedule

1. Navigate to "Schedules" in the top nav
2. Click "Create Schedule"
3. Fill in the form:
   - Name: "daily-test"
   - Sandbox Name: "scheduled-sandbox"
   - Schedule: `cron(0 9 * * ? *)` (daily at 9am)
   - Task: "Run daily health check"
4. Click "Create Schedule"

## Step 5: Production Build

When ready for production:

```bash
# Build
npm run build

# Start
npm start
```

## Common Issues

### "Failed to fetch sandboxes"

**Solution:** Check your AWS credentials and ensure your IAM user has ECS permissions:

```bash
aws ecs list-tasks --cluster claude-sandbox-cluster
```

### "Logs not loading"

**Solution:** Verify your CloudWatch log group exists:

```bash
aws logs describe-log-groups --log-group-name-prefix /ecs/claude-sandbox
```

### "No sandboxes found" but tasks are running

**Solution:** Ensure your ECS tasks have the correct tags:
- `SandboxId`: Unique identifier
- `SandboxName`: Human-readable name

Check task tags:
```bash
aws ecs describe-tasks --cluster claude-sandbox-cluster --tasks <task-arn> --query 'tasks[0].tags'
```

## Next Steps

- **Deploy to Vercel**: See [README.md](./README.md#deployment) for deployment instructions
- **Add Authentication**: Consider adding auth middleware for production use
- **Customize UI**: Modify components in `/components` and `/app` directories
- **Extend API**: Add new endpoints in `/app/api` for additional functionality

## Getting Help

- Check the [README.md](./README.md) for detailed documentation
- Review AWS permissions in [README.md](./README.md#aws-permissions-required)
- Ensure your AWS resources are in the same region (us-east-1 by default)

## Architecture Overview

```
┌─────────────┐
│  Dashboard  │ (Next.js App)
│  localhost  │
└──────┬──────┘
       │
       ├─── AWS ECS ─────► Running Sandboxes (Fargate Tasks)
       │
       ├─── AWS S3 ──────► Workspace Files & Metadata
       │
       ├─── CloudWatch ──► Logs from Sandboxes
       │
       └─── EventBridge ─► Scheduled Tasks
```

## Security Checklist

- [ ] .env.local is in .gitignore
- [ ] AWS credentials use IAM user with limited permissions
- [ ] Consider using AWS SSO or temporary credentials
- [ ] Add authentication before deploying publicly
- [ ] Enable HTTPS in production
- [ ] Rotate AWS access keys regularly

## Performance Tips

- Dashboard auto-refreshes every 5 seconds (configurable in components)
- Logs stream in real-time when viewing sandbox details
- File browser loads on-demand (doesn't fetch all files at once)
- Schedules refresh every 30 seconds

Enjoy managing your Claude Code sandboxes!
