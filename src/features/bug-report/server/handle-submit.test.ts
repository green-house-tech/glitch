/** @vitest-environment node */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { UploadError } from './errors';
import {
  flushDiscordRetries,
  pendingDiscordRetryCount,
  resetDiscordRetries,
  type DiscordClient,
} from './discord';
import type { GitHubClient } from './github';
import { handleReportSubmit } from './handle-submit';
import { RATE_LIMIT_WINDOW_MS, resetSubmitStore } from './store';

const DESCRIPTION = 'The save button does nothing after I edit a pocket entry.';

function file(name = 'shot.png', type = 'image/png') {
  return new File(['png-bytes'], name, { type });
}

function reportForm(
  overrides: {
    app?: string;
    description?: string;
    email?: string;
    website?: string;
    resubmitKey?: string;
    attachments?: File[];
  } = {},
) {
  const form = new FormData();
  form.set('app', overrides.app ?? 'pocket');
  form.set('description', overrides.description ?? DESCRIPTION);
  form.set('email', overrides.email ?? 'person@example.com');
  form.set('website', overrides.website ?? '');
  form.set('resubmitKey', overrides.resubmitKey ?? 'resubmit-key-1');
  for (const attachment of overrides.attachments ?? []) {
    form.append('attachments', attachment);
  }
  return form;
}

function request(form: FormData, ip = '203.0.113.10') {
  return new Request('http://glitch.test/api/reports', {
    method: 'POST',
    headers: { 'x-forwarded-for': ip },
    body: form,
  });
}

function githubMock(overrides: Partial<GitHubClient> = {}) {
  const uploadAttachments = vi.fn(
    overrides.uploadAttachments ??
      (async (files: File[]) =>
        files.map((item) => ({
          name: item.name,
          url: `https://github.com/green-house-tech/glitch/blob/glitch-attachments/reports/key/${item.name}`,
        }))),
  );
  const createIssue = vi.fn(
    overrides.createIssue ??
      (async () => ({
        url: 'https://github.com/green-house-tech/glitch/issues/12',
      })),
  );
  return { uploadAttachments, createIssue };
}

function discordMock(notify: DiscordClient['notify'] = async () => {}) {
  return { notify: vi.fn(notify) };
}

beforeEach(() => {
  resetSubmitStore();
  resetDiscordRetries();
});

afterEach(() => {
  resetSubmitStore();
  resetDiscordRetries();
});

