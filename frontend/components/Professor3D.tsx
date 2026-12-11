'use client';

/* The lesson tutor, modelled in code: a woman in her forties in a tailored jacket, silk blouse, pearls and gilt glasses. */
import { useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

type V3 = [number, number, number];

const SKIN = '#c68e6e';
const HAIR = '#2a1a14';
const SILVER = '#8d7f78';
const LIP = '#9c3f4a';
const JACKET = '#241d63';
const GOLD = '#d9b36a';

const Skin = () => <meshPhysicalMaterial color={SKIN} roughness={0.55} sheen={0.5} sheenColor="#ffb8a0" sheenRoughness={0.6} clearcoat={0.08} clearcoatRoughness={0.5} />;
const Hair = ({ color = HAIR }: { color?: string }) => <meshPhysicalMaterial color={color} roughness={0.55} sheen={0.7} sheenColor="#8a5f45" sheenRoughness={0.4} envMapIntensity={0.6} side={THREE.DoubleSide} />;
const Gold = () => <meshStandardMaterial color={GOLD} metalness={1} roughness={0.22} />;
const Pearl = () => <meshPhysicalMaterial color="#f6efe6" roughness={0.18} clearcoat={1} iridescence={0.7} iridescenceIOR={1.6} />;
const Wool = () => <meshPhysicalMaterial color={JACKET} roughness={0.7} sheen={1} sheenColor="#7d70e0" sheenRoughness={0.45} />;
const Satin = () => <meshPhysicalMaterial color="#16113f" roughness={0.28} clearcoat={0.6} sheen={1} sheenColor="#8f84f0" />;
const Silk = () => <meshPhysicalMaterial color="#f3e9da" roughness={0.32} sheen={1} sheenColor="#fff4e0" clearcoat={0.3} side={THREE.DoubleSide} />;

const curve = (points: V3[]) => new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));

