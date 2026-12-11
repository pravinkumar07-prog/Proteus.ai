import type {
  CitationSource,
  FileDetail,
  FileItem,
  FolderItem,
  HealthInfo,
  PublicShareInfo,
  ShareLinkItem,
  UserProfile,
} from "../types";

const API_BASE = import.meta.env.VITE_API_URL || "";

function getAccessToken(): string | null {
  return localStorage.getItem("sc_access_token");
}

function getRefreshToken(): string | null {
  return localStorage.getItem("sc_refresh_token");
}

export function saveTokens(access: string, refresh: string): void {
  localStorage.setItem("sc_access_token", access);
  localStorage.setItem("sc_refresh_token", refresh);
}

export function clearTokens(): void {
  localStorage.removeItem("sc_access_token");
  localStorage.removeItem("sc_refresh_token");
}

async function tryRefresh(): Promise<boolean> {
  const refresh = getRefreshToken();
  if (!refresh) return false;
  try {
    const res = await fetch(`${API_BASE}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refresh }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    saveTokens(data.access_token, data.refresh_token);
    return true;
  } catch {
    return false;
  }
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {},
  retry = true
): Promise<T> {
  const headers = new Headers(options.headers || {});
  const token = getAccessToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (res.status === 401 && retry && getRefreshToken()) {
    const refreshed = await tryRefresh();
    if (refreshed) {
      return apiFetch<T>(path, options, false);
    }
    clearTokens();
  }

  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      msg = err.detail || msg;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  health: () => apiFetch<HealthInfo>("/api/health"),

  register: (email: string, username: string, password: string) =>
    apiFetch<{ access_token: string; refresh_token: string }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, username, password }),
    }),

  login: (email: string, password: string) =>
    apiFetch<{ access_token: string; refresh_token: string }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  authProviders: () =>
    apiFetch<{ google_enabled: boolean; google_client_id: string | null }>("/api/auth/providers"),

  googleLogin: (id_token: string) =>
    apiFetch<{ access_token: string; refresh_token: string }>("/api/auth/google", {
      method: "POST",
      body: JSON.stringify({ id_token }),
    }),

  me: () => apiFetch<UserProfile>("/api/auth/me"),

  updateProfile: (payload: { username?: string; current_password?: string; new_password?: string }) =>
    apiFetch<UserProfile>("/api/auth/me", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  listFolders: (parentId: string | null) => {
    const q = parentId ? `?parent_id=${encodeURIComponent(parentId)}` : "";
    return apiFetch<FolderItem[]>(`/api/folders${q}`);
  },

  createFolder: (name: string, parent_id: string | null, color = "#00f5ff") =>
    apiFetch<FolderItem>("/api/folders", {
      method: "POST",
      body: JSON.stringify({ name, parent_id, color }),
    }),

  deleteFolder: (id: string) =>
    apiFetch<void>(`/api/folders/${id}`, { method: "DELETE" }),

  listFiles: (folderId: string | null, search?: string) => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    else if (folderId) params.set("folder_id", folderId);
    const qs = params.toString();
    return apiFetch<FileItem[]>(`/api/files${qs ? `?${qs}` : ""}`);
  },

  getFileDetail: (id: string) => apiFetch<FileDetail>(`/api/files/${id}`),

  renameFile: (id: string, name: string) =>
    apiFetch<FileItem>(`/api/files/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ name }),
    }),

  deleteFile: (id: string) =>
    apiFetch<void>(`/api/files/${id}`, { method: "DELETE" }),

  reindexFile: (id: string) =>
    apiFetch<FileItem>(`/api/files/${id}/reindex`, { method: "POST" }),

  uploadFileWithProgress: (
    file: File,
    folderId: string | null,
    onProgress: (pct: number) => void
  ): Promise<FileItem> =>
    new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${API_BASE}/api/files/upload`);
      const token = getAccessToken();
      if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);

      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          onProgress(Math.round((e.loaded / e.total) * 100));
        }
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(JSON.parse(xhr.responseText));
        } else {
          try {
            const err = JSON.parse(xhr.responseText);
            reject(new Error(err.detail || `Upload failed (${xhr.status})`));
          } catch {
            reject(new Error(`Upload failed (${xhr.status})`));
          }
        }
      };
      xhr.onerror = () => reject(new Error("Network error during upload"));

      const form = new FormData();
      form.append("file", file);
      if (folderId) form.append("folder_id", folderId);
      xhr.send(form);
    }),

  fetchFileBlob: async (id: string, version?: number, inline = true): Promise<Blob> => {
    const token = getAccessToken();
    const params = new URLSearchParams();
    if (version) params.set("version", String(version));
    if (inline) params.set("inline", "true");
    const res = await fetch(`${API_BASE}/api/files/${id}/download?${params.toString()}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error(`Failed to fetch file (${res.status})`);
    return res.blob();
  },

  listShares: () => apiFetch<ShareLinkItem[]>("/api/shares"),

  createShare: (file_id: string, expires_in_hours = 24, max_downloads?: number | null) =>
    apiFetch<ShareLinkItem>("/api/shares", {
      method: "POST",
      body: JSON.stringify({ file_id, expires_in_hours, max_downloads: max_downloads || null }),
    }),

  revokeShare: (id: string) =>
    apiFetch<void>(`/api/shares/${id}`, { method: "DELETE" }),

  getPublicShare: (token: string) =>
    apiFetch<PublicShareInfo>(`/api/public/share/${token}`),

  publicDownloadUrl: (token: string, inline = false) =>
    `${API_BASE}/api/public/share/${token}/download?inline=${inline}`,

  streamChat: async (
    query: string,
    history: { role: "user" | "assistant"; content: string }[],
    callbacks: {
      onSources: (sources: CitationSource[]) => void;
      onToken: (text: string) => void;
      onDone: () => void;
      onError: (msg: string) => void;
    },
    fileId?: string
  ) => {
    try {
      const token = getAccessToken();
      const res = await fetch(`${API_BASE}/api/chat/stream`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ query, history, file_id: fileId || null }),
      });

      if (!res.ok || !res.body) {
        throw new Error(`Chat stream error (${res.status})`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let currentEvent = "message";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (line.startsWith("event:")) {
            currentEvent = line.slice(6).trim();
          } else if (line.startsWith("data:")) {
            const dataStr = line.slice(5).trim();
            if (!dataStr) continue;
            try {
              const parsed = JSON.parse(dataStr);
              if (currentEvent === "sources") callbacks.onSources(parsed);
              else if (currentEvent === "token" && parsed.text) callbacks.onToken(parsed.text);
              else if (currentEvent === "done") callbacks.onDone();
            } catch {
              // ignore malformed SSE chunks
            }
          }
        }
      }
      callbacks.onDone();
    } catch (err) {
      callbacks.onError(err instanceof Error ? err.message : "Streaming failed");
    }
  },
};
