'use client';

/*
  The lesson tutor: a woman of about 45, built by scripts/build_tutor.py from MakeHuman's CC0 human model,
  with photographic skin, a tailored sapphire jacket, gilt glasses and pearls.
*/
import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, RoundedBox, useGLTF, useTexture } from '@react-three/drei';
import * as THREE from 'three';

type V3 = [number, number, number];
interface Anchors { neck: V3; yaw: number; pitch: number; eyeL: V3; eyeR: V3; lobeL: V3; lobeR: V3; pearls: V3[] }

const GOLD = '#d9b36a';
const Gold = () => <meshStandardMaterial color={GOLD} metalness={1} roughness={0.22} />;
const Pearl = () => <meshPhysicalMaterial color="#f6efe6" roughness={0.18} clearcoat={1} iridescence={0.7} iridescenceIOR={1.6} />;

const MODEL = '/tutor/tutor.glb';
const TEXTURES = {
  skin: '/tutor/skin.webp', suit: '/tutor/suit.webp', suitNormal: '/tutor/suit_normal.webp', suitAo: '/tutor/suit_ao.webp',
  hair: '/tutor/hair.webp', eyes: '/tutor/eyes.webp', brows: '/tutor/brows.webp', lashes: '/tutor/lashes.webp',
  teeth: '/tutor/teeth.webp', tongue: '/tutor/tongue.webp',
};
const COLOUR = ['skin', 'suit', 'hair', 'eyes', 'brows', 'lashes', 'teeth', 'tongue'] as const;

function useMaterials() {
  const loaded = useTexture(TEXTURES);
  const materials = useMemo(() => {
    // Copies, so the cached originals are never altered.
    const t = Object.fromEntries(Object.entries(loaded).map(([key, texture]) => {
      const copy = texture.clone();
      copy.flipY = false;
      copy.anisotropy = 8;
      copy.colorSpace = (COLOUR as readonly string[]).includes(key) ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      copy.needsUpdate = true;
      return [key, copy];
    })) as Record<keyof typeof TEXTURES, THREE.Texture>;
    const soft = { transparent: true, depthWrite: false, side: THREE.DoubleSide };
    return {
      skin: new THREE.MeshPhysicalMaterial({ map: t.skin, roughness: 0.52, sheen: 0.35, sheenColor: new THREE.Color('#ff9d84'), sheenRoughness: 0.55, specularIntensity: 0.55, envMapIntensity: 0.7 }),
      suit: new THREE.MeshPhysicalMaterial({ map: t.suit, normalMap: t.suitNormal, aoMap: t.suitAo, roughness: 0.72, sheen: 0.7, sheenColor: new THREE.Color('#6f66c8'), sheenRoughness: 0.45, side: THREE.DoubleSide }),
      hair: new THREE.MeshPhysicalMaterial({ map: t.hair, roughness: 0.46, alphaTest: 0.32, alphaToCoverage: true, side: THREE.DoubleSide, sheen: 0.5, sheenColor: new THREE.Color('#8a5c3c'), envMapIntensity: 0.55 }),
      eyes: new THREE.MeshPhysicalMaterial({ map: t.eyes, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05, alphaTest: 0.5 }),
      brows: new THREE.MeshStandardMaterial({ map: t.brows, color: '#2c1c14', roughness: 0.85, ...soft }),
      lashes: new THREE.MeshStandardMaterial({ map: t.lashes, color: '#2a1a14', roughness: 0.8, ...soft }),
      teeth: new THREE.MeshStandardMaterial({ map: t.teeth, roughness: 0.35, color: '#d9d2c8', alphaTest: 0.4, side: THREE.DoubleSide }),
      tongue: new THREE.MeshStandardMaterial({ map: t.tongue, roughness: 0.5, alphaTest: 0.4, side: THREE.DoubleSide }),
    };
  }, [loaded]);
  useEffect(() => () => Object.values(materials).forEach((m) => { m.map?.dispose(); m.dispose(); }), [materials]);
  return materials;
}

