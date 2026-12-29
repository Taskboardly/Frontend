'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { AlertCircle, CalendarDays, ChevronDown, Clock } from 'lucide-react';
import dayjs from 'dayjs';

import { Group } from '@/components/ui/surface';
import { Segmented } from '@/components/ui/segmented';
import { ColorDot, ColorTag, Tag } from '@/components/ui/tag';
import { UserAvatar } from '@/components/ui/user-avatar';
import { CardService } from '@/lib/apis/card';
import { cn } from '@/lib/utils';
import type {
  Card,
  DueCard,
  DueCardsResponse,
  DueCardsScope,
  EntityId,
  User,
  UserBoardMember,
} from '@/config/interface';
import { issueHref } from '@/lib/issue-ref';

type Assignee = Pick<User, 'displayName' | 'avatar'> | UserBoardMember;

/** Cửa sổ "sắp tới" tính từ hôm nay; card quá hạn thì BE lấy hết. */
const DUE_DAYS = 7;
const COLLAPSED_LIMIT = 6;
/** Mức tối đa BE cho phép; còn dư thì hiện link sang trang Công việc. */
const EXPANDED_LIMIT = 50;

type GroupKey = 'overdue' | 'today' | 'upcoming';

const GROUPS: {
  key: GroupKey;
  match: (card: DueCard) => boolean;
  icon: React.ReactNode;
  iconClass: string;
}[] = [
  {
    key: 'overdue',
    match: card => card.daysLeft < 0,
    icon: <AlertCircle />,
    iconClass: 'text-danger',
  },
  {
    key: 'today',
    match: card => card.daysLeft === 0,
    icon: <Clock />,
    iconClass: 'text-warn',
  },
  {
    key: 'upcoming',
    match: card => card.daysLeft > 0,
    icon: <CalendarDays />,
    iconClass: 'text-muted',
  },
];

function DueBadge({ card }: { card: DueCard }) {
  const { t } = useTranslation();
  const { daysLeft } = card;
  const label =
    daysLeft < 0
      ? t('projectHome.dueSoon.overdueBy', { count: -daysLeft })
      : daysLeft === 0
        ? t('projectHome.dueSoon.dueToday')
        : daysLeft === 1
          ? t('projectHome.dueSoon.dueTomorrow')
          : t('projectHome.dueSoon.dueIn', { count: daysLeft });
  const tone = daysLeft < 0 ? 'danger' : daysLeft === 0 ? 'warn' : 'neutral';

  return (
    <Tag
      tone={tone}
      className="min-w-[96px] shrink-0 justify-center tabular-nums"
      title={
        // dueDate là 00:00 UTC: lấy phần ngày của chuỗi để không lệch theo
        // múi giờ trình duyệt.
        card.dueDate
          ? dayjs(card.dueDate.slice(0, 10)).format('DD/MM/YYYY')
          : undefined
      }
    >
      {label}
    </Tag>
  );
}

function DueRow({
  card,
  href,
  assignee,
  first,
}: {
  card: DueCard;
  href: string;
  assignee?: Assignee | null;
  first: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        'flex min-h-12 items-center gap-3 px-[18px] py-2.5 text-ink transition-colors duration-200 ease-soft hover:bg-hover',
        !first && 'border-t border-line'
      )}
    >
      <ColorDot color={card.column?.statusColor} />
      <span className="hidden min-w-[58px] shrink-0 text-[12.5px] leading-none font-medium text-muted tabular-nums sm:inline">
        {card.cardCode ?? '—'}
      </span>
      <span className="min-w-0 flex-1 truncate text-sm leading-[1.4] font-medium">
        {card.title}
      </span>
      {card.column && (
        <ColorTag
          color={card.column.statusColor}
          className="hidden shrink-0 md:inline-flex"
        >
          {card.column.title}
        </ColorTag>
      )}
      {assignee && (
        <span title={assignee.displayName} className="flex shrink-0">
          <UserAvatar
            name={assignee.displayName}
            src={assignee.avatar}
            size={24}
          />
        </span>
      )}
      <DueBadge card={card} />
    </Link>
  );
}

function DueSoonSkeleton() {
  return (
    <div aria-hidden="true">
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className={cn(
            'flex min-h-12 items-center gap-3 px-[18px] py-2.5',
            i > 0 && 'border-t border-line'
          )}
        >
          <div className="skel h-3.5 w-14" />
          <div className="skel h-3.5 flex-1" />
          <div className="skel h-5 w-20 rounded-full" />
        </div>
      ))}
    </div>
  );
}

/**
 * "Sắp đến hạn" ở trang chủ dự án: việc chưa xong (không ở cột cuối) đã quá hạn,
 * đến hạn hôm nay hoặc trong DUE_DAYS ngày tới, chia ba nhóm. Số trên mỗi nhóm là
 * tổng của BE; nhóm có card mà chưa dòng nào được hiện thì vẫn giữ tiêu đề để
 * không giấu việc đến hạn hôm nay sau một loạt việc quá hạn.
 */
