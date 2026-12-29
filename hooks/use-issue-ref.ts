import { useQuery, useQueryClient } from '@tanstack/react-query';
import { retryUnlessNotFound } from '@/lib/not-found-error';
import { CardService } from '@/lib/apis/card';
import { parseIssueRef } from '@/lib/issue-ref';

/**
 * Đổi id / mã ticket trên URL thành id (các API còn lại đều dùng id).
 * Tra theo mã trả về cả card nên nạp luôn cache chi tiết, trang hiện ngay không chờ thêm.
 */
export const useIssueRef = (ref?: string | null) => {
  const queryClient = useQueryClient();
  const { id, code } = parseIssueRef(ref);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['card-id-by-code', code],
    queryFn: async () => {
      const card = await CardService.getByCode(code!);
      queryClient.setQueryData(['card-detail', card.id], card);
      return card.id;
    },
    enabled: !!code,
    retry: retryUnlessNotFound,
    // Mã ticket không bao giờ đổi sang ticket khác.
    staleTime: Infinity,
  });

  return { cardId: id ?? data, isLoading, error, refetch };
};
