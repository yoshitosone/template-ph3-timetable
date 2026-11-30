// 画面から API を呼ぶときは、必ずこの関数を通す（fetch を呼ぶのは、この関数だけにする）

function readXsrfToken(): string | null {
  const found = document.cookie.split("; ").find((c) => c.startsWith("XSRF-TOKEN="));
  return found === undefined ? null : decodeURIComponent(found.slice("XSRF-TOKEN=".length));
}

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const method = (init.method ?? "GET").toUpperCase();
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");

  if (method !== "GET") {
    if (readXsrfToken() === null) {
      await fetch("/sanctum/csrf-cookie");
    }
    const token = readXsrfToken();
    if (token !== null) {
      headers.set("X-XSRF-TOKEN", token);
    }
  }

  return fetch(path, { ...init, headers });
}