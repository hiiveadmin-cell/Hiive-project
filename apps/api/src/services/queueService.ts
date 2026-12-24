import { Queue } from 'bullmq';
import { Redis } from 'ioredis';
import { env } from '../config/env.js';

export interface NotificationJob {
  type: 'registration_ack' | 'mentor_ack' | 'visit_pass' | 'grievance_ticket' | 'eval_slots' | 'otp_sms' | 'team_invite' | 'team_invite_response';
  recipient: string;
  channels: Array<'email' | 'sms' | 'whatsapp'>;
  payload: Record<string, unknown>;
}

let redisClient: Redis | null = null;
let notificationQueue: Queue<NotificationJob> | null = null;

if (env.REDIS_URL && !env.DEMO_MODE) {
  redisClient = new Redis(env.REDIS_URL, { maxRetriesPerRequest: null, lazyConnect: true });
  notificationQueue = new Queue<NotificationJob>('hiive-notifications', {
    connection: redisClient,
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
      removeOnComplete: 500,
      removeOnFail: 1000,
    },
  });
}

export async function enqueueNotification(job: NotificationJob): Promise<{ queued: boolean; mode: 'bullmq' | 'demo' }> {
  if (notificationQueue) {
    await notificationQueue.add(job.type, job);
    return { queued: true, mode: 'bullmq' };
  }
  return { queued: true, mode: 'demo' };
}

export async function checkRedisHealth(): Promise<'ok' | 'disabled'> {
  if (!redisClient) return 'disabled';
  try {
    await redisClient.ping();
    return 'ok';
  } catch {
    return 'disabled';
  }
}
