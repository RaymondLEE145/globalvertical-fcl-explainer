'use client';

import { Float, Line, RoundedBox } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode
} from 'react';
import * as THREE from 'three';
import { COUNTRIES } from '@/lib/countries';
import {
  COUNTRY_MAP_SHAPES,
  getCameraPreset,
  getQualitySettings,
  getSceneLabel,
  SCENE_META,
  SCENE_PALETTE,
  SCENE_ROUTE,
  type SceneZone
} from '@/lib/threeConfig';
import type {
  CountryCode,
  Scenario,
  ScenarioStep,
  SceneVisualProps,
  ThreeQuality,
  ThreeSceneKey
} from '@/lib/types';

export interface ThreeSceneProps extends SceneVisualProps {
  active: boolean;
  quality: ThreeQuality;
}

type Vec3 = [number, number, number];

interface MaterialOptions {
  roughness?: number;
  metalness?: number;
  transparent?: boolean;
  opacity?: number;
  emissive?: string;
  emissiveIntensity?: number;
  flatShading?: boolean;
  doubleSide?: boolean;
  depthWrite?: boolean;
}

interface BasicOptions {
  transparent?: boolean;
  opacity?: number;
  doubleSide?: boolean;
  depthWrite?: boolean;
}

interface WorldResources {
  box: THREE.BoxGeometry;
  cylinder: THREE.CylinderGeometry;
  sphere: THREE.SphereGeometry;
  getStandard: (color: string, options?: MaterialOptions) => THREE.MeshStandardMaterial;
  getBasic: (color: string, options?: BasicOptions) => THREE.MeshBasicMaterial;
  dispose: () => void;
}

const WorldResourcesContext = createContext<WorldResources | null>(null);

function WorldResourcesProvider({ children }: { children: ReactNode }) {
  const resources = useMemo<WorldResources>(() => {
    const box = new THREE.BoxGeometry(1, 1, 1);
    const cylinder = new THREE.CylinderGeometry(1, 1, 1, 16);
    const sphere = new THREE.SphereGeometry(1, 16, 12);
    const standardMaterials: THREE.MeshStandardMaterial[] = [];
    const basicMaterials: THREE.MeshBasicMaterial[] = [];
    const standardCache = new Map<string, THREE.MeshStandardMaterial>();
    const basicCache = new Map<string, THREE.MeshBasicMaterial>();

    const getStandard = (color: string, options: MaterialOptions = {}) => {
      const key = [
        color,
        options.roughness ?? 0.72,
        options.metalness ?? 0.04,
        options.transparent ?? false,
        options.opacity ?? 1,
        options.emissive ?? '',
        options.emissiveIntensity ?? 0,
        options.flatShading ?? false,
        options.doubleSide ?? false,
        options.depthWrite ?? true
      ].join('|');
      const cached = standardCache.get(key);
      if (cached) return cached;
      const material = new THREE.MeshStandardMaterial({
        color,
        roughness: options.roughness ?? 0.72,
        metalness: options.metalness ?? 0.04,
        transparent: options.transparent ?? false,
        opacity: options.opacity ?? 1,
        emissive: options.emissive ?? '#000000',
        emissiveIntensity: options.emissiveIntensity ?? 0,
        flatShading: options.flatShading ?? false,
        side: options.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
        depthWrite: options.depthWrite ?? true
      });
      standardMaterials.push(material);
      standardCache.set(key, material);
      return material;
    };

    const getBasic = (color: string, options: BasicOptions = {}) => {
      const key = [color, options.transparent ?? false, options.opacity ?? 1, options.doubleSide ?? false, options.depthWrite ?? true].join('|');
      const cached = basicCache.get(key);
      if (cached) return cached;
      const material = new THREE.MeshBasicMaterial({
        color,
        transparent: options.transparent ?? false,
        opacity: options.opacity ?? 1,
        side: options.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
        depthWrite: options.depthWrite ?? true
      });
      basicMaterials.push(material);
      basicCache.set(key, material);
      return material;
    };

    return {
      box,
      cylinder,
      sphere,
      getStandard,
      getBasic,
      dispose: () => {
        box.dispose();
        cylinder.dispose();
        sphere.dispose();
        standardMaterials.forEach((material) => material.dispose());
        basicMaterials.forEach((material) => material.dispose());
      }
    };
  }, []);

  useEffect(() => {
    return () => resources.dispose();
  }, [resources]);

  return <WorldResourcesContext.Provider value={resources}>{children}</WorldResourcesContext.Provider>;
}

