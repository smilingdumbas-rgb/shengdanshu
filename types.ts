import * as THREE from 'three';

export enum TreeMorphState {
  SCATTERED = 'SCATTERED',
  TREE_SHAPE = 'TREE_SHAPE',
}

export interface OrnamentData {
  id: number;
  scatterPosition: THREE.Vector3;
  treePosition: THREE.Vector3;
  scatterRotation: THREE.Euler;
  treeRotation: THREE.Euler;
  scale: number;
  type: 'box' | 'sphere' | 'star';
  color: THREE.Color;
  speed: number; // For floating animation speed
}

export interface FoliageUniforms {
  uTime: { value: number };
  uProgress: { value: number };
  uColorGreen: { value: THREE.Color };
  uColorGold: { value: THREE.Color };
}