let sv = JSON.parse(localStorage.getItem('strituha_v2')) || { m: 0, u: [0], s: 0, t: 0, up: {}, best: 0 };
const save = () => localStorage.setItem('strituha_v2', JSON.stringify(sv));
const getUp = id => {
  if (!sv.up[id]) sv.up[id] = { e: 0, t: 0, x: 0 };
  const u = sv.up[id];
  if (u.e === undefined) u.e = 0;
  if (u.t === undefined) u.t = 0;
  if (u.x === undefined) u.x = 0;
  return u;
};
const upCost = lvl => Math.floor(3000 * Math.pow(1.6, lvl));
const fmt = n => n.toLocaleString('ru-RU') + " ₽";

let idx = sv.s, play = false, st = 0, ang = 0, sc = 0, chg = 0, bsh = 0, shk = 0;
let dist = 0, gameOver = false;

const abtn = document.getElementById('abtn');
setInterval(() => {
  const d = sv.t - Date.now();
  abtn.disabled = d > 0;
  abtn.innerText = d > 0 ? Math.ceil(d / 60000) + " мин" : "+25 000 ₽";
}, 1000);
abtn.onclick = () => { if (Date.now() >= sv.t) { sv.m += 25000; sv.t = Date.now() + 600000; save(); ui(); } };

const sc_el = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 340);
const ren = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, powerPreference: "high-performance" });
ren.setSize(innerWidth, innerHeight);
ren.setPixelRatio(Math.min(devicePixelRatio, 2));
if (THREE.sRGBEncoding) ren.outputEncoding = THREE.sRGBEncoding;

sc_el.add(new THREE.HemisphereLight(0xfff8e7, 0x665544, 1.0));
const dl = new THREE.DirectionalLight(0xfff2dd, 1.0);
dl.position.set(30, 55, 25); sc_el.add(dl);

// === ТРАССЫ ===
const TRACKS = [
  z => Math.sin(z * 0.04) * 14 + Math.cos(z * 0.018) * 7,
  z => Math.sin(z * 0.02) * 22,
  z => Math.sin(z * 0.055) * 10 + Math.sin(z * 0.015) * 15,
  z => Math.abs(Math.sin(z * 0.03)) * 18 - 9,
];
const trackFn = TRACKS[Math.floor(Math.random() * TRACKS.length)];
const rx = z => trackFn(z);

