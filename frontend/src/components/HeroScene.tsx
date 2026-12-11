import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

const MINT = new THREE.Color("#5eff88");

function DataSphere() {
  const group = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (!group.current) return;
    group.current.rotation.y += delta * 0.12;
    group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, state.pointer.y * 0.3, 0.04);
    group.current.position.x = THREE.MathUtils.lerp(group.current.position.x, state.pointer.x * 0.35, 0.03);
    if (inner.current) inner.current.rotation.z -= delta * 0.08;
  });

  return (
    <group ref={group}>
      <mesh>
        <icosahedronGeometry args={[1.9, 3]} />
        <meshBasicMaterial color={MINT} wireframe transparent opacity={0.16} />
      </mesh>
      <mesh ref={inner} scale={0.72}>
        <icosahedronGeometry args={[1.9, 1]} />
        <meshBasicMaterial color={MINT} wireframe transparent opacity={0.32} />
      </mesh>
      <mesh scale={0.28}>
        <sphereGeometry args={[1.9, 32, 32]} />
        <meshBasicMaterial color={MINT} transparent opacity={0.85} />
      </mesh>
      <mesh rotation={[Math.PI / 2.4, 0, 0]}>
        <torusGeometry args={[2.55, 0.006, 8, 160]} />
        <meshBasicMaterial color={MINT} transparent opacity={0.45} />
      </mesh>
      <mesh rotation={[Math.PI / 1.8, 0.4, 0]}>
        <torusGeometry args={[2.95, 0.004, 8, 160]} />
        <meshBasicMaterial color={MINT} transparent opacity={0.25} />
      </mesh>
    </group>
  );
}

function ParticleField({ count = 900 }: { count?: number }) {
  const points = useRef<THREE.Points>(null);
  const { positions, base } = useMemo(() => {
    const p = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 3 + Math.random() * 5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      p[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      p[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.6;
      p[i * 3 + 2] = r * Math.cos(phi);
    }
    return { positions: p, base: p.slice() };
  }, [count]);

  useFrame((state) => {
    const pts = points.current;
    if (!pts) return;
    const t = state.clock.getElapsedTime();
    const arr = pts.geometry.attributes.position.array as Float32Array;
    const mx = state.pointer.x * 4;
    const my = state.pointer.y * 2.5;
    for (let i = 0; i < count; i++) {
      const ix = i * 3;
      const bx = base[ix];
      const by = base[ix + 1];
      const dx = bx - mx;
      const dy = by - my;
      const d = Math.sqrt(dx * dx + dy * dy) + 0.001;
      const push = Math.max(0, 1.4 - d) * 0.5; // repel around cursor
      arr[ix] = bx + (dx / d) * push;
      arr[ix + 1] = by + (dy / d) * push + Math.sin(t * 0.6 + i) * 0.02;
    }
    pts.geometry.attributes.position.needsUpdate = true;
    pts.rotation.y = t * 0.02;
  });

  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color={MINT} size={0.025} sizeAttenuation transparent opacity={0.7} depthWrite={false} />
    </points>
  );
}

export default function HeroScene() {
  return (
    <Canvas camera={{ position: [0, 0, 7], fov: 45 }} dpr={[1, 1.5]} gl={{ antialias: true, powerPreference: "high-performance" }}>
      <fog attach="fog" args={["#061217", 6, 14]} />
      <DataSphere />
      <ParticleField />
    </Canvas>
  );
}
