let sv = JSON.parse(localStorage.getItem('drf3')) || { m: 500, u: new Array(0), s: 0, t: 0 };
const save = () => localStorage.setItem('drf3', JSON.stringify(sv));
const CARS = new Array(
  { id: 0, n: "ВАЗ-2107 «Жигули»", p: 0, c: 0x2ecc71, r: 0xffffff, sp: 0.72, ml: 1.0, d: "Народная классика" },
  { id: 1, n: "Нива 4x4 «Танк»", p: 2500, c: 0xd63031, r: 0xd63031, sp: 0.80, ml: 1.2, d: "Тяжелый таран" },
  { id: 2, n: "Почтовый Фургон", p: 6000, c: 0x0984e3, r: 0xffffff, sp: 0.85, ml: 1.5, d: "+50% к деньгам!" },
  { id: 3, n: "Турбо-Корч 2105", p: 15000, c: 0xfdcb6e, r: 0x2d3436, sp: 1.02, ml: 2.0, d: "Максимальный дрифт" }
);
let idx = sv.s, play = false, st = 0, ang = 0, drf = 0, sc = 0, chg = 0, bsh = 0, shk = 0, lz = 20;

const abtn = document.getElementById('abtn');
setInterval(() => {
  const d = sv.t - Date.now();
  abtn.disabled = d > 0;
  abtn.innerText = d > 0 ? Math.ceil(d/60000) + " мин" : "📺 +1 500 ₽";
}, 1000);
abtn.onclick = () => { if (Date.now() >= sv.t) { sv.m += 1500; sv.t = Date.now() + 600000; save(); ui(); } };

const sc_el = new THREE.Scene();
sc_el.background = new THREE.Color(0xfab1a0);
sc_el.fog = new THREE.Fog(0xfab1a0, 35, 95);
const cam = new THREE.PerspectiveCamera(50, innerWidth/innerHeight, 0.1, 150);
const ren = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true });
ren.setSize(innerWidth, innerHeight);
sc_el.add(new THREE.HemisphereLight(0xffeaa7, 0xe17055, 1.2));
const gr = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ color: 0xfdcb6e }));
gr.rotation.x = -Math.PI/2; sc_el.add(gr);

function mkCar(c, r, van) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.65, 3.4), new THREE.MeshLambertMaterial({ color: c }));
  b.position.y = 0.55; g.add(b);
  const cb = new THREE.Mesh(new THREE.BoxGeometry(1.4, van?0.85:0.55, van?2.6:1.7), new THREE.MeshLambertMaterial({ color: r }));
  cb.position.set(0, van?1.25:1.1, -0.15); g.add(cb);
  return g;
}
let pCar = new THREE.Group(); sc_el.add(pCar);

function ui() {
  document.getElementById('gm').innerText = sv.m;
  document.getElementById('hm').innerText = sv.m;
  const c = CARS.at(idx);
  document.getElementById('cn').innerText = c.n;
  document.getElementById('cd').innerText = c.d;
  const btn = document.getElementById('go');
  const own = sv.u.includes(c.id);
  if (own) { sv.s = c.id; save(); btn.className = "play"; btn.innerText = "В БОЙ!"; }
  else { btn.className = "buy"; btn.innerText = "КУПИТЬ: " + c.p + " ₽"; }
  sc_el.remove(pCar); pCar = mkCar(c.c, c.r, c.id === 2); sc_el.add(pCar);
}
document.getElementById('pr').onclick = () => { idx = (idx - 1 + CARS.length) % CARS.length; ui(); };
document.getElementById('nx').onclick = () => { idx = (idx + 1) % CARS.length; ui(); };
document.getElementById('go').onclick = () => {
  const c = CARS.at(idx);
  if (!sv.u.includes(c.id)) {
    if (sv.m >= c.p) { sv.m -= c.p; sv.u.push(c.id); save(); ui(); } else alert("Мало денег!");
    return;
  }
  document.getElementById('gar').style.display = 'none';
  document.getElementById('hud').style.display = 'block';
  play = true;
};

