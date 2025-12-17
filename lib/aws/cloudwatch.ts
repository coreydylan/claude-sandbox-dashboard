import {
  CloudWatchLogsClient,
  GetLogEventsCommand,
  DescribeLogStreamsCommand,
  FilterLogEventsCommand,
} from '@aws-sdk/client-cloudwatch-logs'
import { AWS_CONFIG, CLOUDWATCH_CONFIG } from './config'

const cloudwatchClient = new CloudWatchLogsClient(AWS_CONFIG)

export interface LogEvent {
  timestamp: number
  message: string
}

export async function getSandboxLogs(
  taskId: string,
  limit: number = 100,
  nextToken?: string
): Promise<{ events: LogEvent[]; nextToken?: string }> {
  try {
    // Find the log stream for this task
    const describeCommand = new DescribeLogStreamsCommand({
      logGroupName: CLOUDWATCH_CONFIG.logGroupName,
      logStreamNamePrefix: `ecs/claude-sandbox/${taskId}`,
      orderBy: 'LastEventTime',
      descending: true,
      limit: 1,
    })

    const describeResult = await cloudwatchClient.send(describeCommand)
    const logStreamName = describeResult.logStreams?.[0]?.logStreamName

    if (!logStreamName) {
      return { events: [] }
    }

    // Get log events
    const getLogsCommand = new GetLogEventsCommand({
      logGroupName: CLOUDWATCH_CONFIG.logGroupName,
      logStreamName,
      limit,
      nextToken,
      startFromHead: false, // Get most recent logs first
    })

    const logsResult = await cloudwatchClient.send(getLogsCommand)

    const events: LogEvent[] = (logsResult.events || []).map(event => ({
      timestamp: event.timestamp || Date.now(),
      message: event.message || '',
    }))

    return {
      events,
      nextToken: logsResult.nextForwardToken,
    }
  } catch (error) {
    console.error('Error getting sandbox logs:', error)
    return { events: [] }
  }
}

export async function filterLogs(
  filterPattern: string,
  startTime?: number,
  endTime?: number
): Promise<LogEvent[]> {
  try {
    const command = new FilterLogEventsCommand({
      logGroupName: CLOUDWATCH_CONFIG.logGroupName,
      filterPattern,
      startTime,
      endTime,
      limit: 100,
    })

    const result = await cloudwatchClient.send(command)

    return (result.events || []).map(event => ({
      timestamp: event.timestamp || Date.now(),
      message: event.message || '',
    }))
  } catch (error) {
    console.error('Error filtering logs:', error)
    return []
  }
}

export async function streamLogs(
  taskId: string,
  callback: (event: LogEvent) => void,
  intervalMs: number = 2000
): Promise<() => void> {
  let nextToken: string | undefined
  let isRunning = true

  const poll = async () => {
    while (isRunning) {
      try {
        const result = await getSandboxLogs(taskId, 50, nextToken)

        if (result.events.length > 0) {
          result.events.forEach(callback)
          nextToken = result.nextToken
        }
      } catch (error) {
        console.error('Error streaming logs:', error)
      }

      await new Promise(resolve => setTimeout(resolve, intervalMs))
    }
  }

  poll()

  // Return cleanup function
  return () => {
    isRunning = false
  }
}