function useWorldResources(): WorldResources {
  const resources = useContext(WorldResourcesContext);
  if (!resources) {
    throw new Error('ThreeScene resources are not available.');
  }
  return resources;
}

interface BlockProps extends MaterialOptions {
  position: Vec3;
  size: Vec3;
  color: string;
  rotation?: Vec3;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

function Block({ position, size, color, rotation, castShadow = false, receiveShadow = false, ...materialOptions }: BlockProps) {
  const resources = useWorldResources();
  return (
    <mesh
      geometry={resources.box}
      material={resources.getStandard(color, materialOptions)}
      position={position}
      scale={size}
      rotation={rotation}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    />
  );
}

interface CylinderProps extends MaterialOptions {
  position: Vec3;
  radius: number;
  height: number;
  color: string;
  rotation?: Vec3;
  castShadow?: boolean;
}

function Cylinder({ position, radius, height, color, rotation, castShadow = false, ...materialOptions }: CylinderProps) {
  const resources = useWorldResources();
  return (
    <mesh
      geometry={resources.cylinder}
      material={resources.getStandard(color, materialOptions)}
      position={position}
      scale={[radius, height, radius]}
      rotation={rotation}
      castShadow={castShadow}
    />
  );
}

interface SphereProps {
  position: Vec3;
  radius: number;
  color: string;
  scale?: Vec3;
}

function Sphere({ position, radius, color, scale }: SphereProps) {
  const resources = useWorldResources();
  return (
    <mesh
      geometry={resources.sphere}
      material={resources.getBasic(color)}
      position={position}
      scale={scale ?? [radius, radius, radius]}
    />
  );
}

function Ground({ countryCode }: { countryCode: CountryCode }) {
  const accent = COUNTRIES[countryCode].accent;
  return (
    <group>
      <RoundedBox args={[27.2, 0.44, 8.8]} radius={0.22} smoothness={3} position={[-1, -0.22, 0]} receiveShadow>
        <meshStandardMaterial color="#F6F6F1" roughness={0.86} metalness={0.02} />
      </RoundedBox>
      <RoundedBox args={[27.5, 0.24, 9.08]} radius={0.24} smoothness={2} position={[-1, -0.56, 0]}>
        <meshStandardMaterial color="#C5D2CB" roughness={0.9} metalness={0.02} />
      </RoundedBox>

      <Block position={[-9.25, 0.026, -0.825]} size={[10.1, 0.05, 6.15]} color="#DDF2EB" transparent opacity={0.86} roughness={0.95} />
      <Block position={[-1.475, 0.028, -0.775]} size={[4.05, 0.05, 5.25]} color="#E4E9E5" transparent opacity={0.92} roughness={0.95} />
      <Block position={[3.6, 0.03, -0.925]} size={[5.9, 0.052, 6.35]} color="#BFE0E3" transparent opacity={0.96} roughness={0.35} metalness={0.08} />
      <Block position={[7.075, 0.03, -1.2]} size={[2.85, 0.05, 4.0]} color="#F8ECDC" transparent opacity={0.92} roughness={0.95} />
      <Block position={[10.6, 0.031, -1.475]} size={[3.5, 0.05, 4.05]} color={accent} transparent opacity={0.15} roughness={0.95} />
      <Block position={[-0.975, 0.027, 2.935]} size={[26.65, 0.046, 1.23]} color="#E8ECE7" transparent opacity={0.82} roughness={0.95} />

      <gridHelper args={[27, 14, '#C6D4CE', '#D7E1DC']} position={[-1, 0.055, 0]} scale={[1, 1, 0.3]} />
    </group>
  );
}

function Factory({ active }: { active: boolean }) {
  return (
    <group>
      <Block position={[-13.2, 1.0, -2.3]} size={[3, 2, 2.4]} color="#EFE9DC" castShadow receiveShadow />
      <Block position={[-13.2, 2.11, -2.3]} size={[3.2, 0.22, 2.6]} color={SCENE_PALETTE.navyMid} castShadow />
      <Block position={[-14.1, 2.645, -3.0]} size={[0.26, 0.85, 0.26]} color="#D8D1C3" />
      <Block position={[-12.4, 2.35, -2.6]} size={[0.42, 0.26, 0.42]} color="#C9D2CC" />
      <Block position={[-11.72, 0.73, -2.3]} size={[0.1, 1.26, 1.05]} color="#1D425E" />
      <Block position={[-11.55, 1.67, -2.3]} size={[0.42, 0.1, 1.5]} color={active ? SCENE_PALETTE.tealBright : SCENE_PALETTE.teal} />
      <Block position={[-11.0, 0.08, -2.2]} size={[0.85, 0.16, 1.8]} color="#D8D0C1" receiveShadow />
      <Block position={[-10.95, 0.38, -2.55]} size={[0.5, 0.44, 0.42]} color="#D6862A" />
      <Block position={[-10.95, 0.32, -2.0]} size={[0.52, 0.32, 0.45]} color="#F3EFE4" />
      <Block position={[-10.95, 0.75, -2.55]} size={[0.45, 0.3, 0.36]} color="#F5F1E6" />
      <Block position={[-12.7, 1.01, -0.98]} size={[0.52, 0.78, 0.14]} color="#F4F9F8" />
      <Block position={[-13.65, 1.01, -0.98]} size={[0.52, 0.78, 0.14]} color="#F4F9F8" />
    </group>
  );
}

function Warehouse({ active }: { active: boolean }) {
  return (
    <group>
      <Block position={[-9.0, 0.95, -2.1]} size={[3.5, 1.9, 2.5]} color="#EDE8DC" castShadow receiveShadow />
      <Block position={[-9.0, 2.01, -2.1]} size={[3.72, 0.22, 2.72]} color={SCENE_PALETTE.navyMid} castShadow />
      <Block position={[-7.2, 0.7, -2.72]} size={[0.1, 1.24, 0.82]} color="#123753" />
      <Block position={[-7.2, 0.7, -1.52]} size={[0.1, 1.24, 0.82]} color={active ? SCENE_PALETTE.tealBright : '#0E7B70'} />
      <Block position={[-7.05, 1.45, -2.72]} size={[0.36, 0.1, 1.02]} color={active ? SCENE_PALETTE.amber : '#E7A441'} />
      <Block position={[-7.05, 1.45, -1.52]} size={[0.36, 0.1, 1.02]} color={active ? SCENE_PALETTE.amber : '#E7A441'} />
      <Block position={[-9.5, 2.28, -3.38]} size={[0.36, 0.32, 0.3]} color="#CBD4CE" />
      <Block position={[-8.5, 2.28, -3.38]} size={[0.36, 0.32, 0.3]} color="#CBD4CE" />

      {/* Open rack and cargo waiting in the loading lane */}
      <Block position={[-10.62, 0.75, 0.42]} size={[0.9, 1.5, 0.12]} color={SCENE_PALETTE.teal} />
      <Block position={[-10.62, 0.59, 0.42]} size={[0.9, 0.08, 0.55]} color="#0B5F59" />
      <Block position={[-10.62, 1.06, 0.42]} size={[0.9, 0.08, 0.55]} color="#0B5F59" />
      <Block position={[-10.9, 0.75, 0.46]} size={[0.28, 0.3, 0.3]} color="#F0B24B" />
      <Block position={[-10.46, 0.75, 0.46]} size={[0.26, 0.3, 0.3]} color="#F7F3E8" />
      <Block position={[-10.72, 1.22, 0.46]} size={[0.3, 0.28, 0.3]} color="#F7F3E8" />
      <Block position={[-10.28, 1.22, 0.46]} size={[0.28, 0.28, 0.3]} color="#48B5A6" />

      <Block position={[-8.45, 0.2, 0.35]} size={[0.55, 0.4, 0.55]} color="#D9A555" />
      <Block position={[-7.82, 0.2, 0.35]} size={[0.55, 0.4, 0.55]} color="#E9E3D6" />
      <Block position={[-8.45, 0.55, 0.35]} size={[0.48, 0.3, 0.48]} color="#E8E2D4" />
      <Block position={[-7.82, 0.55, 0.35]} size={[0.48, 0.3, 0.48]} color="#53B7A8" />
      <Block position={[-8.15, 0.18, 0.98]} size={[0.6, 0.36, 0.5]} color="#E9A33C" />
    </group>
  );
}

function ContainerTruck({ active }: { active: boolean }) {
  return (
    <group>
      <Block position={[-4.9, 0.19, 0.55]} size={[4.35, 0.18, 0.93]} color="#263A46" castShadow />
      <RoundedBox args={[3.0, 1.3, 1.24]} radius={0.08} smoothness={2} position={[-5.3, 1.02, 0.55]} castShadow receiveShadow>
        <meshStandardMaterial
          color={active ? '#12A391' : '#0E8B7C'}
          roughness={0.55}
          metalness={0.12}
          emissive={active ? '#0C8475' : '#000000'}
          emissiveIntensity={active ? 0.28 : 0}
        />
      </RoundedBox>
      {[-6.5, -6.05, -5.6, -5.15, -4.7, -4.25, -3.9].map((x) => (
        <Block key={`rib-${x}`} position={[x, 1.02, 1.19]} size={[0.055, 1.08, 0.05]} color="#4CC6B6" />
      ))}
      <Block position={[-3.77, 1.0, 0.55]} size={[0.05, 1.0, 0.86]} color="#F6F4EC" />
      <Block position={[-5.3, 1.695, 0.55]} size={[3.0, 0.07, 1.3]} color="#E8D6B3" />
      <Block position={[-3.0, 0.72, 0.55]} size={[1.0, 0.94, 1.08]} color="#F7F4EC" castShadow />
      <Block position={[-2.48, 0.91, 0.55]} size={[0.06, 0.34, 0.82]} color="#173C59" />
      <Block position={[-2.95, 0.89, 1.11]} size={[0.54, 0.34, 0.06]} color="#173C59" />
      <Cylinder position={[-6.55, 0.29, 1.15]} radius={0.27} height={0.18} color="#0B2238" rotation={[Math.PI / 2, 0, 0]} />
      <Cylinder position={[-4.0, 0.29, 1.15]} radius={0.27} height={0.18} color="#0B2238" rotation={[Math.PI / 2, 0, 0]} />
      <Cylinder position={[-2.98, 0.29, 1.13]} radius={0.25} height={0.17} color="#0B2238" rotation={[Math.PI / 2, 0, 0]} />
      <Cylinder position={[-6.55, 0.29, 1.245]} radius={0.11} height={0.02} color="#8FA3A8" rotation={[Math.PI / 2, 0, 0]} />
      <Cylinder position={[-4.0, 0.29, 1.245]} radius={0.11} height={0.02} color="#8FA3A8" rotation={[Math.PI / 2, 0, 0]} />
      <Cylinder position={[-2.98, 0.29, 1.22]} radius={0.1} height={0.02} color="#8FA3A8" rotation={[Math.PI / 2, 0, 0]} />
    </group>
  );
}

function HangingContainer({ playing }: { playing: boolean }) {
  const group = useRef<THREE.Group>(null);
  const elapsed = useRef(0);

  useFrame((_, delta) => {
    if (playing) elapsed.current += Math.min(delta, 0.05);
    if (group.current) {
      group.current.position.y = 3.83 + Math.sin(elapsed.current * 0.9) * 0.07;
    }
  });

  return (
    <group ref={group} position={[0.3, 3.83, -1.2]}>
      <Block position={[0, 0, 0]} size={[1.0, 0.5, 0.5]} color="#E2833C" castShadow />
      <Block position={[0, 0.08, 0.26]} size={[0.84, 0.35, 0.04]} color="#F7F1E4" />
      <Line points={[[-0.45, 0.8, 0], [-0.22, 0.27, 0]]} color="#35515F" lineWidth={1} />
      <Line points={[[0.0, 0.8, 0], [0.22, 0.27, 0]]} color="#35515F" lineWidth={1} />
    </group>
  );
}

function PortCrane({ playing }: { playing: boolean }) {
  return (
    <group>
      <Block position={[-1.4, 0.16, -0.85]} size={[3.5, 0.22, 2.8]} color="#D4DDD9" castShadow receiveShadow />
      <Block position={[-2.3, 2.62, -1.2]} size={[0.3, 4.7, 0.3]} color="#0E5060" castShadow />
      <Block position={[-2.45, 0.43, -1.2]} size={[0.6, 0.32, 0.6]} color="#0B3B49" />
      <Block position={[-0.55, 4.92, -1.2]} size={[4.0, 0.2, 0.22]} color="#0F5162" castShadow />
      <Block position={[-2.65, 4.92, -1.2]} size={[0.7, 0.2, 0.2]} color="#0F5162" />
      <Block position={[-2.98, 4.71, -1.2]} size={[0.46, 0.42, 0.5]} color="#C87816" />
      <Block position={[-2.3, 5.26, -1.2]} size={[0.2, 0.48, 0.2]} color="#D28B27" />
      <Block position={[-0.15, 4.71, -1.2]} size={[0.36, 0.22, 0.4]} color="#F7F4ED" />
      <Line points={[[-2.3, 5.5, -1.2], [1.38, 5.02, -1.2]]} color="#35515F" lineWidth={1} />
      <Line points={[[-2.3, 5.5, -1.2], [-3.0, 5.02, -1.2]]} color="#35515F" lineWidth={1} />
      <HangingContainer playing={playing} />
    </group>
  );
}

function Ship({ playing }: { playing: boolean }) {
  const group = useRef<THREE.Group>(null);
  const elapsed = useRef(0);

  useFrame((_, delta) => {
    if (playing) elapsed.current += Math.min(delta, 0.05);
    if (group.current) {
      const t = elapsed.current;
      group.current.position.y = 0.08 + Math.sin(t * 1.1) * 0.07;
      group.current.rotation.z = Math.sin(t * 0.8) * 0.009;
    }
  });

  const containers: Array<[number, number, number, string]> = [
    [-0.8, 1.07, -0.27, '#0F8B7C'],
    [-0.2, 1.07, -0.27, '#D88734'],
    [0.4, 1.07, -0.27, '#EFE9DD'],
    [0.98, 1.07, -0.27, '#2E6D86'],
    [-0.8, 1.07, 0.25, '#E7E2D6'],
    [-0.2, 1.07, 0.25, '#0E756C'],
    [0.98, 1.07, 0.25, '#D88734'],
    [-0.8, 1.51, -0.27, '#D88734'],
    [0.4, 1.51, -0.27, '#0F8B7C'],
    [-0.2, 1.51, 0.25, '#2E6D86']
  ];

  return (
    <group ref={group} position={[3.05, 0.08, -1.55]}>
      <RoundedBox args={[4.1, 0.62, 1.55]} radius={0.16} smoothness={3} position={[0, 0.31, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#173E5B" roughness={0.55} metalness={0.16} />
      </RoundedBox>
      <Block position={[2.01, 0.38, 0]} size={[0.42, 0.48, 1.28]} color="#173E5B" />
      <Block position={[2.23, 0.45, 0]} size={[0.2, 0.34, 0.76]} color="#1A4665" />
      <Block position={[-0.05, 0.78, 0]} size={[3.98, 0.16, 1.4]} color="#F3F0E7" receiveShadow />
      <Block position={[-0.05, 0.45, 0.785]} size={[3.6, 0.05, 0.03]} color="#FFFFFF" opacity={0.5} />
      <Block position={[-1.59, 1.36, 0]} size={[0.74, 1.0, 1.12]} color="#EEEBE2" castShadow />
      <Block position={[-1.59, 1.55, 0.56]} size={[0.54, 0.2, 0.08]} color="#173C59" />
      <Block position={[-1.59, 2.14, -0.21]} size={[0.28, 0.56, 0.28]} color="#D57438" />
      <Block position={[-1.59, 1.9, 0]} size={[0.74, 0.08, 1.12]} color="#0F5060" />

      {containers.map(([x, y, z, color], index) => (
        <Block key={`ship-container-${index}`} position={[x, y, z]} size={[0.56, 0.42, 0.46]} color={color} castShadow />
      ))}
    </group>
  );
}

function CustomsGate({ active }: { active: boolean }) {
  return (
    <group>
      <Block position={[7.0, 0.08, -1.0]} size={[3.0, 0.12, 2.2]} color="#E5E0D5" receiveShadow />
      <Block position={[6.6, 1.19, -2.1]} size={[0.28, 2.1, 0.34]} color="#173C59" castShadow />
      <Block position={[6.6, 1.19, -0.12]} size={[0.3, 2.1, 0.36]} color="#173C59" castShadow />
      <Block position={[6.72, 2.34, -1.11]} size={[0.92, 0.24, 2.64]} color="#0E5060" castShadow />
      <Block position={[7.2, 2.51, -1.11]} size={[0.2, 0.1, 2.72]} color={active ? '#F0B24B' : '#2F6B78'} />
      <Block position={[6.93, 2.31, -0.02]} size={[0.74, 0.26, 0.08]} color="#F5F1E8" />
      <Block position={[7.62, 0.72, -2.02]} size={[0.72, 1.16, 0.82]} color="#F3EFE6" castShadow />
      <Block position={[7.62, 1.01, -1.59]} size={[0.5, 0.3, 0.08]} color="#173C59" />
      <Block position={[7.62, 1.35, -2.02]} size={[0.8, 0.1, 0.9]} color={active ? SCENE_PALETTE.amber : '#0E756C'} />
      <Block position={[6.8, 1.0, -1.1]} size={[0.1, 0.1, 1.45]} color="#F7F3E8" />
      <Block position={[6.8, 0.58, -0.4]} size={[0.16, 0.86, 0.16]} color="#0E756C" />
    </group>
  );
}

function DestinationMap({
  countryCode,
  accent,
  playing
}: {
  countryCode: CountryCode;
  accent: string;
  playing: boolean;
}) {
  const shapes = COUNTRY_MAP_SHAPES[countryCode];
  const geometries = useMemo(() => {
    return shapes.shapes.map((shape) => {
      const points = shape.map(([u, v]) => new THREE.Vector2(u * 1.0, -v * 0.78));
      const mapShape = new THREE.Shape();
      mapShape.moveTo(points[0].x, points[0].y);
      points.slice(1).forEach((point) => mapShape.lineTo(point.x, point.y));
      mapShape.closePath();
      return new THREE.ShapeGeometry(mapShape);
    });
  }, [shapes]);

  useEffect(() => {
    return () => geometries.forEach((geometry) => geometry.dispose());
  }, [geometries]);

  const markerX = 10.8 + shapes.marker[0] * 1.0;
  const markerZ = -1.9 + shapes.marker[1] * 0.78;

  return (
    <group>
      <RoundedBox args={[2.55, 0.18, 2.05]} radius={0.08} smoothness={2} position={[10.8, 0.13, -1.9]} castShadow receiveShadow>
        <meshStandardMaterial color="#F0ECE2" roughness={0.82} />
      </RoundedBox>
      <group position={[10.8, 0.235, -1.9]} rotation={[-Math.PI / 2, 0, 0]}>
        {geometries.map((geometry, index) => (
          <mesh key={index} geometry={geometry} renderOrder={2}>
            <meshBasicMaterial
              color={accent}
              transparent
              opacity={index === 0 ? 0.9 : 0.7}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[markerX, 0.238, markerZ]}>
        <ringGeometry args={[0.15, 0.22, 32]} />
        <meshBasicMaterial color={accent} transparent opacity={0.7} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[markerX, 0.42, markerZ]}>
        <cylinderGeometry args={[0.025, 0.025, 0.38, 10]} />
        <meshBasicMaterial color={accent} />
      </mesh>
      <Float speed={playing ? 1.6 : 0} rotationIntensity={0} floatIntensity={playing ? 0.4 : 0} floatingRange={[-0.05, 0.05]}>
        <group position={[markerX, 0.72, markerZ]}>
          <mesh>
            <sphereGeometry args={[0.105, 18, 14]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.3} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0, 0]} scale={[1.5, 1.5, 1.5]}>
            <sphereGeometry args={[0.105, 16, 12]} />
            <meshBasicMaterial color="#FFFFFF" transparent opacity={0.24} depthWrite={false} />
          </mesh>
        </group>
      </Float>
    </group>
  );
}

function DeliveryVan({ playing, isDelivery }: { playing: boolean; isDelivery: boolean }) {
  const group = useRef<THREE.Group>(null);
  const elapsed = useRef(0);

  useFrame((_, delta) => {
    if (playing && isDelivery) elapsed.current += Math.min(delta, 0.05);
    if (group.current) {
      const t = elapsed.current;
      group.current.position.x = 9.9 + (isDelivery && playing ? Math.sin(t * 0.85) * 0.2 + 0.2 : 0);
    }
  });

  return (
    <group ref={group} position={[9.9, 0, 2.65]}>
      <Block position={[0, 0.4, 0.3]} size={[1.3, 0.72, 0.7]} color="#F6F2E9" castShadow receiveShadow />
      <Block position={[0.75, 0.33, 0.3]} size={[0.54, 0.58, 0.68]} color="#0E8B7C" castShadow />
      <Block position={[1.04, 0.54, 0.3]} size={[0.05, 0.28, 0.5]} color="#173C59" />
      <Block position={[-0.2, 0.36, 0.66]} size={[0.06, 0.46, 0.03]} color="#0E8B7C" />
      <Cylinder position={[-0.36, 0.22, 0.68]} radius={0.22} height={0.15} color="#0B2238" rotation={[Math.PI / 2, 0, 0]} />
      <Cylinder position={[0.6, 0.22, 0.68]} radius={0.22} height={0.15} color="#0B2238" rotation={[Math.PI / 2, 0, 0]} />
    </group>
  );
}

function FocusBeacon({
  focus,
  accent,
  playing,
  isTwist
}: {
  focus: Vec3;
  accent: string;
  playing: boolean;
  isTwist: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const target = useMemo(() => new THREE.Vector3(focus[0], 0.075, focus[2]), [focus]);

  useFrame((_, delta) => {
    if (group.current) {
      const alpha = 1 - Math.exp(-Math.min(delta, 0.05) * 3.2);
      group.current.position.lerp(target, alpha);
      if (playing) group.current.rotation.y += delta * 0.35;
    }
  });

  const crystalHeight = focus[1] + 1.18;

  return (
    <group ref={group} position={[focus[0], 0.075, focus[2]]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[1.25, 1.5, 56]} />
        <meshBasicMaterial color={accent} transparent opacity={0.52} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
        <circleGeometry args={[1.2, 40]} />
        <meshBasicMaterial color={accent} transparent opacity={0.11} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, crystalHeight / 2, 0]}>
        <cylinderGeometry args={[0.012, 0.012, crystalHeight, 8]} />
        <meshBasicMaterial color={accent} transparent opacity={0.35} />
      </mesh>
      <Float speed={playing ? 1.4 : 0} rotationIntensity={0} floatIntensity={playing ? 0.45 : 0} floatingRange={[-0.06, 0.06]}>
        <group position={[0, crystalHeight + 0.22, 0]}>
          <mesh rotation={[Math.PI / 4, 0, Math.PI / 4]} scale={[0.26, 0.42, 0.26]}>
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.55} roughness={0.3} metalness={0.15} />
          </mesh>
          {isTwist ? (
            <mesh position={[0, 0, 0]} rotation={[0, 0, 0]}>
              <torusGeometry args={[0.42, 0.035, 8, 28]} />
              <meshBasicMaterial color={SCENE_PALETTE.amberSoft} transparent opacity={0.9} />
            </mesh>
          ) : null}
        </group>
      </Float>
    </group>
  );
}

