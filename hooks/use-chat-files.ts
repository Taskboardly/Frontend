import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { EntityId } from '@/config/interface';
import { toastHelpers } from '@/hooks/use-toast';
import {
  CHAT_FILE_MAX_COUNT,
  type ChatAttachment,
  checkChatFile,
  withKnownMime,
} from '@/lib/ai-chat-files';
import { AiHttpError, AiService } from '@/lib/apis/ai';

/** File đang chờ gửi trong ô chat AI: BE đọc chữ ngay khi chọn. */
export const useChatFiles = (boardId?: EntityId) => {
  const { t } = useTranslation();
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const requestsRef = useRef(new Map<string, AbortController>());

  const clearFiles = useCallback(() => {
    requestsRef.current.forEach(controller => controller.abort());
    requestsRef.current.clear();
    setAttachments([]);
  }, []);

  // Đổi dự án hoặc đóng khung chat → bỏ file đang chờ.
  useEffect(() => clearFiles, [boardId, clearFiles]);

  const removeFile = useCallback((id: string) => {
    requestsRef.current.get(id)?.abort();
    requestsRef.current.delete(id);
    setAttachments(prev => prev.filter(item => item.id !== id));
  }, []);

  const readFile = useCallback(
    async (id: string, file: File) => {
      if (!boardId) return;
      const controller = new AbortController();
      requestsRef.current.set(id, controller);
      try {
        const { text, truncated } = await AiService.readFile(
          boardId,
          withKnownMime(file),
          controller.signal
        );
        setAttachments(prev =>
          prev.map(item =>
            item.id === id
              ? { ...item, status: 'ready', text, truncated }
              : item
          )
        );
      } catch (error) {
        if (controller.signal.aborted) return;
        setAttachments(prev => prev.filter(item => item.id !== id));
        const code =
          error instanceof AiHttpError
            ? error.status === 429
              ? 'RATE_LIMITED'
              : (error.errorCode ?? 'generic')
            : 'NETWORK';
        toastHelpers.error({
          description: t(`aiAssistant.error.${code}`, {
            defaultValue: t('aiAssistant.error.generic'),
          }),
        });
      } finally {
        requestsRef.current.delete(id);
      }
    },
    [boardId, t]
  );

  const addFiles = useCallback(
    (files: File[]) => {
      const accepted: { id: string; file: File }[] = [];
      for (const file of files) {
        const problem = checkChatFile(file);
        if (problem) {
          toastHelpers.error({
            description: t(`aiAssistant.file.${problem}`, { name: file.name }),
          });
        } else if (
          attachments.length + accepted.length >=
          CHAT_FILE_MAX_COUNT
        ) {
          toastHelpers.error({
            description: t('aiAssistant.file.tooMany', {
              count: CHAT_FILE_MAX_COUNT,
            }),
          });
          break;
        } else {
          accepted.push({ id: `${Date.now()}-${accepted.length}`, file });
        }
      }
      setAttachments(prev => [
        ...prev,
        ...accepted.map(({ id, file }) => ({
          id,
          name: file.name,
          status: 'reading' as const,
          text: '',
        })),
      ]);
      accepted.forEach(({ id, file }) => void readFile(id, file));
    },
    [attachments.length, readFile, t]
  );

  return { attachments, addFiles, removeFile, clearFiles };
};
