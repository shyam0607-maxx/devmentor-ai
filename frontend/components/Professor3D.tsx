'use client';

/*
  The AI tutor: a woman built by scripts/build_tutor.py from MakeHuman's CC0 human model, in a navy blazer with
  glowing seams, a tablet in her hand, standing in a study with a bookshelf, a book stack and a laptop.
*/
import { RefObject, Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, RoundedBox, useGLTF, useTexture } from '@react-three/drei';
import * as THREE from 'three';

type V3 = [number, number, number];
interface Anchors {
  neck: V3; head: V3; yaw: number; pitch: number; eyeL: V3; eyeR: V3; lobeL: V3; lobeR: V3;
  handL: { pos: V3; dir: V3 }; badge: V3 | null; open: { apex: number; top: number };
}


const MODEL = '/tutor/tutor.glb';
const TEXTURES = {
  skin: '/tutor/skin.webp', suit: '/tutor/suit.webp', suitNormal: '/tutor/suit_normal.webp', suitAo: '/tutor/suit_ao.webp', suitGlow: '/tutor/suit_glow.webp',
  top: '/tutor/top.webp', topNormal: '/tutor/top_normal.webp',
  hair: '/tutor/hair.webp', eyes: '/tutor/eyes.webp', brows: '/tutor/brows.webp', lashes: '/tutor/lashes.webp',
  teeth: '/tutor/teeth.webp', tongue: '/tutor/tongue.webp', skinDetail: '/tutor/skin_detail.webp', skinRough: '/tutor/skin_rough.webp',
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

/* Driven every frame; the hair's vertex shader reads it to sway. */
const SWAY = { value: 0 };

/* Skin scatters light: the lit side bleeds a warm red into the shadow terminator (wrapped, red-weighted diffuse). */
function scatter(material: THREE.MeshPhysicalMaterial) {
  material.onBeforeCompile = (shader) => {
    const chunk = THREE.ShaderChunk.lights_physical_pars_fragment.replace(
      'vec3 irradiance = dotNL * directLight.color;',
      `float wrapNL = saturate( ( dot( geometryNormal, directLight.direction ) + 0.5 ) / 1.5 );
       vec3 irradiance = directLight.color * ( vec3( dotNL ) + vec3( 1.0, 0.45, 0.3 ) * max( wrapNL * wrapNL - dotNL, 0.0 ) * 0.45 );`,
    );
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_physical_pars_fragment>', chunk);
  };
}

/* Strands drift gently from the shoulder-length down; the roots stay put. */
function swayHair(material: THREE.MeshPhysicalMaterial, headY: number) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSway = SWAY;
    shader.uniforms.uHeadY = { value: headY };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uSway;\nuniform float uHeadY;')
      .replace('#include <project_vertex>', `
        float hang = clamp((uHeadY - 0.02 - transformed.y) / 0.22, 0.0, 1.0);
        transformed.x += sin(uSway * 1.3 + transformed.y * 18.0) * 0.0035 * hang * hang;
        transformed.z += sin(uSway * 0.9 + transformed.y * 11.0 + transformed.x * 9.0) * 0.003 * hang * hang;
        #include <project_vertex>`);
  };
}

