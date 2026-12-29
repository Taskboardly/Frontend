import { describe, expect, it } from 'vitest';
import {
  CHAT_FILE_ACCEPT,
  CHAT_FILE_MAX_BYTES,
  checkChatFile,
  withKnownMime,
} from './ai-chat-files';

const file = (name: string, type = '', size = 3) => {
  const result = new File(['abc'], name, { type });
  Object.defineProperty(result, 'size', { value: size });
  return result;
};

describe('checkChatFile', () => {
  it('nhận PDF, Word và file chữ, không phân biệt hoa thường', () => {
    for (const name of ['viec.pdf', 'VIEC.PDF', 'a.docx', 'a.csv', 'a.md']) {
      expect(checkChatFile(file(name))).toBeNull();
    }
  });

  it('từ chối loại chưa đọc được và file quá 5 MB', () => {
    expect(checkChatFile(file('viec.xlsx'))).toBe('unsupported');
    expect(checkChatFile(file('khong-duoi'))).toBe('unsupported');
    expect(checkChatFile(file('a.pdf', '', CHAT_FILE_MAX_BYTES + 1))).toBe(
      'tooLarge'
    );
  });
});

describe('withKnownMime', () => {
  it('sửa mimetype sai của csv trên Windows', () => {
    const fixed = withKnownMime(file('a.csv', 'application/vnd.ms-excel'));
    expect(fixed.type).toBe('text/csv');
    expect(fixed.name).toBe('a.csv');
  });

  it('giữ nguyên file đã đúng mimetype', () => {
    const pdf = file('a.pdf', 'application/pdf');
    expect(withKnownMime(pdf)).toBe(pdf);
  });
});

it('ô chọn file chỉ gợi ý các đuôi hỗ trợ', () => {
  expect(CHAT_FILE_ACCEPT).toBe('.pdf,.docx,.txt,.csv,.md');
});