/* A tube whose thickness follows `radius(t)`, so locks, brows, lips and limbs can taper. */
function taper(points: V3[], radius: (t: number) => number, segments = 40, sides = 14) {
  const path = curve(points);
  const geometry = new THREE.TubeGeometry(path, segments, 1, sides, false);
  const position = geometry.attributes.position;
  const centre = new THREE.Vector3(), vertex = new THREE.Vector3();
  for (let i = 0; i <= segments; i++) {
    path.getPointAt(i / segments, centre);
    const r = radius(i / segments);
    for (let j = 0; j <= sides; j++) {
      const n = i * (sides + 1) + j;
      vertex.fromBufferAttribute(position, n).sub(centre).multiplyScalar(r).add(centre);
      position.setXYZ(n, vertex.x, vertex.y, vertex.z);
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}

function Strand({ points, radius, children }: { points: V3[]; radius: (t: number) => number; children: React.ReactNode }) {
  const geometry = useMemo(() => taper(points, radius), [points, radius]);
  return <mesh geometry={geometry} castShadow>{children}</mesh>;
}

const pointed = (r: number) => (t: number) => r * (0.12 + Math.sin(Math.PI * t) ** 0.6);
const BROW = pointed(0.011), LASH = pointed(0.008), UPPER = pointed(0.017), LOWER = pointed(0.022), CREASE = pointed(0.0035);
const LOCK = (t: number) => 0.05 * Math.min(1, 0.35 + t * 3) * (1 - 0.55 * t);
const WISP = (t: number) => 0.022 * (1 - 0.85 * t);

/* A sphere reshaped into a head: full cheekbones, narrowing to a soft chin, flatter face plane. */
function useHead() {
  return useMemo(() => {
    const geometry = new THREE.SphereGeometry(0.5, 96, 72);
    const p = geometry.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const down = Math.max(0, -v.y / 0.5);
      v.x *= 0.86 * (1 - 0.3 * down ** 2.2);
      v.y *= 1.1;
      v.z *= v.z > 0 ? 0.9 - 0.08 * down ** 3 : 0.98;
      p.setXYZ(i, v.x, v.y, v.z);
    }
    geometry.computeVertexNormals();
    return geometry;
  }, []);
}

/* How far forward the face surface is at (x, y), so features sit on it. */
function face(x: number, y: number, lift = 0) {
  const ny = y / 0.55;
  const down = Math.max(0, -ny);
  const rx = 0.43 * (1 - 0.3 * down ** 2.2) * Math.sqrt(Math.max(0, 1 - ny * ny));
  const side = Math.max(0, 1 - (x / Math.max(rx / Math.sqrt(Math.max(0.01, 1 - ny * ny)), 0.01)) ** 2 - ny * ny);
  return 0.5 * (0.9 - 0.08 * down ** 3) * Math.sqrt(side) + lift;
}
const onFace = (list: [number, number][], lift: number): V3[] => list.map(([x, y]) => [x, y, face(x, y, lift)]);

function Eye({ side, lid }: { side: 1 | -1; lid: React.Ref<THREE.Group> }) {
  const x = side * 0.148, y = 0.035;
  const upper = useMemo(() => onFace([[x - side * 0.082, y - 0.002], [x - side * 0.03, y + 0.034], [x + side * 0.03, y + 0.034], [x + side * 0.088, y + 0.012]], 0.014), [x, side]);
  const crease = useMemo(() => onFace([[x - side * 0.075, y + 0.045], [x, y + 0.07], [x + side * 0.08, y + 0.048]], 0.004), [x, side]);
  const brow = useMemo(() => onFace([[x - side * 0.1, 0.133], [x - side * 0.02, 0.163], [x + side * 0.055, 0.162], [x + side * 0.112, 0.128]], 0.012), [x, side]);
  const z = face(x, y) - 0.033;
  // Keep her eyes on the learner as the head and camera move.
  const iris = useRef<THREE.Group>(null);
  useFrame(({ camera }) => { iris.current?.lookAt(camera.position); });
  return (
    <group>
      <group position={[x, y, z]} scale={[1.08, 1.12, 1]}>
        <mesh scale={[1.5, 0.78, 1]}>
          <sphereGeometry args={[0.05, 32, 24]} />
          <meshPhysicalMaterial color="#f2ebe6" roughness={0.15} clearcoat={1} />
        </mesh>
        <group ref={iris}>
        <mesh position={[0, 0, 0.046]}>
          <circleGeometry args={[0.029, 40]} />
          <meshPhysicalMaterial color="#4a2a17" roughness={0.12} clearcoat={1} />
        </mesh>
        <mesh position={[0, 0, 0.0475]}>
          <circleGeometry args={[0.013, 32]} />
          <meshBasicMaterial color="#0d0605" />
        </mesh>
        <mesh position={[0.01, 0.01, 0.0495]}>
          <circleGeometry args={[0.0058, 16]} />
          <meshBasicMaterial color="#ffffff" toneMapped={false} />
        </mesh>
        </group>
        {/* the lid sweeps down to blink */}
        <group ref={lid} position={[0, 0.043, 0.004]} scale={[1, 0.2, 1]}>
          <mesh position={[0, -0.043, 0]} scale={[1.54, 0.86, 1.08]}>
            <sphereGeometry args={[0.051, 32, 24]} />
            <Skin />
          </mesh>
        </group>
      </group>
      <Strand points={upper} radius={LASH}><meshStandardMaterial color="#1a0d0a" roughness={0.6} /></Strand>
      <Strand points={crease} radius={CREASE}><meshStandardMaterial color="#8f5a45" roughness={0.8} /></Strand>
      <Strand points={brow} radius={BROW}><meshStandardMaterial color="#33201a" roughness={0.75} /></Strand>
    </group>
  );
}

function Glasses() {
  const z = face(0.148, 0.035) + 0.045;
  const temples: V3[][] = [-1, 1].map((s) => [[s * 0.27, 0.06, z - 0.01], [s * 0.39, 0.06, z - 0.14], [s * 0.455, 0.045, 0.02]]);
  return (
    <group>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.15, 0.028, z]} rotation={[0, s * 0.14, 0]}>
          <mesh scale={[1.18, 0.82, 1]}><torusGeometry args={[0.1, 0.0068, 12, 72]} /><Gold /></mesh>
          <mesh scale={[1.18, 0.82, 1]}>
            <circleGeometry args={[0.1, 48]} />
            <meshPhysicalMaterial color="#cfe0ff" transparent opacity={0.07} roughness={0.02} metalness={0.3} depthWrite={false} />
          </mesh>
        </group>
      ))}
      <Strand points={[[-0.045, 0.055, z + 0.012], [0, 0.072, z + 0.03], [0.045, 0.055, z + 0.012]]} radius={() => 0.006}><Gold /></Strand>
      {temples.map((points, i) => <Strand key={i} points={points} radius={() => 0.0058}><Gold /></Strand>)}
    </group>
  );
}