function useMaterials(open: Anchors['open'], headY: number) {
  const loaded = useTexture(TEXTURES);
  const materials = useMemo(() => {
    // Copies, so the cached originals are never altered.
    const t = Object.fromEntries(Object.entries(loaded).map(([key, texture]) => {
      const copy = texture.clone();
      copy.flipY = false;
      copy.anisotropy = 8;
      if (key === 'skinDetail' || key === 'skinRough') { copy.wrapS = copy.wrapT = THREE.RepeatWrapping; copy.repeat.set(18, 18); }
      copy.colorSpace = (COLOUR as readonly string[]).includes(key) ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      copy.needsUpdate = true;
      return [key, copy];
    })) as Record<keyof typeof TEXTURES, THREE.Texture>;
    const soft = { transparent: true, depthWrite: false, side: THREE.DoubleSide };
    // The blazer's front opens in a smooth V: fragments inside it are discarded.
    const blazer = new THREE.MeshPhysicalMaterial({ map: t.suit, normalMap: t.suitNormal, aoMap: t.suitAo, roughness: 0.7, sheen: 0.5, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.6, side: THREE.DoubleSide });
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
    const skin = new THREE.MeshPhysicalMaterial({ map: t.skin, normalMap: t.skinDetail, normalScale: new THREE.Vector2(0.55, 0.55), roughnessMap: t.skinRough, roughness: 1, sheen: 0.15, sheenColor: new THREE.Color('#ffc8b8'), sheenRoughness: 0.6, specularIntensity: 0.5, ior: 1.4, envMapIntensity: 0.8 });
    scatter(skin);
    const hair = new THREE.MeshPhysicalMaterial({ map: t.hair, color: '#8c7e7a', roughness: 0.38, alphaTest: 0.32, alphaToCoverage: true, side: THREE.DoubleSide, sheen: 0.5, sheenColor: new THREE.Color('#a46a46'), envMapIntensity: 0.8 });
    swayHair(hair, headY);
    return {
      skin,
      suit: blazer,
      top: new THREE.MeshPhysicalMaterial({ color: '#e8eef8', normalMap: t.topNormal, normalScale: new THREE.Vector2(0.2, 0.2), roughness: 0.82, sheen: 0.4, sheenColor: new THREE.Color('#ffffff'), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 10, polygonOffsetUnits: 10 }),
      hair,
      eyes: new THREE.MeshPhysicalMaterial({ map: t.eyes, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.6, specularIntensity: 1, alphaTest: 0.5 }),
      brows: new THREE.MeshStandardMaterial({ map: t.brows, color: '#1d120d', roughness: 0.85, ...soft }),
      lashes: new THREE.MeshStandardMaterial({ map: t.lashes, color: '#1a100c', roughness: 0.8, ...soft }),
      teeth: new THREE.MeshStandardMaterial({ map: t.teeth, roughness: 0.35, color: '#e6dfd4', alphaTest: 0.4, side: THREE.DoubleSide }),
      tongue: new THREE.MeshStandardMaterial({ map: t.tongue, roughness: 0.5, alphaTest: 0.4, side: THREE.DoubleSide }),
    };
  }, [loaded, open, headY]);
  useEffect(() => () => Object.values(materials).forEach((m) => { m.map?.dispose(); m.dispose(); }), [materials]);
  return materials;
}

/* Dark-rimmed round glasses that sit on her nose. */
function Glasses({ anchors }: { anchors: Anchors }) {
  const { eyeL, eyeR } = anchors;
  const z = Math.max(eyeL[2], eyeR[2]) + 0.017;
  const y = (eyeL[1] + eyeR[1]) / 2 - 0.001;
  const half = (eyeL[0] - eyeR[0]) / 2, mid = (eyeL[0] + eyeR[0]) / 2;
  const wires = useMemo(() => {
    const wire = (points: V3[]) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), 32, 0.0016, 8, false);
    return [
      wire([[mid - half + 0.027, y + 0.006, z], [mid, y + 0.011, z + 0.004], [mid + half - 0.027, y + 0.006, z]]),
      ...[-1, 1].map((side) => wire([[mid + side * (half + 0.0275), y + 0.005, z - 0.002], [mid + side * (half + 0.041), y + 0.006, z - 0.035], [mid + side * (half + 0.046), y - 0.001, z - 0.1]])),
    ];
  }, [half, mid, y, z]);
  useEffect(() => () => wires.forEach((g) => g.dispose()), [wires]);
  const frame = <meshPhysicalMaterial color="#1c1417" roughness={0.3} clearcoat={0.8} />;
  return (
    <group>
      {[eyeR, eyeL].map((eye, i) => (
        <group key={i} position={[eye[0], y, z]} scale={[1, 0.82, 1]} rotation={[0, (i ? 1 : -1) * 0.1, 0]}>
          <mesh><torusGeometry args={[0.0275, 0.0019, 12, 64]} />{frame}</mesh>
          <mesh><circleGeometry args={[0.0275, 48]} /><meshPhysicalMaterial color="#dfeaff" transparent opacity={0.06} roughness={0.02} metalness={0.3} depthWrite={false} /></mesh>
        </group>
      ))}
      {wires.map((geometry, i) => <mesh key={i} geometry={geometry}>{frame}</mesh>)}
    </group>
  );
}

