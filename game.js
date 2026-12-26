let sv = JSON.parse(localStorage.getItem('strituha_v1')) || { m: 0, u: [0], s: 0, t: 0, up: {} };
const save = () => localStorage.setItem('strituha_v1', JSON.stringify(sv));
const getUp = id => { if (!sv.up[id]) sv.up[id] = { e: 0, d: 0, b: 0 }; return sv.up[id]; };
const upCost = lvl => Math.floor(3000 * Math.pow(1.6, lvl));
const fmt = n => n.toLocaleString('ru-RU') + " ₽";

let idx = sv.s, play = false, st = 0, ang = 0, drf = 0, sc = 0, chg = 0, bsh = 0, shk = 0, lz = 21;

const abtn = document.getElementById('abtn');
setInterval(() => {
  const d = sv.t - Date.now();
  abtn.disabled = d > 0;
  abtn.innerText = d > 0 ? Math.ceil(d/60000) + " мин" : "+25 000 ₽";
}, 1000);
abtn.onclick = () => { if (Date.now() >= sv.t) { sv.m += 25000; sv.t = Date.now() + 600000; save(); ui(); } };

const sc_el = new THREE.Scene();
sc_el.background = new THREE.Color(0xff9f7f);
sc_el.fog = new THREE.Fog(0xff9f7f, 40, 105);
const cam = new THREE.PerspectiveCamera(50, innerWidth/innerHeight, 0.1, 150);
const ren = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true });
ren.setSize(innerWidth, innerHeight);
ren.setPixelRatio(Math.min(devicePixelRatio, 2));

sc_el.add(new THREE.HemisphereLight(0xfff5d6, 0xd35400, 0.95));
const dl = new THREE.DirectionalLight(0xffffff, 0.9);
dl.position.set(25, 45, 20); sc_el.add(dl);
const gr = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ color: 0xf6b93b }));
gr.rotation.x = -Math.PI/2; sc_el.add(gr);

let pCar = new THREE.Group(); sc_el.add(pCar);

function buyUp(type) {
  const u = getUp(idx), cost = upCost(u[type]);
  if (sv.m >= cost) { sv.m -= cost; u[type]++; save(); ui(); }
  else alert("Не хватает бабок! Гони в заезд или жми Банкомат!");
}
document.getElementById('t-eng').onclick = () => buyUp('e');
document.getElementById('t-drf').onclick = () => buyUp('d');
document.getElementById('t-bsh').onclick = () => buyUp('b');

function ui() {
  document.getElementById('gm').innerText = sv.m.toLocaleString('ru-RU');
  document.getElementById('hm').innerText = sv.m.toLocaleString('ru-RU');
  const c = CARS.at(idx), own = sv.u.includes(c.id), u = getUp(c.id);
  document.getElementById('cn').innerText = c.n;
  document.getElementById('cd').innerText = c.d;
  document.getElementById('tune-box').style.display = own ? "flex" : "none";
  document.getElementById('p-eng').innerText = "Ур." + (u.e+1) + " • " + fmt(upCost(u.e));
  document.getElementById('p-drf').innerText = "Ур." + (u.d+1) + " • " + fmt(upCost(u.d));
  document.getElementById('p-bsh').innerText = "Ур." + (u.b+1) + " • " + fmt(upCost(u.b));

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
  play = true;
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
const rx = z => Math.sin(z * 0.04) * 14 + Math.cos(z * 0.018) * 7;

function seg(z) {
  const g = new THREE.Group();
  const x = rx(z), nx = rx(z - 3);
  const rd = new THREE.Mesh(new THREE.BoxGeometry(14, 0.12, 3.8), new THREE.MeshLambertMaterial({ map: asphaltTex }));
  g.add(rd);
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 1.8), new THREE.MeshBasicMaterial({ color: 0xffffff })));
  const cCol = Math.abs(z) % 6 === 0 ? 0xe74c3c : 0xffffff;
  [-7.1, 7.1].forEach(bx => {
    const bd = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.25, 3.8), new THREE.MeshLambertMaterial({ color: cCol }));
    bd.position.set(bx, 0.08, 0); g.add(bd);
  });
  g.position.set(x, 0.02, z); g.rotation.y = Math.atan2(nx - x, -3); sc_el.add(g);

  if (Math.abs(z) % 15 === 0) {
    const cn = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.18, 10), new THREE.MeshLambertMaterial({ color: 0xf1c40f }));
    cn.rotation.x = Math.PI/2; cn.position.set(x + (Math.random()-0.5)*8, 0.75, z); sc_el.add(cn); coins.push(cn);
  }
  if (Math.abs(z) % 42 === 0 && z < -20) {
    const rndCar = CARS.at(Math.floor(Math.random() * 6));
    const bm = buildCar3D(rndCar);
    bm.position.set(x + (Math.random()-0.5)*6, 0, z); sc_el.add(bm);
    bots.push({ m: bm, sp: 0.45 + Math.random()*0.15, off: (Math.random()-0.5)*6, near: false });
  }
}
for (let z = 21; z > -140; z -= 3) { seg(z); lz = z; }

