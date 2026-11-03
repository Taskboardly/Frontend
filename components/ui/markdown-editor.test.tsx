import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ReactMarkdown from 'react-markdown';

import { MARKDOWN_REMARK_PLUGINS } from '@/constant/markdown';
import { applyFormat } from './markdown-editor';

const TABLE = '| Header | Header |\n| --- | --- |\n| Cell | Cell |\n';

/** Chèn bảng tại caret `|` trong `text` (giống bấm nút Table trên thanh công cụ). */
function insertTable(text: string) {
  const caret = text.indexOf('|');
  const value = text.slice(0, caret) + text.slice(caret + 1);
  return applyFormat(
    { value, selectionStart: caret, selectionEnd: caret },
    'table'
  );
}

function render(markdown: string) {
  return renderToStaticMarkup(
    <ReactMarkdown remarkPlugins={MARKDOWN_REMARK_PLUGINS}>
      {markdown}
    </ReactMarkdown>
  );
}

describe('applyFormat table', () => {
  it('renders a table inserted right after a list item', () => {
    const { value } = insertTable('- List item|');

    expect(value).toBe(`- List item\n\n${TABLE}`);
    const html = render(value);
    expect(html).toContain('<table>');
    expect(html).not.toContain('| Header');
  });

  it.each([
    ['at the start of the text', '|', TABLE],
    ['mid-line', 'Text|', `Text\n\n${TABLE}`],
    [
      'at the start of a line below content',
      '- List item\n|',
      `- List item\n\n${TABLE}`,
    ],
    ['after a blank line', '- List item\n\n|', `- List item\n\n${TABLE}`],
    ['after a whitespace-only line', 'Text\n  \n|', `Text\n  \n${TABLE}`],
  ])(
    'leaves exactly one blank line before the table %s',
    (_, text, expected) => {
      expect(insertTable(text).value).toBe(expected);
    }
  );

  it('keeps text after the caret out of the table', () => {
    const { value, selectionStart } = insertTable('- List item|Next');

    expect(value).toBe(`- List item\n\n${TABLE}\nNext`);
    expect(selectionStart).toBe(value.indexOf('Next'));
    const html = render(value);
    expect(html).toContain('<table>');
    expect(html).toContain('<p>Next</p>');
  });

  it('puts the caret right after the table when inserted at the end of a line', () => {
    const { value, selectionStart, selectionEnd } = insertTable('Text|\nMore');

    expect(value).toBe(`Text\n\n${TABLE}\nMore`);
    expect(selectionStart).toBe(`Text\n\n${TABLE}`.length);
    expect(selectionEnd).toBe(selectionStart);
  });
});
