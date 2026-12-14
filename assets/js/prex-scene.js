/* Prex 3D scenes. One engine for every page; each page picks a variant.
   town: Kathmandu with a stupa and a golden temple. mix: the same town with signs of every trade.
   hotels: a lakeside hotel town under a fishtail peak. clinics: a clinic quarter. education: a college campus.
   property: apartment towers, cranes and a housing colony. export: a container yard, trucks and a plane. */
(function () {
'use strict';
const pad = n => String(n).padStart(2, '0');
const TOP = [[0,'#040817'],[4.6,'#0B1430'],[5.5,'#2E3A68'],[6.5,'#4F7FC2'],[8,'#3F8BD6'],[12,'#2F7FD0'],[16.5,'#3D87CE'],[17.8,'#3F5390'],[18.8,'#222658'],[20,'#0B1430'],[24,'#040817']];
const HOR = [[0,'#121D3C'],[4.6,'#1A274C'],[5.5,'#B0707A'],[6.3,'#F4B088'],[7.5,'#D6E6F0'],[12,'#C4DEF2'],[16.5,'#D6E4EC'],[17.6,'#F6A673'],[18.4,'#C9685A'],[19.2,'#3A3868'],[20,'#1A274C'],[24,'#121D3C']];
function mixHex(a, b, t) {
  const p = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return '#' + A.map((v, i) => pad(Math.round(v + (B[i] - v) * t).toString(16))).join('');
}
function keyHex(K, h) {
  for (let i = 0; i < K.length - 1; i++) { const [h0, c0] = K[i], [h1, c1] = K[i + 1]; if (h >= h0 && h <= h1) return mixHex(c0, c1, (h - h0) / (h1 - h0)); }
  return K[0][1];
}
const nightOf = h => { if (h >= 20 || h < 4.5) return 1; if (h >= 7 && h < 17.5) return 0; if (h < 7) return 1 - (h - 4.5) / 2.5; return (h - 17.5) / 2.5; };
function lit(h, a, b) {
  const e = 0.17, f = x => Math.min(1, Math.max(0, Math.min((x - a) / e, (b - x) / e) + 0.5));
  return Math.max(f(h), f(h + 24));
}
const realHour = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600; };

const VARIANTS = {
  town:      { stupa: [0, 6], temple: [-50, -34], shrines: 9 },
  mix:       { stupa: [0, 6], temple: [-50, -34], shrines: 5, signs: ['HOTEL', 'CLINIC', 'COLLEGE', 'FOR SALE', 'EXPORT', 'CAFE', 'PHARMACY', 'LODGE'] },
  hotels:    { lake: true, island: [-30, -150], shrines: 3, signs: ['HOTEL', 'LODGE', 'GUEST HOUSE', 'RESORT', 'HOMESTAY', 'CAFE', 'HOTEL', 'BOATING'], boats: true, gliders: true },
  clinics:   { hospital: [40, -26], temple: [-56, -40], shrines: 4, signs: ['PHARMACY', 'CLINIC', 'DENTAL', 'LAB', 'PHARMACY', 'EYE CARE'], ambulances: 5 },
  education: { campus: [-36, -34], field: [42, -30], shrines: 3, signs: ['COLLEGE', 'SCHOOL', 'LIBRARY', 'CONSULTANCY', 'BOOKS', 'ACADEMY'], buses: 6 },
  property:  { towers: [52, -40], colony: [-70, 22], cranes: 2, shrines: 3, signs: ['FOR SALE', 'TO LET', 'FLATS', 'NEW HOMES', 'FOR SALE'] },
  export:    { yard: [50, -48], warehouse: [-40, -46], shrines: 3, signs: ['EXPORT', 'CARGO', 'HANDICRAFT', 'PASHMINA', 'TEA', 'EXPORT'], trucks: 12, plane: true }
};

function create(canvas, opt) {
  const T = window.THREE;
  const VK = VARIANTS[opt.variant] ? opt.variant : 'town', V = VARIANTS[VK];
  const narrow = !!opt.narrow, small = !!opt.small, reduce = !!opt.reduce;
  const R = new T.WebGLRenderer({ canvas, antialias: !small, powerPreference: small ? 'low-power' : 'default' });
  R.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.25 : 1.75));
  if (!small) { R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; }
  const S = new T.Scene();
  S.fog = new T.Fog(0xC4DEF2, 300, 1800);
  const cam = new T.PerspectiveCamera(narrow ? 55 : 50, 1, 1.5, 3200);

  let seed = 20261214;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
  function vnoise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  const fbm = (x, y, o) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); f *= 2.03; a *= 0.5; } return s; };
  const ridged = (x, y, o) => { let s = 0, a = 0.55, f = 1, w = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(vnoise(x * f, y * f) * 2 - 1); n *= n * w; w = Math.min(1, n * 2.2); s += n * a; f *= 2.1; a *= 0.5; } return s; };
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const box = new T.BoxGeometry(1, 1, 1);
  const put = (parent, geo, mat, x, y, z, sx, sy, sz) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); if (sx) o.scale.set(sx, sy, sz); o.castShadow = o.receiveShadow = !small; parent.add(o); return o; };
  const updaters = [];   /* things that move: function (h, secs, dt, night) */
  const nightMats = [];  /* [material, dayIntensity, nightIntensity] */

  /* Sky dome */
  const skyU = { top: { value: new T.Color() }, hor: { value: new T.Color() }, sunDir: { value: new T.Vector3() }, moonDir: { value: new T.Vector3() }, sunCol: { value: new T.Color(0xFFD9A0) }, day: { value: 1 }, night: { value: 0 } };
  const skyDome = new T.Mesh(new T.SphereGeometry(2000, 40, 20), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: [
      'uniform vec3 top; uniform vec3 hor; uniform vec3 sunDir; uniform vec3 moonDir; uniform vec3 sunCol; uniform float day; uniform float night; varying vec3 vP;',
      'float hs(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }',
      'float ns(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);',
      ' return mix(mix(mix(hs(i), hs(i + vec3(1,0,0)), f.x), mix(hs(i + vec3(0,1,0)), hs(i + vec3(1,1,0)), f.x), f.y),',
      '            mix(mix(hs(i + vec3(0,0,1)), hs(i + vec3(1,0,1)), f.x), mix(hs(i + vec3(0,1,1)), hs(i + vec3(1,1,1)), f.x), f.y), f.z); }',
      'void main(){ vec3 d = normalize(vP); float h = clamp(d.y * 1.7 + 0.03, 0.0, 1.0);',
      ' vec3 c = mix(hor, top, pow(h, 0.6)); vec3 sd = normalize(sunDir);',
      ' float s = max(dot(d, sd), 0.0); c += sunCol * (pow(s, 7.0) * 0.4 + pow(s, 1400.0) * 2.4) * day;',
      ' float low = 1.0 - clamp(abs(sd.y) * 4.0, 0.0, 1.0); float hz = pow(1.0 - h, 4.0);',
      ' float side = max(dot(normalize(vec3(d.x, 0.001, d.z)), normalize(vec3(sd.x, 0.001, sd.z))), 0.0);',
      ' c += vec3(1.0, 0.5, 0.32) * hz * pow(side, 2.0) * low * 0.45 * (1.0 - night * 0.5);',
      ' vec3 md = normalize(moonDir); float m = max(dot(d, md), 0.0); c += vec3(0.5, 0.58, 0.78) * (pow(m, 24.0) * 0.22 + pow(m, 260.0) * 0.35) * night * step(0.0, md.y);',
      ' float b = dot(d, normalize(vec3(1.0, 0.37, 0.34))); float band = exp(-b * b * 22.0);',
      ' float n = ns(d * 5.0) * 0.5 + ns(d * 12.0) * 0.3 + ns(d * 29.0) * 0.2; float dust = smoothstep(0.42, 0.72, ns(d * 8.0 + 3.0));',
      ' c += vec3(0.6, 0.64, 0.86) * band * n * (1.0 - dust * 0.7) * 0.42 * night * smoothstep(0.02, 0.3, d.y);',
      ' gl_FragColor = vec4(c, 1.0); }'
    ].join('\n')
  }));
  skyDome.renderOrder = -10; S.add(skyDome);

  const hemi = new T.HemisphereLight(0xffffff, 0x4A5260, 0.6); S.add(hemi);
  const sunL = new T.DirectionalLight(0xFFF1D6, 0.9); S.add(sunL); S.add(sunL.target);
  sunL.target.position.set(0, 0, -30);
  if (!small) {
    sunL.castShadow = true; sunL.shadow.mapSize.set(2048, 2048);
    const sc = sunL.shadow.camera; sc.left = -180; sc.right = 180; sc.top = 150; sc.bottom = -150; sc.near = 100; sc.far = 1100; sunL.shadow.bias = -0.0012;
  }
  const moonL = new T.DirectionalLight(0x9DB4FF, 0); moonL.position.set(160, 420, 380); S.add(moonL);

  /* Land */
  const LAKE = V.lake ? { x: 10, z: -168, rx: 230, rz: 64 } : null;
  const lakeE = (x, z) => LAKE ? Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz) : 9;
  const H = (x, z) => {
    const e = Math.hypot(x / 1.3, z + 25);
    const h0 = LAKE ? 150 : 190, h1 = LAKE ? 270 : 330;
    let h = e > h0 ? sstep(h0, h1, e) * (22 + 62 * fbm(x / 95 + 7, z / 95, 4)) : 0;
    if (LAKE) { const le = lakeE(x, z); if (le < 1.2) h = h * sstep(0.95, 1.2, le) - 5 * (1 - sstep(0.88, 1.08, le)); }
    const north = sstep(-470, -700, z);
    if (north > 0) {
      const range = 0.5 + 0.5 * vnoise(x / 300 + 11, 3.3);
      h += north * (40 + 250 * range * ridged(x / 230 + 3, z / 230 - 5, 6));
    }
    if (V.lake) { const d = Math.hypot((x - 90) / 1.1, z + 660); if (d < 150) h += 470 * Math.pow(1 - d / 150, 1.45) * (0.82 + 0.18 * ridged(x / 36, z / 36, 3)); }
    return h;
  };
  const LW = 2400, LD = 1700, SX = small ? 160 : 300, SZ = small ? 110 : 220;
  const land = new T.PlaneGeometry(LW, LD, SX, SZ); land.rotateX(-Math.PI / 2); land.translate(0, 0, -380);
  const lp = land.attributes.position;
  for (let i = 0; i < lp.count; i++) lp.setY(i, H(lp.getX(i), lp.getZ(i)));
  land.computeVertexNormals();
  const ln = land.attributes.normal, cols = new Float32Array(lp.count * 3), cc = new T.Color(), tmpC = new T.Color(), tmpR = new T.Color();
  const townC = new T.Color(0x8E8B78), field = new T.Color(0x8C946C), forest = new T.Color(0x3C5038), forest2 = new T.Color(0x5A6A45),
    rockA = new T.Color(0x6F7480), rockB = new T.Color(0x75685C), snowC = new T.Color(0xF3F6FA), sand = new T.Color(0xB8AD8A);
  for (let i = 0; i < lp.count; i++) {
    const x = lp.getX(i), y = lp.getY(i), z = lp.getZ(i), ny = ln.getY(i), e = Math.hypot(x / 1.3, z + 25);
    const n1 = fbm(x / 40, z / 40, 3), n2 = vnoise(x / 9, z / 9);
    cc.copy(townC).lerp(field, sstep(120, 230, e) * (0.6 + n1 * 0.4));
    if (y > 2) { tmpC.copy(forest).lerp(forest2, n1); if (ny > 0.93 && y < 70) tmpC.lerp(field, 0.5 * n2); cc.lerp(tmpC, sstep(2, 14, y)); }
    if (LAKE && y < 0.5 && lakeE(x, z) < 1.25) cc.lerp(sand, 0.7);
    tmpR.copy(rockA).lerp(rockB, n2 * 0.7);
    cc.lerp(tmpR, sstep(70, 120, y) * (1 - sstep(0.96, 1, ny) * 0.3));
    if (y > 85) { const line = 112 + 50 * fbm(x / 60, z / 60, 3); cc.lerp(snowC, sstep(line - 12, line + 14, y) * sstep(0.42, 0.62, ny)); }
    cols[i * 3] = cc.r; cols[i * 3 + 1] = cc.g; cols[i * 3 + 2] = cc.b;
  }
  land.setAttribute('color', new T.BufferAttribute(cols, 3));
  const ground = new T.Mesh(land, new T.MeshLambertMaterial({ vertexColors: true }));
  ground.receiveShadow = !small; S.add(ground);

  let lakeMat = null;
  if (LAKE) {
    const lg0 = new T.CircleGeometry(1, 72); lg0.rotateX(-Math.PI / 2);
    lakeMat = new T.MeshPhongMaterial({ color: 0x5C86A8, specular: 0xC8D8E8, shininess: 90 });
    const lake = new T.Mesh(lg0, lakeMat); lake.scale.set(LAKE.rx * 1.04, 1, LAKE.rz * 1.06); lake.position.set(LAKE.x, -0.4, LAKE.z); lake.receiveShadow = !small; S.add(lake);
  }

  /* Text signs that glow at night */
  const signCache = {};
  function signMat(text, bg, fg) {
    const k = text + bg + fg; if (signCache[k]) return signCache[k];
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, 256, 64);
    g.strokeStyle = fg; g.globalAlpha = 0.5; g.lineWidth = 3; g.strokeRect(4, 4, 248, 56); g.globalAlpha = 1;
    g.fillStyle = fg; g.font = '700 ' + (text.length > 9 ? 30 : 38) + 'px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 128, 34);
    const t = new T.CanvasTexture(c); t.anisotropy = 4;
    const m = new T.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.1 });
    nightMats.push([m, 0.1, 1.15]); signCache[k] = m; return m;
  }
  const SIGN_COL = [['#1E3A5F', '#FFE9A8'], ['#7A1F1F', '#FFFFFF'], ['#1F5E3A', '#FFFFFF'], ['#101A2A', '#C8F36A'], ['#F6F3EB', '#101A2A'], ['#8A4B12', '#FFF3D6']];
  const signGeo = new T.PlaneGeometry(1, 0.25);
  function addSign(text, x, y, z, w, ci) {
    const [bg, fg] = SIGN_COL[((ci % SIGN_COL.length) + SIGN_COL.length) % SIGN_COL.length];
    const m = new T.Mesh(signGeo, signMat(text, bg, fg)); m.scale.set(w, w, 1); m.position.set(x, y, z); S.add(m); return m;
  }

  /* Buildings */
  function winTex(sd, rx, ry) {
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 32, 32);
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { if (((sd >> (y * 2 + x)) & 1) || (sd % 3 === 0 && x === y)) { g.fillStyle = '#fff'; g.fillRect(4 + x * 16, 5 + y * 16, 8, 8); } }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.NearestFilter; t.repeat.set(rx || 2, ry || 3); return t;
  }
  const texs = [5, 9, 6, 13, 3, 10].map(s => winTex(s));
  const walls = [0xD8CFC0, 0xEDE6D8, 0xB86B52, 0xD9C39E, 0xA9B4C2, 0xC9A27E, 0xE3B8AE, 0xBFD6C4, 0xE6D49A];
  const groups = [];
  for (let g = 0; g < 18; g++) {
    groups.push({
      mat: new T.MeshLambertMaterial({ color: walls[g % 9], emissive: 0xFFC96B, emissiveMap: texs[(g * 5) % 6], emissiveIntensity: 0 }),
      on: 17.3 + (g / 17) * 2.6,
      off: g % 9 === 0 ? 41 : 22.5 + (((g * 7) % 18) / 17) * 3.5,
      dawn: g % 2 === 0 ? 5 + (g % 6) * 0.25 : 99
    });
  }
  const clear = [];
  if (V.stupa) clear.push([V.stupa[0], V.stupa[1], 25]);
  if (V.temple) clear.push([V.temple[0], V.temple[1], 20]);
  if (V.hospital) clear.push([V.hospital[0], V.hospital[1], 30]);
  if (V.campus) clear.push([V.campus[0], V.campus[1], 36]);
  if (V.field) clear.push([V.field[0], V.field[1], 32]);
  if (V.towers) clear.push([V.towers[0], V.towers[1], 40]);
  if (V.colony) clear.push([V.colony[0], V.colony[1], 36]);
  if (V.yard) clear.push([V.yard[0], V.yard[1], 38]);
  if (V.warehouse) clear.push([V.warehouse[0], V.warehouse[1], 30]);
  const blocked = (x, z, pad0) => clear.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r + (pad0 || 0)) || (LAKE && lakeE(x, z) < 1.08);
  const SP = 8.1, keep = small ? 0.42 : 0.78;
  const shrineSpots = [], treeSpots = [], tankSpots = [], roofs = [];
  let signsLeft = V.signs ? (small ? 10 : 22) : 0, signIx = 0;
  for (let gx = -16; gx <= 16; gx++) for (let gz = -12; gz <= 6; gz++) {
    if (gx % 4 === 0 || gz % 4 === 0) continue;
    const x = gx * SP, z = gz * SP;
    if (blocked(x, z)) continue;
    const r = rnd();
    if (r > 0.985 && Math.abs(x) < 110) { shrineSpots.push([x, z]); continue; }
    if (r > keep) { if (rnd() < 0.7) treeSpots.push([x + (rnd() - .5) * 3, z + (rnd() - .5) * 3]); continue; }
    const w = 4 + rnd() * 2.6, d = 4 + rnd() * 2.6;
    const h = rnd() < 0.1 ? 14 + rnd() * 12 : 3 + rnd() * 9;
    const bx = x + (rnd() - .5) * 1.5, bz = z + (rnd() - .5) * 1.5;
    const m = new T.Mesh(box, groups[(rnd() * groups.length) | 0].mat);
    m.scale.set(w, h, d); m.position.set(bx, h / 2, bz);
    m.castShadow = m.receiveShadow = !small; S.add(m);
    if (rnd() < 0.42) tankSpots.push([bx + (rnd() - .5) * (w - 2), h, bz + (rnd() - .5) * (d - 2)]);
    if (signsLeft > 0 && h > 4.5 && gz >= -9 && rnd() < 0.3) {
      signsLeft--; addSign(V.signs[signIx % V.signs.length], bx, Math.min(h - 1.2, 3.4 + rnd() * 3), bz + d / 2 + 0.06, Math.min(w * 0.92, 5.2), signIx * 7 + gx);
      signIx++;
    }
  }
  /* Rooftop water tanks: black tanks on many roofs, as across Kathmandu */
  if (tankSpots.length) {
    const tg = new T.CylinderGeometry(0.75, 0.75, 1.3, 10), tm = new T.MeshLambertMaterial({ color: 0x23252B });
    const im = new T.InstancedMesh(tg, tm, tankSpots.length), mx = new T.Matrix4();
    tankSpots.forEach(([x, y, z], i) => { mx.makeTranslation(x, y + 0.65, z); im.setMatrixAt(i, mx); });
    im.castShadow = !small; S.add(im);
  }
  /* Trees */
  for (let k = 0; k < (small ? 90 : 220); k++) {
    const a = rnd() * Math.PI * 2, rr = 150 + rnd() * 60, x = Math.cos(a) * rr * 1.3, z = Math.sin(a) * rr - 25;
    if (!(LAKE && lakeE(x, z) < 1.1) && H(x, z) < 3) treeSpots.push([x, z]);
  }
  if (treeSpots.length) {
    const crown = new T.IcosahedronGeometry(1, 0), trunk = new T.CylinderGeometry(0.18, 0.25, 1, 6);
    const cm = new T.MeshLambertMaterial({ color: 0x4E6B3E }), tm = new T.MeshLambertMaterial({ color: 0x5A4632 });
    const ci = new T.InstancedMesh(crown, cm, treeSpots.length), ti = new T.InstancedMesh(trunk, tm, treeSpots.length);
    const mx = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(), ps = new T.Vector3(), col = new T.Color();
    treeSpots.forEach(([x, z], i) => {
      const s = 1.6 + rnd() * 1.6, y0 = Math.max(0, H(x, z));
      ps.set(x, y0 + 1.6 + s * 0.8, z); sc.set(s, s * (1.1 + rnd() * 0.4), s); q.setFromAxisAngle(new T.Vector3(0, 1, 0), rnd() * 6); mx.compose(ps, q, sc); ci.setMatrixAt(i, mx);
      col.setHSL(0.25 + rnd() * 0.08, 0.35 + rnd() * 0.2, 0.26 + rnd() * 0.12); ci.setColorAt(i, col);
      ps.set(x, y0 + 0.9, z); sc.set(1, 1.8, 1); mx.compose(ps, q, sc); ti.setMatrixAt(i, mx);
    });
    ci.castShadow = !small; S.add(ci); S.add(ti);
  }

  /* Roads and street lamps */
  const roadMat = new T.MeshLambertMaterial({ color: 0x5E636B, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
  const xRoads = [-12, -8, -4, 0, 4].map(k => k * SP), zRoads = [-16, -12, -8, -4, 4, 8, 12, 16].map(k => k * SP);
  xRoads.forEach(z => { const r = new T.Mesh(new T.PlaneGeometry(280, 3), roadMat); r.rotation.x = -Math.PI / 2; r.position.set(0, 0.05, z); r.receiveShadow = !small; S.add(r); });
  zRoads.forEach(x => { const r = new T.Mesh(new T.PlaneGeometry(3, 150), roadMat); r.rotation.x = -Math.PI / 2; r.position.set(x, 0.05, -35); r.receiveShadow = !small; S.add(r); });
  const lampPts = [];
  xRoads.forEach(z => { for (let x = -136; x <= 136; x += 9) lampPts.push(x, 1.6, z + 2.2); });
  zRoads.forEach(x => { for (let z = -105; z <= 38; z += 9) lampPts.push(x + 2.2, 1.6, z); });
  const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lampPts, 3));
  const lamps = new T.Points(lg, new T.PointsMaterial({ color: 0xFFD98A, size: small ? 3 : 2.5, sizeAttenuation: false, transparent: true, opacity: 0 })); S.add(lamps);

  const glowPts = [];
  const glow = new T.PointsMaterial({ color: 0xFFD27A, size: small ? 3.2 : 3, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false });
  const glow2 = new T.PointsMaterial({ color: 0xFFE9B0, size: small ? 2.4 : 2.2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false });
  const white = new T.MeshLambertMaterial({ color: 0xF7F4EC, emissive: 0xFFDDB0, emissiveIntensity: 0 });
  const gold = new T.MeshLambertMaterial({ color: 0xE3B23C, emissive: 0x7A5410, emissiveIntensity: 0.4 });
  nightMats.push([white, 0, 0.66], [gold, 0.4, 1.8]);

  /* The stupa */
  if (V.stupa) {
    const [SX0, SZ0] = V.stupa;
    const eyesTex = (() => {
      const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d');
      g.fillStyle = '#F4EFE4'; g.fillRect(0, 0, 128, 128);
      g.fillStyle = '#C9962E'; g.fillRect(0, 0, 128, 14); g.fillRect(0, 114, 128, 14);
      g.lineWidth = 4; g.strokeStyle = '#1B1B22'; g.fillStyle = '#1B1B22';
      [[38, 54], [90, 54]].forEach(([x, y]) => {
        g.beginPath(); g.moveTo(x - 22, y); g.quadraticCurveTo(x, y - 16, x + 22, y); g.quadraticCurveTo(x, y + 12, x - 22, y); g.stroke();
        g.beginPath(); g.arc(x + 2, y - 1, 6, 0, 7); g.fill();
        g.beginPath(); g.moveTo(x - 24, y - 16); g.quadraticCurveTo(x, y - 30, x + 24, y - 18); g.stroke();
      });
      g.strokeStyle = '#B5332A'; g.lineWidth = 5; g.beginPath(); g.arc(64, 70, 7, Math.PI * 1.1, Math.PI * 0.2); g.quadraticCurveTo(66, 86, 58, 96); g.stroke();
      g.fillStyle = '#B5332A'; g.beginPath(); g.arc(64, 36, 3.5, 0, 7); g.fill();
      return new T.CanvasTexture(c);
    })();
    const eyes = new T.MeshLambertMaterial({ map: eyesTex, emissive: 0xFFDDB0, emissiveIntensity: 0 });
    nightMats.push([eyes, 0, 0.5]);
    const st = new T.Group(); st.position.set(SX0, 0, SZ0); S.add(st);
    let y = 0;
    [[36, 1.5], [31, 1.5], [26, 1.5]].forEach(([w, hh]) => { put(st, box, white, 0, y + hh / 2, 0, w, hh, w); y += hh; });
    put(st, new T.CylinderGeometry(11.6, 12.2, 1.6, 40), white, 0, y + 0.8, 0); y += 1.6;
    put(st, new T.SphereGeometry(10.8, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), white, 0, y, 0); y += 10.6;
    put(st, box, [eyes, eyes, gold, gold, eyes, eyes], 0, y + 2, 0, 5.2, 4, 5.2); y += 4;
    put(st, box, gold, 0, y + 0.3, 0, 6, 0.6, 6); y += 0.6;
    const ring = new T.CylinderGeometry(1, 1.07, 1, 24);
    for (let k = 0; k < 13; k++) { const r = 2.8 - k * 0.14; put(st, ring, gold, 0, y + 0.33, 0, r, 0.66, r); y += 0.68; }
    put(st, new T.ConeGeometry(2.2, 1.1, 24), gold, 0, y + 0.55, 0); y += 1.1;
    put(st, new T.ConeGeometry(0.45, 3.2, 12), gold, 0, y + 1.6, 0);
    const flagTop = y + 0.4;
    const FLAG = [0x2F6FD6, 0xF2F0EA, 0xD23A2C, 0x2E9C55, 0xF0C02E].map(c => new T.Color(c));
    const fp = [], fc = [];
    for (let k0 = 0; k0 < 12; k0++) {
      const a = k0 / 12 * Math.PI * 2 + 0.26, ax = Math.cos(a) * 19.5, ay = 1.7, az = Math.sin(a) * 19.5, n = 34;
      for (let k = 1; k < n; k++) {
        const t = k / n, sag = Math.sin(Math.PI * t) * 1.8;
        const px = ax * t, py = flagTop + (ay - flagTop) * t - sag, pz = az * t;
        const ux = ax / n * 0.36, uz = az / n * 0.36, c = FLAG[k % 5];
        const quad = [[px - ux, py, pz - uz], [px + ux, py, pz + uz], [px + ux, py - 0.7, pz + uz], [px - ux, py - 0.7, pz - uz]];
        [0, 1, 2, 0, 2, 3].forEach(q => { fp.push(...quad[q]); fc.push(c.r, c.g, c.b); });
        if (k % 3 === 0) glowPts.push(px + SX0, py + 0.1, pz + SZ0);
      }
    }
    const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(fp, 3)); fg.setAttribute('color', new T.Float32BufferAttribute(fc, 3)); fg.computeVertexNormals();
    st.add(new T.Mesh(fg, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })));
    for (let k = 0; k < 72; k++) { const a = k / 72 * Math.PI * 2; glowPts.push(SX0 + Math.cos(a) * 12.4, 4.9, SZ0 + Math.sin(a) * 12.4); }
    for (let k = 0; k < 36; k++) { const s = (k / 9 | 0), t = (k % 9) / 9 * 36 - 18, sides = [[t, 18.2], [18.2, -t], [-t, -18.2], [-18.2, t]]; glowPts.push(SX0 + sides[s][0], 1.9, SZ0 + sides[s][1]); }
  }

  /* Pagoda temples */
  const roofGeo = new T.ConeGeometry(Math.SQRT1_2, 1, 4); roofGeo.rotateY(Math.PI / 4);
  const stone = new T.MeshLambertMaterial({ color: 0xCFC6B4 });
  const brick = new T.MeshLambertMaterial({ color: 0x8C3A28, emissive: 0xFF9A4A, emissiveIntensity: 0 });
  const tiles = new T.MeshLambertMaterial({ color: 0x4A2E24 });
  const goldRoof = new T.MeshLambertMaterial({ color: 0xE0AE3A, emissive: 0x7A5410, emissiveIntensity: 0.35 });
  nightMats.push([brick, 0, 0.22], [goldRoof, 0.35, 1.85]);
  function pagoda(x, z, s, tiers, roofMat, withLamps, base) {
    const g = new T.Group(); let yy = 0;
    for (let i = 0; i < 3; i++) { const w = (10 - i * 1.5) * s; put(g, box, stone, 0, yy + 0.45 * s, 0, w, 0.9 * s, w); yy += 0.9 * s; }
    let w = 5.4 * s;
    for (let t = 0; t < tiers; t++) {
      const bh = (t === 0 ? 4.4 : 2.6) * s;
      put(g, box, brick, 0, yy + bh / 2, 0, w, bh, w); yy += bh;
      const rw = w + 3.4 * s, rh = 2.4 * s;
      put(g, roofGeo, roofMat, 0, yy + rh / 2 - 0.35 * s, 0, rw, rh, rw); yy += rh * 0.62; w *= 0.66;
    }
    put(g, new T.SphereGeometry(0.55, 12, 8), gold, 0, yy + 0.5 * s, 0, s, s, s);
    put(g, new T.ConeGeometry(0.35, 2.2, 10), gold, 0, yy + 1.9 * s, 0, s, s, s);
    g.position.set(x, base || 0, z); S.add(g);
    if (withLamps) { const half = 5 * s; for (let k = 0; k < 40; k++) { const sd = (k / 10 | 0), t = (k % 10) / 10 * half * 2 - half, P = [[t, half], [half, -t], [-t, -half], [-half, t]]; glowPts.push(x + P[sd][0], (base || 0) + 1.0 * s + 0.4, z + P[sd][1]); } }
    return g;
  }
  if (V.temple) pagoda(V.temple[0], V.temple[1], 1.75, 2, goldRoof, true);
  shrineSpots.slice(0, small ? Math.min(4, V.shrines) : V.shrines).forEach(([x, z], i) => pagoda(x, z, 0.62 + (i % 3) * 0.08, 2 + (i % 2), i % 3 ? tiles : goldRoof, false));

  /* Variant landmarks */
  const vehicles = [];
  function vehicle(mesh, speedMin, speedMax) {
    const alongX = vehicles.length % 2 === 0;
    const lane = alongX ? xRoads[(rnd() * xRoads.length) | 0] : zRoads[(rnd() * zRoads.length) | 0];
    mesh.userData = { alongX, lane, p: rnd() * 200 - 100, v: (speedMin + rnd() * (speedMax - speedMin)) * (rnd() < .5 ? 1 : -1) };
    if (alongX) mesh.rotation.y = Math.PI / 2;
    S.add(mesh); vehicles.push(mesh); return mesh;
  }
  function stripeTex(base, stripe, text) {
    const c = document.createElement('canvas'); c.width = 64; c.height = 32; const g = c.getContext('2d');
    g.fillStyle = base; g.fillRect(0, 0, 64, 32); g.fillStyle = stripe; g.fillRect(0, 16, 64, 6);
    if (text) { g.fillStyle = '#2A3B55'; g.fillRect(4, 4, 56, 9); }
    return new T.CanvasTexture(c);
  }
  const blinkers = [];

  if (V.lake) {
    /* Island temple in the lake, boats, and paragliders over the hills */
    const isl = put(S, new T.CylinderGeometry(8, 9.5, 1.6, 24), new T.MeshLambertMaterial({ color: 0x5F7A4A }), V.island[0], 0.1, V.island[1]);
    isl.receiveShadow = true;
    pagoda(V.island[0], V.island[1], 0.72, 2, tiles, true, 0.9);
    const BOAT = [0xC0392B, 0x2E6FD6, 0xE0A52E, 0x2E9C55, 0xF2F0EA, 0x8E44AD];
    for (let i = 0; i < (small ? 10 : 22); i++) {
      const g = new T.Group(), c = BOAT[i % BOAT.length];
      put(g, box, new T.MeshLambertMaterial({ color: c }), 0, 0.3, 0, 1.3, 0.55, 4);
      if (i % 3 === 0) put(g, box, new T.MeshLambertMaterial({ color: 0xF2E6C8 }), 0, 0.95, 0, 1.1, 0.12, 1.8);
      const a = rnd() * Math.PI * 2, r = 0.25 + rnd() * 0.65;
      g.position.set(LAKE.x + Math.cos(a) * LAKE.rx * r, 0, LAKE.z + Math.sin(a) * LAKE.rz * r); g.rotation.y = rnd() * 6;
      g.userData = { a, r, sp: (0.004 + rnd() * 0.006) * (rnd() < .5 ? 1 : -1) };
      S.add(g);
      updaters.push((h, secs, dt) => { const u = g.userData; u.a += u.sp * dt; g.position.x = LAKE.x + Math.cos(u.a) * LAKE.rx * u.r; g.position.z = LAKE.z + Math.sin(u.a) * LAKE.rz * u.r; g.position.y = Math.sin(secs * 1.3 + u.a * 9) * 0.08; g.rotation.y = -u.a + (u.sp > 0 ? 0 : Math.PI); });
    }
    const WING = [0xE74C3C, 0xF1C40F, 0x2E86DE, 0x27AE60, 0xE67E22, 0x9B59B6, 0x1ABC9C];
    const wingGeo = new T.CylinderGeometry(4, 4, 1.6, 14, 1, true, Math.PI - Math.PI / 2.6, Math.PI / 1.3); wingGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < (small ? 4 : 7); i++) {
      const g = new T.Group();
      const wm = new T.MeshLambertMaterial({ color: WING[i % WING.length], side: T.DoubleSide });
      const wing = new T.Mesh(wingGeo, wm); wing.scale.set(1, 0.6, 1); g.add(wing);
      put(g, box, new T.MeshLambertMaterial({ color: 0x222831 }), 0, -5.2, 0, 0.6, 0.9, 0.6);
      const cx = -150 + i * 34 + rnd() * 20, cz = -300 - rnd() * 60, R0 = 18 + rnd() * 22, y0 = 70 + rnd() * 70, sp = 0.15 + rnd() * 0.12, ph = rnd() * 6;
      S.add(g);
      updaters.push((h, secs, dt, night) => {
        g.visible = night < 0.5;
        const a = ph + secs * sp; g.position.set(cx + Math.cos(a) * R0, y0 + Math.sin(secs * 0.4 + ph) * 6, cz + Math.sin(a) * R0);
        g.rotation.y = -a; g.rotation.z = 0.25;
      });
    }
  }

  if (V.hospital) {
    const [hx, hz] = V.hospital;
    const hw = winTex(15, 8, 6); const hwm = new T.MeshLambertMaterial({ color: 0xEDF1F2, emissive: 0xCFE8FF, emissiveMap: hw, emissiveIntensity: 0.1 });
    nightMats.push([hwm, 0.08, 0.95]);
    put(S, box, hwm, hx, 10, hz, 34, 20, 18);
    put(S, box, new T.MeshLambertMaterial({ color: 0xDCE3E6 }), hx, 5, hz - 14, 52, 10, 14);
    put(S, box, new T.MeshLambertMaterial({ color: 0x9FB7C4 }), hx, 2.2, hz + 10.5, 12, 4.4, 3);
    /* Green cross on the roof, lit day and night */
    const crossM = new T.MeshLambertMaterial({ color: 0x24A35A, emissive: 0x2BD46B, emissiveIntensity: 0.4 });
    nightMats.push([crossM, 0.4, 1.6]);
    put(S, box, crossM, hx - 10, 25, hz, 2.2, 7, 1.2); put(S, box, crossM, hx - 10, 25, hz, 7, 2.2, 1.2);
    put(S, box, new T.MeshLambertMaterial({ color: 0x6E7780 }), hx - 10, 20.8, hz, 0.5, 1.6, 0.5);
    addSign('CLINIC', hx + 5, 17, hz + 9.08, 14, 2);
    const pad0 = new T.Mesh(new T.CircleGeometry(4.5, 28), new T.MeshLambertMaterial({ color: 0x5B636C })); pad0.rotation.x = -Math.PI / 2; pad0.position.set(hx + 9, 20.05, hz - 2); S.add(pad0);
    const hTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#5B636C'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#F2D04A'; g.lineWidth = 4; g.beginPath(); g.arc(32, 32, 28, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.font = '700 38px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', 32, 34); return new T.CanvasTexture(c); })();
    pad0.material = new T.MeshLambertMaterial({ map: hTex });
    for (let k = 0; k < 24; k++) glowPts.push(hx + 9 + Math.cos(k / 24 * 6.283) * 4.6, 20.3, hz - 2 + Math.sin(k / 24 * 6.283) * 4.6);
    const ambTex = stripeTex('#F4F4F2', '#E2702A', true), ambM = new T.MeshLambertMaterial({ map: ambTex });
    const ambGeo = new T.BoxGeometry(1.5, 1.4, 3.4);
    for (let i = 0; i < (small ? 3 : V.ambulances); i++) {
      const m = new T.Mesh(ambGeo, ambM);
      const bar = new T.Mesh(box, new T.MeshBasicMaterial({ color: 0xff3333 })); bar.scale.set(1.1, 0.25, 0.4); bar.position.y = 0.85; m.add(bar);
      blinkers.push([bar, i * 0.37, 'amb']);
      vehicle(m, 9, 13).position.y = 0.75;
    }
  }

  if (V.campus) {
    const [cx, cz] = V.campus;
    const cw = winTex(7, 10, 3), cwm = new T.MeshLambertMaterial({ color: 0xE9DFC8, emissive: 0xFFD99A, emissiveMap: cw, emissiveIntensity: 0 });
    nightMats.push([cwm, 0, 0.85]);
    put(S, box, cwm, cx, 6, cz, 50, 12, 14);
    const prism = new T.CylinderGeometry(1, 1, 1, 3); prism.rotateZ(Math.PI / 2); prism.rotateX(-Math.PI / 2);
    const roofM = new T.MeshLambertMaterial({ color: 0x9E3B2E });
    put(S, prism, roofM, cx, 14, cz, 52, 4.4, 9.4);
    put(S, box, cwm, cx - 32, 4.5, cz + 10, 14, 9, 22);
    put(S, prism, roofM, cx - 32, 10.4, cz + 10, 16, 3.4, 13);
    /* Clock tower */
    const towerM = new T.MeshLambertMaterial({ color: 0xD9CCB0 });
    put(S, box, towerM, cx, 15, cz + 4, 7, 30, 7);
    put(S, roofGeo, roofM, cx, 32.5, cz + 4, 9.5, 5, 9.5);
    const clockTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#D9CCB0'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#FBF6EA'; g.beginPath(); g.arc(32, 32, 27, 0, 7); g.fill(); g.strokeStyle = '#2B2B2B'; g.lineWidth = 3; g.beginPath(); g.arc(32, 32, 27, 0, 7); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(32, 32); g.lineTo(32, 14); g.moveTo(32, 32); g.lineTo(44, 36); g.stroke(); return new T.CanvasTexture(c); })();
    const clockM = new T.MeshLambertMaterial({ map: clockTex, emissive: 0xFFF2D0, emissiveMap: clockTex, emissiveIntensity: 0 });
    nightMats.push([clockM, 0, 0.9]);
    const face = new T.Mesh(new T.PlaneGeometry(5.4, 5.4), clockM); face.position.set(cx, 25, cz + 7.56); S.add(face);
    addSign('COLLEGE', cx + 14, 9, cz + 7.06, 14, 0);
    for (let k = 0; k < 18; k++) glowPts.push(cx - 24 + k * 2.8, 0.9, cz + 9);
    /* Flag pole */
    put(S, new T.CylinderGeometry(0.15, 0.15, 12, 6), new T.MeshLambertMaterial({ color: 0xBFC5CC }), cx + 4, 6, cz + 16);
    const flag = put(S, box, new T.MeshLambertMaterial({ color: 0xC8102E }), cx + 5.6, 11, cz + 16, 3, 2, 0.08);
    updaters.push((h, secs) => { flag.rotation.y = Math.sin(secs * 2.1) * 0.25; });
  }
  if (V.field) {
    const [fx, fz] = V.field;
    const ft = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d'); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#4F8A3C' : '#5A9645'; g.fillRect(i * 32, 0, 32, 160); } g.strokeStyle = '#F4F4EC'; g.lineWidth = 3; g.strokeRect(8, 8, 240, 144); g.beginPath(); g.moveTo(128, 8); g.lineTo(128, 152); g.stroke(); g.beginPath(); g.arc(128, 80, 22, 0, 7); g.stroke(); g.strokeRect(8, 48, 30, 64); g.strokeRect(218, 48, 30, 64); return new T.CanvasTexture(c); })();
    const fm = new T.Mesh(new T.PlaneGeometry(54, 34), new T.MeshLambertMaterial({ map: ft, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }));
    fm.rotation.x = -Math.PI / 2; fm.position.set(fx, 0.08, fz); fm.receiveShadow = !small; S.add(fm);
    const postM = new T.MeshLambertMaterial({ color: 0xF4F4EC });
    [-1, 1].forEach(s => { put(S, box, postM, fx + s * 25.5, 1.2, fz - 3, 0.3, 2.4, 0.3); put(S, box, postM, fx + s * 25.5, 1.2, fz + 3, 0.3, 2.4, 0.3); put(S, box, postM, fx + s * 25.5, 2.4, fz, 0.3, 0.3, 6.3); });
    for (let k = 0; k < 4; k++) { const px = fx + (k % 2 ? 30 : -30), pz = fz + (k < 2 ? 19 : -19); put(S, new T.CylinderGeometry(0.2, 0.25, 16, 6), new T.MeshLambertMaterial({ color: 0x8A9099 }), px, 8, pz); for (let j = 0; j < 6; j++) glowPts.push(px + (j - 2.5) * 0.6, 16.2, pz); }
    const busTex = stripeTex('#F2C12E', '#2A2A2A', true), busM = new T.MeshLambertMaterial({ map: busTex });
    const busGeo = new T.BoxGeometry(1.7, 1.8, 5);
    for (let i = 0; i < (small ? 3 : V.buses); i++) vehicle(new T.Mesh(busGeo, busM), 5, 8).position.y = 0.95;
  }

  if (V.towers) {
    const [tx, tz] = V.towers;
    const TW = [0xE8E3D8, 0xCFD6DD, 0xE2D2BC, 0xD5DCCF, 0xEDE6D8];
    const spots = [[-16, -14], [0, -18], [16, -12], [-10, 6], [10, 4], [26, 8]];
    spots.forEach(([dx, dz], i) => {
      const h = 34 + ((i * 37) % 5) * 8, wt = winTex([5, 9, 6, 13, 3, 10][i], 4, Math.round(h / 3.2));
      const m = new T.MeshLambertMaterial({ color: TW[i % TW.length], emissive: 0xFFCF85, emissiveMap: wt, emissiveIntensity: 0 });
      groups.push({ mat: m, on: 17.4 + i * 0.3, off: 23 + (i % 3), dawn: 5.3 + i * 0.1 });
      put(S, box, m, tx + dx, h / 2, tz + dz, 11, h, 11);
      put(S, box, new T.MeshLambertMaterial({ color: 0x8C939B }), tx + dx, h + 0.6, tz + dz, 11.6, 1.2, 11.6);
      glowPts.push(tx + dx, h + 1.6, tz + dz);
    });
    /* Tower under construction */
    const cons = new T.MeshLambertMaterial({ color: 0x9EA3A6 });
    const ux = tx + 34, uz = tz - 10;
    for (let f = 0; f < 10; f++) put(S, box, cons, ux, 1 + f * 3.2, uz, 12, 0.5, 12);
    [[-5.5, -5.5], [5.5, -5.5], [-5.5, 5.5], [5.5, 5.5], [0, 5.5], [0, -5.5]].forEach(([a, b]) => put(S, box, cons, ux + a, 15.5, uz + b, 0.7, 31, 0.7));
    addSign('NEW HOMES', ux, 3, uz + 7.5, 10, 3);
    /* Cranes */
    const yel = new T.MeshLambertMaterial({ color: 0xF2B705 });
    for (let c = 0; c < (V.cranes || 0); c++) {
      const mx = ux + (c ? -26 : 10), mz = uz + (c ? 14 : -10), mh = 58 + c * 10;
      put(S, box, yel, mx, mh / 2, mz, 1.4, mh, 1.4);
      const jib = new T.Group(); jib.position.set(mx, mh, mz); S.add(jib);
      put(jib, box, yel, 11, 0.6, 0, 34, 1.2, 1.4); put(jib, box, yel, -6, 0.6, 0, 12, 1.2, 1.4);
      put(jib, box, new T.MeshLambertMaterial({ color: 0x5F656C }), -10, -0.6, 0, 3, 2.6, 2.4);
      put(jib, box, new T.MeshLambertMaterial({ color: 0x2F3B4C }), 1.6, -1.2, 0, 2, 2, 2);
      put(jib, box, yel, 0, 2.4, 0, 1, 4.8, 1);
      const hook = put(jib, box, new T.MeshLambertMaterial({ color: 0x333333 }), 20, -10, 0, 0.15, 20, 0.15);
      const redA = new T.Mesh(box, new T.MeshBasicMaterial({ color: 0xff2a2a })); redA.scale.setScalar(0.8); redA.position.set(0, 5.2, 0); jib.add(redA);
      const redB = redA.clone(); redB.position.set(27.5, 1.6, 0); jib.add(redB);
      blinkers.push([redA, c * 0.5, 'red'], [redB, c * 0.5 + 0.2, 'red']);
      const sp = 0.05 + c * 0.03, ph = c * 2;
      updaters.push((h, secs) => { jib.rotation.y = ph + Math.sin(secs * sp) * 1.1; hook.scale.y = 18 + Math.sin(secs * 0.3 + c) * 6; hook.position.y = -hook.scale.y / 2; });
    }
  }
  if (V.colony) {
    const [ox, oz] = V.colony;
    const prism = new T.CylinderGeometry(1, 1, 1, 3); prism.rotateZ(Math.PI / 2); prism.rotateX(-Math.PI / 2);
    const RC = [0xA63D2F, 0x2F6E58, 0x2F5D8A, 0x8C5A2B].map(c => new T.MeshLambertMaterial({ color: c }));
    for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) {
      const x = ox + i * 9.5 + (j % 2) * 2, z = oz + j * 11;
      const g = groups[(i * 5 + j * 3 + 40) % 18];
      put(S, box, g.mat, x, 2.4, z, 6, 4.8, 7);
      put(S, prism, RC[(i + j + 8) % 4], x, 5.9, z, 7.2, 2.6, 4.9);
      if ((i + j) % 3 === 0) treeSpots.push([x + 4, z + 4]);
    }
    addSign('FOR SALE', ox - 14, 2.2, oz + 27, 5, 1); addSign('TO LET', ox + 18, 2.2, oz + 27, 5, 4);
  }

  if (V.yard) {
    const [yx, yz] = V.yard;
    const CC = [0xB03A2E, 0x2E6FD6, 0x2E8B57, 0xE67E22, 0x7F8C8D, 0x16A085, 0x8E44AD, 0xC0392B];
    const n = []; for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { const st = 1 + ((i * 3 + j * 5) % 3); for (let k = 0; k < st; k++) n.push([yx - 30 + i * 7.4, 1.3 + k * 2.65, yz - 21 + j * 6.6, CC[(i * 7 + j * 3 + k) % CC.length]]); }
    const cg = new T.BoxGeometry(6.6, 2.6, 2.5), cm = new T.MeshLambertMaterial({ color: 0xffffff });
    const im = new T.InstancedMesh(cg, cm, n.length), mx = new T.Matrix4(), col = new T.Color();
    n.forEach(([x, y, z, c], i) => { mx.makeTranslation(x, y, z); im.setMatrixAt(i, mx); col.set(c); im.setColorAt(i, col); });
    im.castShadow = im.receiveShadow = !small; S.add(im);
    /* Gantry crane */
    const gy = new T.MeshLambertMaterial({ color: 0xE5A823 });
    [-36, 36].forEach(dx => put(S, box, gy, yx + dx, 9, yz - 24, 1.2, 18, 1.2)); put(S, box, gy, yx, 18, yz - 24, 74, 1.4, 1.6);
    addSign('CARGO', yx, 19.6, yz - 23, 10, 3);
  }
  if (V.warehouse) {
    const [wx, wz] = V.warehouse;
    const corr = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#8FA3B5'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#7E93A6'; for (let i = 0; i < 64; i += 6) g.fillRect(i, 0, 3, 64); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(8, 1); return t; })();
    put(S, box, new T.MeshLambertMaterial({ map: corr }), wx, 6, wz, 48, 12, 24);
    const arc = new T.CylinderGeometry(12.4, 12.4, 48, 20, 1, false, 0, Math.PI); arc.rotateZ(Math.PI / 2);
    put(S, arc, new T.MeshLambertMaterial({ color: 0x6F8396 }), wx, 12, wz, 1, 0.32, 0.97);
    addSign('EXPORT', wx - 10, 9.4, wz + 12.08, 12, 3); addSign('HANDICRAFT', wx + 12, 9.4, wz + 12.08, 12, 0);
    put(S, box, new T.MeshLambertMaterial({ color: 0x40464E }), wx - 14, 3, wz + 12.1, 7, 6, 0.3); put(S, box, new T.MeshLambertMaterial({ color: 0x40464E }), wx + 2, 3, wz + 12.1, 7, 6, 0.3);
    for (let k = 0; k < 12; k++) glowPts.push(wx - 22 + k * 4, 7.4, wz + 12.4);
  }
  if (V.trucks) {
    const TC = ['#D63B2F', '#2E6FD6', '#E0A52E', '#2E9C55', '#8E44AD', '#E67E22'];
    for (let i = 0; i < (small ? 6 : V.trucks); i++) {
      const g = new T.Group();
      const c = document.createElement('canvas'); c.width = 64; c.height = 32; const x2 = c.getContext('2d');
      x2.fillStyle = TC[i % 6]; x2.fillRect(0, 0, 64, 32); x2.fillStyle = TC[(i + 2) % 6]; x2.fillRect(0, 0, 64, 6); x2.fillStyle = '#F2E6C8'; for (let k = 0; k < 6; k++) { x2.beginPath(); x2.arc(6 + k * 10.5, 20, 3, 0, 7); x2.fill(); }
      put(g, box, new T.MeshLambertMaterial({ map: new T.CanvasTexture(c) }), 0, 1.75, -0.9, 2.2, 2.6, 5);
      put(g, box, new T.MeshLambertMaterial({ color: 0xE9E2D0 }), 0, 1.2, 2.4, 2.1, 1.9, 1.8);
      vehicle(g, 4, 7);
    }
  }
  let plane = null, navLights = null;
  if (V.plane) {
    plane = new T.Group();
    const wm = new T.MeshLambertMaterial({ color: 0xF4F4F2 }), tailM = new T.MeshLambertMaterial({ color: 0x101A2A });
    const fus = new T.Mesh(new T.CylinderGeometry(1, 0.8, 16, 12), wm); fus.rotation.z = Math.PI / 2; plane.add(fus);
    put(plane, new T.SphereGeometry(1, 12, 8), wm, 8, 0, 0, 1.2, 0.95, 0.95);
    put(plane, box, wm, 0.5, -0.3, 0, 3, 0.25, 19);
    put(plane, box, wm, -7, 0.2, 0, 1.6, 0.2, 7);
    put(plane, box, tailM, -7, 2, 0, 2.2, 3.6, 0.25);
    const nl = new T.BufferGeometry(); nl.setAttribute('position', new T.Float32BufferAttribute([0.5, -0.2, 9.6, 0.5, -0.2, -9.6, -8, 3.8, 0], 3));
    navLights = new T.Points(nl, new T.PointsMaterial({ color: 0xffffff, size: small ? 4 : 3.5, sizeAttenuation: false, transparent: true }));
    plane.add(navLights);
    S.add(plane);
    updaters.push((h, secs, dt, night) => {
      const t = (secs % 34) / 34;
      plane.visible = t < 0.82;
      const u = t / 0.82;
      plane.position.set(260 - u * 900, 30 + u * 260, -140 - u * 420);
      plane.rotation.set(0, Math.PI - Math.atan2(420, 900), 0.12 + u * 0.05);
      navLights.material.opacity = night > 0.2 ? (Math.sin(secs * 9) > 0.2 ? 1 : 0.35) : 0;
    });
  }

  /* Ordinary cars */
  const carMat = new T.MeshLambertMaterial({ color: 0x2B3A55, emissive: 0xFFE3A3, emissiveIntensity: 0 });
  const carGeo = new T.BoxGeometry(1.3, 0.9, 2.4);
  for (let i = 0; i < (small ? 16 : 36); i++) vehicle(new T.Mesh(carGeo, carMat), 5, 10).position.y = 0.6;
  nightMats.push([carMat, 0, 0.9]);

  const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(glowPts, 3));
  S.add(new T.Points(gg, glow));
  const gg2 = new T.BufferGeometry(); gg2.setAttribute('position', new T.Float32BufferAttribute(glowPts.map((v, i) => i % 3 === 1 ? v + 0.6 : v), 3));
  S.add(new T.Points(gg2, glow2));

  /* Clouds */
  function cloudTex(sd) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
    let r = sd; const rr = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 70; i++) {
      const u = rr(), x = 28 + u * 200, hump = Math.sin(Math.PI * u), y = 84 - rr() * 44 * hump, rad = 10 + rr() * 28 * hump;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
    }
    g.globalCompositeOperation = 'source-atop';
    const sh = g.createLinearGradient(0, 40, 0, 110); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(120,132,160,.6)');
    g.fillStyle = sh; g.fillRect(0, 0, 256, 128);
    return new T.CanvasTexture(c);
  }
  const cloudMats = [11, 23, 37].map(s => new T.SpriteMaterial({ map: cloudTex(s), transparent: true, depthWrite: false, fog: true }));
  const clouds = [];
  for (let i = 0; i < (small ? 10 : 18); i++) {
    const sp = new T.Sprite(cloudMats[i % 3]), w = 170 + rnd() * 230;
    sp.scale.set(w, w * (0.42 + rnd() * 0.12), 1);
    sp.position.set(rnd() * 2000 - 1000, 150 + rnd() * 180, -250 - rnd() * 900);
    sp.userData.v = 3 + rnd() * 4; S.add(sp); clouds.push(sp);
  }

  /* Sky objects stay with the camera */
  const skyG = new T.Group(); S.add(skyG);
  const sun = new T.Mesh(new T.SphereGeometry(26, 20, 12), new T.MeshBasicMaterial({ color: 0xFFEFC2, fog: false })); skyG.add(sun);
  const moonTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#F2EFE6'; g.fillRect(0, 0, 128, 128);
    [[40, 44, 20], [78, 58, 26], [54, 88, 16], [92, 92, 10], [30, 78, 9]].forEach(([x, yy, r]) => { const gr = g.createRadialGradient(x, yy, 0, x, yy, r); gr.addColorStop(0, 'rgba(150,150,165,.55)'); gr.addColorStop(1, 'rgba(150,150,165,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, yy, r, 0, 7); g.fill(); });
    return new T.CanvasTexture(c);
  })();
  const moon = new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.MeshBasicMaterial({ map: moonTex, fog: false })); skyG.add(moon);
  const starU = { time: { value: 0 }, op: { value: 0 }, pr: { value: R.getPixelRatio() } };
  const starMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, uniforms: starU,
    vertexShader: 'attribute float aSize; attribute float aPhase; attribute vec3 aTint; uniform float time; uniform float pr; varying float vA; varying vec3 vC;' +
      'void main(){ vC = aTint; vA = 0.6 + 0.4 * sin(time * (0.8 + aPhase * 2.2) + aPhase * 40.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * pr; }',
    fragmentShader: 'uniform float op; varying float vA; varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.05, d); gl_FragColor = vec4(vC, a * vA * op); }'
  });
  {
    const N = small ? 1100 : 2600, P = [], Z = [], F = [], C = [], bn = new T.Vector3(1, 0.37, 0.34).normalize(), v = new T.Vector3();
    const tints = [[1, 1, 1], [0.82, 0.88, 1], [1, 0.93, 0.8], [0.9, 0.94, 1]];
    for (let i = 0; i < N; i++) {
      v.set(rnd() * 2 - 1, rnd() * 1.05 - 0.05, rnd() * 2 - 1).normalize();
      if (i % 3 === 0) { v.addScaledVector(bn, -v.dot(bn) * (0.75 + rnd() * 0.2)).normalize(); if (v.y < 0.02) v.y = 0.02 + rnd() * 0.3; v.normalize(); }
      if (v.y < -0.02) v.y = -v.y;
      P.push(v.x * 1700, v.y * 1700, v.z * 1700);
      const b = rnd(); Z.push(b > 0.985 ? 5 : b > 0.93 ? 3.6 : 1.8 + rnd() * 1.5); F.push(rnd()); C.push(...tints[(rnd() * 4) | 0]);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aSize', new T.Float32BufferAttribute(Z, 1));
    g.setAttribute('aPhase', new T.Float32BufferAttribute(F, 1)); g.setAttribute('aTint', new T.Float32BufferAttribute(C, 3));
    const st = new T.Points(g, starMat); st.renderOrder = -5; st.frustumCulled = false; skyG.add(st);
  }
  const shoot = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(), new T.Vector3(-70, -24, 0)]), new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, fog: false }));
  skyG.add(shoot); let shootT = -1, nextShoot = 6;

  const C = new T.Color(), WHITE = new T.Color(0xffffff), LOW = new T.Color(0xFF9A55), HIGH = new T.Color(0xFFF4E0), NIGHTC = new T.Color(0x3A4566), LAKEN = new T.Color(0x0E1A30);
  const sd = new T.Vector3(), md = new T.Vector3(), camP = new T.Vector3(), camL = new T.Vector3();
  let camReady = false;
  function size(w, h) { w = w || canvas.clientWidth || innerWidth; h = h || canvas.clientHeight || innerHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  size();

  function draw(h, secs, dt, want, snap) {
    const night = nightOf(h);
    const ps = (h - 6) / 24 * Math.PI * 2, es = Math.sin(ps) * 0.78, cs = Math.cos(es);
    sd.set(Math.cos(ps) * cs, Math.sin(es), (Math.sin(ps) * 0.85 - 0.3) * cs).normalize();
    const pm = (h - 18) / 24 * Math.PI * 2, em = Math.sin(pm) * 0.4, cm = Math.cos(em);
    md.set(Math.cos(pm) * cm * 0.8, Math.sin(em), (-Math.sin(pm) * 0.8 - 0.25) * cm).normalize();
    skyU.top.value.set(keyHex(TOP, h)); skyU.hor.value.set(keyHex(HOR, h));
    S.fog.color.copy(skyU.hor.value);
    sun.position.copy(sd).multiplyScalar(1500); moon.position.copy(md).multiplyScalar(1500);
    sun.visible = sd.y > -0.04; moon.visible = md.y > -0.04;
    skyU.sunDir.value.copy(sd); skyU.moonDir.value.copy(md);
    const el = sd.y;
    skyU.day.value = Math.max(0, Math.min(1, el * 3 + 0.4)); skyU.night.value = night;
    sunL.position.copy(sd).multiplyScalar(500).add(sunL.target.position);
    sunL.intensity = Math.max(0, Math.min(1, el * 4)) * 0.95;
    sunL.color.copy(LOW).lerp(HIGH, Math.min(1, Math.max(0, el * 2.4)));
    moonL.intensity = night * 0.32;
    hemi.intensity = 0.24 + (1 - night) * 0.4;
    hemi.color.copy(skyU.hor.value).lerp(WHITE, 0.45);
    groups.forEach(g => { g.mat.emissiveIntensity = Math.max(lit(h, g.on, g.off), lit(h, g.dawn, 7)) * (0.35 + night * 0.75); });
    nightMats.forEach(([m, d0, n0]) => { m.emissiveIntensity = d0 + (n0 - d0) * night; });
    lamps.material.opacity = Math.min(1, night * 1.2);
    glow.opacity = Math.min(1, night * 1.2) * (reduce ? 1 : 0.85 + 0.15 * Math.sin(secs * 3.1));
    glow2.opacity = Math.min(1, night * 1.2) * (reduce ? 0.6 : 0.45 + 0.35 * Math.sin(secs * 1.7 + 1));
    if (lakeMat) { lakeMat.color.copy(skyU.top.value).lerp(skyU.hor.value, 0.3).multiplyScalar(0.62); lakeMat.color.lerp(LAKEN, night * 0.5); }
    blinkers.forEach(([m, ph, kind]) => { if (kind === 'amb') m.material.color.setHex(reduce || Math.sin((secs + ph) * 8) > 0 ? 0xff3030 : 0x3060ff); else m.visible = reduce || Math.sin((secs + ph) * 2.4) > -0.2; });
    C.copy(skyU.hor.value).lerp(WHITE, 0.6 - night * 0.3);
    const warm = (1 - Math.min(1, Math.abs(el) * 5)) * (1 - night * 0.7);
    C.lerp(LOW, warm * 0.35); C.lerp(NIGHTC, night * 0.75);
    cloudMats.forEach(m => { m.color.copy(C); m.opacity = 0.95 - night * 0.45; });
    starU.op.value = night; starU.time.value = reduce ? 0 : secs;
    if (!reduce) {
      vehicles.forEach(c => { const u = c.userData; u.p += u.v * dt; if (u.p > 110) u.p = -110; if (u.p < -110) u.p = 110; const y = c.position.y; if (u.alongX) c.position.set(u.p * 1.2, y, u.lane + (u.v > 0 ? -0.8 : 0.8)); else c.position.set(u.lane + (u.v > 0 ? 0.8 : -0.8), y, u.p * 0.65 - 35); });
      updaters.forEach(f => f(h, secs, dt, night));
      clouds.forEach(c => { c.position.x += c.userData.v * dt; if (c.position.x > 1050) c.position.x = -1050; });
      if (night > 0.9) {
        nextShoot -= dt;
        if (nextShoot < 0 && shootT < 0) { shootT = 0; shoot.position.set(rnd() * 900 - 450, 520 + rnd() * 300, -1350); }
      }
      if (shootT >= 0) { shootT += dt; shoot.position.x -= 600 * dt; shoot.position.y -= 190 * dt; shoot.material.opacity = Math.max(0, 1 - shootT / 0.9); if (shootT > 0.9) { shootT = -1; nextShoot = 8 + rnd() * 10; } }
    } else if (!camReady) { vehicles.forEach(c => { const u = c.userData, y = c.position.y; if (u.alongX) c.position.set(u.p * 1.2, y, u.lane); else c.position.set(u.lane, y, u.p * 0.65 - 35); }); updaters.forEach(f => f(h, 0, 0, night)); }
    const k = !camReady || snap ? 1 : 1 - Math.exp(-dt * 2.6);
    camP.x += (want.p[0] - camP.x) * k; camP.y += (want.p[1] - camP.y) * k; camP.z += (want.p[2] - camP.z) * k;
    camL.x += (want.l[0] - camL.x) * k; camL.y += (want.l[1] - camL.y) * k; camL.z += (want.l[2] - camL.z) * k;
    camReady = true;
    const sway = reduce ? 0 : Math.sin(secs * 0.05);
    cam.position.set(camP.x + sway * (narrow ? 4 : 8), camP.y, camP.z); cam.lookAt(camL.x + sway * 3, camL.y, camL.z);
    skyDome.position.copy(cam.position); skyG.position.copy(cam.position);
    R.render(S, cam);
  }
  return { draw, size, renderer: R };
}