function HairStyle() {
  // Built row by row down to the hairline (high at the forehead, low at the nape), so its edge is smooth.
  const cap = useMemo(() => {
    const around = 160, down = 64;
    const geometry = new THREE.SphereGeometry(0.5, around, down);
    const p = geometry.attributes.position;
    for (let row = 0; row <= down; row++) {
      for (let col = 0; col <= around; col++) {
        const phi = (col / around) * Math.PI * 2;
        const front = Math.sin(phi); // 1 at the face, -1 at the back
        const parting = front > 0.5 ? 0.025 * Math.sin(Math.cos(phi) * 9) : 0;
        const hairline = (front > 0 ? -0.1 + 0.46 * front ** 1.6 : -0.1 + 0.22 * front) + parting;
        const theta = (row / down) * Math.acos(hairline / 0.5);
        const ripple = 1 + 0.012 * Math.sin(phi * 46 + theta * 9) * Math.min(1, theta * 3);
        const x = -0.5 * Math.cos(phi) * Math.sin(theta);
        const y = 0.5 * Math.cos(theta);
        const z = 0.5 * Math.sin(phi) * Math.sin(theta);
        p.setXYZ(row * (around + 1) + col, x * 0.925 * ripple, y * 1.16 * ripple + 0.01, z * 1.035 * ripple - 0.012);
      }
    }
    geometry.computeVertexNormals();
    return geometry;
  }, []);

  const locks = useMemo(() => ({
    sweep: [
      [[-0.14, 0.52, 0.22], [0.08, 0.47, 0.38], [0.29, 0.34, 0.34], [0.41, 0.13, 0.18], [0.42, -0.1, -0.04]],
      [[-0.14, 0.55, 0.14], [0.14, 0.55, 0.25], [0.37, 0.41, 0.2], [0.47, 0.17, 0.02], [0.4, -0.12, -0.2]],
      [[-0.16, 0.52, 0.24], [-0.3, 0.42, 0.31], [-0.4, 0.23, 0.24], [-0.44, 0.02, 0.07], [-0.4, -0.18, -0.12]],
      [[-0.17, 0.56, 0.12], [-0.36, 0.45, 0.17], [-0.46, 0.22, 0.04], [-0.43, -0.08, -0.18], [-0.2, -0.28, -0.36]],
    ] as V3[][],
    silver: [[-0.1, 0.545, 0.24], [0.12, 0.505, 0.34], [0.33, 0.38, 0.29], [0.44, 0.17, 0.13]] as V3[],
    wisp: [[0.34, 0.2, 0.31], [0.42, 0.0, 0.25], [0.37, -0.18, 0.22], [0.4, -0.34, 0.18]] as V3[],
  }), []);

  return (
    <group>
      <mesh geometry={cap} castShadow><Hair /></mesh>
      {locks.sweep.map((points, i) => <Strand key={i} points={points} radius={LOCK}><Hair /></Strand>)}
      <Strand points={locks.silver} radius={WISP}><Hair color={SILVER} /></Strand>
      <Strand points={locks.wisp} radius={WISP}><Hair /></Strand>
      {/* low chignon with a gilt comb */}
      <group position={[0, -0.2, -0.47]}>
        <mesh scale={[1.15, 0.9, 0.8]} castShadow><sphereGeometry args={[0.24, 48, 36]} /><Hair /></mesh>
        {[0, 1, 2].map((i) => (
          <mesh key={i} rotation={[0.35 + i * 0.5, i * 0.8 - 0.8, i * 0.7]} scale={[1.12, 0.88, 0.8]}>
            <torusGeometry args={[0.2, 0.052, 16, 56]} />
            <Hair />
          </mesh>
        ))}
        <mesh position={[0, 0.21, -0.02]} rotation={[1.2, 0, 0]}><torusGeometry args={[0.13, 0.014, 10, 40, Math.PI]} /><Gold /></mesh>
      </group>
    </group>
  );
}

