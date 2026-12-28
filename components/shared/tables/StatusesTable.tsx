'use client';

import React, { createContext, useContext, useMemo } from 'react';
import { GripVertical, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type Modifier,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import { Column, EntityId } from '@/config/interface';
import {
  CustomTable,
  type CustomTableRowProps,
  type TableColumn,
} from '@/components/ui/custome-table';
import { cn } from '@/lib/utils';
import { ColorTag } from '@/components/ui/tag';
import staticMethodConfirm from '@/components/modal/static-method-confirm';
import { actionsColumn } from './settings-table-parts';

export interface StatusesTableProps {
  boardId: EntityId;
  data: Column[];
  loading?: boolean;
  totalCount?: number;
  page: number;
  limit: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (limit: number) => void;
  onDelete?: (id: EntityId) => void;
  /** Chỉ Manager (ADMIN/PM) mới thấy thao tác xoá. */
  canManage?: boolean;
  /**
   * Kéo hàng để đổi thứ tự cột trên board. Chỉ bật khi Manager và đang xem đủ
   * danh sách (không lọc); nhận danh sách theo thứ tự mới.
   */
  onReorder?: (ordered: Column[]) => void;
  canReorder?: boolean;
}

type SortableHandle = Pick<
  ReturnType<typeof useSortable>,
  'attributes' | 'listeners' | 'setActivatorNodeRef'
>;

/** Khoá trục ngang: hàng chỉ trượt lên xuống. */
const restrictToVerticalAxis: Modifier = ({ transform }) => ({
  ...transform,
  x: 0,
});

const SortableRowContext = createContext<SortableHandle | null>(null);

/** Hàng `<tr>` kéo được; tay nắm nằm ở ô đầu (DragHandle) qua context. */
function SortableStatusRow({
  record,
  index: _index,
  className,
  style,
  children,
  ...rest
}: CustomTableRowProps<Column>) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: record.id });

  const handle = useMemo(
    () => ({ attributes, listeners, setActivatorNodeRef }),
    [attributes, listeners, setActivatorNodeRef]
  );

  return (
    <SortableRowContext.Provider value={handle}>
      <tr
        ref={setNodeRef}
        {...rest}
        className={cn(
          className,
          isDragging && 'relative z-10 bg-card shadow-lift'
        )}
        style={{
          ...style,
          transform: CSS.Translate.toString(transform),
          transition,
        }}
      >
        {children}
      </tr>
    </SortableRowContext.Provider>
  );
}

function DragHandle({ label }: { label: string }) {
  const handle = useContext(SortableRowContext);
  if (!handle) return null;
  return (
    <button
      type="button"
      ref={handle.setActivatorNodeRef}
      {...handle.attributes}
      {...handle.listeners}
      aria-label={label}
      className="inline-flex size-7 cursor-grab touch-none items-center justify-center rounded-[8px] text-muted transition-colors hover:bg-hover hover:text-ink active:cursor-grabbing"
    >
      <GripVertical className="size-4" />
    </button>
  );
}

export const StatusesTable: React.FC<StatusesTableProps> = ({
  data,
  loading,
  totalCount,
  page,
  limit,
  onPageChange,
  onPageSizeChange,
  onDelete,
  canManage = false,
  onReorder,
  canReorder = false,
}) => {
  const { t } = useTranslation();
  const sortable = canReorder && Boolean(onReorder);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = data.findIndex(item => item.id === active.id);
    const to = data.findIndex(item => item.id === over.id);
    if (from < 0 || to < 0) return;
    onReorder?.(arrayMove(data, from, to));
  };

  const handleDelete = (record: Column) => {
    staticMethodConfirm.open({
      title: t('settings.statuses.deleteModal.title'),
      content: t('settings.statuses.deleteModal.content', {
        name: record?.title ?? '—',
      }),
      okText: t('settings.statuses.deleteModal.okText'),
      cancelText: t('common.cancel'),
      type: 'delete',
      onOk: () => {
        if (record?.id) onDelete?.(record.id);
      },
    });
  };

  const columns = useMemo<TableColumn<Column>[]>(() => {
    const handleColumn: TableColumn<Column>[] = sortable
      ? [
          {
            key: 'drag',
            title: '',
            width: 52,
            render: () => (
              <DragHandle label={t('settings.statuses.table.dragHandle')} />
            ),
          },
        ]
      : [];
    const base: TableColumn<Column>[] = [
      ...handleColumn,
      {
        key: 'title',
        title: t('settings.statuses.table.type'),
        dataIndex: 'title',
        minWidth: 240,
        render: (_value, record) => (
          <ColorTag color={record?.statusColor}>
            {record?.title ?? '—'}
          </ColorTag>
        ),
      },
      {
        key: 'issues',
        title: t('settings.statuses.table.issues'),
        align: 'right',
        minWidth: 100,
        render: (_value, record) => (
          <span className="text-ink-2 tabular-nums">
            {record?._count?.cards ?? '—'}
          </span>
        ),
      },
    ];
    if (!canManage) return base;
    return [
      ...base,
      actionsColumn<Column>(t, record => [
        {
          key: 'delete',
          label: t('settings.statuses.table.delete'),
          icon: <Trash2 />,
          tone: 'danger',
          disabledReason: record.isDefault
            ? t('settings.statuses.table.defaultLocked')
            : undefined,
          onClick: () => handleDelete(record),
        },
      ]),
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t, canManage, onDelete, sortable]);

  const table = (
    <CustomTable
      rowKey="id"
      columns={columns}
      dataSource={data}
      loading={loading}
      emptyText={t('settings.statuses.table.empty')}
      rowComponent={sortable ? SortableStatusRow : undefined}
      pagination={{
        current: page,
        total: totalCount || 0,
        pageSize: limit,
        onChange: onPageChange,
        onShowSizeChange: onPageSizeChange,
      }}
    />
  );

  if (!sortable) return table;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[restrictToVerticalAxis]}
      onDragEnd={handleDragEnd}
    >
      <SortableContext
        items={data.map(item => item.id)}
        strategy={verticalListSortingStrategy}
      >
        {table}
      </SortableContext>
    </DndContext>
  );
};
