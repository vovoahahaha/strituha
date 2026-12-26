const CARS = Array.of(
  { id: 0, n: "ВАЗ-2107 «Классика»", p: 0, c: 0x27ae60, r: 0xecf0f1, sp: 0.72, ml: 1.0, type: "vaz", d: "Народный старт • Легкий занос" },
  { id: 1, n: "ВАЗ-2114 «Четырка»", p: 250000, c: 0x7f8c8d, r: 0x7f8c8d, sp: 0.78, ml: 1.15, type: "14ka", d: "Пацанский тюнинг • +15% к фарму" },
  { id: 2, n: "ИЖ «Каблучок» Почта", p: 450000, c: 0x2980b9, r: 0xffffff, sp: 0.80, ml: 1.3, type: "van", d: "Почта РФ • +30% к бабкам!" },
  { id: 3, n: "Lada Niva 4x4", p: 950000, c: 0xc0392b, r: 0xc0392b, sp: 0.84, ml: 1.4, type: "niva", d: "Кенгурятник • Мощный таран" },
  { id: 4, n: "Lada Largus Почта", p: 1650000, c: 0x0984e3, r: 0xffffff, sp: 0.89, ml: 1.5, type: "van", d: "Почта РФ • +50% к бабкам!" },
  { id: 5, n: "ГАЗель Почта РФ", p: 2900000, c: 0x0984e3, r: 0xffffff, sp: 0.92, ml: 1.75, type: "gazel", d: "Тяжелый танк • +75% к бабкам!" },
  { id: 6, n: "BMW M3 E46", p: 5500000, c: 0x3498db, r: 0x3498db, sp: 1.02, ml: 2.0, type: "bmw", d: "Идеальный дрифт • Фарм x2.0" },
  { id: 7, n: "Dodge Charger R/T", p: 7800000, c: 0x1e272e, r: 0x1e272e, sp: 1.08, ml: 2.3, type: "dodge", d: "Нагнетатель V8 • Зверский таран" },
  { id: 8, n: "BMW M5 Competition", p: 14500000, c: 0x2c3e50, r: 0x111111, sp: 1.16, ml: 2.7, type: "bmw", d: "Бизнес-киллер • Фарм x2.7" },
  { id: 9, n: "Porsche 911 GT3", p: 24000000, c: 0xf1c40f, r: 0x111111, sp: 1.25, ml: 3.2, type: "porsche", d: "Гоночный трек • Фарм x3.2" },
  { id: 10, n: "Mercedes G 63 Гелик", p: 28500000, c: 0x111111, r: 0x111111, sp: 1.28, ml: 4.0, type: "gelik", d: "Король дорог • Сносит всех • x4.0" }
);

function buildCar3D(car) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshLambertMaterial({ color: car.c });
  const roofMat = new THREE.MeshLambertMaterial({ color: car.r });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x1e272e });
  const chromeMat = new THREE.MeshLambertMaterial({ color: 0xdfe6e9 });
  const lightMat = new THREE.MeshBasicMaterial({ color: 0xfff200 });
  const redMat = new THREE.MeshBasicMaterial({ color: 0xff3f34 });

  const isTall = car.type === "van" || car.type === "gazel" || car.type === "gelik" || car.type === "niva";
  const bodyH = isTall ? 0.8 : 0.62;
  const bodyL = car.type === "gazel" ? 4.0 : 3.5;

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.75, bodyH, bodyL), bodyMat);
  chassis.position.y = isTall ? 0.65 : 0.52;
  g.add(chassis);

  const cabH = (car.type === "van" || car.type === "gazel") ? 0.95 : (car.type === "gelik" ? 0.75 : 0.52);
  const cabL = (car.type === "van" || car.type === "gazel") ? 2.7 : (car.type === "gelik" ? 2.4 : 1.7);
  const cabZ = (car.type === "van" || car.type === "gazel") ? -0.35 : -0.15;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.5, cabH, cabL), roofMat);
  cabin.position.set(0, chassis.position.y + bodyH/2 + cabH/2 - 0.05, cabZ);
  g.add(cabin);

  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.53, cabH * 0.65, cabL * 0.88), darkMat);
  glass.position.copy(cabin.position);
  g.add(glass);

  // Узнаваемые детали кузова
  if (car.type === "vaz") {
    const grill = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.25, 0.08), chromeMat);
    grill.position.set(0, 0.55, -1.76); g.add(grill);
  }
  if (car.type === "bmw") {
    Array.of(-0.22, 0.22).forEach(nx => {
      const noz = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.08), darkMat);
      noz.position.set(nx, 0.55, -1.76); g.add(noz);
    });
    const sp = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.08, 0.25), darkMat);
    sp.position.set(0, 0.92, 1.6); g.add(sp);
  }
  if (car.type === "dodge") {
    const blower = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.32, 0.65), chromeMat);
    blower.position.set(0, 0.95, -0.95); g.add(blower);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.2, 0.08), redMat);
    tail.position.set(0, 0.58, 1.76); g.add(tail);
  }
  if (car.type === "porsche") {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 0.35), darkMat);
    wing.position.set(0, 1.15, 1.55); g.add(wing);
    Array.of(-0.65, 0.65).forEach(wx => {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.2), darkMat);
      st.position.set(wx, 0.98, 1.55); g.add(st);
    });
  }
  if (car.type === "niva" || car.type === "gelik") {
    const keng = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.4, 0.15), chromeMat);
    keng.position.set(0, 0.6, -1.82); g.add(keng);
    const zap = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.2, 10), darkMat);
    zap.rotation.x = Math.PI/2; zap.position.set(0, 0.85, 1.82); g.add(zap);
  }

  // Фары
  Array.of(-0.6, 0.6).forEach(fx => {
    const fl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.08), lightMat);
    fl.position.set(fx, 0.58, -bodyL/2 - 0.02); g.add(fl);
  });

  // Колеса
  const wR = isTall ? 0.42 : 0.32;
  const wGeo = new THREE.CylinderGeometry(wR, wR, 0.35, 10);
  Array.of(-0.92, 0.92).forEach(wx => Array.of(-1.1, 1.1).forEach(wz => {
    const w = new THREE.Mesh(wGeo, darkMat);
    w.rotation.z = Math.PI/2; w.position.set(wx, wR, wz); g.add(w);
  }));
  return g;
}
