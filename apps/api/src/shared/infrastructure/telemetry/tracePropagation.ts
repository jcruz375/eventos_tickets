import { context, propagation, type Context } from '@opentelemetry/api';

export type TTraceCarrier = Record<string, string>;

export function injectTraceContext(activeContext: Context = context.active()): TTraceCarrier {
  const carrier: TTraceCarrier = {};
  propagation.inject(activeContext, carrier);
  return carrier;
}

export function extractTraceContext(carrier: Record<string, unknown> | null | undefined): Context {
  if (!carrier) {
    return context.active();
  }

  const stringCarrier: TTraceCarrier = {};
  for (const [key, value] of Object.entries(carrier)) {
    if (typeof value === 'string') {
      stringCarrier[key] = value;
    }
  }

  return propagation.extract(context.active(), stringCarrier);
}
