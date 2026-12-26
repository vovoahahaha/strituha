const CARS = Array.of(
  { id: 0, n: "ВАЗ-2107 «Классика»", p: 0, c: 0x27ae60, r: 0xecf0f1, sp: 0.72, ml: 1.0, type: "vaz", d: "Народный старт • Легкий занос", tex: "", texMode: "side" },
  { id: 1, n: "ВАЗ-2114 «Четырка»", p: 250000, c: 0x7f8c8d, r: 0x7f8c8d, sp: 0.78, ml: 1.15, type: "14ka", d: "Пацанский тюнинг • +15% к фарму", tex: "", texMode: "side" },
  { id: 2, n: "ИЖ «Каблучок» Почта", p: 450000, c: 0x2980b9, r: 0xffffff, sp: 0.80, ml: 1.3, type: "van", d: "Почта РФ • +30% к бабкам!", tex: "", texMode: "side" },
  { id: 3, n: "Lada Niva 4x4", p: 950000, c: 0xc0392b, r: 0xc0392b, sp: 0.84, ml: 1.4, type: "niva", d: "Кенгурятник • Мощный таран", tex: "", texMode: "side" },
  { id: 4, n: "Lada Largus Почта", p: 1650000, c: 0x0984e3, r: 0xffffff, sp: 0.89, ml: 1.5, type: "van", d: "Почта РФ • +50% к бабкам!", tex: "", texMode: "side" },
  { id: 5, n: "ГАЗель Почта РФ", p: 2900000, c: 0x0984e3, r: 0xffffff, sp: 0.92, ml: 1.75, type: "gazel", d: "Тяжелый танк • +75% к бабкам!", tex: "", texMode: "side" },
  { id: 6, n: "BMW M3 E46", p: 5500000, c: 0x3498db, r: 0x3498db, sp: 1.02, ml: 2.0, type: "bmw", d: "Идеальный дрифт • Фарм x2.0", tex: "", texMode: "side" },
  { id: 7, n: "Dodge Charger R/T", p: 7800000, c: 0x1e272e, r: 0x1e272e, sp: 1.08, ml: 2.3, type: "dodge", d: "Нагнетатель V8 • Зверский таран", tex: "", texMode: "side" },
  { id: 8, n: "BMW M5 Competition", p: 14500000, c: 0x2c3e50, r: 0x111111, sp: 1.16, ml: 2.7, type: "bmw", d: "Бизнес-киллер • Фарм x2.7", tex: "", texMode: "side" },
  { id: 9, n: "Porsche 911 GT3", p: 24000000, c: 0xf1c40f, r: 0x111111, sp: 1.25, ml: 3.2, type: "porsche", d: "Гоночный трек • Фарм x3.2", tex: "", texMode: "side" },
  { id: 10, n: "Mercedes G 63 Гелик", p: 28500000, c: 0x111111, r: 0x111111, sp: 1.28, ml: 4.0, type: "gelik", d: "Король дорог • Сносит всех • x4.0", tex: "", texMode: "side" }
);

// Кэш загруженных текстур (чтобы не перезагружать при каждом открытии гаража)
const _carTexLoader = new THREE.TextureLoader();
_carTexLoader.crossOrigin = "anonymous";
const _carTexCache = {};

function getCarTexture(url, flipX) {
  const key = url + (flipX ? "_flip" : "");
  if (_carTexCache[key]) return _carTexCache[key];
  const tex = _carTexLoader.load(url);
  if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
  if (flipX) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.repeat.x = -1;
    tex.offset.x = 1;
  }
  _carTexCache[key] = tex;
  return tex;
}

