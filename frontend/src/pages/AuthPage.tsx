import { useCallback, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Lock, Mail, ShieldCheck, User as UserIcon } from "lucide-react";
import { useAppStore } from "../store/authStore";
import { Badge, Button, Logo, TerminalBlock } from "../components/ui";
import { GoogleSignInButton } from "../components/GoogleSignInButton";

const AUTH_TERMINAL_LINES = [
  "// proteus auth handshake",
  'auth.verify_bcrypt({ rounds: 12 })',
  'session.issue_jwt({ access: "30m", refresh: "7d" })',
  'vault.mount_namespace({ isolation: "strict" })',
  'log.success("✓ Private vault unlocked")',
];

export function AuthPage() {
  const [params] = useSearchParams();
  const [mode, setMode] = useState<"login" | "register">(
    params.get("mode") === "register" ? "register" : "login"
  );
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { login, register, loginWithGoogle } = useAppStore();
  const navigate = useNavigate();

  const handleGoogleCredential = useCallback(
    async (idToken: string) => {
      setError(null);
      setSubmitting(true);
      try {
        await loginWithGoogle(idToken);
        navigate("/dashboard");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Google Sign-In failed");
      } finally {
        setSubmitting(false);
      }
    },
    [loginWithGoogle, navigate]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(email, username, password);
      }
      navigate("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-ink-800 text-mint-50 lg:grid-cols-12">
      {/* Left Cybersecurity Panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-line bg-ink-950 p-10 grid-texture lg:col-span-6 lg:flex">
        <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-mint-500/10 blur-[110px]" />

        <div className="relative z-10 flex items-center justify-between">
          <Logo />
          <Badge tone="mint" dot>
            SELF-HOSTED VAULT
          </Badge>
        </div>

        <div className="relative z-10 my-auto max-w-lg space-y-6">
          <p className="eyebrow">ZERO-CUSTODY AUTHENTICATION</p>
          <h1 className="font-display text-display-md font-light text-mint-50">
            Access your private files.{" "}
            <span className="text-mint-500">Query with verified citations.</span>
          </h1>
          <TerminalBlock lines={AUTH_TERMINAL_LINES} title="auth.service — session" />
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-line pt-5 font-mono text-[11px] text-fog-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-mint-500" />
            BCRYPT + JWT ROTATION
          </span>
          <Link to="/" className="text-mint-200 hover:text-mint-500">
            ← Back to overview
          </Link>
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="flex flex-col items-center justify-center px-5 py-12 sm:px-8 lg:col-span-6">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Logo />
            <Link to="/" className="font-mono text-xs text-fog-300 hover:text-mint-50">
              ← Home
            </Link>
          </div>

          <div className="surface rounded-card p-7 shadow-card sm:p-8">
            <p className="eyebrow mb-2">{mode === "login" ? "VAULT SIGN IN" : "PROVISION ACCOUNT"}</p>
            <h2 className="font-display text-3xl font-light text-mint-50">
              {mode === "login" ? "Welcome back." : "Create your vault."}
            </h2>

            {/* Segmented Mode Toggle */}
            <div className="mt-6 grid grid-cols-2 rounded-full border border-line bg-ink-950 p-1">
              {(["login", "register"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setMode(m);
                    setError(null);
                  }}
                  className={`rounded-full py-2 text-xs font-medium transition-all ${
                    mode === m
                      ? "bg-mint-500 text-ink-500"
                      : "text-fog-300 hover:text-mint-50"
                  }`}
                >
                  {m === "login" ? "Log in" : "Create account"}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {mode === "register" && (
                <div>
                  <label className="eyebrow block text-fog-300">Username</label>
                  <div className="relative mt-1.5">
                    <UserIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fog-400" />
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="CyberPilot"
                      className="input pl-10"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="eyebrow block text-fog-300">Email</label>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fog-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="input pl-10"
                  />
                </div>
              </div>

              <div>
                <label className="eyebrow block text-fog-300">Password</label>
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-fog-400" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="input pl-10"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-btn border border-alert/40 bg-alert/10 px-3.5 py-2.5 font-mono text-xs text-alert">
                  {error}
                </div>
              )}

              <Button type="submit" disabled={submitting} size="lg" arrow className="mt-2 w-full">
                {submitting
                  ? "Authenticating..."
                  : mode === "login"
                  ? "Unlock Vault"
                  : "Provision Vault"}
              </Button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-line" />
              <span className="font-mono text-[10px] uppercase tracking-widest text-fog-400">or</span>
              <div className="h-px flex-1 bg-line" />
            </div>

            <GoogleSignInButton
              onCredential={handleGoogleCredential}
              onError={setError}
              disabled={submitting}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
