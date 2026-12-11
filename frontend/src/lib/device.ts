/**
 * Detects mobile screens, reduced-motion preferences, or low-end hardware
 * so 3D scenes automatically fall back to a lightweight neon mode.
 */
export function detectLowEndOrMobile(): boolean {
  if (typeof window === "undefined") return false;
  const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const isSmallScreen = window.innerWidth < 768;
  const lowCores = typeof navigator !== "undefined" && navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2;

  let webglAvailable = true;
  try {
    const canvas = document.createElement("canvas");
    webglAvailable = !!(
      window.WebGLRenderingContext &&
      (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    webglAvailable = false;
  }

  return Boolean(prefersReduced || isSmallScreen || lowCores || !webglAvailable);
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / Math.pow(1024, idx);
  return `${val.toFixed(val >= 10 || idx === 0 ? 0 : 1)} ${units[idx]}`;
}
