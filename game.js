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

let idx = sv.s, play = false, st = 0, ang = 0, sc = 0, chg = 0, bsh = 0, shk = 0, lz = 21;
let dist = 0, gameOver = false;

const abtn = document.getElementById('abtn');
setInterval(() => {
  const d = sv.t - Date.now();
  abtn.disabled = d > 0;
  abtn.innerText = d > 0 ? Math.ceil(d/60000) + " мин" : "+25 000 ₽";
}, 1000);
abtn.onclick = () => { if (Date.now() >= sv.t) { sv.m += 25000; sv.t = Date.now() + 600000; save(); ui(); } };

const sc_el = new THREE.Scene();
sc_el.background = new THREE.Color(0xff9f7f);
sc_el.fog = new THREE.Fog(0xff9f7f, 60, 140);
const cam = new THREE.PerspectiveCamera(55, innerWidth/innerHeight, 0.1, 250);
const ren = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, powerPreference: "high-performance" });
ren.setSize(innerWidth, innerHeight);
ren.setPixelRatio(Math.min(devicePixelRatio, 2));

sc_el.add(new THREE.HemisphereLight(0xfff5d6, 0xd35400, 0.95));
const dl = new THREE.DirectionalLight(0xffffff, 0.9);
dl.position.set(25, 45, 20); sc_el.add(dl);
const gr = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshLambertMaterial({ color: 0xf6b93b }));
gr.rotation.x = -Math.PI/2; sc_el.add(gr);

let pCar = new THREE.Group(); sc_el.add(pCar);

const TRACKS = [
  z => Math.sin(z * 0.04) * 14 + Math.cos(z * 0.018) * 7,
  z => Math.sin(z * 0.02) * 22,
  z => Math.sin(z * 0.06) * 10 + Math.sin(z * 0.015) * 15,
  z => Math.abs(Math.sin(z * 0.03)) * 18 - 9,
];
const trackFn = TRACKS[Math.floor(Math.random() * TRACKS.length)];
const rx = z => trackFn(z);

const BIOMES = [
  { bg: 0xff9f7f, fog: 0xff9f7f, ground: 0xf6b93b },
  { bg: 0x74b9ff, fog: 0x74b9ff, ground: 0x27ae60 },
  { bg: 0x0a0a1a, fog: 0x0a0a1a, ground: 0x1e272e },
];
function biomeAt(z) {
  const i = ((Math.floor(Math.abs(z) / 500) % BIOMES.length) + BIOMES.length) % BIOMES.length;
  return BIOMES[i];
}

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
  document.getElementById('p-eng').innerText = "Ур." + (u.e+1) + " • " + fmt(upCost(u.e));
  document.getElementById('p-trbo').innerText = "Ур." + (u.t+1) + " • " + fmt(upCost(u.t));
  document.getElementById('p-exh').innerText = "Ур." + (u.x+1) + " • " + fmt(upCost(u.x));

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

function makeAsphaltTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2d3436';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4000; i++) {
    const g = 100 + Math.random() * 80;
    ctx.fillStyle = `rgba(${g},${g},${g},0.15)`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}
const asphaltTex = makeAsphaltTexture();

const coins = [], bots = [], smk = [], deb = [];
const ROAD_W = 26;
const LANES = [-8, 0, 8];
const ROAD_STEP = 3;

// === ЕДИНАЯ ЛЕНТА ДОРОГИ ===
function buildRoad(zStart, zEnd) {
  const pts = [];
  for (let z = zStart; z >= zEnd; z -= ROAD_STEP) pts.push(z);
  const positions = [];
  const uvs = [];
  const indices = [];
  const halfW = ROAD_W / 2;
  for (let i = 0; i < pts.length; i++) {
    const z = pts[i];
    const x = rx(z);
    positions.push(x - halfW, 0, z);
    positions.push(x + halfW, 0, z);
    uvs.push(0, i * 0.5);
    uvs.push(1, i * 0.5);
    if (i < pts.length - 1) {
      const a = i * 2, b = i * 2 + 1, c = (i + 1) * 2, d = (i + 1) * 2 + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ map: asphaltTex, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.02;
  sc_el.add(mesh);
  return mesh;
}

let roadLoadedTo = -140;
buildRoad(21, roadLoadedTo);

// декорации + сущности
function addDecorAndSpawn(zStart, zEnd) {
  for (let z = zStart; z >= zEnd; z -= ROAD_STEP) {
    const x = rx(z), nx = rx(z - ROAD_STEP);
    const angY = Math.atan2(nx - x, -ROAD_STEP);
    const cCol = Math.abs(z) % 6 === 0 ? 0xe74c3c : 0xffffff;

    [-ROAD_W/2 + 0.6, ROAD_W/2 - 0.6].forEach(bx => {
      const bd = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.25, ROAD_STEP + 0.3), new THREE.MeshLambertMaterial({ color: cCol }));
      bd.position.set(x + bx, 0.08, z);
      bd.rotation.y = angY;
      sc_el.add(bd);
    });

    [-4.3, 4.3].forEach(off => {
      const ln = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 1.8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      ln.position.set(x + off, 0.14, z);
      ln.rotation.y = angY;
      sc_el.add(ln);
    });

    if (Math.abs(z) % 15 === 0) {
      const lane = LANES[Math.floor(Math.random() * LANES.length)];
      const cn = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.18, 10), new THREE.MeshLambertMaterial({ color: 0xf1c40f }));
      cn.rotation.x = Math.PI/2;
      cn.position.set(x + lane + (Math.random()-0.5)*2, 0.75, z);
      sc_el.add(cn); coins.push(cn);
    }
    if (Math.abs(z) % 21 === 0 && z < -10) {
      const rndCar = CARS.at(Math.floor(Math.random() * 6));
      const bm = buildCar3D(rndCar);
      const lane = LANES[Math.floor(Math.random() * LANES.length)];
      bm.position.set(x + lane, 0, z);
      sc_el.add(bm);
      bots.push({
        m: bm,
        sp: 0.35 + Math.random()*0.15,
        lane: lane,
        targetLane: lane,
        changeTimer: 2 + Math.random() * 6,
        near: false
      });
    }
  }
}
addDecorAndSpawn(21, roadLoadedTo);

