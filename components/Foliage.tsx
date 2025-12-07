import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TreeMorphState, FoliageUniforms } from '../types';
import { COLOR_DEEP_GREEN, COLOR_GOLD, FOLIAGE_COUNT, TREE_HEIGHT, TREE_RADIUS_BASE, SCATTER_RADIUS } from '../constants';

// --- Shaders ---

const vertexShader = `
  uniform float uTime;
  uniform float uProgress;
  
  attribute vec3 aScatterPosition;
  attribute vec3 aTreePosition;
  attribute float aRandom;
  
  varying float vRandom;
  varying float vProgress;
  varying float vHeight;

  // Simple pseudo-random
  float random(vec2 st) {
      return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
  }

  // Simplex noise-ish for movement
  vec3 getNoise(vec3 p, float t) {
    float n = sin(p.x * 2.0 + t) * cos(p.y * 1.5 + t) * sin(p.z * 2.0 + t * 0.5);
    return vec3(n * 0.2); // Amplitude
  }

  void main() {
    vRandom = aRandom;
    vProgress = uProgress;
    
    // Ease the progress slightly for individual particles based on randomness
    float localProgress = smoothstep(0.0, 1.0, uProgress);
    
    // Morph position
    vec3 targetPos = mix(aScatterPosition, aTreePosition, localProgress);
    
    // Add "breathing" floating movement
    // When scattered (uProgress 0), movement is chaotic. 
    // When tree (uProgress 1), movement is subtle shimmering.
    float floatIntensity = mix(1.5, 0.1, localProgress);
    vec3 noise = getNoise(targetPos, uTime * (1.0 - localProgress * 0.5));
    
    vec3 finalPos = targetPos + noise * floatIntensity;
    
    vHeight = finalPos.y;

    vec4 mvPosition = modelViewMatrix * vec4(finalPos, 1.0);
    
    // Size attenuation
    float baseSize = mix(8.0, 5.0, localProgress);
    gl_PointSize = baseSize * (10.0 / -mvPosition.z);
    
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const fragmentShader = `
  uniform vec3 uColorGreen;
  uniform vec3 uColorGold;
  
  varying float vRandom;
  varying float vProgress;
  varying float vHeight;

  void main() {
    // Make point circular and soft
    vec2 cxy = 2.0 * gl_PointCoord - 1.0;
    float r = dot(cxy, cxy);
    if (r > 1.0) discard;
    
    float alpha = 1.0 - smoothstep(0.5, 1.0, r);

    // Color mixing
    // Base is green, tips/edges or random ones are gold
    vec3 color = uColorGreen;
    
    // Gradient up the tree
    float heightFactor = smoothstep(-5.0, 10.0, vHeight);
    
    // Sparkle effect
    if (vRandom > 0.85) {
        color = mix(uColorGreen, uColorGold, 0.8);
    }
    
    // Extra glow in scatter mode
    if (vProgress < 0.5) {
        color = mix(color, uColorGold, (1.0 - vProgress) * 0.3);
    }

    gl_FragColor = vec4(color, alpha * 0.8); // slight transparency
  }
`;

interface FoliageProps {
  morphProgress: number; // 0 to 1
}

const Foliage: React.FC<FoliageProps> = ({ morphProgress }) => {
  const pointsRef = useRef<THREE.Points>(null);

  // Generate Geometry Data Once
  const { positions, scatterPositions, treePositions, randoms } = useMemo(() => {
    const pos = new Float32Array(FOLIAGE_COUNT * 3);
    const scat = new Float32Array(FOLIAGE_COUNT * 3);
    const tree = new Float32Array(FOLIAGE_COUNT * 3);
    const rands = new Float32Array(FOLIAGE_COUNT);

    for (let i = 0; i < FOLIAGE_COUNT; i++) {
      const i3 = i * 3;

      // 1. SCATTER POSITION (Random Sphere)
      const r = SCATTER_RADIUS * Math.cbrt(Math.random());
      const theta = Math.random() * 2 * Math.PI;
      const phi = Math.acos(2 * Math.random() - 1);
      
      scat[i3] = r * Math.sin(phi) * Math.cos(theta);
      scat[i3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      scat[i3 + 2] = r * Math.cos(phi);

      // 2. TREE POSITION (Cone Spiral)
      // Normalized height 0 (bottom) to 1 (top)
      const hNorm = Math.random(); 
      const y = hNorm * TREE_HEIGHT - (TREE_HEIGHT / 2); // Center y around 0
      
      // Radius decreases as height increases
      const coneR = TREE_RADIUS_BASE * (1.0 - hNorm);
      
      // Spiral angle
      const angle = i * 0.1 + hNorm * 20.0; // Randomize slightly or use index
      // Add volume to the shell (not just surface)
      const volumeR = coneR * Math.sqrt(Math.random());

      tree[i3] = volumeR * Math.cos(angle);
      tree[i3 + 1] = y;
      tree[i3 + 2] = volumeR * Math.sin(angle);

      // Initial buffer position (doesn't really matter as shader overrides, but good for bounding box)
      pos[i3] = scat[i3];
      pos[i3 + 1] = scat[i3 + 1];
      pos[i3 + 2] = scat[i3 + 2];

      rands[i] = Math.random();
    }

    return {
      positions: pos,
      scatterPositions: scat,
      treePositions: tree,
      randoms: rands
    };
  }, []);

  const uniforms = useMemo<FoliageUniforms>(() => ({
    uTime: { value: 0 },
    uProgress: { value: 0 },
    uColorGreen: { value: COLOR_DEEP_GREEN },
    uColorGold: { value: COLOR_GOLD },
  }), []);

  useFrame((state) => {
    if (pointsRef.current && pointsRef.current.material) {
        const mat = pointsRef.current.material as THREE.ShaderMaterial;
        mat.uniforms.uTime.value = state.clock.elapsedTime;
        // Smoothly interpolate the shader uniform to the prop value
        // We use a simple lerp here for per-frame smoothness if prop changes abruptly, 
        // though the parent controls the main animation loop.
        mat.uniforms.uProgress.value = THREE.MathUtils.lerp(
            mat.uniforms.uProgress.value,
            morphProgress,
            0.1
        );
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position" // Base position
          count={FOLIAGE_COUNT}
          array={positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aScatterPosition"
          count={FOLIAGE_COUNT}
          array={scatterPositions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aTreePosition"
          count={FOLIAGE_COUNT}
          array={treePositions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aRandom"
          count={FOLIAGE_COUNT}
          array={randoms}
          itemSize={1}
        />
      </bufferGeometry>
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent={true}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};

export default Foliage;