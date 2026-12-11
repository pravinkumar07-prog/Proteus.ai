import { useEffect, useState } from "react";
import { useAppStore } from "../store/authStore";

export function CursorGlow() {
  const reduced3D = useAppStore((s) => s.reduced3D);
  const [pos, setPos] = useState({ x: -300, y: -300 });

  useEffect(() => {
    if (reduced3D) return;
    const onMove = (e: MouseEvent) => {
      setPos({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [reduced3D]);

  if (reduced3D) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-30 transition-opacity duration-300"
      style={{
        background: `radial-gradient(280px circle at ${pos.x}px ${pos.y}px, rgba(0, 245, 255, 0.09), rgba(255, 0, 229, 0.04) 45%, transparent 72%)`,
      }}
    />
  );
}
