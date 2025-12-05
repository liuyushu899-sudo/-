import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeState, ParticleData } from '../types';

interface TreeParticlesProps {
  state: TreeState;
}

const tempObject = new THREE.Object3D();
const targetPos = new THREE.Vector3();
const dummyRot = new THREE.Object3D();

// --- Palettes ---

const FOLIAGE_PALETTE = [
  { color: '#01281E', weight: 0.40 }, // Midnight Green
  { color: '#065F46', weight: 0.30 }, // Jungle Green
  { color: '#047857', weight: 0.20 }, // Emerald
  { color: '#FDB931', weight: 0.05 }, // Occasional Gold Needle
  { color: '#064E3B', weight: 0.05 }, // Deep Shadow
];

const GIFT_PALETTE = [
  { color: '#dc2626', weight: 0.35 }, // Holiday Red
  { color: '#991b1b', weight: 0.20 }, // Deep Velvet Red
  { color: '#FFD700', weight: 0.25 }, // Metallic Gold
  { color: '#FFFFFF', weight: 0.10 }, // White/Silver
  { color: '#FDB931', weight: 0.10 }, // Warm Gold
];

const getWeightedColor = (palette: {color: string, weight: number}[]) => {
  const r = Math.random();
  let accumulated = 0;
  for (const p of palette) {
    accumulated += p.weight;
    if (r <= accumulated) return p.color;
  }
  return palette[0].color;
};

// --- Helper: Particle Logic ---

type LayerType = 'foliage' | 'gift';

const useParticleLogic = (count: number, type: LayerType) => {
  return useMemo(() => {
    const data: ParticleData[] = [];
    const treeHeight = 26;
    const treeBaseRadius = 11;
    const scatterRadius = 45;

    for (let i = 0; i < count; i++) {
      // 1. Scatter Position
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const r = scatterRadius * Math.cbrt(Math.random()); 
      
      const scatterPos = new THREE.Vector3(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi)
      );

      // 2. Tree Position
      // Normalized height 0 -> 1
      const power = type === 'foliage' ? 0.8 : 0.9; // Gifts distributed slightly more evenly
      const t = Math.pow(i / count, power); 
      const y = (t * treeHeight) - (treeHeight / 2); 
      
      const maxRadiusAtH = treeBaseRadius * (1 - t);
      
      // Depth: Foliage fills volume, Gifts sit on surface
      let depth;
      if (type === 'foliage') {
         depth = 0.4 + (Math.random() * 0.6); // 40% to 100% radius
      } else {
         depth = 0.85 + (Math.random() * 0.3); // 85% to 115% radius (pop out slightly)
      }
      
      const radiusAtH = maxRadiusAtH * depth;
      const goldenAngle = Math.PI * (3 - Math.sqrt(5));
      const angle = i * goldenAngle * (type === 'foliage' ? 13 : 23); 
      
      const treePos = new THREE.Vector3(
        Math.cos(angle) * radiusAtH,
        y,
        Math.sin(angle) * radiusAtH
      );

      // Jitter
      treePos.x += (Math.random() - 0.5) * 0.5;
      treePos.z += (Math.random() - 0.5) * 0.5;
      treePos.y += (Math.random() - 0.5) * 0.5;

      // 3. Rotation
      const scatterRot = new THREE.Euler(
        Math.random() * Math.PI, 
        Math.random() * Math.PI, 
        Math.random() * Math.PI
      );
      
      let treeRot: THREE.Euler;

      if (type === 'foliage') {
        // Point outwards and up
        dummyRot.position.set(0, y, 0); 
        dummyRot.lookAt(treePos); 
        const lookRot = dummyRot.quaternion.clone();
        // Cones point Y up, rotate -90 X to point Z out
        const tiltUp = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2 - 0.3); 
        lookRot.multiply(tiltUp);
        treeRot = new THREE.Euler().setFromQuaternion(lookRot);
      } else {
        // Gifts align somewhat with gravity but randomized
        treeRot = new THREE.Euler(
            (Math.random() - 0.5) * 0.5, 
            Math.random() * Math.PI * 2, 
            (Math.random() - 0.5) * 0.5
        );
      }

      // 4. Color & Scale
      const colorHex = getWeightedColor(type === 'foliage' ? FOLIAGE_PALETTE : GIFT_PALETTE);
      const baseScale = type === 'foliage' ? 0.7 : 0.6;
      const scale = baseScale + Math.random() * 0.5;

      data.push({
        id: i,
        scatterPosition: scatterPos,
        treePosition: treePos,
        scatterRotation: scatterRot,
        treeRotation: treeRot,
        scale: scale,
        color: new THREE.Color(colorHex),
        speed: Math.random() * 0.5 + 0.5,
      });
    }
    return data;
  }, [count, type]);
};

// --- Reusable Particle Layer Component ---

