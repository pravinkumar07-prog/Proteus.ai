import { Suspense, lazy } from "react";
import { useAppStore } from "../store/authStore";
import { useReducedMotion } from "../lib/motion";

const HeroScene = lazy(() => import("./HeroScene"));

function Fallback2D() {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
      <div className="h-[440px] w-[440px] rounded-full bg-mint-500/10 blur-[110px]" />
      <svg
        viewBox="0 0 400 400"
        className="absolute h-[380px] w-[380px] opacity-35"
        aria-hidden
      >
        <circle cx="200" cy="200" r="150" fill="none" stroke="#5eff88" strokeWidth="0.75" strokeDasharray="3 5" />
        <circle cx="200" cy="200" r="108" fill="none" stroke="#5eff88" strokeWidth="0.75" opacity="0.6" />
        <circle cx="200" cy="200" r="64" fill="none" stroke="#5eff88" strokeWidth="1" opacity="0.8" />
        <ellipse cx="200" cy="200" rx="170" ry="58" fill="none" stroke="#98feb8" strokeWidth="0.6" opacity="0.45" />
        <circle cx="200" cy="200" r="14" fill="#5eff88" opacity="0.8" />
      </svg>
    </div>
  );
}

export function LandingScene3D() {
  const reduced3D = useAppStore((s) => s.reduced3D);
  const reducedMotion = useReducedMotion();

  if (reduced3D || reducedMotion) {
    return <Fallback2D />;
  }

  return (
    <div className="pointer-events-none absolute inset-0 opacity-85" aria-hidden>
      <Suspense fallback={<Fallback2D />}>
        <HeroScene />
      </Suspense>
    </div>
  );
}
