export const MAX_FILES = 2;
export const MAX_VIDEOS = 1;
export const MAX_FILE_BYTES = 10 * 1024 * 1024;

const KIND_BY_EXTENSION = {
  png: 'image',
  jpg: 'image',
  jpeg: 'image',
  gif: 'image',
  mp4: 'video',
  mov: 'video',
  webm: 'video',
} as const;

export const ACCEPTED_EXTENSIONS = Object.keys(KIND_BY_EXTENSION)
  .map((extension) => `.${extension}`)
  .join(',');

export type FileKind = 'image' | 'video';

export type FileError = 'fileType' | 'fileSize';

export type AttachmentError = FileError | 'tooManyFiles' | 'tooManyVideos';

export function getFileKind(file: File): FileKind | null {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!Object.hasOwn(KIND_BY_EXTENSION, extension)) return null;

  const kind = KIND_BY_EXTENSION[extension as keyof typeof KIND_BY_EXTENSION];
  // Some systems report no MIME type for mov or webm files.
  if (file.type && !file.type.startsWith(`${kind}/`)) return null;

  return kind;
}

export function getFileError(file: File): FileError | null {
  if (!getFileKind(file)) return 'fileType';
  if (file.size > MAX_FILE_BYTES) return 'fileSize';
  return null;
}

export function getAttachmentError(files: File[]): AttachmentError | null {
  if (files.length > MAX_FILES) return 'tooManyFiles';

  const videos = files.filter((file) => getFileKind(file) === 'video');
  if (videos.length > MAX_VIDEOS) return 'tooManyVideos';

  return files.map(getFileError).find((error) => error !== null) ?? null;
}

export function getFileKey(file: File) {
  return `${file.name}-${file.size}-${file.lastModified}`;
}

export function mergeFiles(current: File[], added: File[]) {
  const files = new Map(
    [...current, ...added].map((file) => [getFileKey(file), file]),
  );
  return [...files.values()];
}