const ParticleLayer = ({ 
  count, 
  type, 
  state, 
  geometry, 
  material 
}: { 
  count: number; 
  type: LayerType; 
  state: TreeState; 
  geometry: THREE.BufferGeometry; 
  material: THREE.Material; 
}) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const particles = useParticleLogic(count, type);

  // Initial color set
  useEffect(() => {
    if (meshRef.current) {
      particles.forEach((p, i) => {
        meshRef.current!.setColorAt(i, p.color);
      });
      meshRef.current.instanceColor!.needsUpdate = true;
    }
  }, [particles]);

  useFrame((stateThree, delta) => {
    if (!meshRef.current) return;
    const time = stateThree.clock.getElapsedTime();
    const isTree = state === TreeState.TREE_SHAPE;
    const qTree = new THREE.Quaternion();

    particles.forEach((p, i) => {
      meshRef.current!.getMatrixAt(i, tempObject.matrix);
      tempObject.matrix.decompose(tempObject.position, tempObject.quaternion, tempObject.scale);

      // --- Position ---
      const target = isTree ? p.treePosition : p.scatterPosition;
      
      if (!isTree) {
        targetPos.copy(target);
        // Drifting effect
        targetPos.y += Math.sin(time * 0.3 + p.id) * 2.0; 
        targetPos.x += Math.cos(time * 0.2 + p.id) * 2.0;
      } else {
        targetPos.copy(target);
        // Gentle tree breathing
        const wind = (p.treePosition.y + 15) * 0.003;
        targetPos.x += Math.sin(time * 1.5 + p.treePosition.y) * wind;
        targetPos.z += Math.cos(time * 1.2 + p.treePosition.y) * wind;
      }

      // Smooth Lerp
      const smoothTime = isTree ? 3.0 : 1.5;
      const lambda = smoothTime * delta * p.speed;
      tempObject.position.lerp(targetPos, lambda);

      // --- Rotation ---
      if (isTree) {
        qTree.setFromEuler(p.treeRotation);
        tempObject.quaternion.slerp(qTree, lambda * 0.8);
      } else {
        tempObject.rotation.x += delta * 0.4;
        tempObject.rotation.z += delta * 0.2;
      }

      // --- Scale ---
      const pulseSpeed = type === 'gift' ? 3 : 1.5;
      const pulseAmt = type === 'gift' ? 0.1 : 0.05;
      const pulse = 1 + Math.sin(time * pulseSpeed + p.id) * pulseAmt;
      tempObject.scale.setScalar(p.scale * pulse);

      tempObject.updateMatrix();
      meshRef.current!.setMatrixAt(i, tempObject.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, undefined, count]}
      castShadow
      receiveShadow
      material={material}
    />
  );
};

// --- Top Star Component (5-Pointed) ---

const TopStar: React.FC<{ state: TreeState }> = ({ state }) => {
  const meshRef = useRef<THREE.Group>(null);
  const isTree = state === TreeState.TREE_SHAPE;
  
  const scatterPos = useMemo(() => new THREE.Vector3(0, 40, 0), []);
  const treePos = new THREE.Vector3(0, 13.8, 0);

  // Generate 5-point star shape
  const starGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    const points = 5;
    const outer = 1.4;
    const inner = 0.6;
    
    for (let i = 0; i < points * 2; i++) {
        // -PI/2 to align top point upwards
        const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 === 0 ? outer : inner;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
    }
    shape.closePath();
    
    const extrudeSettings = { 
        depth: 0.4, 
        bevelEnabled: true, 
        bevelThickness: 0.1, 
        bevelSize: 0.1, 
        bevelSegments: 2 
    };
    const geom = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    geom.center(); // Center the pivot
    return geom;
  }, []);

  useFrame((stateThree, delta) => {
    if (!meshRef.current) return;
    const time = stateThree.clock.getElapsedTime();
    
    const target = isTree ? treePos : scatterPos;
    meshRef.current.position.lerp(target, delta * 2.5);
    
    // Constant rotation
    meshRef.current.rotation.y = time * 0.5;
    // Gentle bobbing
    meshRef.current.position.y += Math.sin(time * 2) * 0.01;
  });

  return (
    <group ref={meshRef}>
      <mesh geometry={starGeometry} castShadow>
        <meshStandardMaterial 
          color="#FFD700"
          emissive="#FACC15"
          emissiveIntensity={1.5}
          roughness={0.1}
          metalness={1}
          toneMapped={false}
        />
      </mesh>
      {/* Light coming from the star */}
      <pointLight intensity={200} distance={20} color="#ffdd00" decay={2} />
      {/* Sparkle Halo */}
      <mesh scale={[2.5, 2.5, 2.5]}>
         <planeGeometry />
         <meshBasicMaterial 
            color="#FFF" 
            transparent 
            opacity={0.2} 
            side={THREE.DoubleSide}
            alphaMap={null} // Could use texture here, but keeping it procedural
            depthWrite={false}
         />
      </mesh>
    </group>
  );
};

// --- Main Tree Component ---

export const TreeParticles: React.FC<TreeParticlesProps> = ({ state }) => {
  // Geometries
  const foliageGeo = useMemo(() => new THREE.ConeGeometry(0.15, 1.2, 4), []);
  const boxGeo = useMemo(() => new THREE.BoxGeometry(0.8, 0.8, 0.8), []); // Square Gifts
  const sphereGeo = useMemo(() => new THREE.SphereGeometry(0.5, 16, 16), []); // Circular Ornaments

  // Material (Shared standard material for high performance, though we could vary roughness)
  const sharedMat = useMemo(() => new THREE.MeshStandardMaterial({
    roughness: 0.3,
    metalness: 0.6,
    envMapIntensity: 1.5,
    flatShading: true,
  }), []);

  return (
    <>
      <TopStar state={state} />
      
      {/* Layer 1: Green Foliage (Bulk of the tree) */}
      <ParticleLayer 
        count={2500} 
        type="foliage" 
        state={state} 
        geometry={foliageGeo} 
        material={sharedMat} 
      />

      {/* Layer 2: Square Gifts (Boxes) */}
      <ParticleLayer 
        count={150} 
        type="gift" 
        state={state} 
        geometry={boxGeo} 
        material={sharedMat} 
      />

      {/* Layer 3: Circular Ornaments (Spheres) */}
      <ParticleLayer 
        count={150} 
        type="gift" 
        state={state} 
        geometry={sphereGeo} 
        material={sharedMat} 
      />
    </>
  );
};
