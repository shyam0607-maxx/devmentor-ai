'use client';

/* The 3D view of a frame: the same scene data as the flat board, built as solid pieces you can turn. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Line, OrbitControls, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import type { Frame, Tone, VEdge, VNode, View } from '@/lib/viz/types';

const FILL: Record<Tone, string> = { idle: '#4a45b0', active: '#edcb85', compare: '#c0417f', done: '#17967a', dim: '#262457' };
const INK: Record<Tone, string> = { idle: '#ffffff', active: '#221904', compare: '#ffffff', done: '#ffffff', dim: '#8d8ac4' };
const NOTE: Record<Tone, string> = { idle: '#d6d3f7', active: '#f2d394', compare: '#ff9cc2', done: '#79ecc8', dim: '#9a96cc' };
const EDGE: Record<Tone, string> = { idle: '#8b87dc', active: '#f2d394', compare: '#ff8fba', done: '#6fe3be', dim: '#4a4888' };
const LIFT: Record<Tone, number> = { idle: 0, active: 0.26, compare: 0.18, done: 0.04, dim: -0.1 };
const DEPTH = 0.42;

const X = (px: number) => (px - 400) / 100;
const Y = (py: number) => (210 - py) / 100;
const ease = (delta: number) => 1 - Math.exp(-9 * delta);

/* Draws a label onto a transparent canvas so it can sit on a face in the scene. */
function useLabel(label: string, color: string, size: number) {
  const made = useMemo(() => {
    const scale = 4, font = `700 ${size * scale}px Manrope, system-ui, sans-serif`;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    ctx.font = font;
    canvas.width = Math.ceil(ctx.measureText(label || ' ').width) + 4 * scale;
    canvas.height = Math.ceil(size * scale * 1.5);
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, canvas.width / 2, canvas.height / 2);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return { texture, width: canvas.width / scale / 100, height: canvas.height / scale / 100 };
  }, [label, color, size]);
  useEffect(() => () => made.texture.dispose(), [made]);
  return made;
}

