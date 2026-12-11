export interface UserProfile {
  id: string;
  email: string;
  username: string;
  storage_quota_bytes: number;
  storage_used_bytes: number;
  created_at: string;
}

export interface FolderItem {
  id: string;
  user_id: string;
  parent_id: string | null;
  name: string;
  color: string;
  created_at: string;
  updated_at: string;
}

export interface FileVersion {
  id: string;
  version_number: number;
  size_bytes: number;
  sha256: string;
  created_at: string;
}

export interface FileItem {
  id: string;
  user_id: string;
  folder_id: string | null;
  name: string;
  mime_type: string;
  size_bytes: number;
  current_version: number;
  index_status: "pending" | "indexed" | "failed" | string;
  created_at: string;
  updated_at: string;
}

export interface FileDetail extends FileItem {
  extracted_text_preview?: string | null;
  versions: FileVersion[];
}

export interface ShareLinkItem {
  id: string;
  file_id: string;
  file_name?: string | null;
  mime_type?: string | null;
  size_bytes?: number | null;
  token: string;
  expires_at: string | null;
  max_downloads: number | null;
  download_count: number;
  is_active: boolean;
  created_at: string;
}

export interface PublicShareInfo {
  token: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  expires_at: string | null;
  download_count: number;
  max_downloads: number | null;
}

export interface CitationSource {
  file_id: string;
  file_name: string;
  mime_type: string;
  snippet: string;
  score: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: CitationSource[];
  streaming?: boolean;
}

export interface HealthInfo {
  status: string;
  app: string;
  storage_backend: string;
  database: string;
  llm_provider: string;
  llm_configured: boolean;
}
