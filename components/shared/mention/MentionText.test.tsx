import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Element } from 'hast';
import ReactMarkdown from 'react-markdown';

import { MARKDOWN_REMARK_PLUGINS } from '@/constant/markdown';
import {
  MENTION_MARKDOWN_COMPONENTS,
  MentionMembersContext,
  MentionText,
} from './MentionText';

const node = (userCode?: string): Element => ({
  type: 'element',
  tagName: 'span',
  properties: userCode ? { dataMention: userCode } : {},
  children: [],
});

const render = (
  userCode: string | undefined,
  selfUserCode: string | null,
  members: [string, string][] = [['U-000001', 'Admin']]
) =>
  renderToStaticMarkup(
    <MentionMembersContext.Provider
      value={{ members: new Map(members), selfUserCode }}
    >
      <MentionText node={node(userCode)} className="mention">
        {userCode ? `@${userCode}` : 'plain'}
      </MentionText>
    </MentionMembersContext.Provider>
  );

describe('MentionText', () => {
  it('shows @displayName for a known member without exposing the code on screen', () => {
    const html = render('U-000001', null);
    expect(html).toContain('>@Admin<');
    expect(html).not.toContain('title=');
    expect(html).toContain('data-mention="U-000001"');
    expect(html).not.toContain('mention-self');
  });

  it('adds mention-self (red) when the mention is the current user', () => {
    const html = render('U-000001', 'U-000001');
    expect(html).toContain('class="mention mention-self"');
    expect(html).toContain('>@Admin<');
  });

  it('keeps @userCode when the member is unknown (left the board)', () => {
    const html = render('U-000009', 'U-000001');
    expect(html).toContain('>@U-000009<');
    expect(html).not.toContain('title=');
    expect(html).not.toContain('mention-self');
  });

  it('renders ordinary spans untouched', () => {
    expect(render(undefined, 'U-000001')).toBe(
      '<span class="mention">plain</span>'
    );
  });

  it('shows the name for a code glued to text, but leaves unknown glued codes as plain text', () => {
    const renderLoose = (userCode: string) =>
      renderToStaticMarkup(
        <MentionMembersContext.Provider
          value={{
            members: new Map([['U-000001', 'Admin']]),
            selfUserCode: null,
          }}
        >
          <MentionText
            node={{
              ...node(userCode),
              properties: { dataMention: userCode, dataMentionLoose: true },
            }}
            className="mention"
          >
            {`@${userCode}`}
          </MentionText>
        </MentionMembersContext.Provider>
      );
    expect(renderLoose('U-000001')).toContain('>@Admin<');
    expect(renderLoose('foo')).toBe('@foo');
  });

  it('renders names through the real markdown pipeline without touching emails', () => {
    const html = renderToStaticMarkup(
      <MentionMembersContext.Provider
        value={{
          members: new Map([['U-000001', 'Admin']]),
          selfUserCode: null,
        }}
      >
        <ReactMarkdown
          remarkPlugins={MARKDOWN_REMARK_PLUGINS}
          components={MENTION_MARKDOWN_COMPONENTS}
        >
          {'- List item@U-000001 và @U-000001, x@U-000009, mail a@b.com'}
        </ReactMarkdown>
      </MentionMembersContext.Provider>
    );
    expect(html).not.toContain('>@U-000001<');
    expect(html.match(/>@Admin</g)).toHaveLength(2);
    expect(html).toContain('x@U-000009');
    expect(html).not.toContain('data-mention="U-000009"');
    expect(html).toContain('href="mailto:a@b.com"');
  });
});

describe('MentionText with an editor label (@[Tên] before posting)', () => {
  const labelNode = (label: string): Element => ({
    type: 'element',
    tagName: 'span',
    properties: { dataMentionLabel: label },
    children: [],
  });
  const renderLabel = (label: string, selfUserCode: string | null) =>
    renderToStaticMarkup(
      <MentionMembersContext.Provider
        value={{ members: new Map([['U-000001', 'Admin']]), selfUserCode }}
      >
        <MentionText node={labelNode(label)} className="mention">
          {`@[${label}]`}
        </MentionText>
      </MentionMembersContext.Provider>
    );

  it('renders @Name without brackets and never shows a code', () => {
    const html = renderLabel('Admin', null);
    expect(html).toContain('>@Admin<');
    expect(html).not.toContain('U-000001');
    expect(html).not.toContain('mention-self');
  });

  it('highlights the label when it names the current user', () => {
    expect(renderLabel('Admin', 'U-000001')).toContain('mention-self');
    expect(renderLabel('Someone', 'U-000001')).not.toContain('mention-self');
  });
});
