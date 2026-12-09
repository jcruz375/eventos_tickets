export interface IMobileSseOptions<TData> {
  query: string;
  variables?: Record<string, unknown>;
  accessToken?: string | null;
  onData: (data: TData) => void;
  onError?: (error: Error) => void;
}

export function subscribeMobileGraphQLSse<TData>(
  endpoint: string,
  options: IMobileSseOptions<TData>,
): () => void {
  const controller = new AbortController();

  const run = async (): Promise<void> => {
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      };
      if (options.accessToken) {
        headers.Authorization = `Bearer ${options.accessToken}`;
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          query: options.query,
          variables: options.variables ?? {},
        }),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        throw new Error(`SSE connection failed with status ${response.status}`);
      }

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
            // Ignore heartbeat chunks
          }
        }
      }
    } catch (error: unknown) {
      if (controller.signal.aborted) {
        return;
      }
      options.onError?.(error instanceof Error ? error : new Error('SSE stream error'));
    }
  };

  void run();

  return () => {
    controller.abort();
  };
}
