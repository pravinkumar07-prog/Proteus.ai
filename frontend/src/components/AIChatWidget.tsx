import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bot, FileText, Maximize2, Send, Terminal, Trash2, X } from "lucide-react";
import { api } from "../lib/api";
import { cn } from "../lib/motion";
import { useAppStore } from "../store/authStore";
import type { ChatMessage } from "../types";
import { Badge } from "./ui";

const SUGGESTED_PROMPTS = [
  "Find my OS notes",
  "Summarize my uploaded documents",
  "What topics are stored in my vault?",
];

function renderInlineMarkdown(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-mint-50">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={idx} className="rounded bg-ink-950 px-1.5 py-0.5 font-mono text-[11px] text-mint-200">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

interface ChatPanelProps {
  mode?: "docked" | "page";
}

export function AIChatPanel({ mode = "docked" }: ChatPanelProps) {
  const {
    user,
    chatOpen,
    setChatOpen,
    chatContextFileId,
    chatPromptSeed,
    clearChatSeed,
    chatMessages,
    setChatMessages,
    resetChatMessages,
  } = useAppStore();
  const navigate = useNavigate();

  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, chatOpen]);

  useEffect(() => {
    if (chatPromptSeed && (chatOpen || mode === "page") && !busy) {
      const seed = chatPromptSeed;
      clearChatSeed();
      void sendMessage(seed, chatContextFileId || undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatPromptSeed, chatOpen, mode]);

  if (!user) return null;
  if (mode === "docked" && !chatOpen) return null;

  const sendMessage = async (textOverride?: string, scopedFileId?: string) => {
    const query = (textOverride ?? input).trim();
    if (!query || busy) return;

    setInput("");
    setBusy(true);

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: "user", content: query };
    const assistantId = `a-${Date.now()}`;
    const assistantMsg: ChatMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      sources: [],
      streaming: true,
    };

    const history = chatMessages
      .filter((m) => m.id !== "welcome")
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));

    setChatMessages((prev) => [...prev, userMsg, assistantMsg]);

    await api.streamChat(
      query,
      history,
      {
        onSources: (sources) => {
          setChatMessages((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, sources } : m))
          );
        },
        onToken: (token) => {
          setChatMessages((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, content: m.content + token } : m))
          );
        },
        onDone: () => {
          setChatMessages((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, streaming: false } : m))
          );
          setBusy(false);
        },
        onError: (errMsg) => {
          setChatMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? { ...m, content: `Error: ${errMsg}`, streaming: false }
                : m
            )
          );
          setBusy(false);
        },
      },
      scopedFileId
    );
  };

  return (
    <aside
      aria-label="Proteus AI Chat"
      className={cn(
        "flex flex-col bg-ink-900",
        mode === "docked"
          ? "fixed inset-y-0 right-0 z-40 w-full max-w-[390px] border-l border-line shadow-card lg:sticky lg:top-16 lg:z-20 lg:h-[calc(100vh-4rem)] lg:w-[370px] lg:shrink-0"
          : "mx-auto h-[calc(100vh-7.5rem)] max-w-4xl rounded-card border border-line shadow-card overflow-hidden"
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-line bg-ink-950/70 px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-mint-500 text-ink-500">
            <Bot className="h-4 w-4" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-medium text-mint-50">Proteus AI</h2>
              <Badge tone="mint" dot blink>
                RAG
              </Badge>
            </div>
            <p className="font-mono text-[10px] text-fog-400">SSE STREAM · CITED VAULT AGENT</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={resetChatMessages}
            title="Reset conversation"
            className="rounded-lg p-1.5 text-fog-400 transition-colors hover:bg-ink-600 hover:text-mint-50"
          >
            <Trash2 className="h-4 w-4" />
          </button>
          {mode === "docked" && (
            <>
              <Link
                to="/chat"
                onClick={() => setChatOpen(false)}
                title="Open full-page chat"
                className="rounded-lg p-1.5 text-fog-400 transition-colors hover:bg-ink-600 hover:text-mint-50"
              >
                <Maximize2 className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => setChatOpen(false)}
                title="Close panel"
                className="rounded-lg p-1.5 text-fog-400 transition-colors hover:bg-ink-600 hover:text-mint-50"
              >
                <X className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4 text-sm">
        {chatMessages.map((msg) => (
          <div
            key={msg.id}
            className={cn("flex flex-col", msg.role === "user" ? "items-end" : "items-start")}
          >
            <span className="mb-1 font-mono text-[10px] uppercase tracking-wider text-fog-400">
              {msg.role === "user" ? "you" : "agent.proteus"}
            </span>
            <div
              className={cn(
                "max-w-[90%] rounded-2xl px-4 py-3 leading-relaxed whitespace-pre-wrap",
                msg.role === "user"
                  ? "border border-mint-500/35 bg-mint-500/12 text-mint-50"
                  : "border border-line bg-ink-600/75 text-mint-100/90"
              )}
            >
              {msg.streaming && !msg.content ? (
                <span className="inline-flex items-center gap-2 font-mono text-xs text-mint-200">
                  <Terminal className="h-3.5 w-3.5 text-mint-500" />
                  <span>&gt; synthesizing_answer</span>
                  <span className="inline-block h-3.5 w-1.5 animate-caret bg-mint-500" />
                </span>
              ) : (
                <>
                  {renderInlineMarkdown(msg.content)}
                  {msg.streaming && (
                    <span className="ml-1 inline-block h-3.5 w-1.5 animate-caret bg-mint-500 align-middle" />
                  )}
                </>
              )}
            </div>

            {msg.sources && msg.sources.length > 0 && (
              <div className="mt-2 flex max-w-[94%] flex-wrap gap-1.5">
                {msg.sources.map((src) => (
                  <button
                    key={src.file_id}
                    type="button"
                    onClick={() => navigate(`/files/${src.file_id}`)}
                    title={src.snippet}
                    className="inline-flex items-center gap-1.5 rounded-full border border-mint-500/35 bg-mint-500/10 px-2.5 py-1 font-mono text-[11px] text-mint-200 transition-colors hover:border-mint-500 hover:bg-mint-500/20"
                  >
                    <FileText className="h-3 w-3 text-mint-500" />
                    <span className="max-w-[160px] truncate">{src.file_name}</span>
                    <span className="text-fog-400">{Math.round(src.score * 100)}%</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Suggested prompts */}
      {chatMessages.length <= 2 && (
        <div className="flex flex-wrap gap-1.5 border-t border-line/60 bg-ink-950/40 px-4 py-2.5">
          {SUGGESTED_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => void sendMessage(p)}
              disabled={busy}
              className="rounded-full border border-line bg-ink-600/80 px-2.5 py-1 font-mono text-[11px] text-mint-100/80 transition-colors hover:border-mint-500/50 hover:text-mint-50"
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage();
        }}
        className="flex items-center gap-2 border-t border-line bg-ink-950/80 p-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask your vault agent..."
          disabled={busy}
          className="input py-2"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          aria-label="Send message"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-btn bg-mint-500 text-ink-500 transition-all hover:bg-mint-200 disabled:opacity-40"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </aside>
  );
}

export function AIChatWidget() {
  return <AIChatPanel mode="docked" />;
}
