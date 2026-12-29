import { describe, expect, it } from 'vitest';
import {
  issueHref,
  issueRefFromPath,
  matchesIssueRef,
  parseIssueRef,
} from './issue-ref';

describe('issueHref', () => {
  it('uses the ticket code and falls back to the id', () => {
    expect(issueHref(3, { id: 191, cardCode: 'TBL-53' })).toBe(
      '/project/3/issues/TBL-53'
    );
    expect(issueHref(3, { id: 191 })).toBe('/project/3/issues/191');
  });
});

describe('parseIssueRef', () => {
  it('tells old numeric ids from codes', () => {
    expect(parseIssueRef('191')).toEqual({ id: 191 });
    expect(parseIssueRef('tbl-53')).toEqual({ code: 'TBL-53' });
    expect(parseIssueRef('2026-1')).toEqual({ code: '2026-1' });
    expect(parseIssueRef('%')).toEqual({ code: '%' });
    expect(parseIssueRef(undefined)).toEqual({});
  });
});

describe('issueRefFromPath', () => {
  it('only matches the issue detail route', () => {
    expect(issueRefFromPath('/project/3/issues/TBL-53')).toBe('TBL-53');
    expect(issueRefFromPath('/project/3/issues/191/')).toBe('191');
    expect(issueRefFromPath('/project/3/issues')).toBeUndefined();
    expect(issueRefFromPath('/project/3/board')).toBeUndefined();
  });
});

describe('matchesIssueRef', () => {
  const issue = { id: 191, cardCode: 'TBL-53' };
  it('matches by id or by code', () => {
    expect(matchesIssueRef('191', issue)).toBe(true);
    expect(matchesIssueRef('tbl-53', issue)).toBe(true);
    expect(matchesIssueRef('53', issue)).toBe(false);
    expect(matchesIssueRef('TBL-5', issue)).toBe(false);
    expect(matchesIssueRef(undefined, issue)).toBe(false);
  });
});