function Lights({ shadows, shadowMapSize }: { shadows: boolean; shadowMapSize: number }) {
  return (
    <>
      <ambientLight intensity={0.95} />
      <hemisphereLight args={['#FFFFFF', '#C7DFD9', 0.85]} />
      <directionalLight
        position={[8, 16, 10]}
        intensity={2.0}
        color="#FFF3E0"
        castShadow={shadows}
        shadow-mapSize-width={shadowMapSize}
        shadow-mapSize-height={shadowMapSize}
        shadow-camera-left={-17}
        shadow-camera-right={17}
        shadow-camera-top={14}
        shadow-camera-bottom={-11}
        shadow-camera-near={1}
        shadow-camera-far={45}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <directionalLight position={[-12, 9, -7]} intensity={0.5} color="#BDE7DC" />
    </>
  );
}

function CameraRig({ sceneKey }: { sceneKey: ThreeSceneKey }) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const preset = useMemo(
    () => getCameraPreset(sceneKey, size.width / Math.max(size.height, 1)),
    [sceneKey, size.width, size.height]
  );
  const targetPosition = useMemo(() => new THREE.Vector3(...preset.position), [preset]);
  const targetLook = useMemo(() => new THREE.Vector3(...preset.target), [preset]);
  const currentLook = useRef<THREE.Vector3>(new THREE.Vector3(...preset.target));
  const firstFrame = useRef(true);

  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = preset.fov;
      camera.near = 0.1;
      camera.far = 120;
      camera.updateProjectionMatrix();
    }
    if (firstFrame.current) {
      camera.position.copy(targetPosition);
      currentLook.current.copy(targetLook);
      camera.lookAt(targetLook);
      firstFrame.current = false;
    }
  }, [camera, preset.fov, targetLook, targetPosition]);

  useFrame((_, delta) => {
    const alpha = 1 - Math.exp(-Math.min(delta, 0.06) * 2.5);
    camera.position.lerp(targetPosition, alpha);
    currentLook.current.lerp(targetLook, alpha);
    camera.lookAt(currentLook.current);
  });

  return null;
}