/* A soft, slightly curly fringe: locks fall from the hairline across the forehead and curl in at their ends. */
function Fringe({ anchors }: { anchors: Anchors }) {
  const eye = (anchors.eyeL[1] + anchors.eyeR[1]) / 2;
  const geometry = useMemo(() => {
    const rnd = random(5);
    const locks: THREE.BufferGeometry[] = [];
    const count = 17;
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1);
      const x = -0.05 + u * 0.1 + (rnd() - 0.5) * 0.003;
      const side = (u - 0.35) * 0.03;               // swept a little to one side
      const length = 0.024 + 0.009 * Math.sin(u * Math.PI) + (rnd() - 0.5) * 0.008;
      const top = 0.054;                              // the hairline, above the eyes
      const curl = (rnd() > 0.5 ? 1 : -1) * 0.0045;
      const reach = length * 1.25;                    // how far down this lock falls
      // The forehead's surface depth at each height, so the lock rests just in front of the skin.
      const skinZ = (dy: number) => (dy > 0.06 ? 0.114 + (0.082 - dy) * 0.8 : dy > 0.04 ? 0.132 + (0.06 - dy) * 0.3 : 0.138 + (0.04 - dy) * 0.15) - (Math.abs(x) / 0.05) ** 2 * 0.012;
      const wave = (rnd() - 0.5) * 2; // each lock bends its own way
      const at = (t: number, bend = 0): V3 => { const dy = top - reach * t; return [x + side * t + bend + Math.sin(t * 5 + wave * 3) * 0.0028, eye + dy, skinZ(dy) + 0.006 + t * 0.003]; };
      const points = [at(0), at(0.2), at(0.45), at(0.7, curl * 0.3), at(0.9, curl * 0.9), at(1, curl * 1.6)]
        .map((q, k) => new THREE.Vector3(q[0], q[1], q[2] + (k > 3 ? 0.007 : 0)));
      const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 24, 0.0036, 7, false);
      locks.push(tube);
    }
    return locks;
  }, [eye]);
  useEffect(() => () => geometry.forEach((g) => g.dispose()), [geometry]);
  return (
    <group>
      {geometry.map((g, i) => (
        <mesh key={i} geometry={g} castShadow>
          <meshPhysicalMaterial color="#2b170d" roughness={0.38} sheen={0.7} sheenColor={new THREE.Color('#9a6a44')} clearcoat={0.25} />
        </mesh>
      ))}
    </group>
  );
}

/* The college crest embroidered on the left chest of her white coat. If /tutor/cit-logo.png exists it is drawn; otherwise a lettered crest is shown. */
function Crest({ at }: { at: V3 }) {
  const texture = useMemo(() => paint(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 118, 0, Math.PI * 2);
    ctx.fillStyle = '#10265c'; ctx.fill();
    ctx.lineWidth = 8; ctx.strokeStyle = '#d9b45a'; ctx.stroke();
    ctx.beginPath(); ctx.arc(w / 2, h / 2, 96, 0, Math.PI * 2);
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(217,180,90,.7)'; ctx.stroke();
    ctx.fillStyle = '#f4e3b0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 84px Georgia, serif'; ctx.fillText('CIT', w / 2, h / 2 - 4);
    ctx.font = '600 15px Georgia, serif'; ctx.fillText('CHENNAI INSTITUTE', w / 2, h / 2 + 50);
    ctx.fillText('OF TECHNOLOGY', w / 2, h / 2 + 68);
  }), []);
  useEffect(() => {
    const logo = new Image();
    logo.onload = () => {
      const canvas = texture.image as HTMLCanvasElement;
      const ctx = canvas.getContext('2d')!;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const scale = Math.min(canvas.width / logo.width, canvas.height / logo.height);
      ctx.drawImage(logo, (canvas.width - logo.width * scale) / 2, (canvas.height - logo.height * scale) / 2, logo.width * scale, logo.height * scale);
      texture.needsUpdate = true;
    };
    logo.src = '/tutor/cit-logo.png';
    return () => { logo.onload = null; texture.dispose(); };
  }, [texture]);
  return (
    <mesh position={[at[0] - 0.014, at[1] + 0.005, at[2] + 0.002]} rotation={[0, 0.25, -0.06]}>
      <planeGeometry args={[0.05, 0.05]} />
      <meshStandardMaterial map={texture} transparent roughness={0.7} metalness={0} />
    </mesh>
  );
}

/* Set by the lesson each time a word begins: how wide the mouth should open, and when. */
export interface Mouth { level: number; at: number }

