import { describe, expect, it } from 'vitest';
import {
  extractTraceContext,
  injectTraceContext,
} from '@/shared/infrastructure/telemetry/tracePropagation.js';

describe('tracePropagation', () => {
  it('returns empty carrier when no active span and safely extracts traceparent', () => {
    const carrier = injectTraceContext();
    expect(typeof carrier).toBe('object');

    const extracted = extractTraceContext({
      traceparent: '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01',
    });
    expect(extracted).toBeDefined();
  });
});
