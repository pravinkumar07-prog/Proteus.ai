import { cn } from "../../lib/motion";

type Tone = "mint" | "neutral" | "warn" | "alert" | "solid";

const tones: Record<Tone, string> = {
  mint: "border-mint-500/30 bg-mint-500/10 text-mint-200",
  neutral: "border-line bg-ink-500/70 text-fog-300",
  warn: "border-warn/30 bg-warn/10 text-warn",
  alert: "border-alert/30 bg-alert/10 text-alert",
  solid: "border-mint-500 bg-mint-500 text-ink-500",
};

interface BadgeProps {
  tone?: Tone;
  dot?: boolean;
  blink?: boolean;
  className?: string;
  children: React.ReactNode;
}

export function Badge({ tone = "neutral", dot, blink, className, children }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 font-mono text-[10.5px] uppercase leading-none tracking-wider",
        tones[tone],
        className
      )}
    >
      {dot && <span className={cn("h-1.5 w-1.5 rounded-full bg-current", blink && "animate-blink")} />}
      {children}
    </span>
  );
}

export function statusTone(status: string): Tone {
  if (status === "indexed") return "mint";
  if (status === "failed") return "alert";
  return "warn";
}
