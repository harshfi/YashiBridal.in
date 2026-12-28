"use client";

import React, { Component, Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Center, OrbitControls, useGLTF } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import * as THREE from "three";

interface ErrorBoundaryState {
  hasError: boolean;
}

class CanvasErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  ErrorBoundaryState
> {
  override state: ErrorBoundaryState = { hasError: false };
  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }
  override render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function LoadedGltfModel({
  url,
  autoRotate,
  pointerOffset,
}: {
  url: string;
  autoRotate: boolean;
  pointerOffset: { x: number; y: number };
}) {
  const gltf = useGLTF(url);
  const groupRef = useRef<THREE.Group>(null);
  const [normalizedScale, setNormalizedScale] = useState(1.25);

  useEffect(() => {
    const box = new THREE.Box3().setFromObject(gltf.scene);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z, 0.01);
    setNormalizedScale(2.1 / maxDim);

    gltf.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshStandardMaterial) {
        // Soften near-pure metallic response when no HDR environment map is loaded so gold still catches studio key lights
        obj.material.metalness = Math.min(obj.material.metalness, 0.45);
        obj.material.roughness = Math.max(obj.material.roughness, 0.32);
        obj.material.needsUpdate = true;
      }
    });

    return () => {
      gltf.scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => m?.dispose());
        }
      });
    };
  }, [gltf]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    if (autoRotate) {
      groupRef.current.rotation.y += delta * 0.45;
    }
    groupRef.current.rotation.x = THREE.MathUtils.lerp(
      groupRef.current.rotation.x,
      pointerOffset.y * 0.14,
      0.06
    );
  });

  return (
    <Center>
      <group ref={groupRef} scale={normalizedScale}>
        <primitive object={gltf.scene} />
      </group>
    </Center>
  );
}

function CameraController({
  resetTrigger,
  zoomDelta,
  autoRotate,
}: {
  resetTrigger: number;
  zoomDelta: number;
  autoRotate: boolean;
}) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  useEffect(() => {
    if (resetTrigger > 0 && controlsRef.current) {
      camera.position.set(0, 0.3, 3.6);
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
  }, [resetTrigger, camera]);

  useEffect(() => {
    if (zoomDelta !== 0 && controlsRef.current) {
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      camera.position.addScaledVector(dir, zoomDelta * 0.35);
      controlsRef.current.update();
    }
  }, [zoomDelta, camera]);

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={false}
      enableZoom
      minDistance={2}
      maxDistance={6}
      autoRotate={autoRotate}
      autoRotateSpeed={1.2}
      dampingFactor={0.08}
    />
  );
}

export interface ThreeProductCanvasProps {
  modelUrl: string;
  posterUrl?: string | null;
  altText: string;
  autoRotate: boolean;
  resetTrigger: number;
  zoomDelta: number;
  paused: boolean;
}

export default function ThreeProductCanvas({
  modelUrl,
  posterUrl,
  altText,
  autoRotate,
  resetTrigger,
  zoomDelta,
  paused,
}: ThreeProductCanvasProps) {
  const [pointerOffset, setPointerOffset] = useState({ x: 0, y: 0 });
  const [webglSupported, setWebglSupported] = useState(true);

  useEffect(() => {
    try {
      const canvas = document.createElement("canvas");
      const gl =
        canvas.getContext("webgl2") ||
        canvas.getContext("webgl") ||
        canvas.getContext("experimental-webgl");
      if (!gl) setWebglSupported(false);
    } catch {
      setWebglSupported(false);
    }
  }, []);

  const fallback = (
    <div className="w-full h-full flex items-center justify-center bg-[#F3EFE9] p-6">
      {posterUrl ? (
        <img
          src={posterUrl}
          alt={altText}
          className="max-h-full max-w-full object-contain"
        />
      ) : (
        <p className="text-xs text-[#57534E] text-center">
          Interactive 3D view unavailable on this device. Showing standard view.
        </p>
      )}
    </div>
  );

  if (!webglSupported) {
    return fallback;
  }

  return (
    <CanvasErrorBoundary fallback={fallback}>
      <div
        className="w-full h-full touch-pan-y"
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
          setPointerOffset({ x: nx, y: ny });
        }}
      >
        <Canvas
          dpr={[1, 1.75]}
          frameloop={paused ? "never" : "always"}
          camera={{ position: [0, 0.3, 3.6], fov: 40 }}
          gl={{ antialias: true, powerPreference: "high-performance", alpha: true }}
        >
          <hemisphereLight args={["#FFF8EE", "#8C6239", 1.1]} />
          <ambientLight intensity={0.95} />
          <directionalLight position={[4, 6, 5]} intensity={2.2} color="#FFF4DC" />
          <directionalLight position={[-4, -2, 3]} intensity={1.1} color="#D4AF37" />
          <pointLight position={[0, 2, 4]} intensity={1.4} color="#FFFFFF" />
          <Suspense fallback={null}>
            <LoadedGltfModel
              url={modelUrl}
              autoRotate={autoRotate && !paused}
              pointerOffset={pointerOffset}
            />
          </Suspense>
          <CameraController
            resetTrigger={resetTrigger}
            zoomDelta={zoomDelta}
            autoRotate={autoRotate && !paused}
          />
        </Canvas>
      </div>
    </CanvasErrorBoundary>
  );
}
