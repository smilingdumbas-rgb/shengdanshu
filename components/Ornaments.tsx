import React, { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { OrnamentData } from '../types';
import { ORNAMENT_COUNT, TREE_HEIGHT, TREE_RADIUS_BASE, SCATTER_RADIUS, COLOR_GOLD, COLOR_ROSE_GOLD, COLOR_WHITE_GOLD } from '../constants';

interface OrnamentsProps {
  morphProgress: number;
}

const tempObject = new THREE.Object3D();
const tempPos = new THREE.Vector3();
const tempQuat = new THREE.Quaternion();

const Ornaments: React.FC<OrnamentsProps> = ({ morphProgress }) => {
  // We use two InstancedMeshes: one for Cubes (Gifts) and one for Spheres (Baubles)
  const sphereMeshRef = useRef<THREE.InstancedMesh>(null);
  const cubeMeshRef = useRef<THREE.InstancedMesh>(null);

  const { spheres, cubes } = useMemo(() => {
    const s: OrnamentData[] = [];
    const c: OrnamentData[] = [];

    for (let i = 0; i < ORNAMENT_COUNT; i++) {
      const isCube = Math.random() > 0.7; // 30% cubes (gifts), 70% spheres
      
      // 1. Scatter State
      const r = SCATTER_RADIUS * 0.8 * Math.cbrt(Math.random());
      const theta = Math.random() * 2 * Math.PI;
      const phi = Math.acos(2 * Math.random() - 1);
      const scatterPos = new THREE.Vector3(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi)
      );

      // 2. Tree State
      // Place ornaments more on the surface than foliage
      const hNorm = Math.random();
      const y = hNorm * TREE_HEIGHT - (TREE_HEIGHT / 2);
      const coneR = TREE_RADIUS_BASE * (1.0 - hNorm) * 0.9; // Slightly inside foliage
      const angle = i * 0.5 + hNorm * 10.0;
      
      const treePos = new THREE.Vector3(
        coneR * Math.cos(angle),
        y,
        coneR * Math.sin(angle)
      );

      const data: OrnamentData = {
        id: i,
        scatterPosition: scatterPos,
        treePosition: treePos,
        scatterRotation: new THREE.Euler(Math.random() * Math.PI, Math.random() * Math.PI, 0),
        treeRotation: new THREE.Euler(0, Math.random() * Math.PI, 0), // Upright on tree usually
        scale: Math.random() * 0.3 + 0.1,
        type: isCube ? 'box' : 'sphere',
        color: Math.random() > 0.5 ? COLOR_GOLD : (Math.random() > 0.5 ? COLOR_ROSE_GOLD : COLOR_WHITE_GOLD),
        speed: Math.random() * 0.5 + 0.2
      };

      if (isCube) c.push(data);
      else s.push(data);
    }

    return { spheres: s, cubes: c };
  }, []);

  useFrame((state) => {
    const time = state.clock.elapsedTime;
    // Animate Spheres
    if (sphereMeshRef.current) {
        spheres.forEach((data, i) => {
            // Lerp Position
            tempPos.lerpVectors(data.scatterPosition, data.treePosition, morphProgress);
            
            // Add slight float
            const floatAmount = (1.0 - morphProgress) * 0.5; // Float more when scattered
            tempPos.y += Math.sin(time * data.speed + data.id) * floatAmount;

            // Rotation
            // Convert Eulers to Quaternions for smooth slerp would be ideal, but simple Euler lerp is okay for this visual
            // Let's just rotate continuously in scatter, fixed in tree
            const rotX = THREE.MathUtils.lerp(data.scatterRotation.x + time, data.treeRotation.x, morphProgress);
            const rotY = THREE.MathUtils.lerp(data.scatterRotation.y + time, data.treeRotation.y, morphProgress);
            
            tempObject.position.copy(tempPos);
            tempObject.rotation.set(rotX, rotY, 0);
            tempObject.scale.setScalar(data.scale * (0.5 + 0.5 * morphProgress)); // Grow slightly when forming tree
            
            tempObject.updateMatrix();
            sphereMeshRef.current!.setMatrixAt(i, tempObject.matrix);
            // Dynamic color logic could go here if we used setColorAt, but static is fine
        });
        sphereMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    // Animate Cubes
    if (cubeMeshRef.current) {
        cubes.forEach((data, i) => {
            tempPos.lerpVectors(data.scatterPosition, data.treePosition, morphProgress);
            
            // Cubes float slower
            const floatAmount = (1.0 - morphProgress) * 0.3;
            tempPos.y += Math.cos(time * data.speed + data.id) * floatAmount;

            const rotX = THREE.MathUtils.lerp(data.scatterRotation.x + time * 0.5, data.treeRotation.x, morphProgress);
            const rotY = THREE.MathUtils.lerp(data.scatterRotation.y + time * 0.5, data.treeRotation.y, morphProgress);

            tempObject.position.copy(tempPos);
            tempObject.rotation.set(rotX, rotY, 0);
            tempObject.scale.setScalar(data.scale * (0.8 + 0.2 * morphProgress));

            tempObject.updateMatrix();
            cubeMeshRef.current!.setMatrixAt(i, tempObject.matrix);
        });
        cubeMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  // Set colors once
  useLayoutEffect(() => {
    if (sphereMeshRef.current) {
        spheres.forEach((data, i) => {
            sphereMeshRef.current!.setColorAt(i, data.color);
        });
        sphereMeshRef.current.instanceColor!.needsUpdate = true;
    }
    if (cubeMeshRef.current) {
        cubes.forEach((data, i) => {
            cubeMeshRef.current!.setColorAt(i, data.color);
        });
        cubeMeshRef.current.instanceColor!.needsUpdate = true;
    }
  }, [spheres, cubes]);

  return (
    <group>
      <instancedMesh ref={sphereMeshRef} args={[undefined, undefined, spheres.length]} castShadow receiveShadow>
        <sphereGeometry args={[1, 16, 16]} />
        <meshStandardMaterial 
            roughness={0.2} 
            metalness={0.9} 
            color="#ffffff"
            emissive="#443300"
            emissiveIntensity={0.2}
        />
      </instancedMesh>

      <instancedMesh ref={cubeMeshRef} args={[undefined, undefined, cubes.length]} castShadow receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial 
            roughness={0.3} 
            metalness={0.6}
            color="#ffffff"
        />
      </instancedMesh>
    </group>
  );
};

export default Ornaments;