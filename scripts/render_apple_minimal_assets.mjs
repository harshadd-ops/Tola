/**
 * Renders 5 Apple/CRED-minimalist transparent-background RGBA studio hardware PNGs (`1600x1000`)
 * into `apps/web/public/images/cred/*.png` via headless Chromium + Three.js PBR.
 *
 * Craft upgrades:
 *   - Real `PCFSoftShadowMap` (2048x2048) self-shadows + transparent `ShadowMaterial` floor contact shadows
 *   - Studio light-strip + negative-fill `PMREMGenerator` environment for true liquid metallic shine gradients
 *   - Directional brushed-metal bump + roughness maps (`clearcoat`, `metalness`, specular bevels)
 *   - Strict geometric alignment (zero clipping/floating) + automatic bounding-box optical centering
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require(path.resolve("apps/web/node_modules/playwright"));
const threeCode = fs.readFileSync(path.resolve("apps/web/node_modules/three/build/three.module.js"), "utf8");
const threeCoreCode = fs.readFileSync(path.resolve("apps/web/node_modules/three/build/three.core.js"), "utf8");

const OUT_DIR = path.resolve("apps/web/public/images/cred");
fs.mkdirSync(OUT_DIR, { recursive: true });

async function renderTransparentAsset(browser, sceneId, outFile) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => console.error("PAGEERR:", e.message));
  page.on("console", (m) => { if (m.type() === "error") console.error("CONSOLE:", m.text()); });

  await page.route("http://local.apple/three.mjs", (route) => {
    route.fulfill({ contentType: "application/javascript", body: threeCode });
  });
  await page.route("http://local.apple/three.core.js", (route) => {
    route.fulfill({ contentType: "application/javascript", body: threeCoreCode });
  });
  await page.route("http://local.apple/index.html", (route) => {
    route.fulfill({
      contentType: "text/html",
      body: `<!doctype html>
<html>
<head><style>html,body{margin:0;width:1600px;height:1000px;background:transparent;overflow:hidden;}canvas{display:block;}</style></head>
<body>
<script type="module">
import * as THREE from 'http://local.apple/three.mjs';

const W = 1600, H = 1000;
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true });
renderer.setSize(W, H);
renderer.setPixelRatio(1);
renderer.setClearColor(0x000000, 0);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();

// Studio photography light-strip + negative-fill dome for realistic metallic shine gradients
const envScene = new THREE.Scene();
envScene.background = new THREE.Color(0x2c303a);

function makeSoftboxTex(cTop, cMid, cBot) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, cTop);
  grad.addColorStop(0.5, cMid);
  grad.addColorStop(1, cBot);
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const addStrip = (w, h, tex, pos, rot) => {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }),
  );
  m.position.set(...pos);
  m.rotation.set(...rot);
  envScene.add(m);
};

// Overhead main gradient softbox + crisp diagonal metallic reflection strips + subtle negative-fill bands
addStrip(16, 10, makeSoftboxTex('#ffffff', '#fff7e8', '#dfe3ec'), [0, 7.2, 1.5], [Math.PI / 2, 0, 0.28]);
addStrip(7.5, 11, makeSoftboxTex('#fff5da', '#ffe4ad', '#b89b62'), [-7.5, 2.5, 3.5], [0, Math.PI / 2.2, 0]);
addStrip(7.5, 11, makeSoftboxTex('#f6f8ff', '#dee5f5', '#8c94a6'), [7.5, 2.8, 3.0], [0, -Math.PI / 2.2, 0]);
addStrip(14, 5.5, makeSoftboxTex('#ffffff', '#edf0f7', '#b4bac6'), [0, 3.2, 7.4], [0.32, Math.PI, 0]);
// Narrow dark negative-fill strips carve crisp metallic sheen bands across curved & flat metal faces
addStrip(2.0, 9, makeSoftboxTex('#0a0b0e', '#111217', '#0a0b0e'), [-2.4, 3.6, 6.2], [0.18, Math.PI, 0]);
addStrip(16, 10, makeSoftboxTex('#1d1f26', '#252832', '#14161c'), [0, -6.2, 0], [-Math.PI / 2, 0, 0]);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(envScene, 0.025).texture;
scene.environmentIntensity = 1.45;

// Tight overhead boom key light -> grounded soft shadow pools directly underneath object (no edge clipping)
scene.add(new THREE.AmbientLight(0xffffff, 0.44));

const key = new THREE.DirectionalLight(0xfffaf0, 2.15);
key.position.set(1.2, 9.2, 2.4);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.near = 1;
key.shadow.camera.far = 22;
key.shadow.camera.left = -4.6;
key.shadow.camera.right = 4.6;
key.shadow.camera.top = 4.6;
key.shadow.camera.bottom = -4.6;
key.shadow.bias = -0.0004;
key.shadow.radius = 5.5;
scene.add(key);

const fill = new THREE.DirectionalLight(0xf0f4ff, 1.15);
fill.position.set(-4.8, 3.6, 5.2);
scene.add(fill);

const backRim = new THREE.DirectionalLight(0xffe6b3, 1.35);
backRim.position.set(-2.0, 4.4, -5.2);
scene.add(backRim);

// Directional anisotropic brushed-metal roughness + micro-bump maps
function makeBrushedMetalMaps() {
  const cR = document.createElement('canvas');
  cR.width = 512; cR.height = 512;
  const rctx = cR.getContext('2d');
  // Subtle diagonal metallic shine gradient across roughness map
  const rg = rctx.createLinearGradient(0, 0, 512, 512);
  rg.addColorStop(0, '#5a5a5a');
  rg.addColorStop(0.45, '#8c8c8c');
  rg.addColorStop(0.75, '#646464');
  rg.addColorStop(1, '#929292');
  rctx.fillStyle = rg;
  rctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y++) {
    const alpha = 0.08 + ((y * 19) % 7) * 0.015;
    rctx.fillStyle = y % 2 === 0 ? \`rgba(255,255,255,\${alpha})\` : \`rgba(0,0,0,\${alpha})\`;
    rctx.fillRect(0, y, 512, 1);
  }
  const roughTex = new THREE.CanvasTexture(cR);
  roughTex.wrapS = roughTex.wrapT = THREE.RepeatWrapping;

  const cB = document.createElement('canvas');
  cB.width = 512; cB.height = 512;
  const bctx = cB.getContext('2d');
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y++) {
    const v = 122 + ((y * 29) % 13);
    bctx.fillStyle = \`rgb(\${v},\${v},\${v})\`;
    bctx.fillRect(0, y, 512, 1);
  }
  const bumpTex = new THREE.CanvasTexture(cB);
  bumpTex.wrapS = bumpTex.wrapT = THREE.RepeatWrapping;
  return { roughTex, bumpTex };
}

const { roughTex, bumpTex } = makeBrushedMetalMaps();

function makeMetallicColorGradient(c1, c2, c3) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, c1);
  grad.addColorStop(0.5, c2);
  grad.addColorStop(1, c3);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const spaceBlackMat = new THREE.MeshPhysicalMaterial({
  map: makeMetallicColorGradient('#525666', '#333744', '#22252e'),
  metalness: 0.78,
  roughness: 0.22,
  roughnessMap: roughTex,
  bumpMap: bumpTex,
  bumpScale: 0.004,
  clearcoat: 0.50,
  clearcoatRoughness: 0.14,
  reflectivity: 1.0,
});

const anodizedDarkMat = new THREE.MeshPhysicalMaterial({
  map: makeMetallicColorGradient('#464b5a', '#2b2f3b', '#1c1f28'),
  metalness: 0.84,
  roughness: 0.19,
  roughnessMap: roughTex,
  bumpMap: bumpTex,
  bumpScale: 0.003,
  clearcoat: 0.56,
  clearcoatRoughness: 0.12,
  reflectivity: 1.0,
});

const titaniumMat = new THREE.MeshPhysicalMaterial({
  map: makeMetallicColorGradient('#e4e7ee', '#bec3cd', '#969ca8'),
  metalness: 0.92,
  roughness: 0.18,
  roughnessMap: roughTex,
  bumpMap: bumpTex,
  bumpScale: 0.003,
  clearcoat: 0.35,
  clearcoatRoughness: 0.14,
});

const brushedSteelMat = new THREE.MeshPhysicalMaterial({
  map: makeMetallicColorGradient('#eef0f5', '#cfd3dc', '#a9aeb9'),
  metalness: 0.94,
  roughness: 0.16,
  roughnessMap: roughTex,
  bumpMap: bumpTex,
  bumpScale: 0.003,
  clearcoat: 0.38,
  clearcoatRoughness: 0.12,
});

const champagneGoldMat = new THREE.MeshPhysicalMaterial({
  map: makeMetallicColorGradient('#f5dfa1', '#dab562', '#b38934'),
  metalness: 0.96,
  roughness: 0.15,
  roughnessMap: roughTex,
  bumpMap: bumpTex,
  bumpScale: 0.003,
  clearcoat: 0.50,
  clearcoatRoughness: 0.10,
  reflectivity: 1.0,
});

const deepGoldMat = new THREE.MeshPhysicalMaterial({
  map: makeMetallicColorGradient('#e6c473', '#c69d46', '#9a7222'),
  metalness: 0.95,
  roughness: 0.18,
  roughnessMap: roughTex,
  bumpMap: bumpTex,
  bumpScale: 0.003,
  clearcoat: 0.42,
  clearcoatRoughness: 0.12,
});

const glassDisplayMat = new THREE.MeshPhysicalMaterial({
  color: 0x090a0d,
  metalness: 0.12,
  roughness: 0.05,
  clearcoat: 1.0,
  clearcoatRoughness: 0.04,
});

function roundedSlab(w, h, d, r, mat, bevel = 0.025) {
  const s = new THREE.Shape();
  const hw = w / 2, hh = h / 2;
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: d,
    bevelEnabled: true,
    bevelSegments: 6,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
  });
  geo.center();
  // Normalize UVs to [0, 1] so metallic shine gradients sweep cleanly across the whole slab face
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  const sx = Math.max(0.001, bb.max.x - bb.min.x);
  const sy = Math.max(0.001, bb.max.y - bb.min.y);
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) - bb.min.x) / sx, (pos.getY(i) - bb.min.y) / sy);
  }
  uv.needsUpdate = true;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function shadowMesh(geo, mat) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

const camera = new THREE.PerspectiveCamera(29, W / H, 0.1, 100);
const root = new THREE.Group();
scene.add(root);

const sceneId = ${JSON.stringify(sceneId)};

if (sceneId === 'scale-lock') {
  // Strictly aligned precision jeweller's scale: plinth + feet + centered steel pan + cleanly stacked 22K bangles
  camera.position.set(0.0, 2.25, 5.45);
  camera.lookAt(0, -0.04, 0);

  // Machined anodized Space-Black rectangular body (top face at y = -0.31, bottom face at y = -0.71)
  const body = roundedSlab(3.7, 2.6, 0.32, 0.22, spaceBlackMat, 0.04);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, -0.51, 0);
  root.add(body);

  // Subtle top chamfer accent line around scale deck
  const deckTrim = roundedSlab(3.46, 2.36, 0.012, 0.18, titaniumMat, 0.004);
  deckTrim.rotation.x = Math.PI / 2;
  deckTrim.position.set(0, -0.312, 0);
  root.add(deckTrim);

  // 4 aligned machined feet at corners (bottom at y = -0.77)
  for (const fx of [-1.45, 1.45]) {
    for (const fz of [-0.95, 0.95]) {
      const foot = shadowMesh(new THREE.CylinderGeometry(0.14, 0.16, 0.06, 32), anodizedDarkMat);
      foot.position.set(fx, -0.74, fz);
      root.add(foot);
    }
  }

  // Front recessed OLED display bar flush on front face (z = +1.34)
  const screenLip = roundedSlab(1.88, 0.20, 0.03, 0.04, glassDisplayMat, 0.008);
  screenLip.position.set(0, -0.51, 1.34);
  root.add(screenLip);

  const lockBar = roundedSlab(0.42, 0.042, 0.015, 0.018, champagneGoldMat, 0.004);
  lockBar.position.set(-0.54, -0.51, 1.365);
  root.add(lockBar);
  const weightBar = roundedSlab(0.76, 0.042, 0.015, 0.018, titaniumMat, 0.004);
  weightBar.position.set(0.28, -0.51, 1.365);
  root.add(weightBar);

  // Strictly centered dark collar & brushed steel weighing pan (pan top strictly at y = -0.18)
  const panZ = -0.06;
  const collar = shadowMesh(new THREE.CylinderGeometry(1.18, 1.24, 0.07, 72), anodizedDarkMat);
  collar.position.set(0, -0.275, panZ);
  root.add(collar);

  const pan = shadowMesh(new THREE.CylinderGeometry(1.12, 1.07, 0.09, 72), brushedSteelMat);
  pan.position.set(0, -0.225, panZ);
  root.add(pan);

  const panRing = shadowMesh(new THREE.TorusGeometry(0.95, 0.013, 16, 96), champagneGoldMat);
  panRing.rotation.x = Math.PI / 2;
  panRing.position.set(0, -0.178, panZ);
  root.add(panRing);

  // Lower 22K gold bangle resting FLAT on pan top (y = -0.18 + 0.088 = -0.092), dead-center on pan
  const bangle1 = shadowMesh(new THREE.TorusGeometry(0.50, 0.088, 36, 96), deepGoldMat);
  bangle1.rotation.x = Math.PI / 2;
  bangle1.position.set(0, -0.092, panZ);
  root.add(bangle1);

  // Upper 22K gold bangle resting cleanly on top of bangle1 (zero clipping, realistic contact)
  const bangle2 = shadowMesh(new THREE.TorusGeometry(0.49, 0.086, 36, 96), champagneGoldMat);
  bangle2.rotation.x = Math.PI / 2 - 0.14;
  bangle2.rotation.y = 0.22;
  bangle2.position.set(0.03, 0.082, panZ);
  root.add(bangle2);

  root.rotation.y = -0.26;
} else if (sceneId === 'rule55-pass') {
  // Strictly aligned parallel 2-card anodized titanium Rule 55 Pass with milled gold chip & centered QR relief
  camera.position.set(0, 0.22, 5.35);
  camera.lookAt(0, 0, 0);

  const sharedRot = [-0.10, -0.24, 0.03];

  // Back satin silver titanium shadow card
  const backCard = roundedSlab(3.22, 2.03, 0.044, 0.14, titaniumMat, 0.018);
  backCard.position.set(-0.28, 0.16, -0.36);
  backCard.rotation.set(...sharedRot);
  root.add(backCard);

  // Front anodized Space-Black metallic pass card (parallel to backCard)
  const card = roundedSlab(3.26, 2.06, 0.052, 0.14, anodizedDarkMat, 0.02);
  card.position.set(0.14, -0.08, 0.12);
  card.rotation.set(...sharedRot);
  root.add(card);

  // Crisp gold chamfer edge bar on top edge
  const topTrim = roundedSlab(2.84, 0.018, 0.012, 0.008, champagneGoldMat, 0.004);
  topTrim.position.set(0, 0.86, 0.044);
  card.add(topTrim);

  // Left-aligned milled champagne-gold EMV chip + dual metallic horizontal data lines
  const chip = roundedSlab(0.46, 0.34, 0.022, 0.045, champagneGoldMat, 0.008);
  chip.position.set(-1.02, 0.18, 0.048);
  card.add(chip);

  const line1 = roundedSlab(1.06, 0.042, 0.014, 0.016, titaniumMat, 0.004);
  line1.position.set(-0.72, -0.38, 0.046);
  card.add(line1);
  const line2 = roundedSlab(0.72, 0.034, 0.014, 0.014, champagneGoldMat, 0.004);
  line2.position.set(-0.89, -0.54, 0.046);
  card.add(line2);

  // Right-aligned crisp laser-etched 7x7 QR matrix centered vertically at y = 0
  const qrGroup = new THREE.Group();
  qrGroup.position.set(0.84, 0.0, 0.048);
  const qrFrame = roundedSlab(0.96, 0.96, 0.020, 0.06, spaceBlackMat, 0.006);
  qrGroup.add(qrFrame);

  const grid = [
    [1,1,1,0,1,1,1],
    [1,0,1,1,1,0,1],
    [1,1,1,0,1,1,1],
    [0,1,0,1,0,1,0],
    [1,1,1,0,1,0,1],
    [1,0,1,1,0,1,1],
    [1,1,1,0,1,1,0],
  ];
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      if (!grid[r][c]) continue;
      const isCorner = (r < 3 && c < 3) || (r < 3 && c > 3) || (r > 3 && c < 3);
      const cell = shadowMesh(
        new THREE.BoxGeometry(0.088, 0.088, 0.026),
        isCorner ? champagneGoldMat : brushedSteelMat,
      );
      cell.position.set((c - 3) * 0.114, (3 - r) * 0.114, 0.015);
      qrGroup.add(cell);
    }
  }
  card.add(qrGroup);
} else if (sceneId === 'voice-confirm') {
  // Strictly symmetric 11-rod brushed-titanium & champagne-gold waveform + centered anodized dock
  camera.position.set(0, 0.18, 5.15);
  camera.lookAt(0, -0.08, 0);

  const heights = [0.56, 0.98, 1.50, 2.04, 1.66, 2.38, 1.66, 2.04, 1.50, 0.98, 0.56];
  heights.forEach((h, i) => {
    const x = (i - 5) * 0.34;
    const isGold = i >= 3 && i <= 7;
    const rod = shadowMesh(
      new THREE.CapsuleGeometry(0.084, Math.max(0.22, h - 0.168), 20, 36),
      isGold ? champagneGoldMat : brushedSteelMat,
    );
    rod.position.set(x, 0.16, 0);
    root.add(rod);
  });

  // Centered anodized capsule dock directly beneath waveform
  const dock = roundedSlab(2.50, 0.18, 0.34, 0.09, spaceBlackMat, 0.022);
  dock.position.set(0, -1.30, 0);
  root.add(dock);
  const dot = shadowMesh(new THREE.SphereGeometry(0.048, 24, 24), champagneGoldMat);
  dot.position.set(-0.94, -1.30, 0.20);
  root.add(dot);
  const progressBar = roundedSlab(1.42, 0.036, 0.02, 0.016, titaniumMat, 0.005);
  progressBar.position.set(0.16, -1.30, 0.195);
  root.add(progressBar);

  root.rotation.y = -0.14;
  root.rotation.x = 0.05;
} else if (sceneId === 'work-passport') {
  // Strictly evenly spaced 3-card parallel metallic stack (Titanium -> Space-Black -> Champagne Gold)
  camera.position.set(0.0, 0.52, 5.95);
  camera.lookAt(0, 0, 0);

  const sharedRot = [-0.20, 0.26, -0.05];
  const stepX = 0.48, stepY = -0.22, stepZ = 0.54;

  const c1 = roundedSlab(3.08, 1.94, 0.048, 0.14, brushedSteelMat, 0.018);
  c1.position.set(-stepX, -stepY, -stepZ);
  c1.rotation.set(...sharedRot);
  root.add(c1);

  const c2 = roundedSlab(3.08, 1.94, 0.048, 0.14, anodizedDarkMat, 0.018);
  c2.position.set(0, 0, 0);
  c2.rotation.set(...sharedRot);
  const c2Chip = roundedSlab(0.42, 0.31, 0.02, 0.04, champagneGoldMat, 0.006);
  c2Chip.position.set(-0.94, 0.16, 0.042);
  c2.add(c2Chip);
  root.add(c2);

  const c3 = roundedSlab(3.08, 1.94, 0.052, 0.14, champagneGoldMat, 0.018);
  c3.position.set(stepX, stepY, stepZ);
  c3.rotation.set(...sharedRot);
  const c3Chip = roundedSlab(0.44, 0.32, 0.022, 0.04, brushedSteelMat, 0.006);
  c3Chip.position.set(-0.94, 0.16, 0.046);
  c3.add(c3Chip);
  const c3Bar = roundedSlab(1.10, 0.036, 0.014, 0.014, spaceBlackMat, 0.004);
  c3Bar.position.set(-0.62, -0.46, 0.044);
  c3.add(c3Bar);
  const c3Ring = shadowMesh(new THREE.TorusGeometry(0.20, 0.020, 18, 48), spaceBlackMat);
  c3Ring.position.set(0.96, -0.44, 0.044);
  c3.add(c3Ring);
  root.add(c3);
} else if (sceneId === 'trust-balance') {
  // Strictly symmetric horizontal precision jeweller's balance (exact contact at every joint)
  camera.position.set(0, 0.42, 5.25);
  camera.lookAt(0, -0.06, 0);

  // Pedestal base (bottom at y = -1.30, top at y = -1.14)
  const base = shadowMesh(new THREE.CylinderGeometry(0.76, 0.88, 0.16, 72), spaceBlackMat);
  base.position.set(0, -1.22, 0);
  root.add(base);
  const baseRing = shadowMesh(new THREE.TorusGeometry(0.76, 0.014, 16, 72), champagneGoldMat);
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.set(0, -1.14, 0);
  root.add(baseRing);

  // Vertical column anchored flush on pedestal top (-1.14) up to fulcrum (+0.96)
  const pillar = shadowMesh(new THREE.CylinderGeometry(0.050, 0.072, 2.10, 36), brushedSteelMat);
  pillar.position.set(0, -0.09, 0);
  root.add(pillar);

  // Fulcrum collar + diamond pointer
  const fulcrum = shadowMesh(new THREE.OctahedronGeometry(0.115, 0), champagneGoldMat);
  fulcrum.position.set(0, 1.02, 0);
  root.add(fulcrum);

  // Razor-level brushed champagne-gold beam centered at y = 0.90
  const beam = roundedSlab(3.04, 0.068, 0.068, 0.03, champagneGoldMat, 0.014);
  beam.position.set(0, 0.90, 0);
  root.add(beam);

  const addPanRig = (xPos, content, contentHalfH) => {
    const g = new THREE.Group();
    g.position.set(xPos, 0.90, 0);
    // Top pivot ring
    const hook = shadowMesh(new THREE.TorusGeometry(0.055, 0.012, 12, 32), brushedSteelMat);
    hook.position.set(0, -0.04, 0);
    g.add(hook);
    // Suspension rod from y = -0.06 down to pan center y = -1.18
    const stem = shadowMesh(new THREE.CylinderGeometry(0.013, 0.013, 1.12, 16), brushedSteelMat);
    stem.position.set(0, -0.62, 0);
    g.add(stem);
    // Shallow machined steel pan (height 0.056, centered at -1.18 -> top face strictly at -1.152)
    const pan = shadowMesh(new THREE.CylinderGeometry(0.56, 0.44, 0.056, 64), brushedSteelMat);
    pan.position.set(0, -1.18, 0);
    g.add(pan);
    const panEdge = shadowMesh(new THREE.TorusGeometry(0.56, 0.012, 14, 64), champagneGoldMat);
    panEdge.rotation.x = Math.PI / 2;
    panEdge.position.set(0, -1.152, 0);
    g.add(panEdge);
    // Rest content FLUSH on pan top face (-1.152 + contentHalfH)
    content.position.set(0, -1.152 + contentHalfH, 0);
    g.add(content);
    root.add(g);
  };

  // Left pan: flat 22K gold bangle flush on pan top
  const leftBangle = shadowMesh(new THREE.TorusGeometry(0.28, 0.058, 28, 64), champagneGoldMat);
  leftBangle.rotation.x = Math.PI / 2;
  addPanRig(-1.34, leftBangle, 0.058);

  // Right pan: solid 1-Tola faceted gold calibration weight flush on pan top
  const rightWeight = shadowMesh(new THREE.CylinderGeometry(0.20, 0.25, 0.30, 8), deepGoldMat);
  addPanRig(1.34, rightWeight, 0.15);

  root.rotation.y = -0.12;
}

// Auto-center the assembled object's bounding box horizontally and optically vertically
root.updateMatrixWorld(true);
const box = new THREE.Box3().setFromObject(root);
const center = box.getCenter(new THREE.Vector3());
root.position.x -= center.x;
root.position.y -= center.y;
root.position.z -= center.z;
root.updateMatrixWorld(true);

// Pull camera back slightly for generous uniform transparent margin around object + soft shadow
camera.position.multiplyScalar(1.16);
camera.lookAt(0, -0.04, 0);

// Transparent shadow-catcher ground plane positioned cleanly beneath the object's lowest point
const alignedBox = new THREE.Box3().setFromObject(root);
const shadowFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(14, 14),
  new THREE.ShadowMaterial({ opacity: 0.22 }),
);
shadowFloor.rotation.x = -Math.PI / 2;
shadowFloor.position.y = alignedBox.min.y - 0.02;
shadowFloor.receiveShadow = true;
scene.add(shadowFloor);

renderer.render(scene, camera);
window.__RENDER_DONE = true;
</script>
</body>
</html>`,
    });
  });

  await page.goto("http://local.apple/index.html", { waitUntil: "load" });
  await page.waitForFunction(() => window.__RENDER_DONE === true, { timeout: 10000 });
  await page.screenshot({ path: outFile, omitBackground: true });
  await page.close();
}

(async () => {
  const browser = await chromium.launch({
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"],
  });
  const scenes = ["scale-lock", "rule55-pass", "voice-confirm", "work-passport", "trust-balance"];
  for (const id of scenes) {
    const out = path.join(OUT_DIR, `${id}.png`);
    await renderTransparentAsset(browser, id, out);
    console.log("Rendered metallic transparent RGBA:", out, fs.statSync(out).size, "bytes");
  }
  await browser.close();
})();
