import type { AppId } from '../apps';
import { getClientIp } from './client-ip';
import { notifyDiscord, type DiscordClient } from './discord';
import type { GitHubClient } from './github';
import { buildIssueBody, buildIssueTitle } from './issue';
import { parseReportForm, readFormData } from './parse';
import {
  getIssueForKey,
  isIpLimited,
  recordIpSuccess,
  recordIssueForKey,
} from './store';

export interface SubmitDeps {
  github: GitHubClient;
  discord: DiscordClient;
  now?: () => number;
}

function json(status: number, body: Record<string, unknown>) {
  return Response.json(body, { status });
}

export async function handleReportSubmit(request: Request, deps: SubmitDeps) {
  const form = await readFormData(request);
  if (!form) return json(400, { ok: false, error: 'invalid' });

  const parsed = parseReportForm(form);
  if (parsed.kind === 'honeypot') return json(200, { ok: true });
  if (parsed.kind === 'invalid') {
    return json(400, { ok: false, error: 'invalid' });
  }

  const now = (deps.now ?? Date.now)();
  const existing = getIssueForKey(parsed.resubmitKey, now);
  if (existing) return json(200, { ok: true });

  const ip = getClientIp(request);
  if (isIpLimited(ip, now)) {
    return json(429, { ok: false, error: 'rateLimited' });
  }

  const app = parsed.values.app as AppId;
  const description = parsed.values.description.trim();
  const email = parsed.values.email.trim();

  let attachments;
  try {
    attachments = await deps.github.uploadAttachments(
      parsed.values.attachments,
      parsed.resubmitKey,
    );
  } catch {
    return json(502, { ok: false, error: 'upload' });
  }

  if (attachments.length !== parsed.values.attachments.length) {
    return json(502, { ok: false, error: 'upload' });
  }

  const title = buildIssueTitle(app, description);
  let issue;
  try {
    issue = await deps.github.createIssue({
      title,
      body: buildIssueBody({
        app,
        description,
        email,
        attachments,
      }),
      label: app,
    });
  } catch {
    return json(502, { ok: false, error: 'github' });
  }

  recordIssueForKey(parsed.resubmitKey, issue.url, now);
  recordIpSuccess(ip, now);

  await notifyDiscord(deps.discord, { title, issueUrl: issue.url });

  return json(200, { ok: true });
}
