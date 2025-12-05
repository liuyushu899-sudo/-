import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, PerspectiveCamera, Sparkles, Float } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, Noise, ToneMapping } from '@react-three/postprocessing';
import { TreeParticles } from './TreeParticles';
import { TreeState } from '../types';
import * as THREE from 'three';

interface SceneProps {
  treeState: TreeState;
}

export const Scene: React.FC<SceneProps> = ({ treeState }) => {
  return (
    <Canvas
      dpr={[1, 2]}
      gl={{ 
        antialias: false, 
        toneMapping: THREE.ReinhardToneMapping,
        toneMappingExposure: 1.5,
        alpha: false 
      }}
      shadows
      className="w-full h-full absolute top-0 left-0 bg-[#000500]" // Deepest Green/Black
    >
      <PerspectiveCamera makeDefault position={[0, 0, 40]} fov={45} />
      
      {/* Background Ambience */}
      <color attach="background" args={['#010a05']} />
      <fog attach="fog" args={['#010a05', 20, 90]} />

      <Suspense fallback={null}>
        {/* -- Cinematic Lighting Rig -- */}
        
        {/* 1. Key Light: Warm Gold from top-right */}
        <spotLight 
            position={[20, 30, 20]} 
            angle={0.25} 
            penumbra={0.5} 
            intensity={2000} 
            castShadow 
            color="#ffeebb"
            distance={100}
            decay={2}
        />

        {/* 2. Rim Light: Cool Emerald/Blue from back-left for edge definition */}
        <spotLight 
            position={[-20, 10, -20]} 
            angle={0.5} 
            intensity={1500} 
            color="#00ffaa"
            distance={80}
            decay={2}
        />

        {/* 3. Fill Light: Soft ambient fill */}
        <ambientLight intensity={0.5} color="#064E3B" />
        
        {/* 4. Bottom Glow: Uplighting the tree base */}
        <pointLight position={[0, -15, 0]} intensity={500} color="#EAB308" distance={30} decay={2} />

        {/* Reflections */}
        <Environment preset="city" />

        {/* Ambient Floating Dust/Sparkles for atmosphere */}
        <Float speed={2} rotationIntensity={0.5} floatIntensity={1}>
           <Sparkles count={200} scale={40} size={3} speed={0.4} opacity={0.5} color="#FACC15" />
        </Float>

        {/* Core Content */}
        <group position={[0, -5, 0]}>
             <TreeParticles count={3000} state={treeState} />
        </group>

        {/* -- Post Processing Pipeline -- */}
        <EffectComposer disableNormalPass>
          {/* Intense Bloom for the "Glow" */}
          <Bloom 
            luminanceThreshold={0.9} // Only very bright hits glow
            mipmapBlur 
            intensity={2.0} 
            radius={0.6}
            levels={8}
          />
          {/* Tone Mapping to handle high dynamic range without clipping uglily */}
          <ToneMapping
             blendFunction={0} // NORMAL
             adaptive={true} 
             resolution={256} 
             middleGrey={0.6} 
             maxLuminance={16.0} 
             averageLuminance={1.0} 
             adaptationRate={1.0} 
          />
          <Vignette offset={0.2} darkness={0.6} />
          <Noise opacity={0.03} /> 
        </EffectComposer>

        <OrbitControls 
            enablePan={false} 
            minDistance={20} 
            maxDistance={60} 
            autoRotate={treeState === TreeState.TREE_SHAPE}
            autoRotateSpeed={0.8}
            enableDamping
            dampingFactor={0.05}
        />
      </Suspense>
    </Canvas>
  );
};