function extendRoad() {
  const needTo = pCar.position.z - 140;
  while (roadLoadedTo > needTo) {
    const newEnd = roadLoadedTo - ROAD_STEP;
    // добавляем полотно дороги куском (одна полоса-лента)
    const x = rx(newEnd), xPrev = rx(newEnd + ROAD_STEP);
    const geo = new THREE.BufferGeometry();
    const halfW = ROAD_W / 2;
    const positions = [
      xPrev - halfW, 0, newEnd + ROAD_STEP,
      xPrev + halfW, 0, newEnd + ROAD_STEP,
      x - halfW, 0, newEnd,
      x + halfW, 0, newEnd,
    ];
    const uvs = [0, 0, 1, 0, 0, 1, 1, 1];
    const indices = [0, 2, 1, 1, 2, 3];
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mat = new THREE.MeshLambertMaterial({ map: asphaltTex, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = 0.02;
    sc_el.add(mesh);

    addDecorAndSpawn(newEnd, newEnd);
    roadLoadedTo = newEnd;
  }
}

const pop = t => { document.getElementById('pop').innerText = t; setTimeout(() => document.getElementById('pop').innerText = "", 850); };
window.addEventListener('touchstart', e => { if (e.target.id !== 'bash') st = e.touches.item(0).clientX < innerWidth/2 ? 1 : -1; });
window.addEventListener('touchend', () => st = 0);
window.addEventListener('mousedown', e => { if (e.target.id !== 'bash') st = e.clientX < innerWidth/2 ? 1 : -1; });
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
  res.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.8);display:flex;flex-direction:column;justify-content:center;align-items:center;z-index:100;color:#fff;font-family:sans-serif;padding:20px;text-align:center;';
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
    extendRoad();

    const bi = ((Math.floor(Math.abs(pCar.position.z) / 500) % BIOMES.length) + BIOMES.length) % BIOMES.length;
    if (bi !== lastBiome) {
      lastBiome = bi;
      const b = BIOMES[bi] || BIOMES[0];
      sc_el.background.setHex(b.bg);
      sc_el.fog.color.setHex(b.fog);
      gr.material.color.setHex(b.ground);
    }

    for (let i = bots.length - 1; i >= 0; i--) {
      const b = bots.at(i);
      b.m.position.z -= b.sp;

      // Перестроение раз в N секунд
      b.changeTimer -= 0.016;
      if (b.changeTimer <= 0) {
        b.changeTimer = 3 + Math.random() * 7;
        const newLane = LANES[Math.floor(Math.random() * LANES.length)];
        // не перестраиваться, если в целевой полосе кто-то рядом
        let blocked = false;
        for (const other of bots) {
          if (other === b) continue;
          if (Math.abs(other.m.position.z - b.m.position.z) < 6 && Math.abs(other.lane - newLane) < 2) { blocked = true; break; }
        }
        if (!blocked) b.targetLane = newLane;
      }

      // Плавное перестроение
      const targetX = rx(b.m.position.z) + b.targetLane;
      const dx = targetX - b.m.position.x;
      const maxStep = 0.08; // ограничение скорости перестроения
      b.m.position.x += Math.max(-maxStep, Math.min(maxStep, dx * 0.25));
      if (Math.abs(dx) < 0.3) b.lane = b.targetLane;

      const d = pCar.position.distanceTo(b.m.position);

      if (d < 2.65) {
        shk = 0.35;
        for (let k = 0; k < 8; k++) {
          const db = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.3, 0.55), new THREE.MeshLambertMaterial({ color: k%2?0xff4757:0x2f3542 }));
          db.position.copy(b.m.position); db.position.y += 0.6; sc_el.add(db);
          deb.push({ m: db, vx: (Math.random()-0.5)*0.6, vy: 0.35, vz: (Math.random()-0.5)*0.6, l: 45 });
        }
        sc_el.remove(b.m); bots.splice(i, 1);
        const rw = Math.floor(300 * cs.ml);
        sv.m += rw; save(); document.getElementById('hm').innerText = sv.m.toLocaleString('ru-RU');
        pop("ТАРАН +" + fmt(rw));
      } else if (!b.near && d < 4.2 && b.m.position.z > pCar.position.z) {
        b.near = true;
        const shRw = Math.floor(1500 * cs.ml * (1 + u.x * 0.15));
        sv.m += shRw; save(); document.getElementById('hm').innerText = sv.m.toLocaleString('ru-RU');
        pop("ШАШКИ +" + fmt(shRw));
      }
    }

    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins.at(i); c.rotation.z += 0.08;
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
  const sx = shk > 0 ? (Math.random()-0.5)*0.8 : 0; if (shk > 0) shk -= 0.016;
  const aspect = innerWidth / innerHeight;
  const camY = aspect < 1 ? 20 : 16;
  const camZ = aspect < 1 ? 18 : 14;
  cam.position.set(pCar.position.x + sx, camY, pCar.position.z + camZ);
  cam.lookAt(pCar.position.x, 0, pCar.position.z - 8);
  ren.render(sc_el, cam);
}
loop();
