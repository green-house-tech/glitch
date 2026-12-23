export const CLIENT_SUBMIT_DELAY_MS = 2800;

export interface SubmitBugReportOptions {
  fail: boolean;
  delayMs?: number;
}

export async function submitBugReport({
  fail,
  delayMs = CLIENT_SUBMIT_DELAY_MS,
}: SubmitBugReportOptions) {
  await new Promise((resolve) => {
    setTimeout(resolve, delayMs);
  });

  if (fail) {
    throw new Error('submit-failed');
  }
}
