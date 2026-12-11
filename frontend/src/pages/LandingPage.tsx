import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Bot,
  Check,
  Database,
  FileSearch,
  GitBranch,
  HardDrive,
  Lock,
  Menu,
  MessageSquareQuote,
  Share2,
  ShieldCheck,
  Sparkles,
  Terminal,
  Users,
  X,
} from "lucide-react";
import { LandingScene3D } from "../components/LandingScene3D";
import { SmoothScroll } from "../components/SmoothScroll";
import {
  Badge,
  Button,
  Card,
  LinkButton,
  Logo,
  Marquee,
  Reveal,
  SectionHeading,
  SplitText,
  StatCounter,
  TerminalBlock,
} from "../components/ui";
import { useAppStore } from "../store/authStore";

const STATUS_TAGS: { label: string; tone: "mint" | "warn" | "neutral" }[] = [
  { label: "file_indexed!", tone: "mint" },
  { label: "embedding_complete!", tone: "mint" },
  { label: "share_link_created!", tone: "neutral" },
  { label: "version_v3_committed!", tone: "mint" },
  { label: "ocr_scan_verified!", tone: "mint" },
  { label: "expiring_token_armed!", tone: "warn" },
  { label: "pgvector_sync_ok!", tone: "mint" },
  { label: "zero_external_egress!", tone: "neutral" },
];

const STORE_INDEX_ASK = [
  {
    step: "01 / STORE",
    tag: "Store.module",
    title: "Store",
    lead: "Ingest every document, code archive, and scan into an isolated S3-compatible vault you own.",
    features: [
      {
        heading: "S3-grade object durability.",
        body: "Backed by MinIO or local encrypted volumes with SHA-256 integrity hashes on every upload.",
      },
      {
        heading: "Automatic version lineage.",
        body: "Re-upload a filename and Proteus commits a new immutable version while preserving rollback.",
      },
      {
        heading: "Per-user namespace isolation.",
        body: "Strict user-scoped storage prefixes, MIME validation, and real-time quota enforcement.",
      },
    ],
    bullets: [
      "Drag-and-drop multipart streaming",
      "Hierarchical folders & instant rename",
      "Expiring links with max-download caps",
    ],
    mockupType: "store" as const,
  },
  {
    step: "02 / INDEX",
    tag: "Index.module",
    title: "Index",
    lead: "Background workers extract text, run OCR, chunk passages, and write 768-dim vectors automatically.",
    features: [
      {
        heading: "Multi-format extraction & OCR.",
        body: "Parses PDFs, Word docs, Markdown, source code, and scanned images without manual tagging.",
      },
      {
        heading: "Hybrid pgvector + lexical index.",
        body: "Combines cosine vector similarity with keyword scoring so exact terms and vague ideas both hit.",
      },
      {
        heading: "Pluggable embedding engines.",
        body: "Switch between Gemini, OpenAI-compatible endpoints, or offline deterministic hashing via .env.",
      },
    ],
    bullets: [
      "Asynchronous Celery + Redis pipeline",
      "Context-overlapping 700-char chunks",
      "One-click re-index on any asset",
    ],
    mockupType: "index" as const,
  },
  {
    step: "03 / ASK",
    tag: "Ask.module",
    title: "Ask",
    lead: "Interrogate thousands of private files in plain English and verify every claim via source citations.",
    features: [
      {
        heading: "Live SSE token streaming.",
        body: "Responses stream over Server-Sent Events with sub-second time-to-first-token.",
      },
      {
        heading: "Mandatory file citations.",
        body: "Every answer attaches clickable source chips linking straight to the underlying document.",
      },
      {
        heading: "Scoped or global vault queries.",
        body: "Search across your entire archive or pin the AI agent to summarize a single PDF.",
      },
    ],
    bullets: [
      "Zero training on your private corpus",
      "Local extractive mode with no API key",
      "Multi-turn conversational memory",
    ],
    mockupType: "ask" as const,
  },
];