function LogisticsWorld({ scenario, step, playing }: { scenario: Scenario; step: ScenarioStep; playing: boolean }) {
  const meta = SCENE_META[step.threeSceneKey];
  const zone = meta.zone;
  const isTwist = Boolean(meta.isTwist);
  const accent = isTwist ? SCENE_PALETTE.amber : zone === 'destination' ? COUNTRIES[scenario.country].accent : SCENE_PALETTE.tealBright;
  const routePoints = useMemo(
    () => SCENE_ROUTE.map(([x, y, z]) => [x, y + 0.02, z] as Vec3),
    []
  );
  const activeRoute = routePoints[meta.routeIndex] ?? routePoints[0];
  const activeSegment =
    meta.routeIndex > 0 ? [routePoints[meta.routeIndex - 1], routePoints[meta.routeIndex]] : null;

  return (
    <>
      <Ground countryCode={scenario.country} />
      <Factory active={zone === 'factory'} />
      <Warehouse active={zone === 'origin'} />
      <ContainerTruck active={zone === 'container'} />
      <PortCrane playing={playing} />
      <Ship playing={playing} />
      <CustomsGate active={zone === 'customs'} />
      <DestinationMap countryCode={scenario.country} accent={COUNTRIES[scenario.country].accent} playing={playing} />
      <DeliveryVan playing={playing} isDelivery={step.threeSceneKey === 'final-delivery'} />

      <Line points={routePoints} color="#98B3AC" lineWidth={2.1} dashed dashSize={0.22} gapSize={0.2} />
      {activeSegment ? <Line points={activeSegment} color={accent} lineWidth={4.2} /> : null}
      <mesh position={[activeRoute[0], activeRoute[1] + 0.12, activeRoute[2]]}>
        <cylinderGeometry args={[0.15, 0.15, 0.24, 18]} />
        <meshStandardMaterial color="#FFFFFF" emissive={accent} emissiveIntensity={0.25} roughness={0.45} />
      </mesh>

      <FocusBeacon focus={meta.focus} accent={accent} playing={playing} isTwist={isTwist} />
    </>
  );
}

