import type { EntityId } from '@/config/interface';

/* ─── Mirror của BE `ai-stream-event.ts` ─── */

export interface AiCardSummary {
  id: EntityId;
  cardCode: string;
  title: string;
  priority: number | null;
  column: { id: EntityId; title: string; statusColor: string };
  assignee: { id: EntityId; displayName: string; avatar: string | null } | null;
  issueType: { id: EntityId; name: string } | null;
  version: { id: EntityId; name: string } | null;
  startDate: string | null;
  dueDate: string | null;
  isOverdue: boolean;
  isDone: boolean;
}

export type AiProposalType =
  | 'create_card'
  | 'update_card'
  | 'delete_card'
  /** Hàng loạt: chi tiết ở `items`, mỗi dòng áp dụng như một đề xuất lẻ. */
  | 'create_cards'
  | 'update_cards';

export interface AiProposalItem {
  key: string;
  type: 'create_card' | 'update_card';
  payload: Record<string, unknown>;
  card?: AiCardSummary;
  fields: AiProposalField[];
}

export interface AiProposalItemResult {
  key: string;
  status: 'applied' | 'failed' | 'skipped';
  cardId?: EntityId;
  cardCode?: string;
  error?: string;
}

export interface AiProposalField {
  key: string;
  label: string;
  before?: string | null;
  after?: string | null;
}

export interface AiProposal {
  id: string;
  type: AiProposalType;
  payload: Record<string, unknown>;
  card?: AiCardSummary;
  fields: AiProposalField[];
  items?: AiProposalItem[];
  reason?: string;
}

export interface AiUsage {
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  iterations: number;
}

export type AiUiLanguage = 'vi' | 'en';

/** Hành động phía client do AI yêu cầu (không lưu vào lịch sử). */
export type AiUiAction = { action: 'set_language'; language: AiUiLanguage };

export type AiStreamEvent =
  | { type: 'conversation'; id: EntityId; title: string; isNew: boolean }
  | ({ type: 'ui_action' } & AiUiAction)
  | { type: 'token'; text: string }
  | { type: 'tool_start'; id: string; name: string; label: string }
  | {
      type: 'tool_result';
      id: string;
      name: string;
      ok: boolean;
      summary: string;
    }
  | { type: 'cards'; items: AiCardSummary[]; total: number }
  | { type: 'proposal'; proposal: AiProposal }
  | { type: 'done'; usage: AiUsage }
  | { type: 'error'; code: string; message: string };

/* ─── Request / REST ─── */

export interface AiChatContext {
  page?: string;
  cardId?: EntityId;
}

export interface AiAppliedAction {
  proposalId: string;
  type: AiProposalType;
  result: 'applied' | 'cancelled' | 'failed';
  cardId?: EntityId;
  cardCode?: string;
  error?: string;
  /** Đề xuất hàng loạt. */
  cardCodes?: string[];
  failedCount?: number;
  skippedCount?: number;
}

/** File thả vào ô chat: chỉ giữ tên và phần chữ BE đã đọc. */
export interface AiChatFile {
  name: string;
  text: string;
}

export interface AiReadFileResponse {
  text: string;
  characters: number;
  /** File dài quá giới hạn, phần sau bị bỏ. */
  truncated: boolean;
}

export interface AiChatRequest {
  boardId: EntityId;
  /** Bỏ trống → BE tạo hội thoại mới và trả event `conversation`. */
  conversationId?: EntityId;
  content: string;
  files?: AiChatFile[];
  /** Gửi lại lượt cuối sau lỗi (BE bỏ lượt trước rồi chèn lại). */
  retry?: boolean;
  context?: AiChatContext;
  appliedActions?: AiAppliedAction[];
}

export interface AiConversationSummary {
  id: EntityId;
  boardId: EntityId;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface AiStoredMessage {
  id: EntityId;
  role: 'USER' | 'ASSISTANT';
  content: string;
  blocks: AiMessageBlock[] | null;
  createdAt: string;
}

export interface AiConversationDetail extends AiConversationSummary {
  messages: AiStoredMessage[];
}

export interface AiConversationListResponse {
  items: AiConversationSummary[];
  total: number;
}

export interface AiProposalPatch {
  status: 'pending' | 'applied' | 'cancelled' | 'failed';
  resultCardId?: EntityId;
  resultCardCode?: string;
  error?: string;
  itemResults?: AiProposalItemResult[];
}

/* ─── UI model (cũng là shape lưu trong `ai_messages.blocks`) ─── */

export type AiProposalStatus =
  | 'pending'
  | 'applying'
  | 'applied'
  | 'cancelled'
  | 'failed';

export interface AiProposalState {
  proposal: AiProposal;
  status: AiProposalStatus;
  resultCardId?: EntityId;
  resultCardCode?: string;
  error?: string;
  itemResults?: AiProposalItemResult[];
}

export type AiMessageBlock =
  | ({ kind: 'file' } & AiChatFile)
  | { kind: 'text'; text: string }
  | {
      kind: 'tool';
      id: string;
      name: string;
      label: string;
      status: 'running' | 'ok' | 'error';
      summary?: string;
    }
  | { kind: 'cards'; items: AiCardSummary[]; total: number }
  | { kind: 'proposal'; state: AiProposalState }
  | { kind: 'error'; code: string; message: string };

export interface AiChatMessage {
  id: string;
  /** Id trong DB (có khi message đã được lưu/tải lại). */
  dbId?: EntityId;
  role: 'user' | 'assistant';
  /** Text thuần (user) hoặc text gộp từ các block (assistant). */
  content: string;
  blocks: AiMessageBlock[];
  createdAt: number;
  streaming?: boolean;
}

/* ─── Gợi ý khi tạo card (POST /ai/suggest-card, /ai/similar-cards) ─── */

export type AiSuggestField =
  | 'description'
  | 'issueType'
  | 'priority'
  | 'assignee'
  | 'estimatedHours';

export interface AiSimilarCard {
  cardId: EntityId;
  cardCode: string;
  title: string;
  status: string;
  isDone: boolean;
  score: number;
}

export interface AiSimilarCardsResponse {
  method: 'semantic' | 'lexical';
  items: AiSimilarCard[];
}

export interface AiCardSuggestion {
  description?: string | null;
  issueTypeId?: EntityId | null;
  priority?: number | null;
  assigneeUserId?: EntityId | null;
  estimatedHours?: string | null;
  reasoning: string;
}

export interface AiSuggestCardRequest {
  boardId: EntityId;
  title: string;
  description?: string;
  excludeCardId?: EntityId;
  fields?: AiSuggestField[];
}

export interface AiSuggestCardResponse {
  suggestion: AiCardSuggestion;
  duplicates: AiSimilarCard[];
  method: 'semantic' | 'lexical';
  model: string;
}
