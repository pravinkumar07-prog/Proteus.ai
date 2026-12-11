import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (resp: { credential?: string }) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: "outline" | "filled_blue" | "filled_black";
              size?: "large" | "medium" | "small";
              shape?: "rectangular" | "pill" | "circle" | "square";
              width?: number | string;
              text?: "signin_with" | "signup_with" | "continue_with" | "signin";
            }
          ) => void;
        };
      };
    };
  }
}

interface GoogleSignInButtonProps {
  onCredential: (idToken: string) => Promise<void>;
  onError: (msg: string) => void;
  disabled?: boolean;
}

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden>
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.24 1.26-.96 2.33-2.04 3.04l3.3 2.56c1.92-1.77 3.04-4.38 3.04-7.48 0-.72-.06-1.42-.18-2.02H12z"
      />
      <path
        fill="#34A853"
        d="M12 22c2.76 0 5.08-.91 6.77-2.47l-3.3-2.56c-.91.61-2.08.98-3.47.98-2.67 0-4.93-1.8-5.74-4.22H2.85v2.65C4.53 19.72 8 22 12 22z"
      />
      <path
        fill="#4A90E2"
        d="M6.26 13.73A5.98 5.98 0 0 1 5.95 12c0-.6.11-1.18.31-1.73V7.62H2.85A9.98 9.98 0 0 0 2 12c0 1.61.39 3.14 1.07 4.48l3.19-2.75z"
      />
      <path
        fill="#FBBC05"
        d="M12 6.05c1.5 0 2.85.52 3.91 1.53l2.93-2.93C17.07 2.99 14.75 2 12 2 8 2 4.53 4.28 2.85 7.62l3.41 2.65C7.07 7.85 9.33 6.05 12 6.05z"
      />
    </svg>
  );
}

export function GoogleSignInButton({ onCredential, onError, disabled }: GoogleSignInButtonProps) {
  const [clientId, setClientId] = useState<string | null>(
    (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() || null
  );
  const [sdkReady, setSdkReady] = useState(false);
  const [showSetupHint, setShowSetupHint] = useState(false);
  const gsiContainerRef = useRef<HTMLDivElement>(null);

  // Discover GOOGLE_CLIENT_ID from backend if not injected at build time
  useEffect(() => {
    if (clientId) return;
    api
      .authProviders()
      .then((res) => {
        if (res.google_enabled && res.google_client_id) {
          setClientId(res.google_client_id);
        }
      })
      .catch(() => {
        // Backend offline or provider disabled — keep setup hint mode
      });
  }, [clientId]);

  // Load Google Identity Services script only when a clientId is configured
  useEffect(() => {
    if (!clientId) return;

    const initGsi = () => {
      if (!window.google?.accounts?.id || !gsiContainerRef.current) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (response) => {
          if (response.credential) {
            void onCredential(response.credential);
          } else {
            onError("Google Sign-In did not return a credential.");
          }
        },
      });
      gsiContainerRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(gsiContainerRef.current, {
        theme: "filled_black",
        size: "large",
        shape: "pill",
        width: 360,
        text: "continue_with",
      });
      setSdkReady(true);
    };

    if (window.google?.accounts?.id) {
      initGsi();
      return;
    }

    const existing = document.getElementById("google-gsi-script") as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener("load", initGsi);
      return () => existing.removeEventListener("load", initGsi);
    }

    const script = document.createElement("script");
    script.id = "google-gsi-script";
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = initGsi;
    script.onerror = () => onError("Failed to load Google Sign-In script.");
    document.head.appendChild(script);
  }, [clientId, onCredential, onError]);

  if (clientId) {
    return (
      <div className="flex flex-col items-center">
        <div
          ref={gsiContainerRef}
          className="flex min-h-[44px] w-full items-center justify-center overflow-hidden rounded-full"
        />
        {!sdkReady && (
          <p className="mt-2 font-mono text-[11px] text-fog-400">Loading Google Identity Services...</p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setShowSetupHint((v) => !v)}
        className="flex h-11 w-full items-center justify-center gap-2.5 rounded-full border border-line-strong bg-ink-800/90 px-4 text-sm font-medium text-mint-100 transition-all hover:border-mint-500/60 hover:text-mint-50 disabled:opacity-40"
      >
        <GoogleGlyph />
        <span>Continue with Google</span>
      </button>

      {showSetupHint && (
        <div className="rounded-btn border border-warn/30 bg-warn/10 px-3.5 py-2.5 font-mono text-[11px] leading-relaxed text-warn">
          Google Sign-In is wired and ready. Add your OAuth 2.0 Web Client ID as{" "}
          <span className="text-mint-50">GOOGLE_CLIENT_ID</span> in <span className="text-mint-50">.env</span>{" "}
          (Google Cloud Console → APIs &amp; Services → Credentials) and restart the backend to enable live
          Google login.
        </div>
      )}
    </div>
  );
}