let _blobShadowTex = null;
function getBlobShadowTex() {
  if (_blobShadowTex) return _blobShadowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  g.addColorStop(0, 'rgba(0,0,0,0.62)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.32)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  _blobShadowTex = new THREE.CanvasTexture(c);
  return _blobShadowTex;
}

function buildCar3D(car) {
  const g = new THREE.Group();

  const bodyMat = new THREE.MeshPhongMaterial({ color: car.c, shininess: 65, specular: 0x555555 });
  const roofMat = new THREE.MeshPhongMaterial({ color: car.r, shininess: 55, specular: 0x444444 });
  const glassMat = new THREE.MeshPhongMaterial({ color: 0x16222e, shininess: 130, specular: 0x88bbee });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x181a1c });
  const chromeMat = new THREE.MeshPhongMaterial({ color: 0xd6dde2, shininess: 100, specular: 0xffffff });
  const lightMat = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
  const redMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });

  // Материалы для кузова с поддержкой своей текстуры
  let chassisMats = bodyMat;
  if (car.tex && car.tex.trim() !== "") {
    const url = car.tex.trim();
    if (car.texMode === "wrap") {
      const wrapTex = getCarTexture(url, false);
      chassisMats = new THREE.MeshPhongMaterial({ map: wrapTex, shininess: 65, specular: 0x555555 });
    } else {
      // side: текстура на борта (+x, -x), цвет/крыша на остальное
      const sideR = new THREE.MeshPhongMaterial({ map: getCarTexture(url, false), shininess: 65, specular: 0x555555 });
      const sideL = new THREE.MeshPhongMaterial({ map: getCarTexture(url, true), shininess: 65, specular: 0x555555 });
      // BoxGeometry materials: [+x, -x, +y, -y, +z, -z]
      chassisMats = [sideR, sideL, bodyMat, darkMat, bodyMat, bodyMat];
    }
  }

  const isTall = car.type === "van" || car.type === "gazel" || car.type === "gelik" || car.type === "niva";
  const bodyH = isTall ? 0.78 : 0.60;
  const bodyL = car.type === "gazel" ? 4.0 : 3.5;

  // Тень
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, bodyL + 1.1),
    new THREE.MeshBasicMaterial({ map: getBlobShadowTex(), transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.035;
  g.add(shadow);

  // Кузов
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.75, bodyH, bodyL), chassisMats);
  chassis.position.y = isTall ? 0.64 : 0.51;
  g.add(chassis);

  // Нижняя юбка
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.18, bodyL + 0.06), darkMat);
  skirt.position.y = chassis.position.y - bodyH / 2 + 0.06;
  g.add(skirt);

  // Кабина
  const cabH = (car.type === "van" || car.type === "gazel") ? 0.92 : (car.type === "gelik" ? 0.74 : 0.50);
  const cabL = (car.type === "van" || car.type === "gazel") ? 2.65 : (car.type === "gelik" ? 2.35 : 1.68);
  const cabZ = (car.type === "van" || car.type === "gazel") ? -0.32 : -0.14;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.48, cabH, cabL), roofMat);
  cabin.position.set(0, chassis.position.y + bodyH / 2 + cabH / 2 - 0.04, cabZ);
  g.add(cabin);

  // Стёкла
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.51, cabH * 0.62, cabL * 0.86), glassMat);
  glass.position.copy(cabin.position);
  glass.position.z -= 0.02;
  g.add(glass);

  // Детали
  if (car.type === "vaz") {
    const grill = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.22, 0.08), chromeMat);
    grill.position.set(0, 0.55, -bodyL / 2 - 0.03); g.add(grill);
  }
  if (car.type === "bmw") {
    [-0.22, 0.22].forEach(nx => {
      const noz = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.08), darkMat);
      noz.position.set(nx, 0.55, -bodyL / 2 - 0.03); g.add(noz);
    });
    const sp = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.07, 0.24), darkMat);
    sp.position.set(0, 0.90, 1.58); g.add(sp);
  }
  if (car.type === "dodge") {
    const blower = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.30, 0.62), chromeMat);
    blower.position.set(0, 0.94, -0.92); g.add(blower);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.18, 0.08), redMat);
    tail.position.set(0, 0.58, bodyL / 2 + 0.02); g.add(tail);
  }
  if (car.type === "porsche") {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.09, 0.34), darkMat);
    wing.position.set(0, 1.12, 1.52); g.add(wing);
    [-0.64, 0.64].forEach(wx => {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.18), darkMat);
      st.position.set(wx, 0.96, 1.52); g.add(st);
    });
  }
  if (car.type === "niva" || car.type === "gelik") {
    const keng = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.36, 0.14), chromeMat);
    keng.position.set(0, 0.58, -bodyL / 2 - 0.08); g.add(keng);
    const zap = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.20, 10), darkMat);
    zap.rotation.x = Math.PI / 2; zap.position.set(0, 0.83, bodyL / 2 + 0.08); g.add(zap);
  }

  // Фары / задние фонари
  [-0.58, 0.58].forEach(fx => {
    const fl = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.16, 0.06), lightMat);
    fl.position.set(fx, 0.56, -bodyL / 2 - 0.03); g.add(fl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.06), redMat);
    tl.position.set(fx, 0.56, bodyL / 2 + 0.03); g.add(tl);
  });

  // Колёса
  const wR = isTall ? 0.40 : 0.31;
  const tireGeo = new THREE.CylinderGeometry(wR, wR, 0.34, 12);
  const rimGeo = new THREE.CylinderGeometry(wR * 0.55, wR * 0.55, 0.36, 8);
  [-0.92, 0.92].forEach(wx => [-1.08, 1.08].forEach(wz => {
    const w = new THREE.Mesh(tireGeo, darkMat);
    w.rotation.z = Math.PI / 2; w.position.set(wx, wR, wz); g.add(w);
    const rim = new THREE.Mesh(rimGeo, chromeMat);
    rim.rotation.z = Math.PI / 2; rim.position.set(wx, wR, wz); g.add(rim);
  }));

  return g;
}
