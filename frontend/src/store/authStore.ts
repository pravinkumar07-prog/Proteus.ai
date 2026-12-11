import { create } from "zustand";
import { api, clearTokens, saveTokens } from "../lib/api";
import { detectLowEndOrMobile } from "../lib/device";
import type { ChatMessage, UserProfile } from "../types";

export type ViewMode = "3d" | "grid" | "list";

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Hello, I am Proteus, the agent behind your vault. Ask me to locate files by concept, summarize uploaded documents, or extract details with verified citations.",
};

interface AppState {
  user: UserProfile | null;
  loadingAuth: boolean;
  viewMode: ViewMode;
  reduced3D: boolean;
  chatOpen: boolean;
  chatContextFileId: string | null;
  chatPromptSeed: string | null;
  searchQuery: string;
  chatMessages: ChatMessage[];

  initAuth: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, username: string, password: string) => Promise<void>;
  loginWithGoogle: (id_token: string) => Promise<void>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
  setViewMode: (mode: ViewMode) => void;
  setReduced3D: (reduced: boolean) => void;
  setChatOpen: (open: boolean) => void;
  openChatWithPrompt: (prompt: string, fileId?: string | null) => void;
  clearChatSeed: () => void;
  setSearchQuery: (q: string) => void;
  setChatMessages: (updater: ChatMessage[] | ((prev: ChatMessage[]) => ChatMessage[])) => void;
  resetChatMessages: () => void;
}

const initialReduced = detectLowEndOrMobile();

export const useAppStore = create<AppState>((set) => ({
  user: null,
  loadingAuth: true,
  viewMode: "grid",
  reduced3D: initialReduced,
  chatOpen: false,
  chatContextFileId: null,
  chatPromptSeed: null,
  searchQuery: "",
  chatMessages: [WELCOME_MESSAGE],

  initAuth: async () => {
    const token = localStorage.getItem("sc_access_token");
    if (!token) {
      set({ user: null, loadingAuth: false });
      return;
    }
    try {
      const user = await api.me();
      set({ user, loadingAuth: false });
    } catch {
      clearTokens();
      set({ user: null, loadingAuth: false });
    }
  },

  login: async (email, password) => {
    const tokens = await api.login(email, password);
    saveTokens(tokens.access_token, tokens.refresh_token);
    const user = await api.me();
    set({ user });
  },

  register: async (email, username, password) => {
    const tokens = await api.register(email, username, password);
    saveTokens(tokens.access_token, tokens.refresh_token);
    const user = await api.me();
    set({ user });
  },

  loginWithGoogle: async (id_token) => {
    const tokens = await api.googleLogin(id_token);
    saveTokens(tokens.access_token, tokens.refresh_token);
    const user = await api.me();
    set({ user });
  },

  logout: () => {
    clearTokens();
    set({ user: null, chatOpen: false, chatMessages: [WELCOME_MESSAGE] });
  },

  refreshProfile: async () => {
    try {
      const user = await api.me();
      set({ user });
    } catch {
      // ignore
    }
  },

  setViewMode: (viewMode) => set({ viewMode }),
  setReduced3D: (reduced3D) =>
    set((state) => ({
      reduced3D,
      viewMode: reduced3D && state.viewMode === "3d" ? "grid" : state.viewMode,
    })),
  setChatOpen: (chatOpen) => set({ chatOpen }),
  openChatWithPrompt: (prompt, fileId = null) =>
    set({ chatOpen: true, chatPromptSeed: prompt, chatContextFileId: fileId }),
  clearChatSeed: () => set({ chatPromptSeed: null }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setChatMessages: (updater) =>
    set((state) => ({
      chatMessages: typeof updater === "function" ? updater(state.chatMessages) : updater,
    })),
  resetChatMessages: () => set({ chatMessages: [WELCOME_MESSAGE], chatContextFileId: null }),
}));