function Woman({ anchors, speaking, still, mouth }: { anchors: Anchors; speaking: boolean; still: boolean; mouth?: RefObject<Mouth> }) {
  const { scene } = useGLTF(MODEL, false);
  const materials = useMaterials(anchors.open, anchors.head[1]);
  const now = useRef({ mouthOpen: 0, blink: 0, smile: 0, headYaw: 0, headPitch: 0, gesture: 0, gestureL: 0, gestureR: 0, brows: 0, gazeX: 0, gazeY: 0, breath: 0 });
  const mind = useRef({ nextBlink: 2, blinkAt: -1, nextGlance: 1, glanceX: 0, glanceY: 0, nextGesture: 0, right: 0.3, left: 0, lift: 0 });

  // The meshes are reached through this group, as three.js objects are updated in place.
  const model = useRef<THREE.Group>(null);
  const specs = useRef<THREE.Group>(null);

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

  useFrame(({ clock, pointer }, delta) => {
    const t = clock.elapsedTime;
    const w = now.current;
    const m = mind.current;
    SWAY.value = still ? 0 : t;
    const toward = (key: keyof typeof w, target: number, speed: number) => { w[key] += (target - w[key]) * (1 - Math.exp(-speed * delta)); };
    // A warm smile with the teeth just showing; uneven rhythms read as speech rather than a metronome.
    // The mouth opens on each word the voice reports; where it reports none, a natural rhythm stands in.
    const sinceWord = (performance.now() - (mouth?.current.at ?? 0)) / 1000;
    const heard = speaking && mouth && sinceWord < 0.8;
    const rhythm = 0.12 + Math.max(0, Math.sin(t * 12.5) * 0.55 + Math.sin(t * 7.1) * 0.45) * (0.7 + 0.3 * Math.sin(t * 2.3));
    toward('mouthOpen', !speaking ? 0.14 : heard ? 0.1 + 0.85 * mouth.current.level * Math.exp(-sinceWord * 9) : rhythm, heard ? 40 : 24);
    // Blinks come at irregular intervals, now and then in pairs.
    if (!still && m.blinkAt < 0 && t >= m.nextBlink) { m.blinkAt = t; m.nextBlink = t + (Math.random() < 0.18 ? 0.3 : 1.8 + Math.random() * 4.4); }
    if (m.blinkAt >= 0) {
      const p = (t - m.blinkAt) / 0.17;
      if (p >= 1) { w.blink = 0; m.blinkAt = -1; } else w.blink = p < 0.4 ? p / 0.4 : 1 - ((p - 0.4) / 0.6) ** 1.6;
    }
    toward('smile', speaking ? 0.45 + 0.1 * Math.sin(t * 0.8) : 0.62, 3);
    toward('headYaw', still ? 0 : Math.sin(t * 0.37) * 0.3 + (speaking ? Math.sin(t * 1.1) * 0.2 : 0) + pointer.x * 0.25, 3);
    toward('headPitch', still ? 0 : (speaking ? Math.sin(t * 2.1) * 0.2 : Math.sin(t * 0.6) * 0.1) - pointer.y * 0.2, 4);
    // While she explains she gestures with one hand, the other or both, changing every few seconds; otherwise her hands rest.
    if (!still && speaking && t >= m.nextGesture) {
      m.nextGesture = t + 1.6 + Math.random() * 2.2;
      const pick = Math.random();
      m.right = pick < 0.45 || pick > 0.8 ? 0.5 + Math.random() * 0.5 : 0.2;
      m.left = pick > 0.35 ? 0.5 + Math.random() * 0.5 : 0;
    }
    const talking = speaking && !still;
    toward('gesture', still ? 0.3 : talking ? m.right * (0.8 + 0.2 * Math.sin(t * 2.4)) : 0.3 + Math.sin(t * 0.9) * 0.2, 4);
    toward('gestureR', talking ? m.right * (0.75 + 0.25 * Math.sin(t * 2.4 + 1)) : 0, 3);
    toward('gestureL', talking ? m.left * (0.75 + 0.25 * Math.sin(t * 2.1)) : 0, 3);
    // Eyebrows lift as she makes a point and settle between thoughts.
    toward('brows', still ? 0.1 : 0.1 + (speaking ? Math.max(0, Math.sin(t * 0.85) * Math.sin(t * 2.3 + 1)) * 0.7 : Math.max(0, Math.sin(t * 0.3)) * 0.15), 5);
    // Her eyes hold the viewer's gaze, drift in small glances, and follow the pointer a little.
    if (!still && t >= m.nextGlance) {
      m.nextGlance = t + 0.7 + Math.random() * 2.2;
      m.glanceX = (Math.random() - 0.5) * 0.3;
      m.glanceY = (Math.random() - 0.5) * 0.18;
    }
    toward('gazeX', still ? 0 : -w.headYaw * 0.67 + pointer.x * 0.3 + m.glanceX, 14);
    toward('gazeY', still ? 0 : -w.headPitch * 0.48 - pointer.y * 0.25 + m.glanceY, 14);
    toward('breath', still ? 0.5 : 0.5 + 0.5 * Math.sin(t * (speaking ? 1.7 : 1.35)), 6);

    specs.current?.rotation.set(w.headPitch * anchors.pitch, w.headYaw * anchors.yaw, 0);
    model.current?.traverse((o) => {
      const { morphTargetDictionary: names, morphTargetInfluences: values } = o as THREE.Mesh;
      if (!names || !values) return;
      for (const key in w) if (key in names) values[names[key]] = w[key as keyof typeof w];
    });
  });

  return (
    <group>
      <group ref={model}><primitive object={scene} /></group>
      {/* glasses and fringe turn with her head, about the same point as her neck */}
      <group position={anchors.neck}>
        <group ref={specs}>
          <group position={[-anchors.neck[0], -anchors.neck[1], -anchors.neck[2]]}><Glasses anchors={anchors} /><Fringe anchors={anchors} /></group>
        </group>
      </group>
      {anchors.badge && <Crest at={anchors.badge} />}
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
function Camera({ eye, still, wide }: { eye: number; still: boolean; wide: boolean }) {
  const { camera, size } = useThree();
  const zoom = useRef(0); // 0 = close on her face, 1 = pulled back so her hands show while she explains
  useFrame(({ clock, pointer }, delta) => {
    zoom.current += ((wide && !still ? 1 : 0) - zoom.current) * (1 - Math.exp(-2.2 * delta));
    const z = zoom.current;
    const tan = Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov / 2));
    const aspect = size.width / Math.max(1, size.height);
    const half = 0.27 + 0.2 * z;
    const distance = Math.max(half / tan, half / tan / aspect);
    const drift = still ? 0 : Math.sin(clock.elapsedTime * 0.23) * 0.04 + pointer.x * 0.06;
    const aimX = -0.01, aimY = eye - 0.1 - 0.14 * z;
    camera.position.set(aimX + Math.sin(drift) * distance, eye - 0.07 - 0.14 * z, Math.cos(drift) * distance);
    camera.lookAt(aimX, aimY, 0);
  });
  return null;
}