function Label({ text, color, size, position }: { text: string; color: string; size: number; position: [number, number, number] }) {
  const { texture, width, height } = useLabel(text, color, size);
  return (
    <mesh position={position}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/* A label that always faces the viewer, for balls whose surface would swallow a flat one. */
function Badge({ text, color, size }: { text: string; color: string; size: number }) {
  const { texture, width, height } = useLabel(text, color, size);
  return (
    <sprite scale={[width, height, 1]} renderOrder={2}>
      <spriteMaterial map={texture} transparent depthTest={false} toneMapped={false} />
    </sprite>
  );
}

/* A group that glides to its target instead of jumping. */
function Glide({ to, children, from }: { to: [number, number, number]; from?: [number, number, number]; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const [start] = useState(from ?? to);
  const target = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, delta) => { ref.current?.position.lerp(target.set(...to), ease(delta)); });
  return <group ref={ref} position={start}>{children}</group>;
}

function Piece({ node, grow, onPick }: { node: VNode; grow: number; onPick?: (id: string) => void }) {
  const material = useRef<THREE.MeshStandardMaterial>(null);
  const colour = useMemo(() => new THREE.Color(), []);
  useFrame((_, delta) => { material.current?.color.lerp(colour.set(FILL[node.tone]), ease(delta)); });
  const [first] = useState(FILL[node.tone]);

  // In bar scenes a numeric block stands taller the larger its value.
  const extra = grow * Math.min(1, Math.max(0, Number(node.label) / 100 || 0));
  const w = node.w / 100, h = (node.h + extra) / 100;
  const x = X(node.x), y = Y(node.y) + extra / 200, z = LIFT[node.tone];
  const surface = (
    <meshStandardMaterial ref={material} color={first} metalness={node.round ? 0.05 : 0.25} roughness={node.round ? 0.75 : 0.32}
      emissive={FILL[node.tone]} emissiveIntensity={node.tone === 'active' ? 0.28 : 0.07} />
  );
  return (
    <Glide to={[x, y, z]} from={[x, y + 0.6, z]}>
      <group
        onClick={onPick && ((e) => { e.stopPropagation(); if (e.delta < 6) onPick(node.id); })}
        onPointerOver={onPick && ((e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; })}
        onPointerOut={onPick && (() => { document.body.style.cursor = ''; })}
      >
      {node.round ? (
        <mesh castShadow>
          <sphereGeometry args={[w / 2, 40, 28]} />
          {surface}
        </mesh>
      ) : (
        <RoundedBox args={[w, h, DEPTH]} radius={Math.min(0.09, w / 4, h / 4)} smoothness={4}>{surface}</RoundedBox>
      )}
      {node.label && (node.round
        ? <Badge text={node.label} color={INK[node.tone]} size={node.label === '♛' ? 34 : 19} />
        : <Label text={node.label} color={INK[node.tone]} size={18} position={[0, 0, DEPTH / 2 + 0.02]} />)}
      </group>
    </Glide>
  );
}

/* Turns the flat path (M / L / Q / C) into points in space. */
function pathPoints(d: string): THREE.Vector3[] {
  const points: THREE.Vector3[] = [];
  const at = (a: number, b: number) => new THREE.Vector3(X(a), Y(b), 0);
  let pen = new THREE.Vector3();
  for (const [, op, rest] of d.matchAll(/([MLQC])([^MLQC]*)/g)) {
    const n = (rest.match(/-?\d+(\.\d+)?(e-?\d+)?/g) ?? []).map(Number);
    if (op === 'M' || op === 'L') {
      pen = at(n[0], n[1]);
      points.push(pen);
    } else {
      const curve = op === 'Q'
        ? new THREE.QuadraticBezierCurve3(pen, at(n[0], n[1]), at(n[2], n[3]))
        : new THREE.CubicBezierCurve3(pen, at(n[0], n[1]), at(n[2], n[3]), at(n[4], n[5]));
      points.push(...curve.getPoints(24).slice(1));
      pen = points[points.length - 1];
    }
  }
  return points;
}

/* A connector. Active ones carry a bead of light along their length. */
function Link3D({ edge, still }: { edge: VEdge; still: boolean }) {
  const points = useMemo(() => pathPoints(edge.d), [edge.d]);
  const bead = useRef<THREE.Mesh>(null);
  const curve = useMemo(() => {
    const path = new THREE.CurvePath<THREE.Vector3>();
    for (let i = 1; i < points.length; i++) {
      if (points[i].distanceTo(points[i - 1]) > 0) path.add(new THREE.LineCurve3(points[i - 1], points[i]));
    }
    return path.curves.length ? path : null;
  }, [points]);
  useFrame(({ clock }) => {
    if (bead.current && curve && !still) curve.getPointAt((clock.elapsedTime * 0.7) % 1, bead.current.position);
  });
  if (points.length < 2 || !curve) return null;
  const end = points[points.length - 1];
  const direction = end.clone().sub(points[points.length - 2]).normalize();
  const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
  return (
    <group>
      <Line points={points} color={EDGE[edge.tone]} lineWidth={edge.tone === 'active' ? 3.5 : 2} />
      {edge.arrow && (
        <mesh position={end.clone().addScaledVector(direction, -0.07)} quaternion={turn}>
          <coneGeometry args={[0.07, 0.16, 16]} />
          <meshBasicMaterial color={EDGE[edge.tone]} />
        </mesh>
      )}
      {edge.tone === 'active' && !still && (
        <mesh ref={bead} position={points[0]}>
          <sphereGeometry args={[0.07, 16, 16]} />
          <meshBasicMaterial color="#fff6da" toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}

/* Places the camera so the whole scene fits, from a slight angle. */
function Rig({ view, still, resetKey }: { view: View; still: boolean; resetKey: number }) {
  const { camera, size, gl } = useThree();
  const controls = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const [vx, vy, vw, vh] = view;
  const cx = X(vx + vw / 2), cy = Y(vy + vh / 2);
  useEffect(() => {
    const tan = Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov / 2));
    const aspect = size.width / Math.max(1, size.height);
    const distance = Math.max(vh / 200 / tan, vw / 200 / tan / aspect) * 1.07 + 0.5;
    const turn = -0.26, tilt = 0.17;
    camera.position.set(cx + distance * Math.sin(turn) * Math.cos(tilt), cy + distance * Math.sin(tilt), distance * Math.cos(turn) * Math.cos(tilt));
    camera.lookAt(cx, cy, 0);
    controls.current?.target.set(cx, cy, 0);
    controls.current?.update();
  }, [camera, size.width, size.height, cx, cy, vw, vh, resetKey]);
  // Let a vertical swipe still scroll the page on touch screens.
  useEffect(() => { gl.domElement.style.touchAction = 'pan-y'; });
  return (
    <OrbitControls ref={controls} enableZoom={false} enablePan={false} enableDamping={!still}
      minAzimuthAngle={-1} maxAzimuthAngle={1} minPolarAngle={0.8} maxPolarAngle={1.95} />
  );
}

export interface Board3DProps { frame: Frame; view: View; label: string; grow?: number; active: boolean; still: boolean; resetKey: number; onPick?: (id: string) => void }

export default function Board3D({ frame, view, label, grow = 0, active, still, resetKey, onPick }: Board3DProps) {
  const [vx, vy, vw, vh] = view;
  const floor = Y(vy + vh) - 0.15;
  return (
    <div className="board-3d" role="img" aria-label={`${label}. ${frame.caption}`}>
      <Canvas dpr={[1, 2]} camera={{ fov: 32, position: [0, 0, 10] }} frameloop={active ? 'always' : 'demand'}>
        <ambientLight intensity={1.15} />
        <directionalLight position={[3, 5, 6]} intensity={1.9} />
        <pointLight position={[-5, -1, 3]} intensity={18} color="#8f7bff" />
        <Rig view={view} still={still} resetKey={resetKey} />
        {frame.edges?.map((e) => <Link3D key={e.id} edge={e} still={still} />)}
        {frame.nodes.map((n) => <Piece key={n.id} node={n} grow={grow} onPick={onPick} />)}
        {frame.texts?.filter((t) => t.text).map((t) => {
          const size = t.size ?? 15;
          const half = (t.text.length * size * 0.55) / 2;
          const x = t.anchor === 'start' ? t.x + half : t.anchor === 'end' ? t.x - half : t.x;
          return (
            <Glide key={t.id} to={[X(x), Y(t.y - size * 0.33), 0.1]}>
              <Label text={t.text} color={NOTE[t.tone ?? 'idle']} size={size} position={[0, 0, 0]} />
            </Glide>
          );
        })}
        <ContactShadows position={[X(vx + vw / 2), floor, 0]} scale={Math.max(vw / 100, 4) * 1.3} far={Math.max(vh / 100, 3)} blur={2.6} opacity={0.5} color="#000014" />
      </Canvas>
    </div>
  );
}
