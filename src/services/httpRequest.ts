type Method = "GET" | "POST" | "PUT" | "DELETE";

interface RequestOptions {
  auth?: boolean;
  toastOnError?: boolean;
  timeout?: number;
  headers?: Record<string, string>;
}

const DEFAULT_TIMEOUT = 10000;

async function coreRequest<T>(method: Method, url: string, body?: any, options: RequestOptions = {}): Promise<T> {
  const { auth = true, toastOnError = true, timeout = DEFAULT_TIMEOUT, headers = {} } = options;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  const finalHeaders: HeadersInit = {
    "Content-Type": "application/json",
    ...headers
  };

  if (auth) {
    const token = localStorage.getItem("token");
    if (token) finalHeaders["Authorization"] = `Bearer ${token}`;
  }

  const init: RequestInit = {
    method,
    headers: finalHeaders,
    signal: controller.signal
  };

  if (body !== undefined) {
    init.body = body instanceof FormData ? body : JSON.stringify(body);
    if (body instanceof FormData) delete finalHeaders["Content-Type"];
  }

  try {
    const res = await fetch(url, init);
    clearTimeout(timeoutId);

    const isJSON = res.headers.get("content-type")?.includes("application/json");
    const result = isJSON ? await res.json() : await res.text();

    if (!res.ok) {
      const msg = (result?.message || result || `请求失败 (${res.status})`).toString();
      if (toastOnError) window?.alert?.(msg);
      if (res.status === 401) console.warn("未登录，跳转登录");
      throw new Error(msg);
    }

    return result;
  } catch (err: any) {
    if (err.name === "AbortError") {
      if (toastOnError) window?.alert?.("请求超时");
      throw new Error("请求超时");
    }
    if (toastOnError) window?.alert?.(err.message || "请求失败");
    throw err;
  }
}

export const request = {
  get<T = any>(url: string, options?: RequestOptions) {
    return coreRequest<T>("GET", url, undefined, options);
  },
  post<T = any>(url: string, body?: any, options?: RequestOptions) {
    return coreRequest<T>("POST", url, body, options);
  },
  put<T = any>(url: string, body?: any, options?: RequestOptions) {
    return coreRequest<T>("PUT", url, body, options);
  },
  delete<T = any>(url: string, body?: any, options?: RequestOptions) {
    return coreRequest<T>("DELETE", url, body, options);
  }
};