describe('POST /api/reports', () => {
  it('discards a filled honeypot without creating an issue or counting the IP', async () => {
    const github = githubMock();
    const discord = discordMock();

    const honeypot = await handleReportSubmit(
      request(reportForm({ website: 'https://spam.test' })),
      { github, discord },
    );
    expect(honeypot.status).toBe(200);
    expect(await honeypot.json()).toEqual({ ok: true });
    expect(github.uploadAttachments).not.toHaveBeenCalled();
    expect(github.createIssue).not.toHaveBeenCalled();
    expect(discord.notify).not.toHaveBeenCalled();

    const honest = await handleReportSubmit(request(reportForm()), {
      github,
      discord,
    });
    expect(honest.status).toBe(200);
    expect(github.createIssue).toHaveBeenCalledTimes(1);
  });

  it('blocks the same IP for 30 minutes after a successful issue', async () => {
    const github = githubMock();
    const discord = discordMock();
    let now = 1_000_000;

    const first = await handleReportSubmit(request(reportForm()), {
      github,
      discord,
      now: () => now,
    });
    expect(first.status).toBe(200);

    const blocked = await handleReportSubmit(
      request(reportForm({ resubmitKey: 'resubmit-key-2' })),
      { github, discord, now: () => now },
    );
    expect(blocked.status).toBe(429);
    expect(github.createIssue).toHaveBeenCalledTimes(1);

    now += RATE_LIMIT_WINDOW_MS;
    const later = await handleReportSubmit(
      request(reportForm({ resubmitKey: 'resubmit-key-3' })),
      { github, discord, now: () => now },
    );
    expect(later.status).toBe(200);
    expect(github.createIssue).toHaveBeenCalledTimes(2);
  });

  it('lets the same key retry immediately after an upload failure', async () => {
    const github = githubMock();
    github.uploadAttachments
      .mockRejectedValueOnce(new UploadError())
      .mockImplementation(async (files: File[]) =>
        files.map((item) => ({
          name: item.name,
          url: `https://example.test/${item.name}`,
        })),
      );
    const discord = discordMock();
    const attachment = file();

    const failed = await handleReportSubmit(
      request(reportForm({ attachments: [attachment] })),
      { github, discord },
    );
    expect(failed.status).toBe(502);
    expect(github.createIssue).not.toHaveBeenCalled();

    const retried = await handleReportSubmit(
      request(reportForm({ attachments: [attachment] })),
      { github, discord },
    );
    expect(retried.status).toBe(200);
    expect(github.createIssue).toHaveBeenCalledTimes(1);
  });

  it('does not open a second issue for the same resubmit key', async () => {
    const github = githubMock();
    const discord = discordMock();

    const first = await handleReportSubmit(request(reportForm()), {
      github,
      discord,
    });
    const second = await handleReportSubmit(request(reportForm()), {
      github,
      discord,
    });

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(github.createIssue).toHaveBeenCalledTimes(1);
    expect(github.uploadAttachments).toHaveBeenCalledTimes(1);
  });

  it('creates no issue when an attachment upload fails', async () => {
    const github = githubMock({
      uploadAttachments: vi.fn(async () => {
        throw new UploadError();
      }),
    });
    const discord = discordMock();

    const response = await handleReportSubmit(
      request(reportForm({ attachments: [file()] })),
      { github, discord },
    );

    expect(response.status).toBe(502);
    expect(github.createIssue).not.toHaveBeenCalled();
    expect(discord.notify).not.toHaveBeenCalled();
  });

  it('creates no issue when only part of the upload succeeds', async () => {
    const github = githubMock({
      uploadAttachments: vi.fn(async () => [
        {
          name: 'shot.png',
          url: 'https://example.test/shot.png',
        },
      ]),
    });
    const discord = discordMock();

    const response = await handleReportSubmit(
      request(
        reportForm({
          attachments: [file(), file('clip.mp4', 'video/mp4')],
          description: 'Video and image attached to this report.',
        }),
      ),
      { github, discord },
    );

    expect(response.status).toBe(502);
    expect(github.createIssue).not.toHaveBeenCalled();
  });

  it('returns an error when GitHub is down', async () => {
    const github = githubMock({
      createIssue: vi.fn(async () => {
        throw new Error('github-down');
      }),
    });
    const discord = discordMock();

    const response = await handleReportSubmit(request(reportForm()), {
      github,
      discord,
    });

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ ok: false, error: 'github' });
    expect(discord.notify).not.toHaveBeenCalled();

    const retry = await handleReportSubmit(request(reportForm()), {
      github: githubMock(),
      discord,
    });
    expect(retry.status).toBe(200);
  });

  it('confirms receipt and retries Discord after the issue exists', async () => {
    const github = githubMock();
    const discord = discordMock();
    discord.notify
      .mockRejectedValueOnce(new Error('discord-down'))
      .mockResolvedValueOnce(undefined);

    const response = await handleReportSubmit(request(reportForm()), {
      github,
      discord,
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(github.createIssue).toHaveBeenCalledTimes(1);
    expect(discord.notify).toHaveBeenCalledTimes(1);
    expect(pendingDiscordRetryCount()).toBe(1);

    await flushDiscordRetries();
    expect(discord.notify).toHaveBeenCalledTimes(2);
    expect(pendingDiscordRetryCount()).toBe(0);
  });

  it('creates the issue with the app label, title snippet and body', async () => {
    const github = githubMock();
    const discord = discordMock();
    const description = `${'a'.repeat(80)} extra`;

    await handleReportSubmit(
      request(
        reportForm({
          description,
          attachments: [file()],
        }),
      ),
      { github, discord },
    );

    expect(github.createIssue).toHaveBeenCalledWith({
      title: `[pocket] ${'a'.repeat(72)}`,
      body: expect.stringContaining('**Email:** person@example.com'),
      label: 'pocket',
    });
    const body = github.createIssue.mock.calls[0]?.[0].body as string;
    expect(body).toContain(description);
    expect(body).toContain('[shot.png]');
    expect(discord.notify).toHaveBeenCalledAfter(github.createIssue);
  });
});