function Head({ speaking, still }: { speaking: boolean; still: boolean }) {
  const head = useHead();
  const neck = useRef<THREE.Group>(null);
  const jaw = useRef<THREE.Group>(null);
  const cavity = useRef<THREE.Mesh>(null);
  const leftLid = useRef<THREE.Group>(null);
  const rightLid = useRef<THREE.Group>(null);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    // Two uneven rhythms read as speech rather than a metronome.
    const open = speaking ? Math.max(0, Math.sin(t * 13) * 0.6 + Math.sin(t * 7.3) * 0.4) * (0.65 + 0.35 * Math.sin(t * 2.1)) : 0;
    const ease = 1 - Math.exp(-22 * delta);
    if (jaw.current) jaw.current.position.y = THREE.MathUtils.lerp(jaw.current.position.y, -open * 0.034, ease);
    if (cavity.current) cavity.current.scale.y = THREE.MathUtils.lerp(cavity.current.scale.y, 0.04 + open * 0.34, ease);
    const blink = !still && t % 4.6 < 0.14 ? 1 : 0.2;
    if (leftLid.current) leftLid.current.scale.y = blink;
    if (rightLid.current) rightLid.current.scale.y = blink;
    if (neck.current && !still) {
      neck.current.rotation.y = Math.sin(t * 0.42) * 0.07;
      neck.current.rotation.x = speaking ? Math.sin(t * 2.2) * 0.025 : Math.sin(t * 0.7) * 0.012;
      neck.current.rotation.z = Math.sin(t * 0.55) * 0.02 - 0.02;
    }
  });

  const lips = useMemo(() => ({
    upper: onFace([[-0.108, -0.232], [-0.052, -0.213], [-0.016, -0.204], [0, -0.213], [0.016, -0.204], [0.052, -0.213], [0.108, -0.232]], 0.008),
    lower: onFace([[-0.098, -0.239], [-0.05, -0.256], [0, -0.261], [0.05, -0.256], [0.098, -0.239]], 0.006),
    folds: [-1, 1].map((s) => onFace([[s * 0.088, -0.128], [s * 0.138, -0.19], [s * 0.146, -0.255]], 0.001)),
  }), []);

  return (
    <group ref={neck} position={[0, 1.5, 0.02]}>
      <group position={[0, 0.5, 0]}>
        <mesh geometry={head} castShadow><Skin /></mesh>
        {/* nose */}
        <Strand points={[[0, 0.06, face(0, 0.06) - 0.012], [0, -0.025, face(0, -0.025) + 0.014], [0, -0.096, face(0, -0.096) + 0.046]]} radius={(t) => 0.015 + 0.017 * t}><Skin /></Strand>
        <mesh position={[0, -0.103, face(0, -0.103) + 0.032]} scale={[1.05, 0.85, 1]}><sphereGeometry args={[0.038, 32, 24]} /><Skin /></mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.035, -0.11, face(s * 0.035, -0.11) + 0.008]}><sphereGeometry args={[0.023, 24, 16]} /><Skin /></mesh>
        ))}
        <Eye side={-1} lid={leftLid} />
        <Eye side={1} lid={rightLid} />
        {lips.folds.map((points, i) => <Strand key={i} points={points} radius={CREASE}><meshStandardMaterial color="#ad7258" roughness={0.8} /></Strand>)}
        <mesh ref={cavity} position={[0, -0.234, face(0, -0.234) - 0.004]} scale={[1, 0.04, 0.3]}>
          <sphereGeometry args={[0.068, 32, 16]} />
          <meshStandardMaterial color="#3b1016" roughness={0.9} />
        </mesh>
        <Strand points={lips.upper} radius={UPPER}><meshPhysicalMaterial color={LIP} roughness={0.3} clearcoat={0.8} /></Strand>
        <group ref={jaw}>
          <Strand points={lips.lower} radius={LOWER}><meshPhysicalMaterial color={LIP} roughness={0.25} clearcoat={0.9} /></Strand>
        </group>
        <Glasses />
        <HairStyle />
        {/* ears with pearl drops */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.425, -0.015, -0.02]}>
            <mesh scale={[0.45, 1, 0.72]}><sphereGeometry args={[0.095, 24, 24]} /><Skin /></mesh>
            <mesh position={[s * 0.022, -0.09, 0.02]}><sphereGeometry args={[0.019, 20, 20]} /><Gold /></mesh>
            <mesh position={[s * 0.025, -0.15, 0.025]}><sphereGeometry args={[0.04, 32, 32]} /><Pearl /></mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

