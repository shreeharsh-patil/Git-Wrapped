"use client";
/* eslint-disable react-hooks/immutability -- three.js objects, refs and the camera are mutated by design inside the R3F render loop. */

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { RepoSummary } from "@/lib/types";
import { languageColor } from "@/lib/language-colors";
import { clamp, seededRandom } from "@/lib/utils";

function buildLayout(repos: RepoSummary[]) {
  const rng = seededRandom(42);
  const columns = Math.max(3, Math.ceil(Math.sqrt(repos.length * 1.5)));
  const rows = Math.ceil(repos.length / columns);
  const spacing = 1.28;

  return repos.map((repo, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const x = (column - (columns - 1) / 2) * spacing + (rng() - 0.5) * 0.13;
    const z = (row - (rows - 1) / 2) * spacing + (rng() - 0.5) * 0.13;
    const commits = repo.commitsInYear ?? 0;
    const height = clamp(0.4 + Math.log10(repo.stars + 1) * 0.9 + Math.log10(commits + 1) * 0.5, 0.35, 4.4);
    return {
      repo,
      position: [x, 0, z] as [number, number, number],
      height,
      color: languageColor(repo.language ?? "Unknown"),
    };
  });
}

function Monolith({
  position,
  height,
  color,
}: {
  position: [number, number, number];
  height: number;
  color: string;
}) {
  return (
    <group position={position}>
      <mesh position={[0, height / 2, 0]}>
        <boxGeometry args={[0.62, height, 0.62]} />
        <meshStandardMaterial color={color} roughness={0.32} metalness={0.55} emissive={color} emissiveIntensity={0.16} />
      </mesh>
      <mesh position={[0, height + 0.015, 0]}>
        <boxGeometry args={[0.66, 0.03, 0.66]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Stars() {
  const positions = useMemo(() => {
    const rng = seededRandom(7);
    const array = new Float32Array(360 * 3);
    for (let index = 0; index < 360; index += 1) {
      array[index * 3] = (rng() - 0.5) * 46;
      array[index * 3 + 1] = rng() * 18 - 1;
      array[index * 3 + 2] = (rng() - 0.5) * 46;
    }
    return array;
  }, []);

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#b9c4b0" size={0.055} sizeAttenuation transparent opacity={0.55} depthWrite={false} />
    </points>
  );
}

function UniverseGroup({ repos, active }: { repos: RepoSummary[]; active: boolean }) {
  const group = useRef<THREE.Group>(null);
  const { gl, camera, invalidate } = useThree();
  const target = useRef({ x: 0.12, y: 0 });
  const dragging = useRef(false);
  const last = useRef({ x: 0, y: 0 });
  const layout = useMemo(() => buildLayout(repos), [repos]);

  useEffect(() => {
    camera.position.set(8.5, 7, 11);
    camera.lookAt(0, 1, 0);
  }, [camera]);

  useEffect(() => {
    if (active) invalidate();
  }, [active, invalidate]);

  useEffect(() => {
    const element = gl.domElement;
    element.style.cursor = "grab";
    element.style.touchAction = "pan-y";

    const down = (event: PointerEvent) => {
      dragging.current = true;
      last.current = { x: event.clientX, y: event.clientY };
      element.style.cursor = "grabbing";
    };
    const move = (event: PointerEvent) => {
      if (!dragging.current) return;
      target.current.y += (event.clientX - last.current.x) * 0.006;
      target.current.x = clamp(target.current.x + (event.clientY - last.current.y) * 0.0035, -0.22, 0.8);
      last.current = { x: event.clientX, y: event.clientY };
    };
    const up = () => {
      dragging.current = false;
      element.style.cursor = "grab";
    };

    element.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      element.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [gl]);

  useFrame((state, delta) => {
    if (!active) return;
    if (!dragging.current) target.current.y += Math.min(delta, 0.05) * 0.07;
    if (group.current) {
      group.current.rotation.y += (target.current.y - group.current.rotation.y) * 0.06;
      group.current.rotation.x += (target.current.x - group.current.rotation.x) * 0.06;
    }
    const { pointer } = state;
    const desiredX = 8.5 + pointer.x * 0.8;
    const desiredY = 7 + pointer.y * 0.45;
    camera.position.x += (desiredX - camera.position.x) * 0.04;
    camera.position.y += (desiredY - camera.position.y) * 0.04;
    camera.lookAt(0, 1, 0);
  });

  return (
    <group ref={group}>
      {layout.map((entry) => (
        <Monolith key={entry.repo.fullName} position={entry.position} height={entry.height} color={entry.color} />
      ))}
    </group>
  );
}

export default function UniverseScene({ repos, active }: { repos: RepoSummary[]; active: boolean }) {
  const columns = Math.max(3, Math.ceil(Math.sqrt(repos.length * 1.5)));
  const rows = Math.ceil(repos.length / columns);
  const width = columns * 1.5;
  const depth = rows * 1.5;

  return (
    <Canvas
      frameloop={active ? "always" : "demand"}
      dpr={[1, 1.6]}
      gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      camera={{ position: [8.5, 7, 11], fov: 34, near: 0.1, far: 120 }}
      onCreated={({ gl }) => {
        gl.setClearColor("#060806");
      }}
      aria-label="Interactive 3D map of repositories. Drag to orbit."
      role="img"
    >
      <fog attach="fog" args={["#060806", 20, 58]} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[6, 12, 5]} intensity={1.4} color="#e8ffd6" />
      <pointLight position={[-9, 5, -7]} intensity={38} color="#ff5f3b" distance={30} />
      <pointLight position={[8, 4, 8]} intensity={26} color="#a08cff" distance={28} />

      <mesh position={[0, -0.07, 0]}>
        <boxGeometry args={[width + 0.8, 0.14, depth + 0.8]} />
        <meshStandardMaterial color="#0b100c" roughness={0.9} metalness={0.05} />
      </mesh>
      <gridHelper args={[30, 30, "#1b2a1c", "#101811"]} position={[0, 0.015, 0]} />
      <Stars />
      <UniverseGroup repos={repos} active={active} />
    </Canvas>
  );
}