const coins = new Array(), bots = new Array(), deb = new Array();
const rx = z => Math.sin(z * 0.045) * 14;
function seg(z) {
  const s = new THREE.Mesh(new THREE.BoxGeometry(13, 0.1, 4.4), new THREE.MeshLambertMaterial({ color: 0x2d3436 }));
  s.position.set(rx(z), 0.02, z); sc_el.add(s);
  if (Math.abs(z) % 16 === 0) {
    const cn = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.15, 8), new THREE.MeshLambertMaterial({ color: 0xf1c40f }));
    cn.rotation.x = Math.PI/2; cn.position.set(rx(z) + (Math.random()-0.5)*7, 0.7, z); sc_el.add(cn); coins.push(cn);
  }
  if (Math.abs(z) % 44 === 0 && z < -20) {
    const bm = mkCar(0xe17055, 0xffffff, false);
    bm.position.set(rx(z) + (Math.random()-0.5)*5, 0, z); sc_el.add(bm);
    bots.push({ m: bm, sp: 0.45 });
  }
}
for (let z = 20; z > -140; z -= 4) { seg(z); lz = z; }

const pop = t => { document.getElementById('pop').innerText = t; setTimeout(() => document.getElementById('pop').innerText = "", 800); };
window.addEventListener('touchstart', e => { if (e.target.id !== 'bash') st = e.touches.item(0).clientX < innerWidth/2 ? 1 : -1; });
window.addEventListener('touchend', () => st = 0);
window.addEventListener('mousedown', e => { if (e.target.id !== 'bash') st = e.clientX < innerWidth/2 ? 1 : -1; });
window.addEventListener('mouseup', () => st = 0);
const bBtn = document.getElementById('bash');
bBtn.onclick = () => { if (chg >= 100) { chg = 0; bsh = 25; bBtn.classList.remove('on'); pop("⚡ ТАРАН!"); } };
ui();

function loop() {
  requestAnimationFrame(loop);
  const cs = CARS.at(sv.s);
  if (play) {
    ang += st * 0.045; drf += (st * 0.45 - drf) * 0.12;
    const sp = cs.sp * (bsh > 0 ? 1.55 : 1); if (bsh > 0) bsh--;
    pCar.position.z -= Math.cos(ang) * sp; pCar.position.x -= Math.sin(ang) * sp; pCar.rotation.y = ang + drf;
    if (Math.abs(drf) > 0.18) {
      sc += Math.floor(10 * cs.ml); chg = Math.min(100, chg + 1);
      if (chg >= 100) bBtn.classList.add('on');
    }
    document.getElementById('sc').innerText = sc;
    while (lz > pCar.position.z - 140) { lz -= 4; seg(lz); }
    for (let i = bots.length - 1; i >= 0; i--) {
      const b = bots.at(i); b.m.position.z -= b.sp;
      if (pCar.position.distanceTo(b.m.position) < 2.6) {
        shk = 0.3; sc_el.remove(b.m); bots.splice(i, 1);
        const rw = Math.floor(350 * cs.ml); sv.m += rw; save(); document.getElementById('hm').innerText = sv.m;
        pop("💥 TAKEDOWN! +" + rw + " ₽");
      }
    }
    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins.at(i); c.rotation.z += 0.08;
      if (pCar.position.distanceTo(c.position) < 2.2) {
        sc_el.remove(c); coins.splice(i, 1); sv.m += Math.floor(50 * cs.ml); save(); document.getElementById('hm').innerText = sv.m;
      }
    }
    if (Math.abs(pCar.position.x - rx(pCar.position.z)) > 15) {
      sv.m += Math.floor(sc * 0.05); save(); alert("ФИНИШ! Кэш сохранен!"); location.reload();
    }
  } else pCar.rotation.y += 0.015;
  gr.position.z = pCar.position.z;
  const sx = shk > 0 ? (Math.random()-0.5)*0.8 : 0; if (shk > 0) shk -= 0.016;
  cam.position.set(pCar.position.x + sx, 18, pCar.position.z + 15);
  cam.lookAt(pCar.position.x, 0, pCar.position.z - 8);
  ren.render(sc_el, cam);
}
loop();
