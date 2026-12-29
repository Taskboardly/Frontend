import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ReactMarkdown from 'react-markdown';
import { MARKDOWN_REMARK_PLUGINS } from '@/constant/markdown';
import { remarkTicketLinks } from './ai-ticket-links';

const render = (text: string) =>
  renderToStaticMarkup(
    <ReactMarkdown
      remarkPlugins={[
        ...MARKDOWN_REMARK_PLUGINS,
        [remarkTicketLinks, { boardId: 3, boardCode: 'TBL' }],
      ]}
    >
      {text}
    </ReactMarkdown>
  );

const link = (code: string, inner = code) =>
  `<a href="/project/3/issues/${code}?view=full">${inner}</a>`;

describe('remarkTicketLinks', () => {
  it('gắn link cho mã trong ngoặc vuông, in đậm và chữ thường', () => {
    expect(render('**[TBL-47]** [QA] Kiểm thử tải')).toContain(
      `[${link('TBL-47')}]`
    );
    expect(render('Xem **TBL-22**, TBL-5.')).toBe(
      `<p>Xem <strong>${link('TBL-22')}</strong>, ${link('TBL-5')}.</p>`
    );
  });

  it('gắn link cho mã viết dạng code', () => {
    expect(render('- `TBL-12`')).toContain(
      link('TBL-12', '<code>TBL-12</code>')
    );
  });

  it('bỏ qua mã dự án khác, mã dính chữ và mã đã có link', () => {
    expect(render('ABC-1, XTBL-2, TBL-3a, TBL-')).not.toContain('<a');
    expect(render('[TBL-4](https://example.com)')).toBe(
      '<p><a href="https://example.com">TBL-4</a></p>'
    );
    expect(render('```\nTBL-9\n```')).not.toContain('<a');
  });

  it('chưa biết mã dự án thì không gắn link', () => {
    const html = renderToStaticMarkup(
      <ReactMarkdown remarkPlugins={[[remarkTicketLinks, { boardId: 3 }]]}>
        TBL-1
      </ReactMarkdown>
    );
    expect(html).toBe('<p>TBL-1</p>');
  });
});
