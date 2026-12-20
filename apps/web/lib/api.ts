// one place for every server call: base url, token, auto-refresh
import axios from "axios";

const baseURL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

export const api = axios.create({
  baseURL,
  withCredentials: true,
});

// access token lives in memory only
let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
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
        window.location.href = "/login";
      }
      return Promise.reject(error);
    }
  },
);

// read the api error message in plain words
export function apiError(err: unknown): string {
  if (axios.isAxiosError(err)) {
    return err.response?.data?.error?.message ?? "Something went wrong";
  }
  return "Something went wrong";
}

// unwrap { data } responses
export async function get<T>(url: string): Promise<T> {
  const res = await api.get(url);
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

// upload a file as multipart form data
export async function postForm<T>(url: string, form: FormData): Promise<T> {
  const res = await api.post(url, form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data.data as T;
}

// download a file response (csv, zip) and save it in the browser
export async function downloadFile(url: string, fileName: string) {
  const res = await api.get(url, { responseType: "blob" });
  const objectUrl = URL.createObjectURL(res.data as Blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(objectUrl);
}
