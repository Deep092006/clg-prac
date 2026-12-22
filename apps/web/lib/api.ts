// one place for every server call: base url, token, auto-refresh
import axios from "axios";

const baseURL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

export const api = axios.create({
  baseURL,
  withCredentials: true,
  // a hung request fails in 15s and lands in the page's retry state
  timeout: 15000,
});

// access token lives in memory only
let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
  if (!token) clearGetCache();
}

// stale-while-revalidate for read-heavy student screens: repeat visits
// paint instantly from cache, fresh data loads behind and updates it.
// sessionStorage only, cleared on logout and after any mutation.
const CACHEABLE = ["/student/home", "/student/drives", "/student/prepare/resources", "/student/applications", "/student/offers", "/student/notifications"];
const CACHE_TTL = 60_000;
const memCache = new Map<string, { at: number; data: unknown }>();

function cacheKey(url: string) { return `pp-cache:${url}`; }
function readCache(url: string) {
  const hit = memCache.get(url);
  if (hit) return hit;
  try {
    const raw = sessionStorage.getItem(cacheKey(url));
    if (raw) { const parsed = JSON.parse(raw); memCache.set(url, parsed); return parsed; }
  } catch {}
  return null;
}
function writeCache(url: string, data: unknown) {
  const entry = { at: Date.now(), data };
  memCache.set(url, entry);
  try { sessionStorage.setItem(cacheKey(url), JSON.stringify(entry)); } catch {}
}
export function clearGetCache() {
  memCache.clear();
  try {
    Object.keys(sessionStorage).filter((k) => k.startsWith("pp-cache:")).forEach((k) => sessionStorage.removeItem(k));
  } catch {}
}

api.interceptors.request.use((config) => {
  if (config.method && config.method !== "get") clearGetCache();
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  // ai calls think for a while (plan generate, mock report, ats, resume chat)
  // and big files move slowly, so they get 90s instead of the normal 15s.
  // cutting them at 15s would show an error while the server still works.
  const url = config.url ?? "";
  const slowCall =
    url.includes("/resume-agent") ||
    url.includes("/study-plan/generate") ||
    (url.includes("/study-plan/") && url.endsWith("/message")) ||
    url.includes("/ats-check") ||
    url.includes("/mock-interview");

  if (slowCall) {
    config.timeout = 90000;
  }

  return config;
});

// on 401, refresh once and retry the same request
let refreshing: Promise<string> | null = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;

    // new terms published: send the user to accept them
    if (error.response?.data?.error?.code === "TERMS_ACCEPTANCE_REQUIRED") {
      if (typeof window !== "undefined" && window.location.pathname !== "/terms") {
        window.location.href = "/terms";
      }
      return Promise.reject(error);
    }

    // the refresh call itself must never retry through refresh,
    // or it waits on its own promise and the app loads forever
    const isRefreshCall = (original?.url ?? "").includes("/auth/refresh");
    if (error.response?.status !== 401 || original._retried || isRefreshCall) {
      return Promise.reject(error);
    }

    original._retried = true;

    try {
      if (!refreshing) {
        refreshing = api
          .post("/auth/refresh")
          .then((res) => res.data.data.access_token)
          .finally(() => {
            refreshing = null;
          });
      }

      const token = await refreshing;
      setAccessToken(token);
      original.headers.Authorization = `Bearer ${token}`;
      return api(original);
    } catch {
      setAccessToken(null);
      if (typeof window !== "undefined") {
        // reason=session: login explains the detour instead of a bare bounce
        window.location.href = "/login?reason=session";
      }
      return Promise.reject(error);
    }
  },
);

// true when the server said "not found" (bad id, closed drive, ...)
export function isNotFound(err: unknown): boolean {
  return axios.isAxiosError(err) && err.response?.status === 404;
}

// read the api error message in plain words
export function apiError(err: unknown): string {
  if (axios.isAxiosError(err)) {
    // timeout: the server may still be working, say so plainly
    if (err.code === "ECONNABORTED") {
      return "This is taking longer than usual — check your connection and try again";
    }

    // no answer at all: offline, or the server is down
    if (!err.response) {
      return "Couldn't reach the server — check your connection and try again";
    }

    // server answered but said nothing useful (proxy 500 when the api is down)
    const serverMessage = err.response.data?.error?.message;
    if (!serverMessage && err.response.status >= 500) {
      return "Couldn't reach the server — check your connection and try again";
    }

    return serverMessage ?? "Something went wrong";
  }
  return "Something went wrong";
}

// unwrap { data } responses
export async function get<T>(url: string): Promise<T> {
  const cacheable = CACHEABLE.some((c) => url === c);
  if (cacheable && typeof window !== "undefined") {
    const hit = readCache(url);
    if (hit && Date.now() - hit.at < CACHE_TTL) {
      // serve stale instantly, refresh behind for the next visit
      api.get(url).then((res) => writeCache(url, res.data.data)).catch(() => {});
      return hit.data as T;
    }
  }
  const res = await api.get(url);
  if (cacheable) writeCache(url, res.data.data);
  return res.data.data as T;
}

export async function post<T>(url: string, body?: unknown): Promise<T> {
  const res = await api.post(url, body);
  return res.data.data as T;
}

export async function patch<T>(url: string, body?: unknown): Promise<T> {
  const res = await api.patch(url, body);
  return res.data.data as T;
}

export async function put<T>(url: string, body?: unknown): Promise<T> {
  const res = await api.put(url, body);
  return res.data.data as T;
}

// upload a file as multipart form data (slow on college wifi, so 90s)
export async function postForm<T>(url: string, form: FormData): Promise<T> {
  const res = await api.post(url, form, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 90000,
  });
  return res.data.data as T;
}

// download a file response (csv, zip) and save it in the browser
export async function downloadFile(url: string, fileName: string) {
  const res = await api.get(url, { responseType: "blob", timeout: 90000 });
  const objectUrl = URL.createObjectURL(res.data as Blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(objectUrl);
}
