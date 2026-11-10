import { describe, expect, it } from 'vitest';
import { FAVICON_SIZE, layoutBadge } from './favicon-badge';

describe('layoutBadge', () => {
  it('draws a single digit as a circle in the top-right corner', () => {
    const layout = layoutBadge('3', 17);

    expect(layout.width).toBe(layout.height);
    expect(layout.x + layout.width).toBe(FAVICON_SIZE);
    expect(layout.y).toBe(0);
    expect(layout.fontSize).toBe(30);
  });

  it('widens into a pill for two digits, still flush right', () => {
    const layout = layoutBadge('42', 34);

    expect(layout.width).toBeGreaterThan(layout.height);
    expect(layout.width).toBeLessThanOrEqual(FAVICON_SIZE);
    expect(layout.x + layout.width).toBe(FAVICON_SIZE);
    expect(layout.fontSize).toBe(30);
  });

  it('caps the pill at the icon width and shrinks the text to fit', () => {
    const layout = layoutBadge('99+', 70);

    expect(layout.width).toBe(FAVICON_SIZE);
    expect(layout.x).toBe(0);
    expect(layout.fontSize).toBeLessThan(30);
  });
});
