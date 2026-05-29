'use client';

import { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DataCompressionCube } from '@/components/Scene';

interface Scene3DProps {
  scrollProgress: number;
  isCompressing?: boolean;
}

function seededNoise(seed: number): number {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

const ShapeShifter = ({ scrollProgress, isCompressing }: { scrollProgress: number, isCompressing?: boolean }) => {
  const groupRef = useRef<THREE.Group>(null);
  const cubeRef = useRef<THREE.Group>(null);

  // Document rectangles for Section 2
  const docRects = useMemo(() => {
    return Array.from({ length: 12 }).map((_, i) => ({
      position: new THREE.Vector3(
        (seededNoise(i + 1) - 0.5) * 10,
        (seededNoise(i + 2) - 0.5) * 10,
        (seededNoise(i + 3) - 0.5) * 10
      ),
      rotation: new THREE.Euler(
        seededNoise(i + 4) * Math.PI,
        seededNoise(i + 5) * Math.PI,
        seededNoise(i + 6) * Math.PI
      ),
      id: i,
    }));
  }, []);

  // Neural nodes for Section 4
  const neuralNodes = useMemo(() => {
    return Array.from({ length: 20 }).map((_, i) => ({
      position: new THREE.Vector3(
        (seededNoise(i + 21) - 0.5) * 8,
        (seededNoise(i + 22) - 0.5) * 8,
        (seededNoise(i + 23) - 0.5) * 8
      ),
      id: i,
    }));
  }, []);

  useFrame((state) => {
    if (!groupRef.current) return;
    
    // Global rotation
    groupRef.current.rotation.y += 0.001;
    groupRef.current.rotation.x += 0.0005;

    // Smooth Camera Transitions
    const targetZ = 
      scrollProgress < 0.15 ? 8 :
      scrollProgress < 0.30 ? 10 :
      scrollProgress < 0.45 ? 8 :
      scrollProgress < 0.60 ? 12 :
      8;
    
    state.camera.position.lerp(new THREE.Vector3(0, 0, targetZ), 0.05);
  });

  return (
    <group ref={groupRef}>
      {/* Data Compression Cube - Visible in Section 1, dissolving in Section 2 */}
      {scrollProgress < 0.3 && (
        <group ref={cubeRef}>
          {scrollProgress < 0.15 ? (
            <DataCompressionCube isCompressing={!!isCompressing} />
          ) : (
            <mesh>
              {/* Cube dissolves naturally into documents */}
            </mesh>
          )}
        </group>
      )}

      {/* Solid Glass Documents - Section 2 & 3 */}
      {scrollProgress > 0.1 && scrollProgress < 0.45 && docRects.map((doc, i) => {
        // Interpolate between exploded position and center
        const t = Math.min(1, Math.max(0, (scrollProgress - 0.15) / 0.15)); // 0 to 1 for explosion
        const t2 = Math.min(1, Math.max(0, (scrollProgress - 0.3) / 0.15)); // 0 to 1 for convergence
        
        const pos = new THREE.Vector3().copy(doc.position).multiplyScalar(t);
        if (t2 > 0) {
          pos.lerp(new THREE.Vector3(0, 0, 0), t2);
        }
        
        return (
          <mesh key={i} position={pos} rotation={doc.rotation}>
            <boxGeometry args={[1, 1.4, 0.05]} />
            <meshPhysicalMaterial 
              color="#6366f1"
              emissive="#4338ca"
              emissiveIntensity={0.2}
              transparent
              opacity={t2 > 0.8 ? Math.max(0, (1 - t2) * 5) : 0.8 * Math.min(1, t * 5)} 
              roughness={0.1}
              metalness={0.8}
              transmission={0.5}
            />
          </mesh>
        );
      })}

      {/* Glowing Glass Sphere - Section 3 & 4 */}
      {scrollProgress > 0.25 && scrollProgress < 0.6 && (
        <mesh>
          <sphereGeometry args={[1.5, 32, 32]} />
          <meshPhysicalMaterial 
            color="#818cf8"
            emissive="#4f46e5"
            emissiveIntensity={0.4}
            transparent 
            opacity={scrollProgress < 0.45 ? Math.max(0, (scrollProgress - 0.3) * 2.6) : Math.max(0, 0.8 - (scrollProgress - 0.45) * 5.3)} 
            roughness={0.1}
            metalness={0.8}
            transmission={0.8}
          />
        </mesh>
      )}

      {/* Glass Neural Nodes - Section 4 & 5 */}
      {scrollProgress > 0.40 && scrollProgress < 0.75 && (
        <group>
          {neuralNodes.map((node, i) => {
            const t = Math.min(1, Math.max(0, (scrollProgress - 0.45) / 0.15));
            const t2 = Math.min(1, Math.max(0, (scrollProgress - 0.6) / 0.15));
            const pos = new THREE.Vector3().copy(node.position).multiplyScalar(t);
            if (t2 > 0) pos.lerp(new THREE.Vector3(0, 0, 0), t2);
            
            return (
              <mesh key={i} position={pos}>
                <sphereGeometry args={[0.15, 16, 16]} />
                <meshPhysicalMaterial 
                  color="#a5b4fc" 
                  emissive="#6366f1"
                  emissiveIntensity={0.5}
                  transparent 
                  opacity={0.8 * (1 - t2)} 
                  roughness={0.1}
                  metalness={0.8}
                  transmission={0.5}
                />
              </mesh>
            );
          })}
        </group>
      )}

      {/* Solid Glass Octahedron Crystal - Section 5, 6, 7 */}
      {scrollProgress > 0.55 && (
        <mesh 
          rotation={[Math.PI / 4, Math.PI / 4, 0]}
          scale={scrollProgress > 0.9 ? Math.max(0, 1 - (scrollProgress - 0.9) * 10) : (scrollProgress - 0.55) * 5}
        >
          <octahedronGeometry args={[2, 0]} />
          <meshPhysicalMaterial 
            color="#4f46e5"
            emissive="#3730a3"
            emissiveIntensity={0.3}
            transparent 
            opacity={scrollProgress > 0.9 ? Math.max(0, 0.8 - (scrollProgress - 0.9) * 8) : 0.8} 
            roughness={0.1}
            metalness={0.8}
            transmission={0.6}
          />
        </mesh>
      )}
    </group>
  );
};

export default function Scene3D({ scrollProgress, isCompressing }: Scene3DProps) {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none bg-[#080810]">
      <Canvas camera={{ position: [0, 0, 8], fov: 45 }}>
        <ambientLight intensity={0.2} />
        <directionalLight position={[10, 10, 10]} intensity={1.5} color="#ffffff" />
        <pointLight position={[-10, -10, -10]} intensity={1.0} color="#4f46e5" />
        <ShapeShifter scrollProgress={scrollProgress} isCompressing={isCompressing} />
      </Canvas>
    </div>
  );
}