/* Camera for each page's hero: desktop puts the subject right of the text card, phones centre it above the card */
const HERO_SHOTS = {
  town:      { p: [-30, 50, 150], l: [-62, 26, -300], np: [-6, 30, 120], nl: [9, -57, -167] },
  mix:       { p: [-20, 58, 150], l: [-70, 22, -260], np: [-6, 34, 124], nl: [9, -61, -160] },
  hotels:    { p: [-60, 46, 70],  l: [-90, 34, -300], np: [-20, 34, 70], nl: [4, 7.9, -227.9] },
  clinics:   { p: [-6, 40, 92],   l: [54.3, -36.6, -191.7], np: [34, 26, 80], nl: [50.1, -53.7, -208.8] },
  education: { p: [-82, 36, 74],  l: [-7.8, -22.3, -210.8], np: [-30, 26, 70], nl: [-47.4, -38.4, -222.5] },
  property:  { p: [8, 48, 96],    l: [52.2, -5.1, -195.9], np: [46, 26, 84], nl: [60.5, -10.6, -213.4] },
  export:    { p: [-4, 42, 74],   l: [65.7, -41.7, -205.5], np: [36, 26, 62], nl: [67.8, -67.7, -221.2] },
  found:     { p: [70, 72, 160],  l: [-130.3, -17.7, -44.5] },
  about:     { p: [-44, 28, 76],  l: [23.7, -17.9, -212.6] },
  contact:   { p: [-96, 26, 30],  l: [-11.8, -29.2, -252.6] },
  pricing:   { p: [-60, 80, 190], l: [-104.6, 8.4, -97.9] },
  trust:     { p: [40, 40, 120],  l: [-40, 26, -260] },
  how:       { p: [-20, 58, 150], l: [-70, 22, -260] },
  lost:      { p: [0, 34, 130],   l: [-70, 70, -300] },
  legal:     { p: [-30, 50, 150], l: [-62, 26, -300] }
};

