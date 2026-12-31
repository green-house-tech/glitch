import { createDiscordClient } from '@/features/bug-report/server/discord';
import { createGitHubClient } from '@/features/bug-report/server/github';
import { handleReportSubmit } from '@/features/bug-report/server/handle-submit';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  return handleReportSubmit(request, {
    github: createGitHubClient(),
    discord: createDiscordClient(),
  });
}
