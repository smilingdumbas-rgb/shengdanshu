import React, { useRef, useState, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment, ContactShadows } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing';
import * as THREE from 'three';
import { TreeMorphState } from '../types';
import { TRANSITION_DURATION } from '../constants';
import Foliage from './Foliage';
import Ornaments from './Ornaments';

interface SceneProps {
  treeState: TreeMorphState;
}

const AnimationController: React.FC<{ 
  targetState: TreeMorphState; 
  onUpdate: (val: number) => void 
}> = ({ targetState, onUpdate }) => {
  const progress = useRef(0);
  const targetValue = targetState === TreeMorphState.TREE_SHAPE ? 1 : 0;

  useFrame((state, delta) => {
    const speed = delta / TRANSITION_DURATION;
    
    // Smooth linear interpolation with clamp
    if (progress.current < targetValue) {
      progress.current = Math.min(progress.current + speed, targetValue);
    } else if (progress.current > targetValue) {
      progress.current = Math.max(progress.current - speed, targetValue);
    }
    
    // Apply an easing function for nicer feel (SmoothStep)
    // t * t * (3 - 2 * t)
    const t = progress.current;
    const eased = t * t * (3 - 2 * t);
    
    onUpdate(eased);
  });

  return null;
};

const RotatingCamera = ({ active }: { active: boolean }) => {
    useFrame((state) => {
        if (!active) return;
        const t = state.clock.getElapsedTime();
        // Slow subtle rotation
        const r = 35;
        state.camera.position.x = Math.sin(t * 0.1) * r;
        state.camera.position.z = Math.cos(t * 0.1) * r;
        state.camera.lookAt(0, 0, 0);
    });
    return null;
}

const Scene: React.FC<SceneProps> = ({ treeState }) => {
  const [morphValue, setMorphValue] = useState(0);

  return (
    <Canvas shadows dpr={[1, 2]} gl={{ antialias: false, toneMapping: THREE.ReinhardToneMapping, toneMappingExposure: 1.5 }}>
      <color attach="background" args={['#01140e']} />
      
      <PerspectiveCamera makeDefault position={[0, 2, 35]} fov={45} />
      <RotatingCamera active={treeState === TreeMorphState.TREE_SHAPE} />
      <OrbitControls 
        enablePan={false} 
        minDistance={10} 
        maxDistance={50} 
        enableDamping
        dampingFactor={0.05}
      />

      <AnimationController 
        targetState={treeState} 
        onUpdate={setMorphValue} 
      />

      {/* Lighting */}
      <ambientLight intensity={0.2} color="#002211" />
      <spotLight 
        position={[20, 50, 20]} 
        angle={0.2} 
        penumbra={1} 
        intensity={2} 
        castShadow 
        color="#ffd700"
      />
      <pointLight position={[-10, 10, -10]} intensity={1} color="#00ff88" />
      <pointLight position={[0, -10, 0]} intensity={0.5} color="#ff00aa" />

      {/* Content */}
      <group position={[0, 0, 0]}>
        <Foliage morphProgress={morphValue} />
        <Ornaments morphProgress={morphValue} />
      </group>

      {/* Floor Shadows */}
      <ContactShadows 
        resolution={1024} 
        scale={50} 
        blur={2} 
        opacity={0.5} 
        far={10} 
        color="#000000" 
      />

      {/* Environment for Reflections */}
      <Environment preset="city" />

      {/* Post Processing */}
      <EffectComposer disableNormalPass>
        <Bloom 
            luminanceThreshold={0.8} 
            mipmapBlur 
            intensity={1.5} 
            radius={0.6}
        />
        <Noise opacity={0.02} />
        <Vignette eskil={false} offset={0.1} darkness={1.1} />
      </EffectComposer>
    </Canvas>
  );
};

export default Scene;