function Glasses({ anchors }: { anchors: Anchors }) {
  const { eyeL, eyeR } = anchors;
  const z = Math.max(eyeL[2], eyeR[2]) + 0.017;
  const y = (eyeL[1] + eyeR[1]) / 2 - 0.002;
  const half = (eyeL[0] - eyeR[0]) / 2, mid = (eyeL[0] + eyeR[0]) / 2;
  const wires = useMemo(() => {
    const wire = (points: V3[]) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), 32, 0.001, 8, false);
    return [
      wire([[mid - half + 0.023, y + 0.004, z], [mid, y + 0.009, z + 0.004], [mid + half - 0.023, y + 0.004, z]]),
      ...[-1, 1].map((s) => wire([[mid + s * (half + 0.0235), y + 0.004, z - 0.002], [mid + s * (half + 0.038), y + 0.005, z - 0.035], [mid + s * (half + 0.043), y - 0.001, z - 0.1]])),
    ];
  }, [half, mid, y, z]);
  return (
    <group>
      {[eyeR, eyeL].map((eye, i) => (
        <group key={i} position={[eye[0], y, z]} scale={[1, 0.74, 1]} rotation={[0, (i ? 1 : -1) * 0.1, 0]}>
          <mesh><torusGeometry args={[0.0235, 0.0012, 10, 64]} /><Gold /></mesh>
          <mesh><circleGeometry args={[0.0235, 48]} /><meshPhysicalMaterial color="#cfe0ff" transparent opacity={0.06} roughness={0.02} metalness={0.4} depthWrite={false} /></mesh>
        </group>
      ))}
      {wires.map((geometry, i) => <mesh key={i} geometry={geometry}><Gold /></mesh>)}
    </group>
  );
}

function Woman({ anchors, speaking, still }: { anchors: Anchors; speaking: boolean; still: boolean }) {
  const { scene } = useGLTF(MODEL, false);
  const materials = useMaterials();
  const specs = useRef<THREE.Group>(null);
  const now = useRef({ mouthOpen: 0, blink: 0, smile: 0, headYaw: 0, headPitch: 0, gesture: 0 });

  // The meshes are reached through this group, as three.js objects are updated in place.
  const model = useRef<THREE.Group>(null);

  useEffect(() => {
    model.current?.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const material = materials[mesh.name as keyof typeof materials];
      if (material) mesh.material = material;
      mesh.castShadow = mesh.name === 'hair' || mesh.name === 'skin' || mesh.name === 'suit';
      mesh.receiveShadow = mesh.name === 'skin' || mesh.name === 'suit';
      mesh.frustumCulled = false;
    });
  }, [scene, materials]);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const w = now.current;
    const toward = (key: keyof typeof w, target: number, speed: number) => { w[key] += (target - w[key]) * (1 - Math.exp(-speed * delta)); };
    // Uneven rhythms read as speech rather than a metronome.
    toward('mouthOpen', speaking ? Math.max(0, Math.sin(t * 12.5) * 0.55 + Math.sin(t * 7.1) * 0.45) * (0.7 + 0.3 * Math.sin(t * 2.3)) : 0, 24);
    w.blink = !still && t % 4.3 < 0.15 ? Math.sin(((t % 4.3) / 0.15) * Math.PI) : 0;
    toward('smile', speaking ? 0.12 + 0.12 * Math.sin(t * 0.8) : 0.25, 3);
    toward('headYaw', still ? 0 : Math.sin(t * 0.37) * 0.35 + (speaking ? Math.sin(t * 1.1) * 0.2 : 0), 3);
    toward('headPitch', still ? 0 : speaking ? Math.sin(t * 2.1) * 0.22 : Math.sin(t * 0.6) * 0.1, 4);
    toward('gesture', speaking && !still ? 0.35 + Math.sin(t * 1.6) * 0.65 : 0, 3);

    model.current?.traverse((o) => {
      const { morphTargetDictionary: names, morphTargetInfluences: values } = o as THREE.Mesh;
      if (!names || !values) return;
      for (const key in w) if (key in names) values[names[key]] = w[key as keyof typeof w];
    });
    specs.current?.rotation.set(w.headPitch * anchors.pitch, w.headYaw * anchors.yaw, 0);
  });

  const [nx, ny, nz] = anchors.neck;
  return (
    <group>
      <group ref={model}><primitive object={scene} /></group>
      {/* glasses turn about the same point as her neck */}
      <group position={[nx, ny, nz]}>
        <group ref={specs}>
          <group position={[-nx, -ny, -nz]}>
            <Glasses anchors={anchors} />
            {[anchors.lobeL, anchors.lobeR].map(([x, y, z], i) => (
              <mesh key={i} position={[x * 1.04, y - 0.004, z]}><sphereGeometry args={[0.0062, 24, 24]} /><Pearl /></mesh>
            ))}
          </group>
        </group>
      </group>
      {anchors.pearls.map((p, i) => <mesh key={i} position={p} castShadow><sphereGeometry args={[0.0037, 24, 24]} /><Pearl /></mesh>)}
    </group>
  );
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

