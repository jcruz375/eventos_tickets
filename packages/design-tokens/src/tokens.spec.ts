import { describe, expect, it } from 'vitest';
import { tokens } from './tokens.js';

describe('@eventos/design-tokens', () => {
  it('exports non-empty color, spacing, radii, and typography tokens', () => {
    expect(tokens.colors.brandPrimary).toMatch(/^#[0-9a-f]{6}$/i);
    expect(tokens.spacing[4]).toBe('16px');
    expect(tokens.radii.md).toBe('8px');
    expect(tokens.typography.fontSizeSm).toBe('14px');
  });
});
