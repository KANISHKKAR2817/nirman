import React, { useRef, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Grid } from '@react-three/drei';
import * as THREE from 'three';

const ArchitecturalTower: React.FC = () => {
  const floors = Array.from({ length: 14 }, (_, i) => i + 1);

  return (
    <group position={[0, 0, 0]}>
      {/* Foundation Raft & Datum Ring */}
      <mesh position={[0, 0.2, 0]} receiveShadow>
        <boxGeometry args={[9.2, 0.4, 7.6]} />
        <meshStandardMaterial color="#0f172a" metalness={0.4} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.42, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[5.8, 5.95, 4]} />
        <meshBasicMaterial color="#10b981" transparent opacity={0.45} side={THREE.DoubleSide} />
      </mesh>

      {/* 14 Extruded Floors */}
      {floors.map((floor) => {
        const y = floor * 1.15;
        const isCompleted = floor <= 6;
        const isCritical = floor === 7;
        const isActive = floor >= 8 && floor <= 11;

        const slabColor = isCritical
          ? '#f59e0b'
          : isCompleted
          ? '#10b981'
          : isActive
          ? '#3b82f6'
          : '#475569';

        const slabOpacity = isCritical ? 0.85 : isCompleted ? 0.65 : isActive ? 0.55 : 0.35;

        return (
          <group key={floor} position={[0, y, 0]}>
            {/* Floor Slab */}
            <mesh castShadow receiveShadow>
              <boxGeometry args={[7.2, 0.18, 5.8]} />
              <meshStandardMaterial
                color={slabColor}
                emissive={isCritical ? '#d97706' : isCompleted ? '#059669' : '#000000'}
                emissiveIntensity={isCritical ? 0.55 : isCompleted ? 0.18 : 0}
                metalness={0.35}
                roughness={0.5}
                transparent
                opacity={slabOpacity}
              />
            </mesh>

            {/* Curtain Wall Glazing on Completed Floors */}
            {isCompleted && (
              <mesh position={[0, 0.52, 0]}>
                <boxGeometry args={[6.95, 0.88, 5.55]} />
                <meshStandardMaterial
                  color="#0ea5e9"
                  metalness={0.8}
                  roughness={0.2}
                  transparent
                  opacity={0.14}
                />
              </mesh>
            )}

            {/* Perimeter Columns */}
            {[-3.2, 0, 3.2].map((cx) =>
              [-2.5, 2.5].map((cz) => (
                <mesh key={`c-${cx}-${cz}`} position={[cx, 0.54, cz]}>
                  <boxGeometry args={[0.24, 0.96, 0.24]} />
                  <meshStandardMaterial
                    color={isCritical ? '#fbbf24' : '#64748b'}
                    metalness={0.3}
                    roughness={0.7}
                  />
                </mesh>
              ))
            )}
          </group>
        );
      })}

      {/* Central Elevator Core */}
      <mesh position={[0, 8.6, 0]}>
        <boxGeometry args={[1.9, 16.8, 1.6]} />
        <meshStandardMaterial color="#1e293b" metalness={0.3} roughness={0.8} transparent opacity={0.85} />
      </mesh>
    </group>
  );
};

