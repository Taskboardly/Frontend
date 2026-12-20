'use client';

import React from 'react';
import { useState, useEffect } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { replaceWithUpdatedSearchParams } from '@/lib/url';
import { useColumn } from '@/hooks/use-column';
import { useBoard } from '@/hooks/use-board';
import { useProjectRole } from '@/hooks/use-project-role';
import { toastHelpers } from '@/hooks/use-toast';
import { COLOR_KEY_TO_STATUS } from '@/constant/data';
import type { CreateIssueTypeFormData } from '@/validation/create-issue-type-form-schemas';
import { Button } from '@/components/ui/button';
import { StatusesTable } from '@/components/shared/tables/StatusesTable';
import { StatusCreateForm } from '@/components/shared/forms/StatusCreateForm';
import StatusesFilter from '@/components/shared/filters/StatusesFilter';
import { usePagination } from '@/hooks/use-pagination';
import type { Column, EntityId } from '@/config/interface';
import { toPositionPayload } from '@/utils/sorts';
import { SectionHeader } from './SectionHeader';

export const StatusesTab: React.FC<{ boardId: EntityId }> = ({ boardId }) => {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const pagination = usePagination();
  // Role theo đúng dự án trên URL (không phụ thuộc board đang active trong Redux).
  const { isManager } = useProjectRole(boardId);

  const [searchParamsState, setSearchParamsState] =
    useState<Record<string, any>>();

  // BE không nhận keyword (DTO whitelist) → giữ từ khoá ở FE, chỉ gửi phần còn lại.
  const { keyword: rawKeyword, ...apiSearchParams } = searchParamsState ?? {};
  const apiParams = {
    ...pagination.apiParams,
    ...apiSearchParams,
  };

  const {
    columns: columnList,
    isLoading,
    createNewColumn,
    deleteColumn,
    isCreatePending,
  } = useColumn(boardId, apiParams);

  const queryClient = useQueryClient();
  const { updateBoardDetail } = useBoard(boardId);
  const columnsQueryKey = ['columns', boardId, apiParams];
  const [isSavingOrder, setIsSavingOrder] = useState(false);

  // BE trả đủ cột → lọc theo từ khoá ở đây.
  const keyword = String(rawKeyword ?? '')
    .trim()
    .toLowerCase();
  const visibleColumns = keyword
    ? columnList.filter(column =>
        (column.title ?? '').toLowerCase().includes(keyword)
      )
    : columnList;

  // Đổi thứ tự cột = PUT /boards/:id (BE chỉ cho ADMIN/PM). Cập nhật bảng ngay,
  // lỗi thì trả lại thứ tự cũ. Khoá kéo tới khi lưu xong để hai lần kéo không
  // chồng nhau (rollback/refetch của lần trước đè lên lần sau).
  const handleReorder = async (ordered: Column[]) => {
    if (isSavingOrder) return;
    setIsSavingOrder(true);
    await queryClient.cancelQueries({ queryKey: ['columns', boardId] });
    const previous = queryClient.getQueryData<Column[]>(columnsQueryKey);
    queryClient.setQueryData(
      columnsQueryKey,
      ordered.map((column, position) => ({ ...column, position }))
    );
    try {
      await updateBoardDetail({
        id: boardId,
        columns: toPositionPayload(ordered),
      });
      toastHelpers.success({ title: t('settings.statuses.reorderSuccess') });
    } catch {
      queryClient.setQueryData(columnsQueryKey, previous);
    } finally {
      await queryClient.invalidateQueries({ queryKey: ['columns', boardId] });
      setIsSavingOrder(false);
    }
  };

  const isCreateModeFromUrl = searchParams.get('statusesMode') === 'create';
  const [isCreatingStatus, setIsCreatingStatus] = useState(isCreateModeFromUrl);

  useEffect(() => {
    setIsCreatingStatus(isCreateModeFromUrl);
  }, [isCreateModeFromUrl]);

  const handleSearch = (params: Record<string, any>) => {
    setSearchParamsState(params);
    pagination.setPage(1);
  };

  const handleCloseCreate = () => {
    replaceWithUpdatedSearchParams(router, pathname, searchParams, params => {
      params.set('tab', 'statuses');
      params.delete('statusesMode');
    });
    setIsCreatingStatus(false);
  };

  const handleSubmitColumn = async (data: CreateIssueTypeFormData) => {
    try {
      const statusColor = COLOR_KEY_TO_STATUS[data.selectedColorKey];
      await createNewColumn({
        title: data.name.trim(),
        statusColor,
        selectedColorKey: data.selectedColorKey,
      });
      toastHelpers.success({
        title: t('settings.issueTypes.createSuccess'),
      });
      handleCloseCreate();
    } catch {
      // Toast đã xử lý trong hook
    }
  };

  const handleDelete = async (id: EntityId) => {
    try {
      await deleteColumn(id);
      toastHelpers.success({
        title: t('common.success.delete'),
      });
    } catch {}
  };

  if (isCreatingStatus && isManager) {
    return (
      <StatusCreateForm
        onClose={handleCloseCreate}
        onSubmit={handleSubmitColumn}
        isPending={isCreatePending}
      />
    );
  }

  return (
    <div className="space-y-5">
      <SectionHeader
        title={t('settings.statuses.heading')}
        description={t('settings.statuses.hint')}
        action={
          isManager && (
            <Button
              variant="primary"
              onClick={() => {
                replaceWithUpdatedSearchParams(
                  router,
                  pathname,
                  searchParams,
                  params => {
                    params.set('tab', 'statuses');
                    params.set('statusesMode', 'create');
                  }
                );
                setIsCreatingStatus(true);
              }}
            >
              <Plus />
              {t('settings.statuses.actions.add')}
            </Button>
          )
        }
      />

      <StatusesFilter onSearch={handleSearch} />

      <StatusesTable
        boardId={boardId}
        data={visibleColumns}
        loading={isLoading}
        page={pagination.page}
        limit={pagination.limit}
        onPageChange={pagination.setPage}
        onPageSizeChange={pagination.setLimit}
        onDelete={handleDelete}
        canManage={isManager}
        // Đang lọc thì danh sách thiếu cột → không cho kéo để tránh lưu lệch.
        canReorder={isManager && !keyword && !isSavingOrder}
        onReorder={handleReorder}
      />
    </div>
  );
};
