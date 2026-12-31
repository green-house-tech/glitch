export interface DiscordNotice {
  title: string;
  issueUrl: string;
}

export interface DiscordClient {
  notify(notice: DiscordNotice): Promise<void>;
}

interface PendingNotice {
  notice: DiscordNotice;
  attempts: number;
}

const MAX_ATTEMPTS = 3;
const RETRY_DELAY_MS = 1000;
const pending: PendingNotice[] = [];
let retryTimer: ReturnType<typeof setTimeout> | undefined;
let activeClient: DiscordClient | undefined;

export function resetDiscordRetries() {
  pending.length = 0;
  if (retryTimer) {
    clearTimeout(retryTimer);
    retryTimer = undefined;
  }
}

export function pendingDiscordRetryCount() {
  return pending.length;
}

export function createDiscordClient(): DiscordClient {
  return {
    async notify(notice) {
      const webhook = process.env.DISCORD_WEBHOOK_URL;
      if (!webhook) return;

      const response = await fetch(webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: `New Glitch report: ${notice.title}\n${notice.issueUrl}`,
          allowed_mentions: { parse: [] },
        }),
      });
      if (!response.ok) {
        throw new Error('discord-failed');
      }
    },
  };
}

async function deliver(client: DiscordClient, item: PendingNotice) {
  try {
    await client.notify(item.notice);
  } catch {
    if (item.attempts + 1 >= MAX_ATTEMPTS) return;
    pending.push({
      notice: item.notice,
      attempts: item.attempts + 1,
    });
    scheduleRetry(client);
  }
}

function scheduleRetry(client: DiscordClient) {
  activeClient = client;
  if (retryTimer) return;
  retryTimer = setTimeout(() => {
    retryTimer = undefined;
    void flushDiscordRetries();
  }, RETRY_DELAY_MS);
  retryTimer.unref?.();
}

export async function notifyDiscord(
  client: DiscordClient,
  notice: DiscordNotice,
) {
  try {
    await client.notify(notice);
  } catch {
    pending.push({ notice, attempts: 1 });
    scheduleRetry(client);
  }
}

export async function flushDiscordRetries() {
  const client = activeClient;
  if (!client) return;

  const batch = pending.splice(0, pending.length);
  for (const item of batch) {
    await deliver(client, item);
  }
}
