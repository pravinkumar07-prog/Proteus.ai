import { forwardRef } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { cn } from "../../lib/motion";

type Variant = "primary" | "secondary" | "ghost" | "dark";
type Size = "sm" | "md" | "lg";

interface BaseProps {
  variant?: Variant;
  size?: Size;
  arrow?: boolean;
  icon?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

const variants: Record<Variant, string> = {
  primary:
    "bg-mint-500 text-ink-500 border border-mint-500 hover:bg-mint-200 hover:shadow-glow",
  secondary:
    "bg-transparent text-mint-100 border border-line-strong hover:border-mint-500/70 hover:text-mint-50 hover:shadow-glow-sm",
  ghost: "bg-transparent text-mint-100/80 border border-transparent hover:bg-mint-500/10 hover:text-mint-50",
  dark: "bg-ink-500 text-mint-100 border border-ink-500 hover:bg-ink-600",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-12 px-6 text-[15px] gap-2.5",
};

function Inner({ arrow, icon, children }: Pick<BaseProps, "arrow" | "icon" | "children">) {
  return (
    <>
      {icon && <span className="shrink-0 [&>svg]:h-4 [&>svg]:w-4">{icon}</span>}
      <span className="font-medium tracking-tight">{children}</span>
      {arrow && (
        <span className="relative inline-flex h-4 w-4 overflow-hidden">
          <ArrowRight className="absolute h-4 w-4 transition-transform duration-500 ease-out-expo group-hover:translate-x-5" />
          <ArrowRight className="absolute h-4 w-4 -translate-x-5 transition-transform duration-500 ease-out-expo group-hover:translate-x-0" />
        </span>
      )}
    </>
  );
}

const base =
  "group relative inline-flex select-none items-center justify-center whitespace-nowrap rounded-full transition-all duration-300 ease-out-expo disabled:pointer-events-none disabled:opacity-40";

type ButtonProps = BaseProps & React.ButtonHTMLAttributes<HTMLButtonElement>;

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", arrow, icon, className, children, ...rest },
  ref
) {
  return (
    <button ref={ref} className={cn(base, variants[variant], sizes[size], className)} {...rest}>
      <Inner arrow={arrow} icon={icon}>
        {children}
      </Inner>
    </button>
  );
});

type LinkButtonProps = BaseProps & { to: string; external?: boolean };

export function LinkButton({ variant = "primary", size = "md", arrow, icon, className, children, to, external }: LinkButtonProps) {
  const cls = cn(base, variants[variant], sizes[size], className);
  if (external) {
    return (
      <a href={to} target="_blank" rel="noreferrer" className={cls}>
        <Inner arrow={arrow} icon={icon}>
          {children}
        </Inner>
      </a>
    );
  }
  return (
    <Link to={to} className={cls}>
      <Inner arrow={arrow} icon={icon}>
        {children}
      </Inner>
    </Link>
  );
}