const pop = t => { document.getElementById('pop').innerText = t; setTimeout(() => document.getElementById('pop').innerText = "", 850); };
window.addEventListener('touchstart', e => { if (e.target.id !== 'bash') st = e.touches.item(0).clientX < innerWidth/2 ? 1 : -1; });
window.addEventListener('touchend', () => st = 0);
window.addEventListener('mousedown', e => { if (e.target.id !== 'bash') st = e.clientX < innerWidth/2 ? 1 : -1; });
window.addEventListener('mouseup', () => st = 0);
const bBtn = document.getElementById('bash');
bBtn.onclick = () => { if (chg >= 100) { chg = 0; bsh = 30; bBtn.classList.remove('on'); pop("ТАРАН-РЫВОК!"); } };
ui();

function loop() {
  requestAnimationFrame(loop);
  const cs = CARS.at(sv.s), u = getUp(cs.id);
  if (play) {
    const turnRate = 0.044 + u.d * 0.002;
    ang += st * turnRate; drf += (st * 0.48 - drf) * 0.12;
    const baseSp = cs.sp + u.e * 0.025;
    const sp = baseSp * (bsh > 0 ? 1.65 : 1); if (bsh > 0) bsh--;

    pCar.position.z -= Math.cos(ang) * sp; pCar.position.x -= Math.sin(ang) * sp; pCar.rotation.y = ang + drf;
    if (Math.abs(drf) > 0.18) {
      sc += Math.floor((10 + u.d * 3) * cs.ml); chg = Math.min(100, chg + 1.1);
      if (chg >= 100) bBtn.classList.add('on');
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      p.position.set(pCar.position.x + (Math.random()-0.5)*0.9, 0.25, pCar.position.z + 1.3);
      sc_el.add(p); smk.push({ m: p, l: 18 });
    }
    document.getElementById('sc').innerText = sc.toLocaleString('ru-RU');
    while (lz > pCar.position.z - 140) { lz -= 3; seg(lz); }

    for (let i = bots.length - 1; i >= 0; i--) {
      const b = bots.at(i); b.m.position.z -= b.sp;
      b.m.position.x += (rx(b.m.position.z) + b.off - b.m.position.x) * 0.08;
      const dist = pCar.position.distanceTo(b.m.position);

      if (dist < 2.65) {
        shk = 0.35;
        for (let k = 0; k < 8; k++) {
          const d = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.3, 0.55), new THREE.MeshLambertMaterial({ color: k%2?0xff4757:0x2f3542 }));
          d.position.copy(b.m.position); d.position.y += 0.6; sc_el.add(d);
          deb.push({ m: d, vx: (Math.random()-0.5)*0.6, vy: 0.35, vz: (Math.random()-0.5)*0.6, l: 45 });
        }
        sc_el.remove(b.m); bots.splice(i, 1);
        const rw = Math.floor((1500 + u.b * 450) * cs.ml);
        sv.m += rw; save(); document.getElementById('hm').innerText = sv.m.toLocaleString('ru-RU');
        pop("TAKEDOWN! +" + fmt(rw));
      } else if (!b.near && dist < 4.2 && b.m.position.z > pCar.position.z) {
        b.near = true;
        const shRw = Math.floor(600 * cs.ml);
        sv.m += shRw; save(); document.getElementById('hm').innerText = sv.m.toLocaleString('ru-RU');
        pop("ШАШКИ! +" + fmt(shRw));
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
      const bonus = Math.floor(sc * 0.25); sv.m += bonus; save();
      alert("ЗАЕЗД ОКОНЧЕН!\nБонус за дрифт: +" + fmt(bonus)); location.reload();
    }
  } else pCar.rotation.y += 0.015;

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
  cam.position.set(pCar.position.x + sx, 16, pCar.position.z + 14);
  cam.lookAt(pCar.position.x, 0, pCar.position.z - 8);
  ren.render(sc_el, cam);
}
loop();