export default function ThreeScene({ scenario, step, playing, active, quality }: ThreeSceneProps) {
  const qualitySettings = useMemo(() => getQualitySettings(quality), [quality]);
  const initialSceneKey = useRef<ThreeSceneKey>(step.threeSceneKey);
  const initialCamera = useMemo(() => {
    const preset = getCameraPreset(initialSceneKey.current, 16 / 9);
    return {
      fov: preset.fov,
      near: 0.1,
      far: 120,
      position: preset.position
    };
  }, []);
  const country = COUNTRIES[scenario.country];
  const label = getSceneLabel(step, scenario, country.name);

  return (
    <div
      className="three-scene"
      role="img"
      aria-label={`Enhanced 3D logistics scene for step ${step.order}: ${step.title}. ${label.scene}.`}
      data-testid="three-scene"
    >
      <Canvas
        dpr={qualitySettings.dpr}
        frameloop={active ? 'always' : 'never'}
        shadows={qualitySettings.shadows}
        camera={initialCamera}
        gl={{
          antialias: qualitySettings.antialias,
          alpha: true,
          powerPreference: 'high-performance',
          stencil: false
        }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.08;
        }}
        style={{ width: '100%', height: '100%' }}
      >
        <WorldResourcesProvider>
          <Lights shadows={qualitySettings.shadows} shadowMapSize={qualitySettings.shadowMapSize} />
          <CameraRig sceneKey={step.threeSceneKey} />
          <LogisticsWorld scenario={scenario} step={step} playing={playing} />
        </WorldResourcesProvider>
      </Canvas>
    </div>
  );
}
