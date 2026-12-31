export class UploadError extends Error {
  constructor() {
    super('upload-failed');
    this.name = 'UploadError';
  }
}

export class GitHubError extends Error {
  constructor() {
    super('github-unavailable');
    this.name = 'GitHubError';
  }
}
