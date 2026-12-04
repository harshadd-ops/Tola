"use client";

/**
 * R3F WebGL Canvas Interior (`TolaBalanceCanvas.tsx`) — Lazy-loaded ONLY on Persuade Hero (`/`).
 *
 * Follows `threejs-react-three-fiber`, `threejs-materials`, `threejs-lighting`, & `threejs-performance`:
 *   - Single WebGL context, `dpr={[1, 1.75]}` fill-rate cap, `frameloop` paused when off-screen;
 *   - Zero external `.glb` / `.hdr` network fetches — procedural bevelled 1-Tola (`11.664 g`) 24K gold
 *     octagonal assay weight, brushed brass precision balance beam, and optical glass prism (`ior={1.52}`);
 *   - Zero allocations inside `useFrame`; mutates refs directly with frame-rate-independent `delta`.
 */
import React, { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import type { Group, Mesh } from "three";

function BalanceRig({ dropped }: { dropped: boolean }) {
  const beamRef = useRef<Group>(null);
  const weightRef = useRef<Mesh>(null);
  const prismRef = useRef<Mesh>(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const clampedDelta = Math.min(delta, 0.05);

    if (beamRef.current) {
      // Critically damped settle when 1-Tola weight rests on left pan + subtle pointer parallax
      const targetTilt = (dropped ? -0.065 : 0.0) + state.pointer.x * 0.045;
      const damped = Math.sin(t * 1.4) * (dropped ? 0.006 : 0.012);
      beamRef.current.rotation.z += (targetTilt + damped - beamRef.current.rotation.z) * Math.min(1, clampedDelta * 5.5);
      beamRef.current.rotation.y += (state.pointer.x * 0.18 - beamRef.current.rotation.y) * Math.min(1, clampedDelta * 4.0);
    }

    if (weightRef.current) {
      const targetY = dropped ? -0.34 : 0.42;
      weightRef.current.position.y += (targetY - weightRef.current.position.y) * Math.min(1, clampedDelta * 7.0);
      weightRef.current.rotation.y += clampedDelta * 0.35;
    }

    if (prismRef.current) {
      prismRef.current.rotation.y = -0.45 + state.pointer.x * 0.22 + Math.sin(t * 0.6) * 0.05;
      prismRef.current.rotation.x = 0.16 + state.pointer.y * 0.1;
    }
  });

  return (
    <group position={[0, -0.15, 0]}>
      {/* Brushed Brass Pedestal Base & Pillar */}
      <mesh position={[0, -1.18, 0]}>
        <cylinderGeometry args={[0.72, 0.84, 0.14, 32]} />
        <meshStandardMaterial color="#b08a3a" metalness={0.86} roughness={0.28} />
      </mesh>
      <mesh position={[0, -0.1, 0]}>
        <cylinderGeometry args={[0.055, 0.075, 2.05, 20]} />
        <meshStandardMaterial color="#c89e46" metalness={0.88} roughness={0.24} />
      </mesh>
      <mesh position={[0, 0.96, 0]}>
        <octahedronGeometry args={[0.11, 0]} />
        <meshPhysicalMaterial color="#f2c14e" metalness={0.95} roughness={0.16} clearcoat={0.5} />
      </mesh>

      {/* Oscillating Balance Beam + Dual Assay Pans */}
      <group ref={beamRef} position={[0, 0.86, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.032, 0.032, 2.5, 16]} />
          <meshStandardMaterial color="#d4aa4f" metalness={0.9} roughness={0.22} />
        </mesh>

        {/* Left Pan + Faceted 1-Tola (11.664 g) 24K Gold Bullion Weight */}
        <group position={[-1.12, -0.95, 0]}>
          <mesh position={[0, 0.48, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 0.96, 8]} />
            <meshStandardMaterial color="#9e8244" metalness={0.75} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0, 0]}>
            <cylinderGeometry args={[0.46, 0.36, 0.06, 28]} />
            <meshPhysicalMaterial color="#dfb456" metalness={0.9} roughness={0.2} clearcoat={0.35} />
          </mesh>
          <mesh ref={weightRef} position={[0, -0.34, 0]}>
            <cylinderGeometry args={[0.21, 0.25, 0.28, 8]} />
            <meshPhysicalMaterial
              color="#f5c66b"
              emissive="#7a5208"
              emissiveIntensity={0.14}
              metalness={0.96}
              roughness={0.14}
              clearcoat={0.65}
              clearcoatRoughness={0.12}
            />
          </mesh>
        </group>

        {/* Right Counter-Signature Reference Pan */}
        <group position={[1.12, -0.95, 0]}>
          <mesh position={[0, 0.48, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 0.96, 8]} />
            <meshStandardMaterial color="#9e8244" metalness={0.75} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0, 0]}>
            <cylinderGeometry args={[0.46, 0.36, 0.06, 28]} />
            <meshPhysicalMaterial color="#dfb456" metalness={0.9} roughness={0.2} clearcoat={0.35} />
          </mesh>
          {/* Indigo-Gold Counterweight */}
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.17, 0.19, 0.22, 16]} />
            <meshPhysicalMaterial color="#4658c8" metalness={0.65} roughness={0.25} clearcoat={0.5} />
          </mesh>
        </group>
      </group>

      {/* Optical Light Refraction Prism ("Gold as Light") */}
      <mesh ref={prismRef} position={[0, -0.45, 0.65]}>
        <cylinderGeometry args={[0.26, 0.26, 0.72, 3]} />
        <meshPhysicalMaterial
          color="#ffffff"
          metalness={0}
          roughness={0.04}
          transmission={0.92}
          thickness={0.65}
          ior={1.52}
          attenuationColor="#ffb053"
          attenuationDistance={1.4}
        />
      </mesh>
    </group>
  );
}

export default function TolaBalanceCanvas({
  active,
  dropped,
}: {
  active: boolean;
  dropped: boolean;
}) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 0.35, 3.85], fov: 40 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
    >
      <ambientLight intensity={0.75} />
      <hemisphereLight args={["#fff8eb", "#273056", 0.95]} />
      {/* Three-point studio rim lighting: ember-gold key, periwinkle fill, crisp rim */}
      <directionalLight position={[3.5, 4.5, 3.2]} intensity={2.6} color="#ffe3a8" />
      <directionalLight position={[-3.8, 2.2, 2.5]} intensity={1.35} color="#a5bbfc" />
      <pointLight position={[0.4, -0.6, 1.9]} intensity={18} distance={8} decay={2} color="#ffb053" />
      <BalanceRig dropped={dropped} />
    </Canvas>
  );
}