const SLEEVE = (t: number) => 0.18 - 0.07 * t;
const CUFF = () => 0.116;

/* A relaxed hand with separate fingers. +x runs from wrist to fingertips. */
function Hand({ mirror = 1 }: { mirror?: 1 | -1 }) {
  return (
    <group>
      <mesh position={[0.07, 0, 0]} scale={[1.25, 1, 0.55]} castShadow><sphereGeometry args={[0.075, 32, 24]} /><Skin /></mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[0.17 - (i === 3 ? 0.014 : 0), mirror * (0.05 - i * 0.034), -i * 0.004]} rotation={[0, 0, -Math.PI / 2 - mirror * (i - 1.2) * 0.07]} castShadow>
          <capsuleGeometry args={[0.0165, i === 3 ? 0.075 : 0.105, 6, 14]} />
          <Skin />
        </mesh>
      ))}
      <mesh position={[0.085, mirror * 0.085, 0.01]} rotation={[0, 0, -Math.PI / 2 + mirror * 0.75]} castShadow><capsuleGeometry args={[0.02, 0.07, 6, 14]} /><Skin /></mesh>
    </group>
  );
}

function Arm({ points, hand, turn, mirror }: { points: V3[]; hand: V3; turn: V3; mirror?: 1 | -1 }) {
  const wrist = points[points.length - 1];
  const before = points[points.length - 2];
  const cuff = useMemo<V3[]>(() => [
    wrist.map((v, i) => v + (before[i] - v) * 0.16) as V3,
    wrist,
  ], [wrist, before]);
  return (
    <group>
      <Strand points={points} radius={SLEEVE}><Wool /></Strand>
      <Strand points={cuff} radius={CUFF}><Satin /></Strand>
      <group position={hand} rotation={turn}><Hand mirror={mirror} /></group>
    </group>
  );
}

