export type TSseConnectionStatus = 'CONNECTING' | 'CONNECTED' | 'RECONNECTING';

export interface ISseSubscriptionOptions<TData> {
  query: string;
  variables?: Record<string, unknown>;
  onData: (data: TData) => void;
  onError?: (error: Error) => void;
  onStatusChange?: (status: TSseConnectionStatus) => void;
}

const RECONNECT_DELAY_MS = 2000;

export function subscribeGraphQLSse<TData>(
  endpoint: string,
  options: ISseSubscriptionOptions<TData>,
): () => void {
  const controller = new AbortController();
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  const scheduleReconnect = (): void => {
    if (controller.signal.aborted) {
      return;
    }
    options.onStatusChange?.('RECONNECTING');
    reconnectTimer = setTimeout(() => {
      void run();
    }, RECONNECT_DELAY_MS);
  };

  const run = async (): Promise<void> => {
    if (controller.signal.aborted) {
      return;
    }
    options.onStatusChange?.('CONNECTING');
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        },
        credentials: 'include',
        body: JSON.stringify({
          query: options.query,
          variables: options.variables ?? {},
        }),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        throw new Error(`SSE connection failed with status ${response.status}`);
      }

      options.onStatusChange?.('CONNECTED');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (!controller.signal.aborted) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) {
            continue;
          }
          const jsonText = trimmed.slice(5).trim();
          if (!jsonText) {
            continue;
          }
          try {
            const parsed = JSON.parse(jsonText) as { data?: TData };
            if (parsed.data) {
              options.onData(parsed.data);
            }
          } catch {
            // Ignore heartbeat or malformed chunks
          }
        }
      }

      if (!controller.signal.aborted) {
        scheduleReconnect();
      }
    } catch (error: unknown) {
      if (controller.signal.aborted) {
        return;
      }
      options.onError?.(error instanceof Error ? error : new Error('SSE stream error'));
      scheduleReconnect();
    }
  };

  void run();

  return () => {
    controller.abort();
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
    }
  };
}