const PLATFORM_CARDS = [
  {
    icon: HardDrive,
    code: "MOD-01",
    title: "Smart Storage",
    desc: "S3-compatible object storage with nested folders, instant previews, and drag-and-drop progress telemetry.",
  },
  {
    icon: FileSearch,
    code: "MOD-02",
    title: "Semantic Search",
    desc: "Hybrid pgvector embeddings plus keyword fallback surface files by concept, topic, or partial memory.",
  },
  {
    icon: MessageSquareQuote,
    code: "MOD-03",
    title: "AI Chat with Citations",
    desc: "Streaming RAG assistant that answers questions, summarizes documents, and links every cited source file.",
  },
  {
    icon: Share2,
    code: "MOD-04",
    title: "Secure Sharing",
    desc: "Generate cryptographic public links armed with hourly expiration timers and maximum download counters.",
  },
  {
    icon: GitBranch,
    code: "MOD-05",
    title: "Versioning",
    desc: "Automatic SHA-256 version history whenever you update a file, with single-click historical downloads.",
  },
  {
    icon: Users,
    code: "MOD-06",
    title: "Quotas and Roles",
    desc: "JWT access & refresh rotation, bcrypt hashing, rate limiting, and per-user byte quota enforcement.",
  },
];

const USE_CASES = [
  {
    tag: "RESEARCH LABS",
    stat: "14,200+",
    statLabel: "PDFs indexed on a single node",
    quote:
      "We replaced three SaaS drives with one self-hosted Proteus node. Literature reviews that took an afternoon now take thirty seconds with cited snippets.",
    author: "Principal Systems Researcher · Autonomous Lab",
  },
  {
    tag: "SECURITY & LEGAL",
    stat: "0 B",
    statLabel: "Data sent to third-party storage",
    quote:
      "Client contracts and audit evidence never leave our VPC. Expiring share links with strict download caps eliminated stale external attachments.",
    author: "Head of Infrastructure · Advisory Practice",
  },
  {
    tag: "ENGINEERING TEAMS",
    stat: "10.4×",
    statLabel: "Faster runbook & architecture lookup",
    quote:
      "Runbooks, postmortems, and whiteboard photos live in one searchable vault. New engineers ask the vault agent instead of hunting across folders.",
    author: "Staff Platform Engineer · Fintech Core",
  },
];

const TERMINAL_LINES = [
  "// proteus autonomous ingestion loop",
  'cloud.index_files({ bucket: "proteus-files", ocr: true })',
  'ai.embed_chunks({ dim: 768, store: "pgvector" })',
  'vault.encrypt({ isolation: "per_user", jwt: "HS256" })',
  'log.success("✓ Iteration complete — vault searchable")',
];