function Body({ speaking, still }: { speaking: boolean; still: boolean }) {
  const chest = useRef<THREE.Group>(null);
  const gesture = useRef<THREE.Group>(null);

  const torso = useMemo(() => {
    const profile: [number, number][] = [[0.001, -0.35], [0.56, -0.35], [0.5, 0.05], [0.47, 0.3], [0.55, 0.68], [0.64, 0.98], [0.66, 1.14], [0.6, 1.27], [0.42, 1.38], [0.22, 1.45], [0.13, 1.5], [0.001, 1.52]];
    const smooth = new THREE.SplineCurve(profile.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(80);
    return new THREE.LatheGeometry(smooth.map((p) => new THREE.Vector2(Math.max(0.001, p.x), p.y)), 96);
  }, []);

  // The silk blouse shows in the V of the jacket.
  const blouse = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.2, 1.43);
    shape.quadraticCurveTo(0, 1.34, 0.2, 1.43);
    shape.quadraticCurveTo(0.13, 0.98, 0, 0.6);
    shape.quadraticCurveTo(-0.13, 0.98, -0.2, 1.43);
    const geometry = new THREE.ShapeGeometry(shape, 32);
    const flat = geometry.toNonIndexed();
    return bend(subdivide(flat, 5), 0.024);
  }, []);

  const lapels = useMemo<V3[][]>(() => [-1, 1].map((s) => [
    [s * 0.19, 1.47, front(s * 0.19, 1.47) + 0.02],
    [s * 0.235, 1.2, front(s * 0.235, 1.2) + 0.03],
    [s * 0.13, 0.86, front(s * 0.13, 0.86) + 0.035],
    [0, 0.58, front(0, 0.58) + 0.025],
  ]), []);

  const pearls = useMemo(() => Array.from({ length: 29 }, (_, i): V3 => {
    const t = i / 28, x = (t - 0.5) * 0.31, y = 1.46 - Math.sin(Math.PI * t) * 0.17;
    return [x, y, Math.max(front(x, y) + 0.045, 0.13)];
  }), []);

  useFrame(({ clock }) => {
    if (still) return;
    const t = clock.elapsedTime;
    if (chest.current) chest.current.scale.z = 1 + Math.sin(t * 1.5) * 0.008;
    // Her free hand lifts and turns as she explains.
    if (gesture.current) {
      const lift = speaking ? 1 : 0;
      gesture.current.rotation.z = THREE.MathUtils.lerp(gesture.current.rotation.z, lift * Math.sin(t * 1.7) * 0.07, 0.06);
      gesture.current.rotation.x = THREE.MathUtils.lerp(gesture.current.rotation.x, lift * (Math.sin(t * 1.1) * 0.06 - 0.04), 0.06);
    }
  });

  return (
    <group ref={chest}>
      <mesh geometry={torso} scale={[1.08, 1, 0.55]} castShadow receiveShadow><Wool /></mesh>
      <mesh geometry={blouse}><Silk /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.52, 1.17, 0]} scale={[1.05, 0.95, 0.95]} castShadow><sphereGeometry args={[0.185, 40, 32]} /><Wool /></mesh>)}
      {lapels.map((points, i) => <Strand key={i} points={points} radius={(t) => 0.012 + 0.028 * Math.sin(Math.PI * Math.min(1, t * 1.15)) ** 0.8}><Satin /></Strand>)}
      {/* neck */}
      <mesh position={[0, 1.6, 0.01]} castShadow><cylinderGeometry args={[0.145, 0.175, 0.4, 48]} /><Skin /></mesh>
      {pearls.map((p, i) => <mesh key={i} position={p}><sphereGeometry args={[0.0185, 20, 20]} /><Pearl /></mesh>)}
      {/* brooch */}
      <group position={[-0.31, 1.07, front(-0.31, 1.07) + 0.02]} rotation={[0, -0.35, 0]}>
        <mesh><torusGeometry args={[0.044, 0.011, 12, 36]} /><Gold /></mesh>
        <mesh><sphereGeometry args={[0.03, 24, 24]} /><Pearl /></mesh>
      </group>
      {[0.42, 0.22].map((y) => <mesh key={y} position={[0.02, y, front(0.02, y) + 0.012]} scale={[1, 1, 0.45]}><sphereGeometry args={[0.035, 24, 24]} /><Gold /></mesh>)}

      {/* her left hand (our right) opens towards the board */}
      <group position={[0.58, 1.12, 0]}>
        <group ref={gesture}>
          <group position={[-0.58, -1.12, 0]}>
            <Arm points={[[0.52, 1.19, 0], [0.76, 0.84, 0.05], [0.79, 0.57, 0.2], [0.98, 0.72, 0.42], [1.14, 0.89, 0.53]]} hand={[1.15, 0.9, 0.54]} turn={[-0.5, -0.25, 0.55]} />
          </group>
        </group>
      </group>
      {/* the other rests in front of her */}
      <Arm points={[[-0.52, 1.19, 0], [-0.73, 0.82, 0.03], [-0.7, 0.5, 0.18], [-0.43, 0.43, 0.43], [-0.2, 0.46, 0.5]]} hand={[-0.19, 0.465, 0.505]} turn={[-0.2, 0.1, 0.15]} mirror={-1} />
    </group>
  );
}

