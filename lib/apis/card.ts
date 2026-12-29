import { sendDelete, sendGet, sendPutFormData } from '@/utils/authorizeAxios';
import { API_ROOT } from '@/utils/constants';
import type {
  Card,
  CardListParams,
  CardListResponse,
  DueCardsParams,
  DueCardsResponse,
  EntityId,
  UpdateCardRequest,
} from '@/config/interface';

export const CardService = {
  getList: async (
    boardId: EntityId,
    params?: CardListParams
  ): Promise<CardListResponse> => {
    return await sendGet(`${API_ROOT}/v1/boards/${boardId}/cards`, params);
  },

  /** Card sắp đến hạn / quá hạn (chưa ở cột cuối) cho trang chủ dự án. */
  getDue: async (
    boardId: EntityId,
    params?: DueCardsParams
  ): Promise<DueCardsResponse> => {
    return await sendGet(`${API_ROOT}/v1/boards/${boardId}/cards/due`, params);
  },

  /** Không toast khi lỗi: màn gọi tự hiện trang 404 / nút thử lại. */
  getDetail: async (cardId: EntityId): Promise<Card> => {
    return await sendGet(
      `${API_ROOT}/v1/cards/${cardId}`,
      {},
      { silentError: true }
    );
  },

  /** Tra ticket theo mã (vd "TBL-53"). Không toast khi lỗi, như `getDetail`. */
  getByCode: async (cardCode: string): Promise<Card> => {
    return await sendGet(
      `${API_ROOT}/v1/cards/by-code/${encodeURIComponent(cardCode)}`,
      {},
      { silentError: true }
    );
  },

  update: async (cardId: EntityId, data: UpdateCardRequest): Promise<Card> => {
    // Multipart để hỗ trợ thêm/gỡ file đính kèm khi sửa ticket
    const { attachments, removeAttachmentIds, ...fields } = data;
    const formData = new FormData();
    Object.entries(fields).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        formData.append(key, String(value));
      }
    });
    (attachments ?? []).forEach(file => {
      formData.append('attachments', file, file.name);
    });
    (removeAttachmentIds ?? []).forEach(id => {
      formData.append('removeAttachmentIds', String(id));
    });
    return await sendPutFormData(`${API_ROOT}/v1/cards/${cardId}`, formData);
  },

  delete: async (cardId: EntityId): Promise<{ id: EntityId }> => {
    return await sendDelete(`${API_ROOT}/v1/cards/${cardId}`);
  },
};