/* Frames her from the desk to just above her hair, with a slow drift for depth. */
function Camera({ eye, still }: { eye: number; still: boolean }) {
  const { camera, size } = useThree();
  const target = useMemo(() => new THREE.Vector3(0.035, eye - 0.205, 0), [eye]);
  useFrame(({ clock, pointer }) => {
    const tan = Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov / 2));
    const aspect = size.width / Math.max(1, size.height);
    const distance = Math.max(0.375 / tan, 0.39 / tan / aspect);
    const drift = still ? 0 : Math.sin(clock.elapsedTime * 0.23) * 0.05 + pointer.x * 0.07;
    camera.position.set(target.x + Math.sin(drift) * distance, eye - 0.1, Math.cos(drift) * distance);
    camera.lookAt(target);
  });
  return null;
}

function Scene({ speaking, still }: { speaking: boolean; still: boolean }) {
  const anchors = JSON.parse(useLoader(THREE.FileLoader, '/tutor/anchors.json') as string) as Anchors;
  const eye = anchors.eyeL[1];
  const set = 0.34; // size of the room around her
  return (
    <>
      <Camera eye={eye} still={still} />
      <directionalLight position={[0.9, eye + 0.7, 1.4]} intensity={1.75} color="#fff0e0" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0002} shadow-normalBias={0.006} shadow-radius={6}>
        <orthographicCamera attach="shadow-camera" args={[-0.6, 0.6, 0.5, -0.7, 0.1, 5]} />
      </directionalLight>
      <directionalLight position={[-1.6, eye + 0.1, 0.9]} intensity={0.55} color="#c8cfff" />
      <pointLight position={[-0.45, eye + 0.12, -0.22]} intensity={0.9} color="#ffd08a" />
      <pointLight position={[0.45, eye - 0.05, -0.22]} intensity={0.8} color="#9d8bff" />
      <Woman anchors={anchors} speaking={speaking} still={still} />
      <group position={[0, eye - 0.54 - 0.17 * set, 0]} scale={set}>
        <Room />
        <Desk />
      </group>
      <ContactShadows position={[0, eye - 0.53, 0.2]} scale={1.6} blur={2.4} opacity={0.45} far={0.4} color="#000014" />
    </>
  );
}

export default function Professor3D({ speaking, active, still }: { speaking: boolean; active: boolean; still: boolean }) {
  return (
    <Canvas shadows="percentage" dpr={[1, 2]} camera={{ fov: 24, position: [0, 1.5, 2], near: 0.05, far: 20 }} frameloop={active ? 'always' : 'never'} gl={{ alpha: true, antialias: true }}>
      <ambientLight intensity={0.3} color="#ded8ff" />
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={1.5} position={[0, 2, 4]} scale={[5, 3, 1]} color="#fff3e6" />
        <Lightformer form="rect" intensity={0.9} position={[-4, 1, 1]} rotation={[0, Math.PI / 2, 0]} scale={[3, 3, 1]} color="#c9ccff" />
        <Lightformer form="ring" intensity={1.2} position={[3.5, 2, 1.5]} rotation={[0, -Math.PI / 2, 0]} scale={1.6} color="#ffd9a0" />
      </Environment>
      <Suspense fallback={null}>
        <Scene speaking={speaking} still={still} />
      </Suspense>
    </Canvas>
  );
}
