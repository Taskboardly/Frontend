import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { retryUnlessNotFound } from '@/lib/not-found-error';
import { CardService } from '@/lib/apis/card';
import type { Card, EntityId, UpdateCardRequest } from '@/config/interface';

export const useCardDetail = (cardId?: EntityId) => {
  const queryClient = useQueryClient();

  const {
    data: card,
    isLoading,
    error,
    refetch: refetchCard,
  } = useQuery<Card>({
    queryKey: ['card-detail', cardId],
    queryFn: () => CardService.getDetail(cardId!),
    enabled: !!cardId,
    retry: retryUnlessNotFound,
  });

  const { mutateAsync: updateCard, isPending: isUpdating } = useMutation({
    mutationFn: (data: UpdateCardRequest) => CardService.update(cardId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['card-detail', cardId] });
      queryClient.invalidateQueries({ queryKey: ['cards'] });
      // Mỗi lần sửa, BE ghi lịch sử thành comment SYSTEM → tải lại Activity.
      queryClient.invalidateQueries({ queryKey: ['comments', cardId] });
    },
  });

  return {
    card: card ?? null,
    isLoading,
    error,
    refetchCard,
    updateCard,
    isUpdating,
  };
};
