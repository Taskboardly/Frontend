'use client';

import { useCallback, useEffect } from 'react';
import {
  notFound,
  useParams,
  useRouter,
  useSearchParams,
} from 'next/navigation';
import { useIssueInspector } from '@/components/issues/issue-inspector';
import { useCardDetail } from '@/hooks/use-card-detail';
import { useIssueRef } from '@/hooks/use-issue-ref';
import { isNotFoundError } from '@/lib/not-found-error';
import { toEntityIdOrUndefined } from '@/lib/entity-id';
import { issueHref, parseIssueRef } from '@/lib/issue-ref';
import { IssueDetail } from './issue-detail';

/**
 * Route chi tiết issue: đọc param (mã ticket, hoặc id với link cũ) rồi giao cho `IssueDetail`. Trang này được
 * layout Issues hiển thị trong inspector (cột phải / panel trượt); đóng = về danh sách.
 */
export default function IssueDetailPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const inspector = useIssueInspector();

  const issueParam = params.id as string;
  const {
    cardId,
    isLoading: isResolving,
    error: resolveError,
    refetch: refetchRef,
  } = useIssueRef(issueParam);
  const { card, error: cardError } = useCardDetail(cardId);
  const boardId =
    toEntityIdOrUndefined(params.projectId as string) ??
    toEntityIdOrUndefined(searchParams.get('boardId'));

  // Link cũ theo id (email, thông báo, bookmark) → đổi URL sang mã ticket.
  const isLegacyUrl = parseIssueRef(issueParam).id !== undefined;
  const query = searchParams.toString();
  useEffect(() => {
    if (!isLegacyUrl || !boardId || !card?.cardCode) return;
    router.replace(
      `${issueHref(boardId, card)}${query ? `?${query}` : ''}${window.location.hash}`,
      { scroll: false }
    );
  }, [isLegacyUrl, boardId, card, query, router]);

  const inspectorClose = inspector?.close;
  const handleClose = useCallback(() => {
    if (inspectorClose) inspectorClose();
    else if (boardId) router.push(`/project/${boardId}/issues`);
    else router.back();
  }, [inspectorClose, boardId, router]);

  // Mã / id không tồn tại → trang 404 toàn màn, giữ nguyên URL. Issue đang mở mà
  // bị xoá (vd. qua trợ lý AI) thì vẫn ở lại, `IssueDetail` báo ngay trong cột.
  if (!card && (isNotFoundError(resolveError) || isNotFoundError(cardError))) {
    notFound();
  }

  return (
    <IssueDetail
      boardId={boardId}
      cardId={cardId}
      isResolving={isResolving}
      onClose={handleClose}
      onRetryResolve={refetchRef}
    />
  );
}