const SlewingTowerCrane: React.FC = () => {
  const jibRef = useRef<THREE.Group>(null);
  const trolleyRef = useRef<THREE.Group>(null);
  const beaconRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (jibRef.current) {
      jibRef.current.rotation.y = Math.sin(t * 0.25) * 0.45 + 0.35;
    }
    if (trolleyRef.current) {
      trolleyRef.current.position.x = 4.2 + Math.sin(t * 0.4) * 1.8;
    }
    if (beaconRef.current) {
      const mat = beaconRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.55 + Math.sin(t * 4) * 0.4;
    }
  });

  return (
    <group position={[5.6, 0, -4.2]}>
      {/* Crane Base */}
      <mesh position={[0, 0.35, 0]}>
        <boxGeometry args={[1.4, 0.7, 1.4]} />
        <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.6} />
      </mesh>

      {/* Crane Mast */}
      <mesh position={[0, 10.2, 0]}>
        <boxGeometry args={[0.62, 19.6, 0.62]} />
        <meshStandardMaterial color="#f59e0b" metalness={0.4} roughness={0.45} />
      </mesh>

      {/* Rotating Jib Assembly */}
      <group ref={jibRef} position={[0, 19.8, 0]}>
        {/* Operator Cab */}
        <mesh position={[0.45, -0.3, 0.5]}>
          <boxGeometry args={[0.85, 0.9, 0.75]} />
          <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.3} />
        </mesh>

        {/* Main Horizontal Jib */}
        <mesh position={[4.4, 0.25, 0]}>
          <boxGeometry args={[11.5, 0.42, 0.45]} />
          <meshStandardMaterial color="#fbbf24" metalness={0.45} roughness={0.4} />
        </mesh>

        {/* Counter-Jib + Ballast */}
        <mesh position={[-2.4, 0.25, 0]}>
          <boxGeometry args={[4.4, 0.38, 0.45]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.45} roughness={0.4} />
        </mesh>
        <mesh position={[-3.9, 0.1, 0]}>
          <boxGeometry args={[1.1, 0.9, 0.9]} />
          <meshStandardMaterial color="#334155" roughness={0.8} />
        </mesh>

        {/* Peak & Suspension Cables */}
        <mesh position={[0, 1.4, 0]}>
          <coneGeometry args={[0.38, 2.2, 4]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.4} roughness={0.5} />
        </mesh>
        <mesh ref={beaconRef} position={[0, 2.65, 0]}>
          <sphereGeometry args={[0.16, 12, 12]} />
          <meshBasicMaterial color="#ef4444" transparent opacity={0.9} />
        </mesh>

        {/* Moving Trolley & Hoist Cable */}
        <group ref={trolleyRef} position={[4.2, -0.1, 0]}>
          <mesh>
            <boxGeometry args={[0.55, 0.25, 0.55]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
          <mesh position={[0, -2.2, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 4.4]} />
            <meshBasicMaterial color="#94a3b8" />
          </mesh>
          <mesh position={[0, -4.45, 0]}>
            <boxGeometry args={[0.32, 0.32, 0.32]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.6} roughness={0.3} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

export const LoginTwinScene: React.FC = () => {
  return (
    <div className="w-full h-full relative select-none">
      <Suspense
        fallback={
          <div className="w-full h-full flex items-center justify-center text-xs font-mono text-emerald-400">
            Initializing 3D BIM Viewport...
          </div>
        }
      >
        <Canvas
          camera={{ position: [19, 16, 22], fov: 38, near: 0.1, far: 150 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <fog attach="fog" args={['#050912', 26, 62]} />

          <ambientLight intensity={0.7} />
          <directionalLight position={[18, 28, 14]} intensity={1.5} color="#ecfdf5" />
          <directionalLight position={[-15, 16, -15]} intensity={0.55} color="#60a5fa" />
          <pointLight position={[0, 9, 6]} intensity={1.2} distance={22} color="#10b981" />

          <group position={[0, -7.8, 0]}>
            <Grid
              position={[0, 0.01, 0]}
              args={[48, 48]}
              cellSize={1.5}
              cellThickness={0.75}
              cellColor="#132035"
              sectionSize={6}
              sectionThickness={1.25}
              sectionColor="#1e3a5f"
              fadeDistance={34}
            />
            <ArchitecturalTower />
            <SlewingTowerCrane />
          </group>

          <OrbitControls
            autoRotate
            autoRotateSpeed={0.6}
            enableZoom={false}
            enablePan={false}
            target={[0, 1.5, 0]}
            minPolarAngle={Math.PI / 4.5}
            maxPolarAngle={Math.PI / 2.25}
          />
        </Canvas>
      </Suspense>
    </div>
  );
};
