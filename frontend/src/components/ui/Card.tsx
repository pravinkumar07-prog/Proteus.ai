import { cn } from "../../lib/motion";

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  padded?: boolean;
}

export function Card({ interactive, padded = true, className, children, ...rest }: CardProps) {
  return (
    <div
      className={cn(
        "surface relative rounded-card shadow-card",
        padded && "p-6",
        interactive &&
          "transition-all duration-500 ease-out-expo hover:-translate-y-0.5 hover:border-mint-500/30 hover:shadow-[0_0_0_1px_rgba(94,255,136,0.18),0_24px_60px_-28px_rgba(94,255,136,0.35)]",
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}
