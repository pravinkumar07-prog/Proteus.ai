import { useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Html, OrbitControls, RoundedBox, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { formatBytes } from "../lib/device";
import type { FileItem, FolderItem } from "../types";

interface Explorer3DProps {
  folders: FolderItem[];
  files: FileItem[];
  onOpenFolder: (folder: FolderItem) => void;
  onOpenFile: (file: FileItem) => void;
}

function FolderCube({
  folder,
  position,
  onClick,
}: {
  folder: FolderItem;
  position: [number, number, number];
  onClick: () => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  useFrame((_, delta) => {
    if (!meshRef.current) return;
    meshRef.current.rotation.y += delta * (hovered ? 0.9 : 0.28);
    meshRef.current.rotation.x += delta * 0.12;
    const s = hovered ? 1.18 : 1;
    meshRef.current.scale.lerp(new THREE.Vector3(s, s, s), 0.12);
  });

  const accent = folder.color || "#5eff88";

  return (
    <Float speed={1.8} floatIntensity={0.4}>
      <group position={position}>
        <mesh
          ref={meshRef}
          onClick={(e) => {
            e.stopPropagation();
            onClick();
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            setHovered(false);
            document.body.style.cursor = "auto";
          }}
        >
          <boxGeometry args={[1.0, 1.0, 1.0]} />
          <meshStandardMaterial
            color="#0e1f22"
            emissive={accent}
            emissiveIntensity={hovered ? 0.9 : 0.4}
            roughness={0.25}
            metalness={0.7}
          />
        </mesh>
        <mesh scale={1.1}>
          <boxGeometry args={[1.0, 1.0, 1.0]} />
          <meshBasicMaterial color={accent} wireframe transparent opacity={hovered ? 0.85 : 0.35} />
        </mesh>
        <Html position={[0, -0.95, 0]} center distanceFactor={9} style={{ pointerEvents: "none" }}>
          <div className="whitespace-nowrap rounded-full border border-mint-500/40 bg-ink-950/90 px-2.5 py-0.5 font-mono text-[11px] text-mint-100">
            /{folder.name}
          </div>
        </Html>
      </group>
    </Float>
  );
}

function OrbitingFileCard({
  file,
  index,
  total,
  onClick,
}: {
  file: FileItem;
  index: number;
  total: number;
  onClick: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  const angleOffset = (index / Math.max(total, 1)) * Math.PI * 2;
  const radius = 3.3 + (index % 2) * 0.85;
  const yBase = ((index % 3) - 1) * 0.85;

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.getElapsedTime() * 0.14 + angleOffset;
    groupRef.current.position.x = Math.cos(t) * radius;
    groupRef.current.position.z = Math.sin(t) * radius;
    groupRef.current.position.y = yBase + Math.sin(t * 2) * 0.15;
    groupRef.current.lookAt(0, yBase, 0);
    const s = hovered ? 1.15 : 1;
    groupRef.current.scale.lerp(new THREE.Vector3(s, s, s), 0.12);
  });

  return (
    <group ref={groupRef}>
      <RoundedBox
        args={[1.25, 1.5, 0.06]}
        radius={0.08}
        smoothness={3}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = "auto";
        }}
      >
        <meshStandardMaterial
          color="#0e1f22"
          emissive="#5eff88"
          emissiveIntensity={hovered ? 0.75 : 0.22}
          roughness={0.3}
          metalness={0.6}
        />
      </RoundedBox>
      <Html position={[0, 0, 0.08]} center distanceFactor={9} style={{ pointerEvents: "none" }}>
        <div className="w-28 rounded-xl border border-mint-500/35 bg-ink-950/90 p-2 text-center">
          <div className="truncate text-[11px] font-medium text-mint-50">{file.name}</div>
          <div className="mt-0.5 font-mono text-[9px] text-fog-300">
            {formatBytes(file.size_bytes)} · v{file.current_version}
          </div>
        </div>
      </Html>
    </group>
  );
}

export function Explorer3D({ folders, files, onOpenFolder, onOpenFile }: Explorer3DProps) {
  const folderPositions = folders.map((_, idx): [number, number, number] => {
    const count = folders.length;
    if (count === 1) return [0, 0.2, 0];
    const angle = (idx / count) * Math.PI * 2;
    const r = Math.min(2.0, 1.1 + count * 0.16);
    return [Math.cos(angle) * r, 0.2, Math.sin(angle) * r];
  });

  return (
    <div className="relative h-[430px] w-full overflow-hidden rounded-card border border-line bg-ink-950 shadow-card">
      <div className="pointer-events-none absolute left-4 top-3.5 z-10 inline-flex items-center gap-2 rounded-full border border-line bg-ink-900/85 px-3 py-1 font-mono text-[10.5px] uppercase text-mint-200">
        <span className="h-1.5 w-1.5 rounded-full bg-mint-500 animate-blink" />
        3D SPATIAL TOPOLOGY · DRAG TO ORBIT
      </div>

      <Canvas camera={{ position: [0, 3.1, 7.5], fov: 46 }} dpr={[1, 1.5]}>
        <color attach="background" args={["#050c0d"]} />
        <ambientLight intensity={0.6} />
        <pointLight position={[6, 8, 6]} intensity={2.2} color="#5eff88" />
        <pointLight position={[-6, -4, 5]} intensity={1.2} color="#98feb8" />
        <gridHelper args={[16, 20, "#1a3439", "#0e1f22"]} position={[0, -2.0, 0]} />

        {folders.map((folder, idx) => (
          <FolderCube
            key={folder.id}
            folder={folder}
            position={folderPositions[idx]}
            onClick={() => onOpenFolder(folder)}
          />
        ))}

        {files.slice(0, 18).map((file, idx) => (
          <OrbitingFileCard
            key={file.id}
            file={file}
            index={idx}
            total={Math.min(files.length, 18)}
            onClick={() => onOpenFile(file)}
          />
        ))}

        <Sparkles count={55} scale={10} size={1.6} speed={0.3} color="#5eff88" />
        <OrbitControls enablePan={false} minDistance={4} maxDistance={14} />
      </Canvas>
    </div>
  );
}
