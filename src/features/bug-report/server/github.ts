import { GitHubError, UploadError } from './errors';
import { sanitizeFileName, type UploadedAttachment } from './issue';

export const ATTACHMENTS_BRANCH = 'glitch-attachments';

export interface GitHubClient {
  uploadAttachments(
    files: File[],
    folder: string,
  ): Promise<UploadedAttachment[]>;
  createIssue(input: {
    title: string;
    body: string;
    label: string;
  }): Promise<{ url: string }>;
}

interface GitHubConfig {
  token: string;
  owner: string;
  repo: string;
}

function readConfig(): GitHubConfig {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new GitHubError();

  return {
    token,
    owner: process.env.GITHUB_OWNER ?? 'green-house-tech',
    repo: process.env.GITHUB_REPO ?? 'glitch',
  };
}

async function githubFetch(
  config: GitHubConfig,
  path: string,
  init: RequestInit = {},
) {
  const response = await fetch(`https://api.github.com${path}`, {
    ...init,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${config.token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...init.headers,
    },
  });
  return response;
}

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) throw new GitHubError();
  return (await response.json()) as T;
}

async function getRefSha(config: GitHubConfig, branch: string) {
  const response = await githubFetch(
    config,
    `/repos/${config.owner}/${config.repo}/git/ref/heads/${branch}`,
  );
  if (response.status === 404) return null;
  const data = await readJson<{ object: { sha: string } }>(response);
  return data.object.sha;
}

async function ensureAttachmentsBranch(config: GitHubConfig) {
  const existing = await getRefSha(config, ATTACHMENTS_BRANCH);
  if (existing) return existing;

  const repo = await readJson<{ default_branch: string }>(
    await githubFetch(config, `/repos/${config.owner}/${config.repo}`),
  );
  const baseSha = await getRefSha(config, repo.default_branch);
  if (!baseSha) throw new GitHubError();

  const created = await githubFetch(
    config,
    `/repos/${config.owner}/${config.repo}/git/refs`,
    {
      method: 'POST',
      body: JSON.stringify({
        ref: `refs/heads/${ATTACHMENTS_BRANCH}`,
        sha: baseSha,
      }),
    },
  );
  if (created.status === 201 || created.status === 422) {
    const sha = await getRefSha(config, ATTACHMENTS_BRANCH);
    if (sha) return sha;
  }
  throw new GitHubError();
}

async function createBlob(config: GitHubConfig, file: File) {
  const buffer = Buffer.from(await file.arrayBuffer());
  const response = await githubFetch(
    config,
    `/repos/${config.owner}/${config.repo}/git/blobs`,
    {
      method: 'POST',
      body: JSON.stringify({
        content: buffer.toString('base64'),
        encoding: 'base64',
      }),
    },
  );
  if (!response.ok) throw new UploadError();
  const data = (await response.json()) as { sha: string };
  return data.sha;
}

async function commitFiles(
  config: GitHubConfig,
  parentSha: string,
  entries: { path: string; sha: string }[],
) {
  const parent = await readJson<{ tree: { sha: string } }>(
    await githubFetch(
      config,
      `/repos/${config.owner}/${config.repo}/git/commits/${parentSha}`,
    ),
  );

  const treeResponse = await githubFetch(
    config,
    `/repos/${config.owner}/${config.repo}/git/trees`,
    {
      method: 'POST',
      body: JSON.stringify({
        base_tree: parent.tree.sha,
        tree: entries.map((entry) => ({
          path: entry.path,
          mode: '100644',
          type: 'blob',
          sha: entry.sha,
        })),
      }),
    },
  );
  if (!treeResponse.ok) throw new UploadError();
  const tree = (await treeResponse.json()) as { sha: string };

  const commitResponse = await githubFetch(
    config,
    `/repos/${config.owner}/${config.repo}/git/commits`,
    {
      method: 'POST',
      body: JSON.stringify({
        message: 'Store Glitch report attachments',
        tree: tree.sha,
        parents: [parentSha],
      }),
    },
  );
  if (!commitResponse.ok) throw new UploadError();
  const commit = (await commitResponse.json()) as { sha: string };

  const update = await githubFetch(
    config,
    `/repos/${config.owner}/${config.repo}/git/refs/heads/${ATTACHMENTS_BRANCH}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ sha: commit.sha }),
    },
  );
  if (update.status === 409 || update.status === 422) {
    return false;
  }
  if (!update.ok) throw new UploadError();
  return true;
}

export function createGitHubClient(): GitHubClient {
  return {
    async uploadAttachments(files, folder) {
      if (files.length === 0) return [];

      const config = readConfig();
      try {
        const blobs: { path: string; sha: string; name: string }[] = [];
        for (const [index, file] of files.entries()) {
          const name = sanitizeFileName(file.name, index);
          const sha = await createBlob(config, file);
          blobs.push({
            path: `reports/${folder}/${name}`,
            sha,
            name: file.name,
          });
        }

        for (let attempt = 0; attempt < 3; attempt += 1) {
          const parentSha = await ensureAttachmentsBranch(config);
          const committed = await commitFiles(config, parentSha, blobs);
          if (!committed) continue;

          return blobs.map((blob) => ({
            name: blob.name,
            url: `https://github.com/${config.owner}/${config.repo}/blob/${ATTACHMENTS_BRANCH}/${blob.path
              .split('/')
              .map(encodeURIComponent)
              .join('/')}`,
          }));
        }

        throw new UploadError();
      } catch (error) {
        if (error instanceof UploadError) throw error;
        throw new UploadError();
      }
    },

    async createIssue({ title, body, label }) {
      const config = readConfig();
      const response = await githubFetch(
        config,
        `/repos/${config.owner}/${config.repo}/issues`,
        {
          method: 'POST',
          body: JSON.stringify({
            title,
            body,
            labels: [label],
          }),
        },
      );
      if (!response.ok) throw new GitHubError();
      const issue = (await response.json()) as { html_url?: string };
      if (!issue.html_url) throw new GitHubError();
      return { url: issue.html_url };
    },
  };
}