function StepMockup({ type }: { type: "store" | "index" | "ask" }) {
  if (type === "store") {
    return (
      <div className="rounded-card border border-line bg-ink-950/90 p-5 font-mono text-xs">
        <div className="flex items-center justify-between border-b border-line pb-3 text-fog-400">
          <span>VAULT // OBJECTS</span>
          <Badge tone="mint" dot>
            MINIO S3
          </Badge>
        </div>
        <div className="mt-4 space-y-2.5">
          {[
            { name: "architecture_rfc_2026.pdf", ver: "v3", size: "4.2 MB", status: "indexed" },
            { name: "threat_model_matrix.docx", ver: "v2", size: "1.1 MB", status: "indexed" },
            { name: "kernel_notes_scan.png", ver: "v1", size: "2.8 MB", status: "indexed" },
          ].map((f) => (
            <div
              key={f.name}
              className="flex items-center justify-between rounded-btn border border-line bg-ink-600/60 px-3.5 py-2.5"
            >
              <div className="min-w-0">
                <p className="truncate text-mint-50">{f.name}</p>
                <p className="mt-0.5 text-[10px] text-fog-400">
                  {f.size} · {f.ver} · sha256 verified
                </p>
              </div>
              <Badge tone="mint">{f.status}</Badge>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (type === "index") {
    return (
      <div className="rounded-card border border-line bg-ink-950/90 p-5 font-mono text-xs">
        <div className="flex items-center justify-between border-b border-line pb-3 text-fog-400">
          <span>PIPELINE // PGVECTOR(768)</span>
          <Badge tone="mint" dot blink>
            WORKER ACTIVE
          </Badge>
        </div>
        <div className="mt-4 space-y-3">
          <div className="rounded-btn border border-line bg-ink-600/50 p-3">
            <div className="flex justify-between text-[11px] text-mint-200">
              <span>chunk_04 · cosine_sim</span>
              <span>0.942</span>
            </div>
            <div className="mt-2 flex gap-1">
              {[78, 94, 62, 88, 91, 53, 84, 97, 71, 89, 66, 93].map((h, i) => (
                <div key={i} className="h-8 flex-1 rounded-sm bg-ink-800 overflow-hidden flex items-end">
                  <div className="w-full bg-mint-500/80" style={{ height: `${h}%` }} />
                </div>
              ))}
            </div>
            <p className="mt-2 text-[10px] text-fog-400">
              [0.0412, -0.1184, 0.2291, 0.0873, ... 764 more dims]
            </p>
          </div>
          <div className="flex items-center justify-between text-[11px] text-fog-300">
            <span>OCR + PDF + DOCX extractor</span>
            <span className="text-mint-500">✓ 18 ms / chunk</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-card border border-line bg-ink-950/90 p-5 text-xs">
      <div className="flex items-center justify-between border-b border-line pb-3 font-mono text-fog-400">
        <span>AGENT // SSE STREAM</span>
        <Badge tone="mint" dot>
          RAG CITED
        </Badge>
      </div>
      <div className="mt-4 space-y-3">
        <div className="ml-auto max-w-[82%] rounded-btn border border-line-strong bg-ink-500 px-3.5 py-2.5 text-mint-50">
          Summarize our zero-trust storage controls and cite the RFC.
        </div>
        <div className="rounded-btn border border-line bg-ink-600/70 p-3.5 leading-relaxed text-mint-100/90">
          Per <span className="font-mono text-mint-500">[architecture_rfc_2026.pdf]</span>, every upload is
          isolated under user-scoped keys, hashed with SHA-256 on version commit, and gated by short-lived JWTs.
          <span className="ml-1 inline-block h-3.5 w-1.5 animate-caret bg-mint-500 align-middle" />
          <div className="mt-3 flex flex-wrap gap-1.5">
            <Badge tone="mint">architecture_rfc_2026.pdf · 94%</Badge>
            <Badge tone="neutral">threat_model_matrix.docx · 81%</Badge>
          </div>
        </div>
      </div>
    </div>
  );
}

export function LandingPage() {
  const user = useAppStore((s) => s.user);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [consoleOpen, setConsoleOpen] = useState(false);

  const primaryTarget = user ? "/dashboard" : "/auth";

  return (
    <div className="relative min-h-screen bg-ink-700 text-mint-50 selection:bg-mint-500/30">
      <SmoothScroll />

      {/* 1. Sticky Glass Navbar */}
      <header className="sticky top-0 z-50 border-b border-line bg-ink-900/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Logo />

          <nav className="hidden items-center gap-7 text-sm text-fog-300 md:flex" aria-label="Primary">
            <a href="#features" className="transition-colors hover:text-mint-50">
              Features
            </a>
            <a href="#how-it-works" className="transition-colors hover:text-mint-50">
              How it works
            </a>
            <a href="#security" className="transition-colors hover:text-mint-50">
              Security
            </a>
            <a href="#pricing" className="transition-colors hover:text-mint-50">
              Pricing
            </a>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <LinkButton to="/dashboard" size="sm" arrow>
                Open Vault
              </LinkButton>
            ) : (
              <>
                <Link
                  to="/auth"
                  className="px-3 py-1.5 text-sm font-medium text-mint-100/80 transition-colors hover:text-mint-50"
                >
                  Log in
                </Link>
                <LinkButton to="/auth?mode=register" size="sm" arrow>
                  Get Started
                </LinkButton>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileNavOpen((v) => !v)}
            className="rounded-btn border border-line p-2 text-mint-100 md:hidden"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileNavOpen}
          >
            {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileNavOpen && (
          <div className="border-t border-line bg-ink-900 px-5 py-5 md:hidden">
            <div className="flex flex-col gap-3 text-sm text-mint-100">
              <a href="#features" onClick={() => setMobileNavOpen(false)} className="py-1">
                Features
              </a>
              <a href="#how-it-works" onClick={() => setMobileNavOpen(false)} className="py-1">
                How it works
              </a>
              <a href="#security" onClick={() => setMobileNavOpen(false)} className="py-1">
                Security
              </a>
              <a href="#pricing" onClick={() => setMobileNavOpen(false)} className="py-1">
                Pricing
              </a>
              <div className="mt-2 flex items-center gap-3 border-t border-line pt-4">
                <LinkButton to="/auth" variant="secondary" size="sm" className="flex-1">
                  Log in
                </LinkButton>
                <LinkButton to={primaryTarget} size="sm" arrow className="flex-1">
                  Get Started
                </LinkButton>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* 2. Hero Section */}
      <section className="noise relative flex min-h-[88vh] items-center overflow-hidden bg-ink-800 grid-texture">
        <LandingScene3D />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-ink-900/40 via-transparent to-ink-900" />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-5 py-24 sm:px-8 lg:py-32">
          <div className="grid items-end gap-12 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <p className="eyebrow mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-ink-600/70 px-3.5 py-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-mint-500 animate-blink" />
                PROTEUS PLATFORM · V1.0 SELF-HOSTED
              </p>
              <h1 className="font-display text-display-xl font-light text-mint-50">
                <SplitText text="Your Private Cloud." />
                <br />
                <SplitText text="Proven, Intelligent." delay={0.32} className="text-mint-500" />
              </h1>
            </div>

            <div className="lg:col-span-4 lg:pb-2">
              <Reveal delay={0.45}>
                <p className="text-base leading-relaxed text-mint-100/75 sm:text-[17px]">
                  Self-hosted S3 object storage fused with a cited RAG agent. Store PDFs, docs, code, and
                  scans on your own hardware—and query everything in milliseconds.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <LinkButton to={primaryTarget} size="lg" arrow>
                    {user ? "Launch Vault" : "Get Started"}
                  </LinkButton>
                  <LinkButton to="/docs" external variant="secondary" size="lg">
                    OpenAPI Spec
                  </LinkButton>
                </div>
              </Reveal>
            </div>
          </div>

          {/* Subtle bottom telemetry bar */}
          <div className="mt-20 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 font-mono text-[11px] uppercase tracking-wider text-fog-400">
            <span>STACK // FASTAPI · POSTGRES PGVECTOR · MINIO · REDIS</span>
            <span>ENCRYPTION & ISOLATION // JWT + BCRYPT + PER-USER TENANCY</span>
          </div>
        </div>
      </section>

      {/* 3. Marquee Strip of Blinking Status Tags */}
      <section aria-label="Live pipeline telemetry" className="border-y border-line bg-ink-950 py-5">
        <Marquee speed={36}>
          {STATUS_TAGS.map((t) => (
            <Badge key={t.label} tone={t.tone} dot blink className="px-3.5 py-1.5 text-[11px] normal-case">
              {t.label}
            </Badge>
          ))}
        </Marquee>
      </section>

      {/* 4. Intro Statement + AI Agent Intro */}
      <section id="security" className="bg-ink-900 py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <Reveal>
            <p className="eyebrow mb-6">01 // SOVEREIGNTY STATEMENT</p>
            <p className="max-w-4xl font-display text-display-md font-light leading-[1.08] text-mint-100">
              Public clouds index your life on someone else&apos;s servers.{" "}
              <span className="text-fog-400">
                Proteus keeps every byte, vector embedding, and AI prompt inside your own Docker stack—so
                intelligence never costs you custody.
              </span>
            </p>
          </Reveal>

          <div className="mt-20 grid items-center gap-8 lg:grid-cols-12">
            {/* Agent persona card */}
            <Reveal className="lg:col-span-5">
              <div className="relative overflow-hidden rounded-card border border-mint-500/30 bg-gradient-to-br from-mint-500/15 via-ink-600 to-ink-800 p-7 shadow-card">
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-mint-500 text-ink-500 shadow-glow-sm">
                    <Bot className="h-6 w-6" />
                  </span>
                  <Badge tone="mint" dot blink>
                    AGENT.ONLINE
                  </Badge>
                </div>
                <p className="mt-6 font-mono text-xs uppercase tracking-wider text-mint-200">
                  VAULT INTELLIGENCE AGENT
                </p>
                <p className="mt-2 text-xl font-normal leading-snug text-mint-50">
                  &ldquo;Hello, I am Proteus, the agent behind your vault.&rdquo;
                </p>
                <p className="mt-3 text-sm leading-relaxed text-fog-300">
                  I watch incoming uploads, extract text and OCR, maintain 768-dimensional memory chunks, and
                  answer questions with exact document citations.
                </p>
                <div className="mt-6 flex flex-wrap gap-2 font-mono text-[11px]">
                  <span className="rounded-md border border-line bg-ink-950/70 px-2.5 py-1 text-mint-200">
                    gemini / openai / local
                  </span>
                  <span className="rounded-md border border-line bg-ink-950/70 px-2.5 py-1 text-fog-300">
                    sse_stream: enabled
                  </span>
                </div>
              </div>
            </Reveal>

            {/* Big Autonomous. Private. Always searchable. heading */}
            <Reveal delay={0.1} className="lg:col-span-7 lg:pl-6">
              <p className="eyebrow mb-4">MEET YOUR VAULT AGENT</p>
              <h2 className="font-display text-display-lg font-light text-mint-50">
                Autonomous. Private.{" "}
                <span className="text-mint-500">Always searchable.</span>
              </h2>
              <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-fog-300">
                Drop a messy PDF scan or a fifty-page spec. Within seconds it is OCR&apos;d, chunked, and
                ready for semantic search—without a single packet leaving your network unless you choose an
                external model key.
              </p>
              <div className="mt-8 grid grid-cols-2 gap-4 border-t border-line pt-6 sm:grid-cols-3">
                <div>
                  <p className="font-mono text-xs text-mint-500">PDF · DOCX · OCR</p>
                  <p className="mt-1 text-xs text-fog-300">Automatic ingestion</p>
                </div>
                <div>
                  <p className="font-mono text-xs text-mint-500">HYBRID RETRIEVAL</p>
                  <p className="mt-1 text-xs text-fog-300">Vector + lexical recall</p>
                </div>
                <div>
                  <p className="font-mono text-xs text-mint-500">INLINE CITATIONS</p>
                  <p className="mt-1 text-xs text-fog-300">Zero unverified claims</p>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 5. Stats Section + Product Imagery */}
      <section className="border-t border-line bg-ink-700 py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <SectionHeading
            eyebrow="02 // PROVEN TELEMETRY"
            title="Engineered for speed, custody, and recall."
            description="Benchmarked for instant retrieval across personal archives and self-hosted team deployments."
          />

          <div className="mt-14 grid gap-6 lg:grid-cols-12">
            <div className="grid gap-6 sm:grid-cols-2 lg:col-span-7">
              <Card className="flex flex-col justify-between p-7">
                <span className="eyebrow">AVAILABILITY</span>
                <div className="mt-8">
                  <StatCounter value={99.9} decimals={1} suffix="%" className="font-display text-stat font-light text-mint-500" />
                  <p className="mt-2 text-sm text-fog-300">Containerized uptime with healthchecked Postgres, Redis & MinIO</p>
                </div>
              </Card>

              <Card className="flex flex-col justify-between p-7">
                <span className="eyebrow">RETRIEVAL VELOCITY</span>
                <div className="mt-8">
                  <StatCounter value={10} suffix="x" className="font-display text-stat font-light text-mint-50" />
                  <p className="mt-2 text-sm text-fog-300">Faster file discovery using semantic meaning vs manual folder digging</p>
                </div>
              </Card>

              <Card className="flex flex-col justify-between p-7">
                <span className="eyebrow">DATA LEAKAGE</span>
                <div className="mt-8">
                  <StatCounter value={0} className="font-display text-stat font-light text-mint-50" />
                  <p className="mt-2 text-sm text-fog-300">Third-party access to your raw object bucket and metadata index</p>
                </div>
              </Card>

              <Card className="flex flex-col justify-between border-mint-500/30 bg-mint-500/10 p-7">
                <span className="eyebrow text-mint-200">INFRASTRUCTURE</span>
                <div className="mt-8">
                  <StatCounter value={100} suffix="%" className="font-display text-stat font-light text-mint-500" />
                  <p className="mt-2 text-sm text-mint-100/80">Self-hosted via a single docker compose up command</p>
                </div>
              </Card>
            </div>

            {/* Product Mockup Visual */}
            <Card padded={false} className="flex flex-col justify-between overflow-hidden lg:col-span-5">
              <div className="border-b border-line bg-ink-950/70 px-6 py-4 flex items-center justify-between">
                <span className="font-mono text-xs text-mint-200">VAULT.TELEMETRY // LIVE PREVIEW</span>
                <Badge tone="mint" dot>
                  ENCRYPTED
                </Badge>
              </div>
              <div className="flex-1 p-6 space-y-5 bg-ink-900/60">
                <div className="rounded-2xl border border-line bg-ink-600/70 p-4">
                  <div className="flex items-center justify-between text-xs font-mono text-fog-300">
                    <span>STORAGE QUOTA ALLOCATION</span>
                    <span className="text-mint-500">312 MB / 1.0 GB</span>
                  </div>
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-ink-950">
                    <div className="h-full w-[31%] rounded-full bg-mint-500 shadow-glow-sm" />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 text-center font-mono">
                  <div className="rounded-btn border border-line bg-ink-800 p-3">
                    <p className="text-lg text-mint-50">128</p>
                    <p className="text-[10px] text-fog-400">CHUNKS</p>
                  </div>
                  <div className="rounded-btn border border-line bg-ink-800 p-3">
                    <p className="text-lg text-mint-500">768d</p>
                    <p className="text-[10px] text-fog-400">VECTORS</p>
                  </div>
                  <div className="rounded-btn border border-line bg-ink-800 p-3">
                    <p className="text-lg text-mint-50">12ms</p>
                    <p className="text-[10px] text-fog-400">QUERY</p>
                  </div>
                </div>

                <div className="rounded-2xl border border-line bg-ink-950/80 p-4 font-mono text-xs space-y-2">
                  <p className="text-fog-400">$ proteus query &quot;find my OS scheduling notes&quot;</p>
                  <p className="text-mint-500">→ hit: operating_systems_final.txt (score 0.91)</p>
                  <p className="text-mint-100/80">→ snippet: &quot;Round-robin CPU scheduling &amp; mutexes...&quot;</p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* 6. Three-part Store / Index / Ask Section */}
      <section id="how-it-works" className="border-t border-line bg-ink-900 py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <SectionHeading
            align="center"
            eyebrow="03 // HOW IT WORKS"
            title="Store. Index. Ask."
            description="Three deterministic stages turn raw uploads into a private knowledge engine."
          />

          <div className="mt-16 space-y-10">
            {STORE_INDEX_ASK.map((item, idx) => {
              const reversed = idx % 2 === 1;
              return (
                <Reveal key={item.title}>
                  <div className="overflow-hidden rounded-card border border-line bg-ink-800 shadow-card">
                    {/* Sticky-style header bar */}
                    <div className="flex items-center justify-between border-b border-line bg-ink-600/75 px-6 py-4 backdrop-blur-md sm:px-10">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs text-mint-500">{item.step}</span>
                        <span className="h-3.5 w-px bg-line-strong" />
                        <span className="font-display text-2xl font-light text-mint-50">{item.title}</span>
                      </div>
                      <span className="font-mono text-xs text-fog-400">{item.tag}</span>
                    </div>

                    <div className="grid items-center gap-10 p-6 sm:p-10 lg:grid-cols-12">
                      <div className={reversed ? "lg:col-span-7 lg:order-2" : "lg:col-span-7"}>
                        <p className="text-xl font-light leading-snug text-mint-100 sm:text-2xl">{item.lead}</p>

                        <div className="mt-7 space-y-4">
                          {item.features.map((f) => (
                            <div key={f.heading} className="border-l-2 border-mint-500/50 pl-4">
                              <p className="text-sm font-semibold text-mint-50">
                                {f.heading}{" "}
                                <span className="font-normal text-fog-300">{f.body}</span>
                              </p>
                            </div>
                          ))}
                        </div>

                        <ul className="mt-7 grid gap-2.5 border-t border-line pt-6 sm:grid-cols-3">
                          {item.bullets.map((b) => (
                            <li key={b} className="flex items-start gap-2 text-xs text-mint-100/80">
                              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mint-500" />
                              <span>{b}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className={reversed ? "lg:col-span-5 lg:order-1" : "lg:col-span-5"}>
                        <StepMockup type={item.mockupType} />
                      </div>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. Platform Section — 6 Feature Cards */}
      <section id="features" className="border-t border-line bg-ink-800 py-24 sm:py-32 grid-texture">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <SectionHeading
            align="center"
            eyebrow="04 // PROTEUS PLATFORM"
            title="Every primitive of a modern private cloud."
            description="No bolt-on plugins. Object storage, vector retrieval, sharing, and access control ship in one cohesive stack."
          />

          <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PLATFORM_CARDS.map((card, i) => {
              const Icon = card.icon;
              return (
                <Reveal key={card.title} delay={i * 0.04}>
                  <Card interactive className="group flex h-full flex-col justify-between p-7">
                    <div className="flex items-start justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-ink-800 text-mint-500 transition-colors group-hover:border-mint-500/40">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-fog-400 transition-all duration-300 group-hover:border-mint-500 group-hover:bg-mint-500 group-hover:text-ink-500">
                        <ArrowUpRight className="h-4 w-4" />
                      </span>
                    </div>

                    <div className="mt-12">
                      <p className="font-mono text-[10px] uppercase tracking-widest text-fog-400">{card.code}</p>
                      <h3 className="mt-1.5 font-display text-2xl font-light text-mint-50 transition-colors group-hover:text-mint-500">
                        {card.title}
                      </h3>
                      <p className="mt-3 text-sm leading-relaxed text-fog-300">{card.desc}</p>
                    </div>
                  </Card>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. Social Proof / Use-Case Section + Self-Hosted Editions (#pricing) */}
      <section className="border-t border-line bg-ink-900 py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <SectionHeading
            eyebrow="05 // FIELD DEPLOYMENTS"
            title="Built for people who read the threat model."
          />

          <div className="mt-14 grid gap-6 lg:grid-cols-3">
            {USE_CASES.map((uc, i) => (
              <Reveal key={uc.tag} delay={i * 0.06}>
                <Card interactive className="flex h-full flex-col justify-between p-7">
                  <div>
                    <Badge tone="mint">{uc.tag}</Badge>
                    <div className="mt-7 border-b border-line pb-6">
                      <p className="font-display text-5xl font-light tracking-tight text-mint-500">{uc.stat}</p>
                      <p className="mt-1.5 font-mono text-xs text-fog-300">{uc.statLabel}</p>
                    </div>
                    <p className="mt-6 text-sm leading-relaxed text-mint-100/85">&ldquo;{uc.quote}&rdquo;</p>
                  </div>
                  <p className="mt-6 font-mono text-[11px] text-fog-400">{uc.author}</p>
                </Card>
              </Reveal>
            ))}
          </div>

          {/* Self-hosted open pricing strip */}
          <div id="pricing" className="mt-20 rounded-card border border-line bg-ink-600/50 p-8 sm:p-10">
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <p className="eyebrow mb-3">06 // TRANSPARENT LICENSING</p>
                <h3 className="font-display text-display-md font-light text-mint-50">
                  $0 forever on your own metal.
                </h3>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-fog-300">
                  Deploy unlimited users, buckets, and vector chunks with Docker Compose. Bring your own
                  Gemini or OpenAI-compatible key—or run completely offline with built-in local retrieval.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 lg:col-span-5 lg:justify-end">
                <Badge tone="mint" dot>
                  DOCKER COMPOSE READY
                </Badge>
                <LinkButton to={primaryTarget} size="lg" arrow>
                  Deploy Your Vault
                </LinkButton>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 9. Large Closing CTA + Looping Terminal Animation */}
      <section className="border-t border-line bg-ink-950 py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="eyebrow mb-5">READY WHEN YOU ARE</p>
              <h2 className="font-display text-display-lg font-light text-mint-50">
                Take control of your files{" "}
                <span className="text-mint-500">before someone else does.</span>
              </h2>
              <p className="mt-6 max-w-lg text-[17px] leading-relaxed text-fog-300">
                Spin up your private vault in under a minute, upload your first folder, and experience instant
                cited answers across everything you own.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <LinkButton to={user ? "/dashboard" : "/auth?mode=register"} size="lg" arrow>
                  {user ? "Open Dashboard" : "Create Private Account"}
                </LinkButton>
                <LinkButton to="/auth" variant="secondary" size="lg">
                  Sign In
                </LinkButton>
              </div>
            </div>

            <div className="lg:col-span-6">
              <TerminalBlock lines={TERMINAL_LINES} title="proteus-agent — daemon.ts" />
            </div>
          </div>
        </div>
      </section>

      {/* 10. Footer */}
      <footer className="relative border-t border-line bg-ink-900 pt-16 pb-10">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid gap-10 pb-12 sm:grid-cols-2 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Logo />
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-fog-300">
                Self-hosted personal cloud storage and retrieval-augmented intelligence. Built with FastAPI,
                PostgreSQL pgvector, MinIO, and React.
              </p>
              <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-mint-500/35 bg-mint-500/10 px-3.5 py-1.5 font-mono text-[11px] text-mint-200">
                <ShieldCheck className="h-3.5 w-3.5 text-mint-500" />
                <span>Self-hosted · Open</span>
              </div>
            </div>

            <div className="lg:col-span-2">
              <p className="eyebrow mb-4">PLATFORM</p>
              <ul className="space-y-2.5 text-sm text-fog-300">
                <li>
                  <a href="#features" className="hover:text-mint-50">
                    Features
                  </a>
                </li>
                <li>
                  <a href="#how-it-works" className="hover:text-mint-50">
                    Store / Index / Ask
                  </a>
                </li>
                <li>
                  <a href="#security" className="hover:text-mint-50">
                    Architecture
                  </a>
                </li>
                <li>
                  <a href="#pricing" className="hover:text-mint-50">
                    Self-Hosted
                  </a>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-2">
              <p className="eyebrow mb-4">APPLICATION</p>
              <ul className="space-y-2.5 text-sm text-fog-300">
                <li>
                  <Link to="/dashboard" className="hover:text-mint-50">
                    Vault Dashboard
                  </Link>
                </li>
                <li>
                  <Link to="/shared" className="hover:text-mint-50">
                    Shared Links
                  </Link>
                </li>
                <li>
                  <Link to="/settings" className="hover:text-mint-50">
                    Settings
                  </Link>
                </li>
                <li>
                  <a href="/docs" target="_blank" rel="noreferrer" className="hover:text-mint-50">
                    OpenAPI Docs
                  </a>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-3">
              <p className="eyebrow mb-4">CONNECT</p>
              <div className="flex items-center gap-2.5">
                {[
                  { label: "GitHub", glyph: "GH", href: "#features" },
                  { label: "X / Twitter", glyph: "𝕏", href: "#how-it-works" },
                  { label: "Security", glyph: "SEC", href: "#security" },
                ].map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    aria-label={s.label}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-ink-600 font-mono text-[11px] text-mint-100 transition-all hover:scale-105 hover:border-mint-500 hover:text-mint-500"
                  >
                    {s.glyph}
                  </a>
                ))}
              </div>
              <p className="mt-4 font-mono text-[11px] text-fog-400">
                <Lock className="mr-1 inline h-3 w-3 text-mint-500" />
                Zero telemetry · Local-first
              </p>
            </div>
          </div>

          {/* Bottom bar with Console.log corner detail */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 font-mono text-xs text-fog-400">
            <span>© {new Date().getFullYear()} Proteus. Self-hosted personal cloud.</span>

            <div className="relative">
              <button
                type="button"
                onClick={() => setConsoleOpen((v) => !v)}
                className="inline-flex items-center gap-2 rounded-btn border border-line bg-ink-950 px-3 py-1.5 text-[11px] text-mint-200 transition-colors hover:border-mint-500/50"
              >
                <Terminal className="h-3.5 w-3.5 text-mint-500" />
                <span>Console.log</span>
                <span className="h-1.5 w-1.5 rounded-full bg-mint-500 animate-blink" />
              </button>

              {consoleOpen && (
                <div className="absolute bottom-11 right-0 z-30 w-80 rounded-2xl border border-line-strong bg-ink-950 p-4 text-[11px] shadow-card">
                  <div className="flex items-center justify-between border-b border-line pb-2 text-mint-200">
                    <span>Console.log // runtime</span>
                    <button type="button" onClick={() => setConsoleOpen(false)} aria-label="Close console">
                      <X className="h-3.5 w-3.5 text-fog-400 hover:text-mint-50" />
                    </button>
                  </div>
                  <div className="mt-2.5 space-y-1 text-fog-300">
                    <p>&gt; surface: <span className="text-mint-500">#0b191b / #5eff88</span></p>
                    <p>&gt; rag_engine: <span className="text-mint-200">pgvector + sse</span></p>
                    <p>&gt; storage: <span className="text-mint-200">s3-compatible</span></p>
                    <p className="text-mint-500">&gt; status: nominal ✓</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
