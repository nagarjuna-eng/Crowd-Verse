import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { 
  OrbitControls, 
  PerspectiveCamera, 
  Html, 
  RoundedBox,
  Float,
  ContactShadows,
  Grid,
  Cylinder
} from '@react-three/drei';
import * as THREE from 'three';

// Arrow indicating flow direction
const FlowArrow = ({ position, direction, color, speed }) => {
  const meshRef = useRef();
  
  useFrame((state) => {
    if (meshRef.current) {
      // Gentle floating/pulsing based on speed
      const t = state.clock.getElapsedTime();
      meshRef.current.position.y = position[1] + Math.sin(t * 2) * 0.1;
      meshRef.current.scale.setScalar(1 + Math.sin(t * 3) * 0.05);
    }
  });

  // Calculate rotation to point in direction {x, z}
  const angle = Math.atan2(direction.x, direction.z);

  return (
    <group position={position} rotation={[0, angle, 0]} ref={meshRef}>
      {/* Arrow Shaft */}
      <mesh position={[0, 0, -0.5]}>
        <boxGeometry args={[0.1, 0.05, 1]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} transparent opacity={0.6} />
      </mesh>
      {/* Arrow Head */}
      <mesh position={[0, 0, 0]} rotation={[0, 0, 0]}>
        <coneGeometry args={[0.2, 0.4, 4]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1} />
      </mesh>
    </group>
  );
};

// Person Component
const Person = ({ position, status, velocity }) => {
  const color = status === 'danger' ? '#ff3e3e' : status === 'warning' ? '#ffaa00' : '#00f2ff';
  const meshRef = useRef();

  useFrame((state) => {
    if (meshRef.current) {
      // Jitter movement based on velocity
      const t = state.clock.getElapsedTime();
      const jitter = (1 / velocity) * 0.02;
      meshRef.current.position.x += Math.sin(t * 10) * jitter;
    }
  });

  return (
    <mesh position={position} ref={meshRef}>
      <sphereGeometry args={[0.15, 16, 16]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} />
    </mesh>
  );
};

const CrowdScene = ({ zones, onSelectZone }) => {
  const zoneLayout = {
    gate_a: { x: -8, z: 0, color: '#00f2ff', label: 'Gate A (Entry)' },
    gate_b: { x: 8, z: 0, color: '#00ff88', label: 'Gate B (Exit)' },
    gate_c: { x: 0, z: 8, color: '#ff3e3e', label: 'Gate C (Overflow)' },
    central_square: { x: 0, z: 0, color: '#ffaa00', label: 'Central Square' }
  };

  const crowdPoints = useMemo(() => {
    return Object.entries(zones).map(([id, zone]) => {
      const center = zoneLayout[id] || { x: 0, z: 0 };
      const points = [];
      const count = Math.min(zone.density || 0, 80);
      const radius = id === 'central_square' ? 5 : 2;

      for (let i = 0; i < count; i++) {
        // Deterministic pseudo-randomness for stable keys
        const angle = (i / count) * Math.PI * 2;
        const dist = (i * 0.77) % radius;
        points.push({
          x: center.x + dist * Math.cos(angle),
          z: center.z + dist * Math.sin(angle),
          id: `point-${id}-${i}`
        });
      }
      return { id, status: zone.status, points, direction: zone.direction, velocity: zone.velocity };
    });
  }, [zones]);

  return (
    <>
      <ambientLight intensity={0.4} />
      <pointLight position={[10, 10, 10]} intensity={1} />
      
      <Grid 
        infiniteGrid 
        fadeDistance={50} 
        fadeStrength={5} 
        sectionSize={2} 
        sectionColor="#222" 
        cellColor="#111" 
      />

      {Object.entries(zoneLayout).map(([id, pos]) => (
        <group key={id} onClick={(e) => { e.stopPropagation(); onSelectZone(id); }}>
          {/* Zone Base Marker */}
          <mesh position={[pos.x, 0.01, pos.z]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[id === 'central_square' ? 4.8 : 1.8, id === 'central_square' ? 5 : 2, 32]} />
            <meshStandardMaterial color={pos.color} transparent opacity={0.3} />
          </mesh>

          {/* Flow Arrows (SHOWING FLOW direction as requested) */}
          {zones[id]?.direction && (
            <FlowArrow 
              position={[pos.x, 0.5, pos.z]} 
              direction={zones[id].direction} 
              color={pos.color}
              speed={zones[id].velocity}
            />
          )}

          {/* Signage Billboard (Using Html for 100% stability) */}
          <group position={[pos.x, 3.5, pos.z]}>
            <Html distanceFactor={10} center>
              <div className="signage-3d glass-panel" style={{
                color: pos.color,
                padding: '8px 12px',
                borderRadius: '8px',
                whiteSpace: 'nowrap',
                textAlign: 'center',
                border: `1px solid ${pos.color}44`,
                background: 'rgba(0,0,0,0.8)',
                pointerEvents: 'none'
              }}>
                <div style={{fontWeight: 'bold', fontSize: '14px'}}>{pos.label}</div>
                <div style={{fontSize: '11px', opacity: 0.8}}>
                  {zones[id]?.density || 0} PAX | RISK: {zones[id]?.riskScore || 0}%
                </div>
              </div>
            </Html>
          </group>

          {/* Render People */}
          {crowdPoints.find(p => p.id === id)?.points.map(p => (
            <Person 
              key={p.id} 
              position={[p.x, 0.15, p.z]} 
              status={zones[id]?.status} 
              velocity={zones[id]?.velocity || 1}
            />
          ))}
        </group>
      ))}

      <ContactShadows position={[0, 0, 0]} opacity={0.4} scale={20} blur={2} far={4.5} />
      <OrbitControls makeDefault minPolarAngle={0} maxPolarAngle={Math.PI / 2.1} />
    </>
  );
};

const DigitalTwin = ({ zones, onSelectZone }) => {
  return (
    <Canvas shadows dpr={[1, 2]}>
      <PerspectiveCamera makeDefault position={[12, 12, 12]} fov={50} />
      <color attach="background" args={['#050505']} />
      <CrowdScene zones={zones} onSelectZone={onSelectZone} />
    </Canvas>
  );
};

export default DigitalTwin;