/* Depth of the jacket's front surface at (x, y). */
function front(x: number, y: number) {
  const profile: [number, number][] = [[-0.35, 0.56], [0.05, 0.5], [0.3, 0.47], [0.68, 0.55], [0.98, 0.64], [1.14, 0.66], [1.27, 0.6], [1.38, 0.42], [1.45, 0.22], [1.52, 0.13]];
  let radius = profile[profile.length - 1][1];
  for (let i = 1; i < profile.length; i++) {
    const [y0, r0] = profile[i - 1], [y1, r1] = profile[i];
    if (y <= y1) { radius = r0 + (r1 - r0) * Math.max(0, (y - y0) / (y1 - y0)); break; }
  }
  return 0.55 * Math.sqrt(Math.max(0, radius * radius - (x / 1.08) ** 2));
}

/* Splits triangles so a flat shape can wrap around the chest. */
function subdivide(geometry: THREE.BufferGeometry, times: number) {
  let points: THREE.Vector3[] = [];
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) points.push(new THREE.Vector3().fromBufferAttribute(p, i));
  for (let n = 0; n < times; n++) {
    const next: THREE.Vector3[] = [];
    for (let i = 0; i < points.length; i += 3) {
      const [a, b, c] = [points[i], points[i + 1], points[i + 2]];
      const ab = a.clone().lerp(b, 0.5), bc = b.clone().lerp(c, 0.5), ca = c.clone().lerp(a, 0.5);
      next.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
    }
    points = next;
  }
  return new THREE.BufferGeometry().setFromPoints(points);
}

function bend(geometry: THREE.BufferGeometry, lift: number) {
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, front(p.getX(i), p.getY(i)) + lift);
  geometry.computeVertexNormals();
  return geometry;
}

/* A panelled study: gilt arch, soft halo and a marble-topped lectern. */
function Room() {
  const arch = useMemo(() => {
    const points: THREE.Vector3[] = [new THREE.Vector3(-1.35, -0.4, 0)];
    points.push(new THREE.Vector3(-1.35, 1.9, 0));
    for (let i = 1; i < 24; i++) {
      const a = Math.PI - (i / 24) * Math.PI;
      points.push(new THREE.Vector3(Math.cos(a) * 1.35, 1.9 + Math.sin(a) * 1.35, 0));
    }
    points.push(new THREE.Vector3(1.35, 1.9, 0), new THREE.Vector3(1.35, -0.4, 0));
    const path = new THREE.CurvePath<THREE.Vector3>();
    for (let i = 1; i < points.length; i++) path.add(new THREE.LineCurve3(points[i - 1], points[i]));
    return new THREE.TubeGeometry(path, 240, 0.022, 10, false);
  }, []);

  return (
    <group position={[0, 0, -0.9]}>
      <mesh geometry={arch}><Gold /></mesh>
      <mesh geometry={arch} scale={[1.09, 1.045, 1]} position={[0, -0.02, -0.02]}><Gold /></mesh>
      <mesh position={[0, 1.9, -0.12]}><circleGeometry args={[1.31, 72]} /><meshStandardMaterial color="#2c256e" roughness={0.85} /></mesh>
      <mesh position={[0, 0.75, -0.121]}><planeGeometry args={[2.62, 2.3]} /><meshStandardMaterial color="#2c256e" roughness={0.85} /></mesh>
      {[-0.88, -0.44, 0, 0.44, 0.88].map((x) => (
        <mesh key={x} position={[x, 1.2, -0.1]}><boxGeometry args={[0.012, 3.2, 0.012]} /><meshStandardMaterial color="#8a7140" metalness={0.9} roughness={0.35} /></mesh>
      ))}
    </group>
  );
}

