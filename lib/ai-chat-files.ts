/** Giới hạn khớp với BE `ai-assistant/chat-files.ts`. */
export const CHAT_FILE_MAX_COUNT = 3;
export const CHAT_FILE_MAX_BYTES = 5 * 1024 * 1024;

const MIME_BY_EXTENSION: Record<string, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  txt: 'text/plain',
  csv: 'text/csv',
  md: 'text/markdown',
};

export const CHAT_FILE_ACCEPT = Object.keys(MIME_BY_EXTENSION)
  .map(extension => `.${extension}`)
  .join(',');

export interface ChatAttachment {
  id: string;
  name: string;
  status: 'reading' | 'ready';
  text: string;
  truncated?: boolean;
}

export type ChatFileProblem = 'unsupported' | 'tooLarge';

const mimeOf = (name: string): string | undefined =>
  MIME_BY_EXTENSION[name.split('.').pop()?.toLowerCase() ?? ''];

export const checkChatFile = (file: File): ChatFileProblem | null => {
  if (!mimeOf(file.name)) return 'unsupported';
  return file.size > CHAT_FILE_MAX_BYTES ? 'tooLarge' : null;
};

/**
 * Đặt lại mimetype theo đuôi file: Windows khai .csv là Excel, nhiều máy để
 * trống mimetype của .md, BE sẽ từ chối nhầm.
 */
export const withKnownMime = (file: File): File => {
  const type = mimeOf(file.name);
  return type && type !== file.type
    ? new File([file], file.name, { type })
    : file;
};
