'use client';

/*
  The AI tutor: a woman built by scripts/build_tutor.py from MakeHuman's CC0 human model, in a navy blazer with
  glowing seams, a tablet in her hand, standing in a study with a bookshelf, a book stack and a laptop.
*/
import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, RoundedBox, useGLTF, useTexture } from '@react-three/drei';
import * as THREE from 'three';

type V3 = [number, number, number];
interface Anchors {
  neck: V3; yaw: number; pitch: number; eyeL: V3; eyeR: V3; lobeL: V3; lobeR: V3;
  handL: { pos: V3; dir: V3 }; badge: V3 | null; open: { apex: number; top: number };
}

const CYAN = '#35d6ff';
const SILVER = '#cdd5e3';
const Silver = () => <meshStandardMaterial color={SILVER} metalness={1} roughness={0.2} />;

const MODEL = '/tutor/tutor.glb';
const TEXTURES = {
  skin: '/tutor/skin.webp', suit: '/tutor/suit.webp', suitNormal: '/tutor/suit_normal.webp', suitAo: '/tutor/suit_ao.webp', suitGlow: '/tutor/suit_glow.webp',
  top: '/tutor/top.webp', topNormal: '/tutor/top_normal.webp',
  hair: '/tutor/hair.webp', eyes: '/tutor/eyes.webp', brows: '/tutor/brows.webp', lashes: '/tutor/lashes.webp',
  teeth: '/tutor/teeth.webp', tongue: '/tutor/tongue.webp',
};
const COLOUR = ['skin', 'suit', 'suitGlow', 'top', 'hair', 'eyes', 'brows', 'lashes', 'teeth', 'tongue'] as const;

