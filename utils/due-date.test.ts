import { describe, expect, it } from 'vitest';
import dayjs from 'dayjs';

import { isDoneStatus, isOverdue } from './due-date';

const YESTERDAY = dayjs().subtract(1, 'day').format('YYYY-MM-DD');
const TODAY = dayjs().format('YYYY-MM-DD');

describe('isDoneStatus', () => {
  it.each([
    'Resolved',
    'Closed',
    'Done',
    'Xong',
    'Đã xong',
    'Hoàn thành',
    'Đã đóng',
  ])('treats %s as done', title => expect(isDoneStatus(title)).toBe(true));

  it.each([
    'To Do',
    'In Progress',
    'Đang làm',
    'Chưa xong',
    'Unresolved',
    '',
    null,
    undefined,
  ])('treats %s as not done', title => expect(isDoneStatus(title)).toBe(false));
});

describe('isOverdue', () => {
  it('flags a past due date only while the issue is open', () => {
    expect(isOverdue(YESTERDAY, 'In Progress')).toBe(true);
    expect(isOverdue(YESTERDAY)).toBe(true);
    expect(isOverdue(YESTERDAY, 'Resolved')).toBe(false);
    expect(isOverdue(YESTERDAY, 'Closed')).toBe(false);
  });

  it('does not flag today or a missing due date', () => {
    expect(isOverdue(TODAY, 'To Do')).toBe(false);
    expect(isOverdue(null, 'To Do')).toBe(false);
  });
});