function Desk() {
  return (
    <group position={[0, 0.12, 0.72]}>
      <RoundedBox args={[3.1, 0.09, 0.62]} radius={0.03} smoothness={4} castShadow receiveShadow>
        <meshPhysicalMaterial color="#ece6de" roughness={0.14} clearcoat={1} />
      </RoundedBox>
      <mesh position={[0, -0.06, 0.3]}><boxGeometry args={[3.04, 0.022, 0.022]} /><Gold /></mesh>
      <RoundedBox args={[2.9, 0.62, 0.45]} radius={0.04} position={[0, -0.37, 0]}><meshPhysicalMaterial color="#171445" roughness={0.35} clearcoat={0.7} /></RoundedBox>
      {/* books */}
      <group position={[-1.05, 0.05, 0.02]}>
        {([['#6d1f3c', 0.5, 0.05, 0], ['#14584a', 0.44, 0.13, 0.12], ['#c9a05a', 0.38, 0.205, -0.08]] as const).map(([color, w, y, r]) => (
          <group key={color} position={[0, y, 0]} rotation={[0, r, 0]}>
            <RoundedBox args={[w, 0.072, 0.3]} radius={0.012}><meshPhysicalMaterial color={color} roughness={0.45} clearcoat={0.4} /></RoundedBox>
            <mesh position={[w * 0.32, 0, 0.152]}><boxGeometry args={[0.018, 0.074, 0.004]} /><Gold /></mesh>
          </group>
        ))}
      </group>
      {/* porcelain cup */}
      <group position={[1.12, 0.12, 0.05]}>
        <mesh castShadow><cylinderGeometry args={[0.085, 0.065, 0.14, 40]} /><meshPhysicalMaterial color="#f7f2ea" roughness={0.1} clearcoat={1} /></mesh>
        <mesh position={[0, 0.07, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.085, 0.008, 10, 48]} /><Gold /></mesh>
        <mesh position={[0.09, 0, 0]}><torusGeometry args={[0.042, 0.011, 10, 32]} /><Gold /></mesh>
      </group>
    </group>
  );
}

/* Keeps the whole figure in frame on any shape of panel, with a slow drift for depth. */
function Camera({ still }: { still: boolean }) {
  const { camera, size } = useThree();
  const target = useMemo(() => new THREE.Vector3(0.04, 1.3, 0), []);
  useFrame(({ clock, pointer }) => {
    const tan = Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov / 2));
    const aspect = size.width / Math.max(1, size.height);
    const distance = Math.max(1.5 / tan, 1.4 / tan / aspect);
    const drift = still ? 0 : Math.sin(clock.elapsedTime * 0.23) * 0.07 + pointer.x * 0.09;
    camera.position.set(Math.sin(drift) * distance, 1.62, Math.cos(drift) * distance);
    camera.lookAt(target);
  });
  return null;
}

export default function Professor3D({ speaking, active, still }: { speaking: boolean; active: boolean; still: boolean }) {
  return (
    <Canvas shadows="percentage" dpr={[1, 2]} camera={{ fov: 27, position: [0, 1.6, 6] }} frameloop={active ? 'always' : 'never'}
      gl={{ alpha: true, antialias: true, preserveDrawingBuffer: false }}>
      <ambientLight intensity={0.35} color="#d9d2ff" />
      <directionalLight position={[2.2, 3.8, 3.4]} intensity={1.7} color="#fff0dc" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} shadow-normalBias={0.03} shadow-radius={5} />
      <directionalLight position={[-3.5, 2.4, 1.2]} intensity={0.55} color="#b9c4ff" />
      <pointLight position={[-1.4, 2.6, -0.45]} intensity={5} color="#ffd28a" />
      <pointLight position={[1.4, 1.8, -0.45]} intensity={4} color="#9d8bff" />
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={1.8} position={[0, 3, 4]} scale={[5, 2, 1]} color="#fff3e2" />
        <Lightformer form="rect" intensity={1.1} position={[-4, 1.5, 1]} rotation={[0, Math.PI / 2, 0]} scale={[3, 3, 1]} color="#c9ccff" />
        <Lightformer form="ring" intensity={1.4} position={[3.5, 2.5, 1.5]} rotation={[0, -Math.PI / 2, 0]} scale={1.6} color="#ffd9a0" />
      </Environment>
      <Camera still={still} />
      <Room />
      <group position={[-0.08, 0, 0]}>
        <Body speaking={speaking} still={still} />
        <Head speaking={speaking} still={still} />
      </group>
      <Desk />
      <ContactShadows position={[0, -0.57, 0.4]} scale={6} blur={2.6} opacity={0.55} far={2} color="#000014" />
    </Canvas>
  );
}
