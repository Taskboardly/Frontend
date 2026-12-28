import dayjs from 'dayjs';

/**
 * Cùng mẫu với DONE_LIKE_PATTERN ở BE (board-context.service.ts); sửa thì sửa cả hai.
 * "Xong" đứng một mình là đã xong, nhưng "Chưa xong", "Sắp xong", "Gần xong" thì không.
 */
const DONE_LIKE_PATTERN =
  /\b(done|closed?|complete[d]?|finish(ed)?|resolved|released|shipped)\b|hoàn thành|hoàn tất|(?<!(?:chưa|sắp|gần)\s)\bxong\b|đóng/iu;

/** Trạng thái (tên cột) được coi là đã xong, vd. Resolved, Closed. */
export const isDoneStatus = (statusTitle?: string | null): boolean =>
  !!statusTitle && DONE_LIKE_PATTERN.test(statusTitle);

/**
 * Due date được coi là quá hạn khi đã qua hết ngày đó so với thời điểm hiện tại
 * (dayjs() = now) và công việc chưa ở trạng thái đã xong. Dùng chung cho mọi màn
 * để giao diện đồng bộ.
 */
export const isOverdue = (
  value?: string | number | null,
  statusTitle?: string | null
): boolean =>
  !!value &&
  !isDoneStatus(statusTitle) &&
  dayjs(value).endOf('day').isBefore(dayjs());

/** Bôi đỏ due date quá hạn ở dạng text (bảng, header chi tiết, preview...). */
export const OVERDUE_TEXT_CLASS = 'font-semibold text-danger';

/** Bôi đỏ due date quá hạn ở dạng badge (card trên board). */
export const OVERDUE_BADGE_CLASS = 'bg-danger-soft text-danger';

/** Bôi đỏ ô nhập due date quá hạn (antd DatePicker). */
export const OVERDUE_INPUT_CLASS =
  '[&.ant-picker]:border-danger! [&_.ant-picker-input>input]:text-danger! [&_.ant-picker-input>input]:font-semibold!';
