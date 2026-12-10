import client from 'prom-client';

export const metricsRegistry = new client.Registry();

client.collectDefaultMetrics({ register: metricsRegistry });

export const httpRequestDurationSeconds = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'route', 'status_code'] as const,
  buckets: [0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 15],
  registers: [metricsRegistry],
});

export const paymentsTotal = new client.Counter({
  name: 'payments_total',
  help: 'Total number of payment attempts by status',
  labelNames: ['status'] as const,
  registers: [metricsRegistry],
});

export const virtualQueueDepth = new client.Gauge({
  name: 'virtual_queue_depth',
  help: 'Current number of users waiting in virtual queue',
  labelNames: ['event_id'] as const,
  registers: [metricsRegistry],
});

export const virtualQueueAdmissionsTotal = new client.Counter({
  name: 'virtual_queue_admissions_total',
  help: 'Total number of users admitted from virtual queue',
  labelNames: ['event_id'] as const,
  registers: [metricsRegistry],
});

export const outboxPendingCount = new client.Gauge({
  name: 'outbox_pending_count',
  help: 'Number of pending events in outbox_events',
  registers: [metricsRegistry],
});

export const outboxOldestPendingAgeSeconds = new client.Gauge({
  name: 'outbox_oldest_pending_age_seconds',
  help: 'Age in seconds of the oldest pending outbox event',
  registers: [metricsRegistry],
});

export const checkinConflictsTotal = new client.Counter({
  name: 'checkin_conflicts_total',
  help: 'Total number of offline check-in conflicts detected',
  labelNames: ['event_id'] as const,
  registers: [metricsRegistry],
});

export const rabbitmqDlqMessages = new client.Gauge({
  name: 'rabbitmq_dlq_messages',
  help: 'Number of messages currently in q.dead_letter',
  registers: [metricsRegistry],
});