function Scene({ speaking, still, mouth }: { speaking: boolean; still: boolean; mouth?: RefObject<Mouth> }) {
  const anchors = JSON.parse(useLoader(THREE.FileLoader, '/tutor/anchors.json') as string) as Anchors;
  const eye = anchors.eyeL[1];
  return (
    <>
      <Camera eye={eye} still={still} wide={speaking} />
      {/* a large soft key from the upper left, a gentle fill, and a cool rim to separate her from the wall */}
      <directionalLight position={[-0.9, eye + 0.6, 1.5]} intensity={1.9} color="#fff0e2" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0002} shadow-normalBias={0.006} shadow-radius={9}>
        <orthographicCamera attach="shadow-camera" args={[-0.6, 0.6, 0.5, -0.7, 0.1, 5]} />
      </directionalLight>
      <directionalLight position={[1.6, eye, -0.6]} intensity={0.55} color="#a9d8ff" />
      <directionalLight position={[1.4, eye - 0.1, 1.3]} intensity={0.55} color="#ffe9d6" />
      <pointLight position={[-0.45, eye - 0.1, -0.2]} intensity={0.9} color="#ffc98a" />
      <Woman anchors={anchors} speaking={speaking} still={still} mouth={mouth} />
      <Backdrop />
      <Shelves />
      <Desk />
      <ContactShadows position={[0, 0.112, 0.3]} scale={1.8} blur={2.4} opacity={0.4} far={0.5} color="#000014" />
    </>
  );
}

export default function Professor3D({ speaking, active, still, mouth }: { speaking: boolean; active: boolean; still: boolean; mouth?: RefObject<Mouth> }) {
  return (
    <Canvas shadows="percentage" dpr={[1, 2]} camera={{ fov: 24, position: [0, 1.5, 2], near: 0.05, far: 20 }} frameloop={active ? 'always' : 'never'} gl={{ alpha: true, antialias: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.05 }}>
      <ambientLight intensity={0.28} color="#cfd8ff" />
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={1.4} position={[0, 2, 4]} scale={[5, 3, 1]} color="#fff3e6" />
        <Lightformer form="rect" intensity={0.8} position={[4, 1, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[3, 3, 1]} color="#6fd0ff" />
        <Lightformer form="rect" intensity={0.7} position={[-4, 1, 1]} rotation={[0, Math.PI / 2, 0]} scale={[3, 3, 1]} color="#ffd9a0" />
      </Environment>
      <Suspense fallback={null}>
        <Scene speaking={speaking} still={still} mouth={mouth} />
      </Suspense>
    </Canvas>
  );
}
