import { cn } from "../../lib/motion";

interface MarqueeProps {
  children: React.ReactNode;
  className?: string;
  reverse?: boolean;
  speed?: number; // seconds per loop
}

/** Seamless infinite marquee with edge fade masks. Pauses on hover. */
export function Marquee({ children, className, reverse, speed = 40 }: MarqueeProps) {
  return (
    <div className={cn("group fade-x relative flex overflow-hidden", className)}>
      <div
        className="flex w-max shrink-0 animate-marquee items-center group-hover:[animation-play-state:paused]"
        style={{ animationDuration: `${speed}s`, animationDirection: reverse ? "reverse" : "normal" }}
        aria-hidden={false}
      >
        <div className="flex shrink-0 items-center gap-3 pr-3">{children}</div>
        <div className="flex shrink-0 items-center gap-3 pr-3" aria-hidden>
          {children}
        </div>
      </div>
    </div>
  );
}
