import type { Link, Parent, PhrasingContent, Root } from 'mdast';
import { findAndReplace } from 'mdast-util-find-and-replace';
import { issueFullPageHref } from '@/lib/issue-ref';
import type { EntityId } from '@/config/interface';

interface TicketLinkOptions {
  boardId: EntityId;
  /** Mã dự án ("TBL"): chỉ gắn link cho ticket của dự án này. */
  boardCode?: string;
}

/**
 * Remark plugin: mã ticket trong câu trả lời AI ("TBL-47") → link mở ticket.
 * Mã đã nằm trong link hoặc trong khối code thì giữ nguyên.
 */
export const remarkTicketLinks =
  ({ boardId, boardCode }: TicketLinkOptions) =>
  (tree: Root) => {
    if (!boardCode) return;
    const escaped = boardCode.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const link = (cardCode: string, child: PhrasingContent): Link => ({
      type: 'link',
      // Chỉ biết mã, không biết id; link dựng theo mã nên id không dùng tới.
      url: issueFullPageHref(boardId, { id: 0, cardCode }),
      children: [child as Link['children'][number]],
    });

    // Trước hết là mã AI viết dạng `TBL-47`: findAndReplace không duyệt inlineCode.
    const wholeCode = new RegExp(`^${escaped}-\\d+$`);
    const linkInlineCode = (parent: Parent) => {
      parent.children = parent.children.map(child => {
        if (child.type === 'inlineCode' && wholeCode.test(child.value))
          return link(child.value, child);
        if ('children' in child && child.type !== 'link') linkInlineCode(child);
        return child;
      });
    };
    linkInlineCode(tree);

    findAndReplace(
      tree,
      [
        new RegExp(`(?<![\\w-])${escaped}-\\d+(?![\\w-])`, 'g'),
        (code: string) => link(code, { type: 'text', value: code }),
      ],
      { ignore: ['link', 'linkReference'] }
    );
  };