/* Draws text or a small interface onto a canvas so it can sit on a surface in the scene. */
function paint(width: number, height: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d')!, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const roundRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

function useMaterials(open: Anchors['open']) {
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
    // The blazer's front opens in a smooth V: fragments inside it are discarded.
    const blazer = new THREE.MeshPhysicalMaterial({ map: t.suit, normalMap: t.suitNormal, aoMap: t.suitAo, emissiveMap: t.suitGlow, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 2.4, roughness: 0.62, sheen: 0.6, sheenColor: new THREE.Color('#3b5bd0'), sheenRoughness: 0.5, side: THREE.DoubleSide });
    blazer.onBeforeCompile = (shader) => {
      shader.uniforms.uApex = { value: open.apex };
      shader.uniforms.uTop = { value: open.top };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vModel;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvModel = transformed;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vModel;\nuniform float uApex;\nuniform float uTop;')
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          float lap = clamp((vModel.y - uApex) / (uTop - uApex), 0.0, 1.0);
          if (vModel.z > 0.0 && vModel.y > uApex && abs(vModel.x) < 0.009 + 0.095 * pow(lap, 0.9)) discard;`);
    };
    return {
      skin: new THREE.MeshPhysicalMaterial({ map: t.skin, roughness: 0.5, sheen: 0.35, sheenColor: new THREE.Color('#ff9d84'), sheenRoughness: 0.55, specularIntensity: 0.6, envMapIntensity: 0.75 }),
      suit: blazer,
      top: new THREE.MeshPhysicalMaterial({ map: t.top, normalMap: t.topNormal, normalScale: new THREE.Vector2(0.2, 0.2), roughness: 0.82, sheen: 0.4, sheenColor: new THREE.Color('#ffffff'), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 10, polygonOffsetUnits: 10 }),
      hair: new THREE.MeshPhysicalMaterial({ map: t.hair, color: '#8c7e7a', roughness: 0.42, alphaTest: 0.32, alphaToCoverage: true, side: THREE.DoubleSide, sheen: 0.6, sheenColor: new THREE.Color('#a46a46'), envMapIntensity: 0.7 }),
      eyes: new THREE.MeshPhysicalMaterial({ map: t.eyes, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05, alphaTest: 0.5 }),
      brows: new THREE.MeshStandardMaterial({ map: t.brows, color: '#1d120d', roughness: 0.85, ...soft }),
      lashes: new THREE.MeshStandardMaterial({ map: t.lashes, color: '#1a100c', roughness: 0.8, ...soft }),
      teeth: new THREE.MeshStandardMaterial({ map: t.teeth, roughness: 0.35, color: '#e6dfd4', alphaTest: 0.4, side: THREE.DoubleSide }),
      tongue: new THREE.MeshStandardMaterial({ map: t.tongue, roughness: 0.5, alphaTest: 0.4, side: THREE.DoubleSide }),
    };
  }, [loaded, open]);
  useEffect(() => () => Object.values(materials).forEach((m) => { m.map?.dispose(); m.dispose(); }), [materials]);
  return materials;
}

function Glasses({ anchors }: { anchors: Anchors }) {
  const { eyeL, eyeR } = anchors;
  const z = Math.max(eyeL[2], eyeR[2]) + 0.017;
  const y = (eyeL[1] + eyeR[1]) / 2 - 0.001;
  const half = (eyeL[0] - eyeR[0]) / 2, mid = (eyeL[0] + eyeR[0]) / 2;
  const wires = useMemo(() => {
    const wire = (points: V3[]) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), 32, 0.0009, 8, false);
    return [
      wire([[mid - half + 0.027, y + 0.006, z], [mid, y + 0.011, z + 0.004], [mid + half - 0.027, y + 0.006, z]]),
      ...[-1, 1].map((s) => wire([[mid + s * (half + 0.0275), y + 0.005, z - 0.002], [mid + s * (half + 0.041), y + 0.006, z - 0.035], [mid + s * (half + 0.046), y - 0.001, z - 0.1]])),
    ];
  }, [half, mid, y, z]);
  return (
    <group>
      {[eyeR, eyeL].map((eye, i) => (
        <group key={i} position={[eye[0], y, z]} scale={[1, 0.82, 1]} rotation={[0, (i ? 1 : -1) * 0.1, 0]}>
          <mesh><torusGeometry args={[0.0275, 0.0011, 10, 64]} /><Silver /></mesh>
          <mesh><circleGeometry args={[0.0275, 48]} /><meshPhysicalMaterial color="#dfeaff" transparent opacity={0.07} roughness={0.02} metalness={0.4} depthWrite={false} /></mesh>
        </group>
      ))}
      {wires.map((geometry, i) => <mesh key={i} geometry={geometry}><Silver /></mesh>)}
    </group>
  );
}

/* The glowing "AI" patch on her lapel. */
function Badge({ at }: { at: V3 }) {
  const texture = useMemo(() => paint(256, 160, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    roundRect(ctx, 10, 10, w - 20, h - 20, 44);
    ctx.fillStyle = 'rgba(8, 40, 86, .9)';
    ctx.fill();
    ctx.lineWidth = 9;
    ctx.strokeStyle = CYAN;
    ctx.shadowColor = CYAN;
    ctx.shadowBlur = 18;
    ctx.stroke();
    ctx.font = '800 92px Manrope, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#9fefff';
    ctx.fillText('AI', w / 2, h / 2 + 6);
  }), []);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh position={at} rotation={[0, -0.32, 0.12]}>
      <planeGeometry args={[0.044, 0.0275]} />
      <meshBasicMaterial map={texture} transparent toneMapped={false} />
    </mesh>
  );
}

/* The tablet she holds, its screen glowing. */
function Tablet({ hand }: { hand: Anchors['handL'] }) {
  const screen = useMemo(() => paint(512, 340, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, w, h);
    sky.addColorStop(0, '#0d2a63'); sky.addColorStop(1, '#0a6f9e');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.font = '700 34px Manrope, system-ui, sans-serif';
    ctx.fillText('Today’s plan', 34, 62);
    [['Stacks', 0.8], ['Queues', 0.55], ['Trees', 0.3]].forEach(([label, fill], i) => {
      const y = 112 + i * 70;
      ctx.font = '600 24px Manrope, system-ui, sans-serif';
      ctx.fillStyle = '#cfeaff'; ctx.fillText(String(label), 34, y);
      roundRect(ctx, 170, y - 22, 300, 20, 10); ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fill();
      roundRect(ctx, 170, y - 22, 300 * Number(fill), 20, 10); ctx.fillStyle = CYAN; ctx.fill();
    });
  }), []);
  useEffect(() => () => screen.dispose(), [screen]);

  const placement = useMemo(() => {
    const x = new THREE.Vector3(...hand.dir).normalize().negate(); // its top edge points to her right, so text reads the right way up
    const lean = new THREE.Vector3(0, 0.62, 0.78);
    const z = lean.sub(x.clone().multiplyScalar(lean.dot(x))).normalize();
    const y = new THREE.Vector3().crossVectors(z, x);
    const rotation = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    const position = new THREE.Vector3(...hand.pos).addScaledVector(x, -0.06).add(new THREE.Vector3(0.0, 0.03, 0.045));
    return { position, rotation };
  }, [hand]);

  return (
    <group position={placement.position} rotation={placement.rotation}>
      <RoundedBox args={[0.26, 0.175, 0.007]} radius={0.007} smoothness={4} castShadow><meshPhysicalMaterial color="#10141f" roughness={0.3} metalness={0.7} /></RoundedBox>
      <mesh position={[0, 0, 0.0039]}><planeGeometry args={[0.246, 0.161]} /><meshBasicMaterial map={screen} toneMapped={false} /></mesh>
    </group>
  );
}

function Woman({ anchors, speaking, still }: { anchors: Anchors; speaking: boolean; still: boolean }) {
  const { scene } = useGLTF(MODEL, false);
  const materials = useMaterials(anchors.open);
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
      mesh.castShadow = ['hair', 'skin', 'suit', 'top'].includes(mesh.name);
      mesh.receiveShadow = ['skin', 'suit'].includes(mesh.name);
      mesh.frustumCulled = false;
    });
  }, [scene, materials]);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const w = now.current;
    const toward = (key: keyof typeof w, target: number, speed: number) => { w[key] += (target - w[key]) * (1 - Math.exp(-speed * delta)); };
    // A warm smile with the teeth just showing; uneven rhythms read as speech rather than a metronome.
    toward('mouthOpen', speaking ? 0.12 + Math.max(0, Math.sin(t * 12.5) * 0.55 + Math.sin(t * 7.1) * 0.45) * (0.7 + 0.3 * Math.sin(t * 2.3)) : 0.14, 24);
    w.blink = !still && t % 4.3 < 0.15 ? Math.sin(((t % 4.3) / 0.15) * Math.PI) : 0;
    toward('smile', speaking ? 0.45 + 0.1 * Math.sin(t * 0.8) : 0.62, 3);
    toward('headYaw', still ? 0 : Math.sin(t * 0.37) * 0.3 + (speaking ? Math.sin(t * 1.1) * 0.2 : 0), 3);
    toward('headPitch', still ? 0 : speaking ? Math.sin(t * 2.1) * 0.2 : Math.sin(t * 0.6) * 0.1, 4);
    toward('gesture', still ? 0.3 : speaking ? 0.4 + Math.sin(t * 1.6) * 0.6 : 0.3 + Math.sin(t * 0.9) * 0.2, 3);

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
          <group position={[-nx, -ny, -nz]}><Glasses anchors={anchors} /></group>
        </group>
      </group>
      <Tablet hand={anchors.handL} />
      {anchors.badge && <Badge at={anchors.badge} />}
    </group>
  );
}

/* Seeded, so the shelves look the same every time. */
const random = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const SPINES = ['#1d2c66', '#5a2230', '#174c40', '#8a6428', '#33205a', '#8d897d', '#143f61', '#612c20', '#222d45'];

function Shelves() {
  const rows = useMemo(() => {
    const rnd = random(11);
    return [0.12, 0.34, 0.56, 0.78].map((y) => {
      const books: { x: number; w: number; h: number; colour: string; lean: number }[] = [];
      let x = -0.64;
      while (x < -0.12) {
        const w = 0.016 + rnd() * 0.022;
        if (rnd() > 0.88) { x += 0.05; continue; }
        books.push({ x: x + w / 2, w, h: 0.12 + rnd() * 0.08, colour: SPINES[Math.floor(rnd() * SPINES.length)], lean: rnd() > 0.93 ? 0.18 : 0 });
        x += w + 0.002;
      }
      return { y, books };
    });
  }, []);
  return (
    <group position={[0, 0, -0.38]}>
      <mesh position={[-0.38, 0.5, -0.03]}><boxGeometry args={[0.62, 0.9, 0.02]} /><meshStandardMaterial color="#101a33" roughness={0.8} /></mesh>
      {rows.map(({ y, books }) => (
        <group key={y}>
          <mesh position={[-0.38, y, 0.02]}><boxGeometry args={[0.62, 0.012, 0.2]} /><meshStandardMaterial color="#1b2747" roughness={0.5} /></mesh>
          <mesh position={[-0.38, y - 0.009, 0.115]}><boxGeometry args={[0.6, 0.004, 0.006]} /><meshBasicMaterial color="#ffd89a" toneMapped={false} /></mesh>
          {books.map((b, i) => (
            <mesh key={i} position={[b.x, y + 0.006 + b.h / 2, 0.03]} rotation={[0, 0, b.lean]}>
              <boxGeometry args={[b.w, b.h, 0.15]} />
              <meshStandardMaterial color={b.colour} roughness={0.6} />
            </mesh>
          ))}
        </group>
      ))}
      {[-0.69, -0.07].map((x) => <mesh key={x} position={[x, 0.45, 0.02]}><boxGeometry args={[0.014, 0.92, 0.2]} /><meshStandardMaterial color="#1b2747" roughness={0.5} /></mesh>)}
      {/* plants */}
      {([[-0.22, 0.8, 1], [-0.58, 0.126, 0.8]] as const).map(([x, y, s]) => (
        <group key={x} position={[x, y, 0.06]} scale={s}>
          <mesh position={[0, 0.025, 0]}><cylinderGeometry args={[0.028, 0.022, 0.05, 20]} /><meshStandardMaterial color="#d8d3c8" roughness={0.6} /></mesh>
          {[[0, 0.09, 0], [-0.03, 0.075, 0.01], [0.03, 0.08, -0.01], [0.01, 0.12, 0.01]].map(([lx, ly, lz], i) => (
            <mesh key={i} position={[lx, ly, lz]} scale={[0.6, 1.3, 0.6]} rotation={[0, 0, (i - 1.5) * 0.3]}><sphereGeometry args={[0.03, 16, 12]} /><meshStandardMaterial color="#2f8a4f" roughness={0.7} /></mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function Backdrop() {
  const wall = useMemo(() => paint(512, 512, (ctx, w, h) => {
    const base = ctx.createLinearGradient(0, 0, w, h);
    base.addColorStop(0, '#0a1630'); base.addColorStop(1, '#0d2147');
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    const glow = ctx.createRadialGradient(w * 0.82, h * 0.45, 10, w * 0.82, h * 0.45, w * 0.55);
    glow.addColorStop(0, 'rgba(60, 170, 255, .5)'); glow.addColorStop(1, 'rgba(60, 170, 255, 0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
  }), []);
  useEffect(() => () => wall.dispose(), [wall]);
  return (
    <mesh position={[0.25, 0.5, -0.42]}><planeGeometry args={[3, 1.8]} /><meshBasicMaterial map={wall} toneMapped={false} /></mesh>
  );
}

/* The desk in front of her: a stack of course books and an open laptop. */
function Desk() {
  const books = useMemo(() => (['Data Structures & Algorithms', 'System Design', 'Full Stack Development'] as const).map((title, i) => ({
    title,
    texture: paint(1024, 160, (ctx, w, h) => {
      ctx.fillStyle = '#1b2a86'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#10195a'; ctx.fillRect(0, 0, 40, h);
      ctx.fillStyle = '#f2f4ff';
      ctx.font = '600 66px Manrope, system-ui, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText(title, 90 + i * 12, h / 2 + 4);
    }),
  })), []);
  useEffect(() => () => books.forEach((b) => b.texture.dispose()), [books]);
  const screen = useMemo(() => paint(512, 320, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#2a7bd8'); g.addColorStop(1, '#6a5cf0');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,.22)';
    for (let i = 0; i < 7; i++) { roundRect(ctx, 40, 40 + i * 38, 160 + ((i * 53) % 220), 18, 9); ctx.fill(); }
  }), []);
  useEffect(() => () => screen.dispose(), [screen]);

  return (
    <group>
      <RoundedBox args={[1.9, 0.04, 0.55]} radius={0.012} smoothness={4} position={[0, 0.09, 0.32]} receiveShadow castShadow>
        <meshPhysicalMaterial color="#3a2b42" roughness={0.35} clearcoat={0.6} />
      </RoundedBox>
      {books.map((b, i) => (
        <group key={b.title} position={[-0.36 + (i === 1 ? 0.012 : 0) - (i === 2 ? 0.01 : 0), 0.134 + i * 0.052, 0.32]} rotation={[0, (i - 1) * 0.04, 0]}>
          <RoundedBox args={[0.36, 0.05, 0.26]} radius={0.004} castShadow><meshStandardMaterial color="#e9e4d6" roughness={0.7} /></RoundedBox>
          <mesh position={[0, 0, 0.1305]}><planeGeometry args={[0.36, 0.05]} /><meshBasicMaterial map={b.texture} toneMapped={false} /></mesh>
          <mesh position={[0, 0.0255, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.352, 0.254]} /><meshStandardMaterial color="#1b2a86" roughness={0.5} /></mesh>
        </group>
      ))}
      <group position={[0.45, 0.111, 0.26]} rotation={[0, -0.3, 0]} scale={0.9}>
        <RoundedBox args={[0.34, 0.012, 0.23]} radius={0.004} castShadow><meshStandardMaterial color="#aeb6c8" metalness={0.8} roughness={0.35} /></RoundedBox>
        <group position={[0, 0.006, -0.115]} rotation={[-0.36, 0, 0]}>
          <RoundedBox args={[0.34, 0.22, 0.008]} radius={0.004} position={[0, 0.11, 0]} castShadow><meshStandardMaterial color="#9aa3b8" metalness={0.8} roughness={0.35} /></RoundedBox>
          <mesh position={[0, 0.11, 0.0044]}><planeGeometry args={[0.322, 0.2]} /><meshBasicMaterial map={screen} toneMapped={false} /></mesh>
        </group>
      </group>
    </group>
  );
}

/* Frames her from the desk to just above her hair, with a slow drift for depth. */
function Camera({ eye, still }: { eye: number; still: boolean }) {
  const { camera, size } = useThree();
  const target = useMemo(() => new THREE.Vector3(-0.07, eye - 0.2, 0), [eye]);
  useFrame(({ clock, pointer }) => {
    const tan = Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov / 2));
    const aspect = size.width / Math.max(1, size.height);
    const distance = Math.max(0.44 / tan, 0.44 / tan / aspect);
    const drift = still ? 0 : Math.sin(clock.elapsedTime * 0.23) * 0.04 + pointer.x * 0.06;
    camera.position.set(target.x + Math.sin(drift) * distance, eye - 0.12, Math.cos(drift) * distance);
    camera.lookAt(target);
  });
  return null;
}

function Scene({ speaking, still }: { speaking: boolean; still: boolean }) {
  const anchors = JSON.parse(useLoader(THREE.FileLoader, '/tutor/anchors.json') as string) as Anchors;
  const eye = anchors.eyeL[1];
  return (
    <>
      <Camera eye={eye} still={still} />
      <directionalLight position={[0.8, eye + 0.7, 1.5]} intensity={1.6} color="#fff1e4" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0002} shadow-normalBias={0.006} shadow-radius={6}>
        <orthographicCamera attach="shadow-camera" args={[-0.6, 0.6, 0.5, -0.7, 0.1, 5]} />
      </directionalLight>
      <directionalLight position={[1.6, eye, -0.6]} intensity={1.5} color={CYAN} />
      <directionalLight position={[-1.6, eye, 0.9]} intensity={0.4} color="#c8d4ff" />
      <pointLight position={[-0.45, eye - 0.1, -0.2]} intensity={0.9} color="#ffc98a" />
      <Woman anchors={anchors} speaking={speaking} still={still} />
      <Backdrop />
      <Shelves />
      <Desk />
      <ContactShadows position={[0, 0.112, 0.3]} scale={1.8} blur={2.4} opacity={0.4} far={0.5} color="#000014" />
    </>
  );
}

export default function Professor3D({ speaking, active, still }: { speaking: boolean; active: boolean; still: boolean }) {
  return (
    <Canvas shadows="percentage" dpr={[1, 2]} camera={{ fov: 24, position: [0, 1.5, 2], near: 0.05, far: 20 }} frameloop={active ? 'always' : 'never'} gl={{ alpha: true, antialias: true }}>
      <ambientLight intensity={0.28} color="#cfd8ff" />
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={1.4} position={[0, 2, 4]} scale={[5, 3, 1]} color="#fff3e6" />
        <Lightformer form="rect" intensity={0.8} position={[4, 1, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[3, 3, 1]} color="#6fd0ff" />
        <Lightformer form="rect" intensity={0.7} position={[-4, 1, 1]} rotation={[0, Math.PI / 2, 0]} scale={[3, 3, 1]} color="#ffd9a0" />
      </Environment>
      <Suspense fallback={null}>
        <Scene speaking={speaking} still={still} />
      </Suspense>
    </Canvas>
  );
}
