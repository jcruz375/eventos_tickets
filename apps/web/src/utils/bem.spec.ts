import { describe, expect, it } from 'vitest';
import { createBem } from './bem';

describe('createBem', () => {
  const styles: Record<string, string> = {
    'base-button': 'scoped-btn',
    'base-button--primary': 'scoped-btn--primary',
    'base-button__label': 'scoped-btn__label',
    'base-button__label--muted': 'scoped-btn__label--muted',
  };

  it('builds block and element classes with active modifiers', () => {
    const bem = createBem(styles, 'base-button');
    expect(bem.block({ primary: true, disabled: false })).toBe(
      'scoped-btn scoped-btn--primary',
    );
    expect(bem.element('label', { muted: true })).toBe(
      'scoped-btn__label scoped-btn__label--muted',
    );
  });
});