export function DueSoonGroup({
  boardId,
  base,
  getAssignee,
  className,
}: {
  boardId: EntityId;
  /** `/project/{id}` */
  base: string;
  getAssignee: (card: Card) => Assignee | undefined;
  className?: string;
}) {
  const { t } = useTranslation();
  const [scope, setScope] = useState<DueCardsScope>('all');
  const [expanded, setExpanded] = useState(false);
  const params = {
    days: DUE_DAYS,
    scope,
    limit: expanded ? EXPANDED_LIMIT : COLLAPSED_LIMIT,
  };

  // Key bắt đầu bằng 'cards' để các chỗ sửa/tạo/xoá card (invalidate ['cards'])
  // làm mới luôn danh sách này.
  const { data, isLoading, isPlaceholderData } = useQuery<DueCardsResponse>({
    queryKey: ['cards', boardId, 'due', params] as const,
    queryFn: () => CardService.getDue(boardId, params),
    // Giữ dữ liệu cũ khi mở rộng / thu gọn, nhưng không khi đổi scope: nếu không,
    // "Của tôi" sẽ tạm hiện card của người khác.
    placeholderData: (previous, previousQuery) =>
      (previousQuery?.queryKey[3] as typeof params | undefined)?.scope === scope
        ? previous
        : undefined,
  });

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const hiddenCount = Math.max(0, total - items.length);
  // Đã mở rộng hết mức mà vẫn còn card chưa hiện.
  const overflowCount = expanded && !isPlaceholderData ? hiddenCount : 0;

  const renderBody = () => {
    if (isLoading) return <DueSoonSkeleton />;
    // Refetch nền lỗi thì vẫn giữ danh sách đã có, chỉ báo lỗi khi chưa có gì.
    if (!data) {
      return (
        <p className="px-[18px] py-4 text-sm text-muted">
          {t('projectHome.dueSoon.loadFailed')}
        </p>
      );
    }
    if (total === 0) {
      return (
        <p className="px-[18px] py-4 text-sm text-muted">
          {scope === 'mine'
            ? t('projectHome.dueSoon.emptyMine', { count: DUE_DAYS })
            : t('projectHome.dueSoon.empty', { count: DUE_DAYS })}
        </p>
      );
    }

    return GROUPS.map(group => {
      const groupItems = items.filter(group.match);
      const count = data.counts[group.key];
      if (count === 0) return null;
      return (
        <section
          key={group.key}
          aria-label={t(`projectHome.dueSoon.groups.${group.key}`)}
          className="border-t border-line first:border-t-0"
        >
          <div className="flex items-center gap-1.5 bg-bg px-[18px] py-1.5 text-[12.5px] font-semibold text-muted">
            <span
              aria-hidden="true"
              className={cn('flex [&_svg]:size-3.5', group.iconClass)}
            >
              {group.icon}
            </span>
            {t(`projectHome.dueSoon.groups.${group.key}`)}
            <span className="tabular-nums">· {count}</span>
          </div>
          {groupItems.map((card, index) => (
            <DueRow
              key={card.id}
              card={card}
              href={issueHref(boardId, card)}
              assignee={getAssignee(card)}
              first={index === 0}
            />
          ))}
        </section>
      );
    });
  };

  return (
    <Group
      className={cn('animate-rise [animation-delay:60ms]', className)}
      title={
        <>
          {t('projectHome.dueSoon.title')}
          {total > 0 && (
            <span className="ml-1.5 font-medium tabular-nums">{total}</span>
          )}
        </>
      }
      action={
        <Segmented
          size="sm"
          onCanvas
          label={t('projectHome.dueSoon.scopeLabel')}
          value={scope}
          onChange={value => {
            setScope(value);
            setExpanded(false);
          }}
          options={[
            { value: 'all', label: t('projectHome.dueSoon.scopeAll') },
            { value: 'mine', label: t('projectHome.dueSoon.scopeMine') },
          ]}
          className="w-[168px] shrink-0"
        />
      }
    >
      {renderBody()}
      {overflowCount > 0 && (
        <p className="border-t border-line px-[18px] py-2.5 text-center text-[13px] text-muted">
          {t('projectHome.dueSoon.overflow', { count: overflowCount })}{' '}
          <Link
            href={`${base}/issues`}
            className="font-semibold text-accent transition-colors duration-200 ease-soft hover:text-accent-hover"
          >
            {t('projectHome.dueSoon.openIssues')}
          </Link>
        </p>
      )}
      {(hiddenCount > 0 || expanded) && (
        <button
          type="button"
          onClick={() => setExpanded(value => !value)}
          aria-expanded={expanded}
          className="flex w-full items-center justify-center gap-1 border-t border-line px-[18px] py-2.5 text-[13.5px] font-semibold text-accent transition-colors duration-200 ease-soft hover:bg-hover hover:text-accent-hover"
        >
          {expanded
            ? t('projectHome.dueSoon.showLess')
            : t('projectHome.dueSoon.showMore', { count: hiddenCount })}
          <ChevronDown
            aria-hidden="true"
            className={cn(
              'size-4 transition-transform duration-200',
              expanded && 'rotate-180'
            )}
          />
        </button>
      )}
    </Group>
  );
}
