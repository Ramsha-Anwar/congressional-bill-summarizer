"use client";

import { useRef, useMemo, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";

const CUBE_SIZE = 5; // The number of blocks per side (5x5x5 = 125 blocks)
const PARTICLE_COUNT = CUBE_SIZE * CUBE_SIZE * CUBE_SIZE;

function seededNoise(seed: number): number {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

interface BlockData {
  targetX: number;
  targetY: number;
  targetZ: number;
  scatterX: number;
  scatterY: number;
  scatterZ: number;
  rotationSpeedX: number;
  rotationSpeedY: number;
}

export function DataCompressionCube({ isCompressing }: { isCompressing: boolean }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const prevLoadingRef = useRef(false);

  // Generate the target positions (a perfect grid/cube) and the scattered positions
  const blockData = useMemo<BlockData[]>(() => {
    const data: BlockData[] = [];
    const offset = (CUBE_SIZE - 1) / 2;
    const spacing = 1.2;

    for (let x = 0; x < CUBE_SIZE; x++) {
      for (let y = 0; y < CUBE_SIZE; y++) {
        for (let z = 0; z < CUBE_SIZE; z++) {
          // The perfect cube formation
          const targetX = (x - offset) * spacing;
          const targetY = (y - offset) * spacing;
          const targetZ = (z - offset) * spacing;

          // The scattered, chaotic formation (long legal text)
          const scatterRadius = 15;
          const index = x * CUBE_SIZE * CUBE_SIZE + y * CUBE_SIZE + z;
          const scatterX = (seededNoise(index + 1) - 0.5) * scatterRadius;
          const scatterY = (seededNoise(index + 2) - 0.5) * scatterRadius;
          const scatterZ = (seededNoise(index + 3) - 0.5) * scatterRadius;

          data.push({
            targetX, targetY, targetZ,
            scatterX, scatterY, scatterZ,
            rotationSpeedX: (seededNoise(index + 4) - 0.5) * 2,
            rotationSpeedY: (seededNoise(index + 5) - 0.5) * 2,
          });
        }
      }
    }
    return data;
  }, []);

  const positions = useRef<{ x: number; y: number; z: number; rx: number; ry: number; rz: number }[]>(
    blockData.map((d, index) => ({ 
      x: d.scatterX, y: d.scatterY, z: d.scatterZ,
      rx: seededNoise(index + 6) * Math.PI,
      ry: seededNoise(index + 7) * Math.PI,
      rz: seededNoise(index + 8) * Math.PI
    }))
  );

  const tempMatrix = useMemo(() => new THREE.Matrix4(), []);
  const tempPosition = useMemo(() => new THREE.Vector3(), []);
  const tempRotation = useMemo(() => new THREE.Euler(), []);
  const tempQuaternion = useMemo(() => new THREE.Quaternion(), []);
  const tempScale = useMemo(() => new THREE.Vector3(1, 1, 1), []);

  useEffect(() => {
    if (isCompressing && !prevLoadingRef.current) {
      // COMPRESS: Snap into the perfect cube
      positions.current.forEach((pos, i) => {
        const data = blockData[i];
        gsap.to(pos, {
          x: data.targetX, y: data.targetY, z: data.targetZ,
          rx: 0, ry: 0, rz: 0, // Align perfectly
          duration: 1.5,
          ease: "back.out(1.2)",
          delay: seededNoise(i + 9) * 0.5, // Stagger effect
        });
      });
    } else if (!isCompressing && prevLoadingRef.current) {
      // DECOMPRESS/SCATTER: Explode back into chaos
      positions.current.forEach((pos, i) => {
        const data = blockData[i];
        gsap.to(pos, {
          x: data.scatterX, y: data.scatterY, z: data.scatterZ,
          rx: seededNoise(i + 10) * Math.PI * 4,
          ry: seededNoise(i + 11) * Math.PI * 4,
          rz: seededNoise(i + 12) * Math.PI * 4,
          duration: 2.0,
          ease: "power3.inOut",
          delay: seededNoise(i + 13) * 0.3,
        });
      });
    }
    prevLoadingRef.current = isCompressing;
  }, [isCompressing, blockData]);

  useFrame((state, delta) => {
    if (!meshRef.current) return;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const pos = positions.current[i];
      const data = blockData[i];

      // Add gentle rotation only when scattered
      if (!isCompressing) {
        pos.rx += data.rotationSpeedX * delta;
        pos.ry += data.rotationSpeedY * delta;
      }

      tempPosition.set(pos.x, pos.y, pos.z);
      tempRotation.set(pos.rx, pos.ry, pos.rz);
      tempQuaternion.setFromEuler(tempRotation);
      
      tempMatrix.compose(tempPosition, tempQuaternion, tempScale);
      meshRef.current.setMatrixAt(i, tempMatrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, PARTICLE_COUNT]}>
      {/* Small glowing glass cubes */}
      <boxGeometry args={[0.9, 0.9, 0.9]} />
      <meshPhysicalMaterial
        color={isCompressing ? "#4f46e5" : "#6366f1"}
        emissive={isCompressing ? "#3730a3" : "#4338ca"}
        emissiveIntensity={isCompressing ? 0.8 : 0.2}
        transparent
        opacity={0.8}
        roughness={0.1}
        metalness={0.8}
        transmission={0.5} // Glass effect
      />
    </instancedMesh>
  );
}

export default function Scene({ isCompressing }: { isCompressing: boolean }) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_state, delta) => {
    if (groupRef.current) {
      // Slowly rotate the entire structure
      groupRef.current.rotation.y += delta * 0.2;
      groupRef.current.rotation.x += delta * 0.1;
    }
  });

  return (
    <>
      <ambientLight intensity={0.2} />
      <directionalLight position={[10, 10, 10]} intensity={1.5} color="#ffffff" />
      <pointLight position={[-10, -10, -10]} intensity={1.0} color="#4f46e5" />

      <group ref={groupRef}>
        <DataCompressionCube isCompressing={isCompressing} />
      </group>
    </>
  );
}