/* A 3D hero: live time from the visitor's clock, gentle drift, pauses when off screen */
function hero(canvas, variant, opts) {
  opts = opts || {};
  if (!window.THREE) return null;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const narrow = matchMedia('(max-width: 760px)').matches;
  const small = narrow || (navigator.hardwareConcurrency || 8) <= 4;
  const snap = /[?&]snap\b/.test(location.search);
  let scene;
  try { scene = create(canvas, { variant, narrow, small, reduce }); } catch (e) { if (window.console) console.warn('Prex scene:', e); return null; }
  const vb = HERO_SHOTS[variant] || HERO_SHOTS.town, base = HERO_SHOTS[opts.shot] || vb;
  const shot = { p: (narrow ? (base.np || vb.np) : base.p).slice(), l: (narrow ? (base.nl || vb.nl) : base.l).slice() };
  const host = canvas.parentElement;
  let visible = true, last = performance.now(), acc = 0, running = false;
  const io = new IntersectionObserver(es => { es.forEach(e => { visible = e.isIntersecting; if (visible && !running) { last = performance.now(); running = true; requestAnimationFrame(frame); } }); });
  io.observe(host);
  function resize() { scene.size(canvas.clientWidth || host.clientWidth, canvas.clientHeight || host.clientHeight); }
  addEventListener('resize', resize); resize();
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
  const want = { p: shot.p.slice(), l: shot.l.slice() };
  function frame(now) {
    if (!visible || document.hidden) { running = false; if (document.hidden) setTimeout(() => { if (!running && visible) { running = true; last = performance.now(); requestAnimationFrame(frame); } }, 1000); return; }
    let dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (small) { acc += dt; if (acc < 1 / 30) { requestAnimationFrame(frame); return; } dt = acc; acc = 0; }
    const r = host.getBoundingClientRect(), off = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height)));
    want.p[1] = shot.p[1] + off * 18; want.l[1] = shot.l[1] - off * 10;
    scene.draw(realHour(), now / 1000, dt, want, snap);
    if (opts.still || reduce) { running = false; return; }
    requestAnimationFrame(frame);
  }
  running = true; requestAnimationFrame(frame);
  return scene;
}

window.PrexScene = { create, hero, nightOf, keyHex, TOP, HOR, realHour, HERO_SHOTS };
document.querySelectorAll('canvas[data-scene]').forEach(c => hero(c, c.dataset.scene, { still: c.hasAttribute('data-still'), shot: c.dataset.shot }));
})();
