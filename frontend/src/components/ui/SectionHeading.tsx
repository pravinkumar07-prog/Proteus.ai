import { motion } from "framer-motion";
import { cn, useReducedMotion } from "../../lib/motion";

interface SectionHeadingProps {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  align?: "left" | "center";
  size?: "lg" | "md";
  className?: string;
}

export function SectionHeading({ eyebrow, title, description, align = "left", size = "lg", className }: SectionHeadingProps) {
  return (
    <div className={cn(align === "center" && "mx-auto text-center", "max-w-3xl", className)}>
      {eyebrow && (
        <Reveal>
          <p className={cn("eyebrow mb-5 inline-flex items-center gap-2", align === "center" && "justify-center")}>
            <span className="h-1.5 w-1.5 rounded-sm bg-mint-500" />
            {eyebrow}
          </p>
        </Reveal>
      )}
      <Reveal delay={0.05}>
        <h2 className={cn("font-display font-light text-mint-50", size === "lg" ? "text-display-lg" : "text-display-md")}>{title}</h2>
      </Reveal>
      {description && (
        <Reveal delay={0.1}>
          <p className={cn("mt-5 text-[17px] leading-relaxed text-fog-300", align === "center" && "mx-auto max-w-xl")}>{description}</p>
        </Reveal>
      )}
    </div>
  );
}

interface RevealProps {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}

export function Reveal({ children, delay = 0, y = 24, className }: RevealProps) {
  const reduced = useReducedMotion();
  if (reduced) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.9, delay, ease: [0.23, 1, 0.32, 1] }}
    >
      {children}
    </motion.div>
  );
}

/** Staggered character-by-character reveal used for hero headlines. */
export function SplitText({ text, className, delay = 0 }: { text: string; className?: string; delay?: number }) {
  const reduced = useReducedMotion();
  const words = text.split(" ");
  if (reduced) return <span className={className}>{text}</span>;
  let charCount = 0;
  return (
    <span className={className} aria-label={text}>
      {words.map((word, wi) => (
        <span key={wi} className="inline-block whitespace-nowrap" aria-hidden>
          {word.split("").map((ch, ci) => {
            const idx = charCount++;
            return (
              <span key={ci} className="inline-block overflow-hidden align-bottom pb-[0.08em]">
                <motion.span
                  className="inline-block"
                  initial={{ y: "110%", opacity: 0 }}
                  animate={{ y: "0%", opacity: 1 }}
                  transition={{ duration: 0.8, delay: delay + idx * 0.022, ease: [0.23, 1, 0.32, 1] }}
                >
                  {ch}
                </motion.span>
              </span>
            );
          })}
          {wi < words.length - 1 && <span className="inline-block">&nbsp;</span>}
        </span>
      ))}
    </span>
  );
}
