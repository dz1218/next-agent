import { fetchEventSource } from "@microsoft/fetch-event-source";

interface FetchOpenAIStreamOptions {
  method?: "POST" | "GET";
  headers?: Record<string, string>;
  body?: BodyInit | null;
  signal?: AbortSignal;
  onMessage?: (delta: string) => void;
  onFinish?: (fullText: string) => void;
  onError?: (error: Error) => void;
  onAbort?: () => void;
}

export async function fetchSSE(url: string, options: FetchOpenAIStreamOptions) {
  let fullText = "";

  try {
    await fetchEventSource(url, {
      method: options.method || "POST",
      headers: options.headers,
      body: options.body,
      signal: options.signal,
      openWhenHidden: true,

      onmessage(ev) {
        if (ev.data === "[DONE]") {
          options.onFinish?.(fullText);

          return;
        }

        try {
          const json = JSON.parse(ev.data);
          const delta = json?.choices?.[0]?.delta?.content;
          if (delta) {
            fullText += delta;
            options.onMessage?.(delta);
          }
        } catch (err) {
          options.onError?.(new Error("解析 SSE 数据失败"));
        }
      },

      onerror(err) {
        if (err.name === "AbortError") {
          options.onAbort?.();
        } else {
          options.onError?.(err);
        }
        throw err;
      }
    });
  } catch (err: any) {
    if (err.name !== "AbortError") {
      options.onError?.(err);
    }
  }
}