// === ТЕКСТУРЫ ДОРОГИ / БОРДЮРОВ / ЗЕМЛИ ===
function makeAsphaltRoadTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#34393f';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 45; i++) {
    const x = Math.random() * 512, y = Math.random() * 512;
    const r = 25 + Math.random() * 70;
    const g = 42 + Math.random() * 28;
    ctx.fillStyle = `rgba(${g},${g + 2},${g + 4},0.22)`;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 28000; i++) {
    const v = 65 + Math.random() * 85;
    ctx.fillStyle = `rgba(${v},${v + 2},${v + 5},0.22)`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 1.5, 1.5);
  }
  [0.166, 0.5, 0.833].forEach(u => {
    const cx = u * 512;
    const grad = ctx.createLinearGradient(cx - 45, 0, cx + 45, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.5, 'rgba(15,17,20,0.24)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - 45, 0, 90, 512);
  });
  ctx.strokeStyle = 'rgba(12,14,16,0.42)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 14; i++) {
    let x = Math.random() * 512, y = Math.random() * 512;
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let s = 0; s < 6; s++) {
      x += (Math.random() - 0.5) * 45;
      y += (Math.random() - 0.5) * 45;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(235,235,225,0.82)';
  ctx.fillRect(16, 0, 8, 512);
  ctx.fillRect(488, 0, 8, 512);

  ctx.fillStyle = 'rgba(240,240,232,0.92)';
  [512 / 3, 1024 / 3].forEach(lx => {
    ctx.fillRect(lx - 5, 0, 10, 150);
    ctx.fillRect(lx - 5, 256, 10, 150);
  });

  const tex = new THREE.CanvasTexture(c);
  if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

function makeCurbTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 256;
  const ctx = c.getContext('2d');
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#d63031' : '#f1f2f6';
    ctx.fillRect(0, i * 64, 64, 64);
  }
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`;
    ctx.fillRect(Math.random() * 64, Math.random() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeGroundDetailTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f5f5f5';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 16000; i++) {
    const v = 195 + Math.floor(Math.random() * 60);
    ctx.fillStyle = `rgba(${v},${v},${v},0.55)`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 3, 2 + Math.random() * 3);
  }
  for (let i = 0; i < 30; i++) {
    const v = 165 + Math.floor(Math.random() * 60);
    ctx.fillStyle = `rgba(${v},${v},${v},0.4)`;
    ctx.beginPath();
    ctx.arc(Math.random() * 256, Math.random() * 256, 15 + Math.random() * 30, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(70, 70);
  return tex;
}

function makeSkyTexture(topHex, horizonHex) {
  const c = document.createElement('canvas');
  c.width = 32; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, topHex);
  g.addColorStop(0.55, horizonHex);
  g.addColorStop(1, horizonHex);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 256);
  const tex = new THREE.CanvasTexture(c);
  if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
  return tex;
}

const asphaltTex = makeAsphaltRoadTexture();
const curbTex = makeCurbTexture();
const groundTex = makeGroundDetailTexture();

const BIOMES = [
  { fog: 0xff9f7f, ground: 0xd8a03d, sky: makeSkyTexture('#2c3e66', '#ff9f7f') },
  { fog: 0x9ad4ff, ground: 0x67ad59, sky: makeSkyTexture('#3d8cd6', '#bce3ff') },
  { fog: 0x151d30, ground: 0x2e3f37, sky: makeSkyTexture('#060812', '#151d30') },
];

sc_el.background = BIOMES[0].sky;
sc_el.fog = new THREE.Fog(BIOMES[0].fog, 65, 165);

const gr = new THREE.Mesh(
  new THREE.PlaneGeometry(800, 800),
  new THREE.MeshLambertMaterial({ map: groundTex, color: BIOMES[0].ground })
);
gr.rotation.x = -Math.PI / 2;
sc_el.add(gr);

let pCar = new THREE.Group(); sc_el.add(pCar);

function buyUp(type) {
  const u = getUp(idx), cost = upCost(u[type]);
  if (sv.m >= cost) { sv.m -= cost; u[type]++; save(); ui(); }
  else alert("Не хватает бабок! Гони в заезд или жми Банкомат!");
}
document.getElementById('t-eng').onclick = () => buyUp('e');
document.getElementById('t-trbo').onclick = () => buyUp('t');
document.getElementById('t-exh').onclick = () => buyUp('x');

function ui() {
  document.getElementById('gm').innerText = sv.m.toLocaleString('ru-RU');
  document.getElementById('hm').innerText = sv.m.toLocaleString('ru-RU');
  const c = CARS.at(idx), own = sv.u.includes(c.id), u = getUp(c.id);
  document.getElementById('cn').innerText = c.n;
  document.getElementById('cd').innerText = c.d;
  document.getElementById('tune-box').style.display = own ? "flex" : "none";
  document.getElementById('p-eng').innerText = "Ур." + (u.e + 1) + " • " + fmt(upCost(u.e));
  document.getElementById('p-trbo').innerText = "Ур." + (u.t + 1) + " • " + fmt(upCost(u.t));
  document.getElementById('p-exh').innerText = "Ур." + (u.x + 1) + " • " + fmt(upCost(u.x));

  const btn = document.getElementById('go');
  if (own) { sv.s = c.id; save(); btn.className = "play"; btn.innerText = "В БОЙ!"; }
  else { btn.className = "buy"; btn.innerText = "КУПИТЬ: " + fmt(c.p); }
  sc_el.remove(pCar); pCar = buildCar3D(c); sc_el.add(pCar);
}

document.getElementById('pr').onclick = () => { idx = (idx - 1 + CARS.length) % CARS.length; ui(); };
document.getElementById('nx').onclick = () => { idx = (idx + 1) % CARS.length; ui(); };
document.getElementById('go').onclick = () => {
  const c = CARS.at(idx);
  if (!sv.u.includes(c.id)) {
    if (sv.m >= c.p) { sv.m -= c.p; sv.u.push(c.id); save(); ui(); }
    else alert("Нужно " + fmt(c.p) + "! Копи в заездах!");
    return;
  }
  document.getElementById('gar').style.display = 'none';
  document.getElementById('hud').style.display = 'block';
  play = true; gameOver = false; dist = 0; sc = 0; ang = 0;
  pCar.position.set(rx(0), 0, 0);
  pCar.rotation.y = 0;
};

const coins = [], bots = [], smk = [], deb = [], roadChunks = [];
const ROAD_W = 26;
const HALF_W = ROAD_W / 2;
const LANES = [-7.5, 0, 7.5];
const STEP = 1.5;
const CHUNK_LEN = 60;

// === ПАРАМЕТРЫ ТРАФИКА ===
const BODY_LEN = 3.5;
const MIN_LANE_GAP = BODY_LEN * 5;
const FOLLOW_GAP = BODY_LEN * 2.5;
const STOP_GAP = BODY_LEN * 1.3;
const SECTION_WINDOW = 12;
const TIGHT_WINDOW = 6;
const MAX_OCCUPIED_IN_SECTION = 2;

// === ГЛОБАЛЬНЫЕ ГЕОМЕТРИИ И МАТЕРИАЛЫ (для переиспользования) ===
const coinGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.16, 12);
const coinMat = new THREE.MeshPhongMaterial({ color: 0xf1c40f, shininess: 90, specular: 0xfff5b0 });

const debrisGeo = new THREE.BoxGeometry(0.55, 0.3, 0.55);
const debrisMat1 = new THREE.MeshLambertMaterial({ color: 0xff4757 });
const debrisMat2 = new THREE.MeshLambertMaterial({ color: 0x2f3542 });
const debrisMats = [debrisMat1, debrisMat2];

// Кэш шаблонов машин для ботов (чтобы не создавать геометрию каждый раз)
const botCarTemplates = {};
function getBotCarTemplate(carId) {
  if (!botCarTemplates[carId]) {
    botCarTemplates[carId] = buildCar3D(CARS[carId]);
  }
  return botCarTemplates[carId];
}

// Ограничение пула частиц столкновения
const MAX_DEBRIS = 60;
function addDebris(pos) {
  if (deb.length >= MAX_DEBRIS) {
    const old = deb.shift();
    sc_el.remove(old.m);
  }
  const db = new THREE.Mesh(debrisGeo, debrisMats[Math.floor(Math.random() * 2)]);
  db.position.copy(pos);
  db.position.y += 0.6;
  sc_el.add(db);
  deb.push({
    m: db,
    vx: (Math.random() - 0.5) * 0.6,
    vy: 0.35,
    vz: (Math.random() - 0.5) * 0.6,
    l: 45
  });
}

function buildRoadChunk(zStart, zEnd) {
  const pts = [];
  for (let z = zStart; z >= zEnd; z -= STEP) pts.push(z);

  const rPos = [], rUv = [], rIdx = [];
  for (let i = 0; i < pts.length; i++) {
    const z = pts[i];
    const x = rx(z);
    const v = -z / 12;
    rPos.push(x - HALF_W, 0, z);
    rPos.push(x + HALF_W, 0, z);
    rUv.push(0, v);
    rUv.push(1, v);
    if (i < pts.length - 1) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      rIdx.push(a, c, b, b, c, d);
    }
  }
  const rGeo = new THREE.BufferGeometry();
  rGeo.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
  rGeo.setAttribute('uv', new THREE.Float32BufferAttribute(rUv, 2));
  rGeo.setIndex(rIdx);
  rGeo.computeVertexNormals();
  const rMesh = new THREE.Mesh(rGeo, new THREE.MeshLambertMaterial({ map: asphaltTex, side: THREE.DoubleSide }));
  rMesh.position.y = 0.02;
  sc_el.add(rMesh);

  const curbW = 0.55;
  const curbMeshes = [];
  [-1, 1].forEach(side => {
    const cPos = [], cUv = [], cIdx = [];
    for (let i = 0; i < pts.length; i++) {
      const z = pts[i];
      const x = rx(z);
      const v = -z / 4;
      const innerX = x + side * (HALF_W - 0.05);
      const outerX = x + side * (HALF_W + curbW);
      cPos.push(innerX, 0.065, z);
      cPos.push(outerX, 0.065, z);
      cUv.push(0, v);
      cUv.push(1, v);
      if (i < pts.length - 1) {
        const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
        cIdx.push(a, c, b, b, c, d);
      }
    }
    const cGeo = new THREE.BufferGeometry();
    cGeo.setAttribute('position', new THREE.Float32BufferAttribute(cPos, 3));
    cGeo.setAttribute('uv', new THREE.Float32BufferAttribute(cUv, 2));
    cGeo.setIndex(cIdx);
    cGeo.computeVertexNormals();
    const cMesh = new THREE.Mesh(cGeo, new THREE.MeshLambertMaterial({ map: curbTex, side: THREE.DoubleSide }));
    sc_el.add(cMesh);
    curbMeshes.push(cMesh);
  });

  roadChunks.push({ meshes: [rMesh, ...curbMeshes], zCenter: (zStart + zEnd) / 2 });
}

function spawnCoinAt(z) {
  const x = rx(z);
  const lane = LANES[Math.floor(Math.random() * LANES.length)];
  const cn = new THREE.Mesh(coinGeo, coinMat);
  cn.rotation.x = Math.PI / 2;
  cn.position.set(x + lane + (Math.random() - 0.5) * 1.2, 0.72, z);
  sc_el.add(cn);
  coins.push(cn);
}

function getOccupiedLanesInWindow(z, windowSize, excludeBot) {
  const occupied = new Set();
  for (const other of bots) {
    if (other === excludeBot) continue;
    if (Math.abs(other.z - z) < windowSize) {
      let nearest = LANES[0];
      let bestD = Infinity;
      for (const l of LANES) {
        const d = Math.abs(other.curLane - l);
        if (d < bestD) { bestD = d; nearest = l; }
      }
      occupied.add(nearest);
    }
  }
  return occupied;
}

function canSpawnAt(z, lane, excludeBot) {
  for (const other of bots) {
    if (other === excludeBot) continue;
    if (Math.abs(other.curLane - lane) < 2.8 && Math.abs(other.z - z) < MIN_LANE_GAP) {
      return false;
    }
  }

  const tightOccupied = getOccupiedLanesInWindow(z, TIGHT_WINDOW, excludeBot);
  if (tightOccupied.size >= 1) return false;

  const sectionOccupied = getOccupiedLanesInWindow(z, SECTION_WINDOW, excludeBot);
  if (sectionOccupied.size >= MAX_OCCUPIED_IN_SECTION) return false;
  if (sectionOccupied.has(lane)) return false;

  return true;
}

function canChangeLane(b, nl) {
  for (const other of bots) {
    if (other === b) continue;
    if (Math.abs(other.curLane - nl) < 2.8 && Math.abs(other.z - b.z) < MIN_LANE_GAP) {
      return false;
    }
  }
  return true;
}

function spawnBotAt(z, forcedLane) {
  const candidates = forcedLane !== undefined
    ? [forcedLane]
    : [...LANES].sort(() => Math.random() - 0.5);

  for (const lane of candidates) {
    if (!canSpawnAt(z, lane)) continue;

    const x = rx(z);
    const rndCar = CARS.at(Math.floor(Math.random() * 6));
    const bm = getBotCarTemplate(rndCar.id).clone();
    bm.position.set(x + lane, 0, z);

    const dxRoad = rx(z - 1.5) - x;
    bm.rotation.y = -Math.atan2(dxRoad, 1.5);
    sc_el.add(bm);

    const baseSp = 0.26 + Math.random() * 0.12;
    bots.push({
      m: bm,
      z: z,
      curLane: lane,
      targetLane: lane,
      baseSp: baseSp,
      sp: baseSp,
      changeTimer: 3 + Math.random() * 6,
      near: false,
      steer: 0
    });
    return true;
  }
  return false;
}

function relocateBot(b, baseZ) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const z = baseZ - attempt * 45;
    const lanes = [...LANES].sort(() => Math.random() - 0.5);
    for (const lane of lanes) {
      if (canSpawnAt(z, lane, b)) {
        b.z = z;
        b.curLane = lane;
        b.targetLane = lane;
        b.sp = b.baseSp;
        b.near = false;
        b.steer = 0;
        const roadX = rx(z);
        b.m.position.set(roadX + lane, 0, z);
        b.m.rotation.y = -Math.atan2(rx(z - 1.5) - roadX, 1.5);
        return true;
      }
    }
  }
  return false;
}

let roadEndZ = 27;
let distSinceCoin = 0;
let distSinceBot = 0;

function extendRoadTo(targetZ) {
  while (roadEndZ > targetZ) {
    const chunkStart = roadEndZ;
    const chunkEnd = roadEndZ - CHUNK_LEN;
    buildRoadChunk(chunkStart, chunkEnd);

    for (let z = chunkStart; z > chunkEnd; z -= STEP) {
      distSinceCoin += STEP;
      distSinceBot += STEP;
      if (distSinceCoin >= 14) { distSinceCoin = 0; spawnCoinAt(z); }
      if (distSinceBot >= 16 && z < -20) {
        if (spawnBotAt(z)) distSinceBot = 0;
      }
    }
    roadEndZ = chunkEnd;
  }
}

extendRoadTo(-240);

function cleanupBehind() {
  for (let i = roadChunks.length - 1; i >= 0; i--) {
    const ch = roadChunks[i];
    if (ch.zCenter > pCar.position.z + 95) {
      ch.meshes.forEach(m => {
        sc_el.remove(m);
        if (m.geometry) m.geometry.dispose();
      });
      roadChunks.splice(i, 1);
    }
  }

  for (let i = bots.length - 1; i >= 0; i--) {
    const b = bots[i];
    if (b.z > pCar.position.z + 120) {
      sc_el.remove(b.m);
      bots.splice(i, 1);
    }
  }

  for (let i = coins.length - 1; i >= 0; i--) {
    const c = coins[i];
    if (c.position.z > pCar.position.z + 50) {
      sc_el.remove(c);
      coins.splice(i, 1);
    }
  }
}

const pop = t => { document.getElementById('pop').innerText = t; setTimeout(() => document.getElementById('pop').innerText = "", 850); };
window.addEventListener('touchstart', e => { if (e.target.id !== 'bash') st = e.touches.item(0).clientX < innerWidth / 2 ? 1 : -1; });
window.addEventListener('touchend', () => st = 0);
window.addEventListener('mousedown', e => { if (e.target.id !== 'bash') st = e.clientX < innerWidth / 2 ? 1 : -1; });
window.addEventListener('mouseup', () => st = 0);
const bBtn = document.getElementById('bash');
bBtn.onclick = () => { if (chg >= 100) { chg = 0; bsh = 30; bBtn.classList.remove('on'); pop("ТУРБО-РЫВОК!"); } };
ui();

let lastBiome = -1;

function showResult(bonus) {
  gameOver = true; play = false;
  if (dist > sv.best) { sv.best = Math.floor(dist); save(); }
  const res = document.createElement('div');
  res.id = 'result';
  res.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.82);display:flex;flex-direction:column;justify-content:center;align-items:center;z-index:100;color:#fff;font-family:sans-serif;padding:20px;text-align:center;';
  res.innerHTML = `
    <h2 style="color:#fdcb6e;margin-bottom:10px;">ЗАЕЗД ОКОНЧЕН</h2>
    <p style="font-size:18px;margin:4px;">Дистанция: <b>${Math.floor(dist)} м</b></p>
    <p style="font-size:18px;margin:4px;">Бонус: <b>+${fmt(bonus)}</b></p>
    <p style="font-size:14px;margin:14px 0;color:#aaa;">Рекорд: ${sv.best} м</p>
    <button id="res-cont" style="padding:14px 28px;margin:8px;border-radius:14px;border:none;background:#00b894;color:#fff;font-weight:900;font-size:16px;">ПРОДОЛЖИТЬ ЗА РЕКЛАМУ</button>
    <button id="res-back" style="padding:14px 28px;margin:8px;border-radius:14px;border:none;background:#636e72;color:#fff;font-weight:900;font-size:16px;">В ГАРАЖ</button>
  `;
  document.body.appendChild(res);
  document.getElementById('res-back').onclick = () => { location.reload(); };
  document.getElementById('res-cont').onclick = () => {
    res.remove();
    play = true; gameOver = false;
    pCar.position.x = rx(pCar.position.z);
  };
}

function updateTraffic(cs, u) {
  for (let i = bots.length - 1; i >= 0; i--) {
    const b = bots.at(i);

    let lead = null;
    let minGap = Infinity;
    for (const other of bots) {
      if (other === b) continue;
      if (Math.abs(other.curLane - b.curLane) < 2.8) {
        const gap = b.z - other.z;
        if (gap > 0 && gap < minGap) {
          minGap = gap;
          lead = other;
        }
      }
    }

    let desiredSp = b.baseSp;
    if (lead && minGap < FOLLOW_GAP) {
      desiredSp = Math.min(b.baseSp, lead.sp * 0.96);
    }
    if (lead && minGap < STOP_GAP) {
      desiredSp = Math.min(desiredSp, 0.05);
    }
    b.sp += (desiredSp - b.sp) * 0.1;
    b.z -= b.sp;

    if (lead && (b.z - lead.z) < BODY_LEN * 1.2) {
      b.z = lead.z + BODY_LEN * 1.2;
      b.sp = Math.min(b.sp, lead.sp * 0.9);
    }

    b.changeTimer -= 0.016;
    if (b.changeTimer <= 0) {
      b.changeTimer = 3.5 + Math.random() * 6;
      const candidates = LANES
        .filter(l => l !== b.targetLane)
        .sort(() => Math.random() - 0.5);
      for (const nl of candidates) {
        if (canChangeLane(b, nl)) {
          b.targetLane = nl;
          break;
        }
      }
    }

    const laneDiff = b.targetLane - b.curLane;
    b.curLane += laneDiff * 0.045;

    const steerTarget = Math.max(-0.18, Math.min(0.18, laneDiff * 0.06));
    b.steer += (steerTarget - b.steer) * 0.1;

    const roadX = rx(b.z);
    b.m.position.set(roadX + b.curLane, 0, b.z);

    const dxRoad = rx(b.z - 1.5) - roadX;
    const baseYaw = -Math.atan2
    const baseYaw = -Math.atan2(dxRoad, 1.5);
    b.m.rotation.y = baseYaw + b.steer;

    if (b.z > pCar.position.z + 35) {
      if (!relocateBot(b, pCar.position.z - 75 - Math.random() * 50) && b.z > pCar.position.z + 80) {
        sc_el.remove(b.m);
        bots.splice(i, 1);
      }
      continue;
    }

    const d = pCar.position.distanceTo(b.m.position);

    if (d < 2.6) {
      shk = 0.35;
      for (let k = 0; k < 8; k++) {
        addDebris(b.m.position);
      }
      sc_el.remove(b.m);
      bots.splice(i, 1);
      const rw = Math.floor(300 * cs.ml);
      sv.m += rw;
      save();
      document.getElementById('hm').innerText = sv.m.toLocaleString('ru-RU');
      pop("ТАРАН +" + fmt(rw));
      spawnBotAt(pCar.position.z - 95 - Math.random() * 50);
    } else if (!b.near && d < 4.3) {
      b.near = true;
      const shRw = Math.floor(1500 * cs.ml * (1 + u.x * 0.15));
      sv.m += shRw;
      save();
      document.getElementById('hm').innerText = sv.m.toLocaleString('ru-RU');
      pop("ШАШКИ +" + fmt(shRw));
    }
  }
}

function loop() {
  requestAnimationFrame(loop);
  const cs = CARS.at(sv.s), u = getUp(cs.id);
  if (play && !gameOver) {
    const turnRate = 0.044 + u.t * 0.002;
    ang += st * turnRate;
    const baseSp = cs.sp + u.e * 0.025;
    const sp = baseSp * (bsh > 0 ? 1.65 : 1); if (bsh > 0) bsh--;

    pCar.position.z -= Math.cos(ang) * sp;
    pCar.position.x -= Math.sin(ang) * sp;
    pCar.rotation.y = ang;
    dist += sp;

    chg = Math.min(100, chg + 0.35 + u.t * 0.05);
    if (chg >= 100) bBtn.classList.add('on');

    document.getElementById('sc').innerText = Math.floor(dist).toLocaleString('ru-RU') + " м";
    extendRoadTo(pCar.position.z - 240);
    cleanupBehind();

    const bi = ((Math.floor(Math.abs(pCar.position.z) / 500) % BIOMES.length) + BIOMES.length) % BIOMES.length;
    if (bi !== lastBiome) {
      lastBiome = bi;
      const b = BIOMES[bi] || BIOMES[0];
      sc_el.background = b.sky;
      sc_el.fog.color.setHex(b.fog);
      gr.material.color.setHex(b.ground);
    }

    updateTraffic(cs, u);

    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins.at(i); c.rotation.z += 0.08;
      if (c.position.z > pCar.position.z + 30) {
        sc_el.remove(c); coins.splice(i, 1); continue;
      }
      if (pCar.position.distanceTo(c.position) < 2.3) {
        sc_el.remove(c); coins.splice(i, 1);
        sv.m += Math.floor(250 * cs.ml); save(); document.getElementById('hm').innerText = sv.m.toLocaleString('ru-RU');
      }
    }

    if (Math.abs(pCar.position.x - rx(pCar.position.z)) > 15.5) {
      const bonus = Math.floor(dist * 0.5);
      sv.m += bonus; save();
      showResult(bonus);
    }
  } else if (!play) pCar.rotation.y += 0.015;

  for (let i = smk.length - 1; i >= 0; i--) {
    const p = smk.at(i); p.m.position.y += 0.04; p.m.scale.multiplyScalar(0.93);
    if (--p.l <= 0) { sc_el.remove(p.m); smk.splice(i, 1); }
  }
  for (let i = deb.length - 1; i >= 0; i--) {
    const d = deb.at(i); d.m.position.x += d.vx; d.m.position.y += d.vy; d.m.position.z += d.vz; d.vy -= 0.025; d.m.rotation.x += 0.15;
    if (--d.l <= 0) { sc_el.remove(d.m); deb.splice(i, 1); }
  }

  gr.position.z = pCar.position.z;
  const sx = shk > 0 ? (Math.random() - 0.5) * 0.8 : 0; if (shk > 0) shk -= 0.016;
  const aspect = innerWidth / innerHeight;
  const camY = aspect < 1 ? 20 : 16;
  const camZ = aspect < 1 ? 18 : 14;
  cam.position.set(pCar.position.x + sx, camY, pCar.position.z + camZ);
  cam.lookAt(pCar.position.x, 0, pCar.position.z - 8);
  ren.render(sc_el, cam);
}
loop();
