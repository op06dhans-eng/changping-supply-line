// 「己・黃土實景（新）」畫風用的東西：地面細部起伏、樹的位置、合併成一個模型的步卒／騎兵／樹、流動的河水。
// 地面的光影、山影、樹影已經在家用電腦的顯示卡上算好（terrain_game2048.jpg），手機只要貼上去。
// 這張圖裡沒有畫道路和糧道：糧道要看各方「知道哪些」才畫，所以仍由 scene.html 依局面畫在上面。
// 用到 scene.html 的 H、ND、ROADS、TRAILS、riverX、sm、WX、WZ（呼叫時才讀，所以這個檔要放在 scene.html 主程式前面也沒關係）。
window.BK = (() => {
  // ---------- 細部地形：和烘焙時用的算法一模一樣，樹影、山影才會對得上 ----------
  const ih = (x, y) => { let n = (x * 374761393 + y * 668265263) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  function vn(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = ih(xi, yi), b = ih(xi + 1, yi), c = ih(xi, yi + 1), d = ih(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
  function ridged(x, y) { let s = 0, a = 0.5, f = 1; for (let o = 0; o < 5; o++) { const n = 1 - Math.abs(vn(x * f, y * f) * 2 - 1); s += a * n * n; a *= 0.5; f *= 2.03; } return s; }
  function fbm(x, y) { let s = 0, a = 0.5, f = 1; for (let o = 0; o < 4; o++) { s += a * vn(x * f + 17, y * f - 9); a *= 0.5; f *= 2.1; } return s; }
  let SEGS = null;
  function segDist(x, z) { SEGS ||= [...ROADS, ...TRAILS].map(([a, b]) => [...ND[a], ...ND[b]]); let m = 99;
    for (const [x1, z1, x2, z2] of SEGS) { const dx = x2 - x1, dz = z2 - z1, t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz))); m = Math.min(m, Math.hypot(x - x1 - dx * t, z - z1 - dz * t)); } return m; }
  function H2(x, z) {
    const h = H(x, z); let keep = sm(0.9, 1.9, Math.abs(x - riverX(z)));
    for (const k in ND) { const d = Math.hypot(x - ND[k][0], z - ND[k][1]); if (d < 3) keep *= sm(1.6, 3, d); }
    if (keep <= 0) return h;
    keep *= sm(0.35, 1.1, segDist(x, z));
    const hill = sm(0.5, 2.6, h);
    return h + (hill * (ridged(x * 0.42, z * 0.42) - 0.42) * 0.95 + (fbm(x * 0.6, z * 0.6) - 0.47) * 0.22 + (vn(x * 3.1, z * 3.1) - 0.5) * 0.05) * keep;
  }
  // 樹的位置（固定亂數，和烘焙時一樣）
  let TREES = null;
  function treeList(max = 560) {
    if (TREES) return TREES;
    let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, out = [];
    for (let k = 0; k < 9000 && out.length < max; k++) {
      const x = (r() - 0.5) * (WX - 1.5), z = (r() - 0.5) * (WZ - 1.5), h = H2(x, z), a = r(), sc = 0.6 + r() * 0.55, kind = r();
      if (h < 0.75 || h > 5.4) continue;
      let near = 9; for (const q in ND) near = Math.min(near, Math.hypot(x - ND[q][0], z - ND[q][1])); if (near < 3.3) continue;
      if (segDist(x, z) < 1.1) continue;
      if (fbm(x * 0.18, z * 0.18) < 0.38 && a < 0.55) continue;
      out.push([x, h, z, sc, kind < 0.55 ? 0 : kind < 0.85 ? 1 : 2]);
    }
    return (TREES = out);
  }
  // 地形網格的高度只算一次，換畫風時不用重算
  let HG = null;
  function heights(p) { if (!HG || HG.length !== p.count) { HG = new Float32Array(p.count); for (let i = 0; i < p.count; i++) HG[i] = H2(p.getX(i), p.getZ(i)); } for (let i = 0; i < p.count; i++) p.setY(i, HG[i]); }

  // ---------- 合併小零件成一個模型（一種兵一個網格） ----------
  const MX = new THREE.Matrix4(), QQ = new THREE.Quaternion(), EE = new THREE.Euler(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3();
  function Builder() { const pos = [], nor = [], col = [], c = new THREE.Color();
    return { add(geo, hex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { const g = geo.index ? geo.toNonIndexed() : geo.clone(); MX.compose(V1.set(x, y, z), QQ.setFromEuler(EE.set(rx, ry, rz)), V2.set(sx, sy, sz)); g.applyMatrix4(MX);
        const P = g.attributes.position, N = g.attributes.normal; c.setHex(hex); for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); col.push(c.r, c.g, c.b); } return this; },
      geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g; } }; }
  const Cy = (rt, rb, h, s = 8) => new THREE.CylinderGeometry(rt, rb, h, s), Sp = (r, a = 10, b = 7) => new THREE.SphereGeometry(r, a, b), Bx = (a, b, c) => new THREE.BoxGeometry(a, b, c), Co = (r, h, s = 8) => new THREE.ConeGeometry(r, h, s);
  const LACQ = 0x2b2420, STUD = 0xa07a3c, SKIN = 0xc9976a, WOOD = 0x6b4a2a, BRONZE = 0xb08a4a, CLOTH = 0x3b3128;
  const TEAM = { red: 0xa8281f, blue: 0x23479a };
  const cache = {};
  // 步卒（造型面向 +x）：札甲、背盾、雙手握戈、紅纓
  function inf(side) { return cache['i' + side] ||= (() => { const B = Builder(); return INFRIG.build({ add: (g, h, p, v, ...r) => B.add(g, h, ...r), geo: () => B.geo() }, TEAM[side], { Cy, Sp, Bx, Co, LACQ, STUD, SKIN, WOOD, BRONZE, CLOTH }); })(); }
  // 騎兵（造型面向 +x）
  function cav(side, horse) { return cache['c' + side + horse] ||= (() => { const B = Builder(), team = TEAM[side];
    B.add(Sp(0.36, 12, 8), horse, 0, 1.0, 0, 0, 0, 0, 1.55, 0.88, 0.78);
    B.add(Cy(0.12, 0.2, 0.66, 8), horse, 0.6, 1.36, 0, 0, 0, -0.65); B.add(Cy(0.07, 0.13, 0.42, 8), horse, 0.86, 1.6, 0, 0, 0, -1.9); B.add(Bx(0.5, 0.12, 0.04), 0x1d1915, 0.55, 1.55, 0, 0, 0, 0.95);
    for (const [x, z, a] of [[0.36, 0.14, 0.5], [0.34, -0.14, -0.15], [-0.38, 0.14, 0.15], [-0.4, -0.14, -0.3]]) { B.add(Cy(0.07, 0.045, 0.8, 6), horse, x + Math.sin(a) * 0.2, 0.45, z, 0, 0, a); B.add(Cy(0.05, 0.055, 0.07, 6), 0x1d1915, x + Math.sin(a) * 0.4, 0.06, z); }
    B.add(Cy(0.05, 0.02, 0.6, 6), 0x1d1915, -0.66, 0.92, 0, 0, 0, -0.5);
    B.add(Bx(0.62, 0.05, 0.62), team, 0, 1.3, 0); B.add(Bx(0.5, 0.26, 0.03), team, 0, 1.16, 0.3); B.add(Bx(0.5, 0.26, 0.03), team, 0, 1.16, -0.3);
    for (const z of [-0.2, 0.2]) B.add(Cy(0.07, 0.06, 0.5), CLOTH, 0.06, 1.14, z, 0, 0, 0.3);
    B.add(Cy(0.2, 0.25, 0.18, 10), team, 0, 1.44, 0); B.add(Cy(0.2, 0.18, 0.4, 10), LACQ, 0, 1.72, 0); for (const y of [1.6, 1.7, 1.8]) B.add(Cy(0.205, 0.205, 0.014, 10), STUD, 0, y, 0);
    for (const z of [-0.24, 0.24]) B.add(Sp(0.11), LACQ, 0, 1.88, z, 0, 0, 0, 1.2, 0.7, 1.1);
    B.add(Cy(0.016, 0.016, 2.6, 5), WOOD, 0.36, 1.85, 0.28, 0, 0, -1.1); B.add(Co(0.04, 0.24, 6), BRONZE, 1.58, 2.42, 0.28, 0, 0, -1.1);
    B.add(Sp(0.11, 12, 8), SKIN, 0, 2.03, 0); B.add(new THREE.SphereGeometry(0.125, 12, 7, 0, 6.3, 0, 1.7), LACQ, 0, 2.06, 0); B.add(Co(0.05, 0.16, 6), team, 0, 2.24, 0, Math.PI);
    return B.geo(); })(); }
  const HORSES = [0x6b4a2f, 0x8a5a36, 0x3f2e22];

  // ---------- 會動的人和馬：每個零件記下「屬於哪個關節」，動作在顯示卡上算（和交戰演示同一套） ----------
  // act：步卒 0 待命、1 行軍、2 衝鋒、3 揮戈、5 倒下、6 潰逃；騎兵 0 待命、1 慢步、2 奔馳、3 奔馳＋刺矛
  const O3 = [0, 0, 0], BT = { value: 0 };
  function Rig() { const pos = [], nor = [], col = [], prt = [], pv = [], c = new THREE.Color();
    return { add(geo, hex, part, piv, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { const src = geo.index ? geo.toNonIndexed() : geo, g = src.clone(); MX.compose(V1.set(x, y, z), QQ.setFromEuler(EE.set(rx, ry, rz)), V2.set(sx, sy, sz)); g.applyMatrix4(MX);
        const y0 = src.attributes.position, P = g.attributes.position, N = g.attributes.normal; c.setHex(hex); for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); col.push(c.r, c.g, c.b); prt.push(typeof part === 'function' ? part(y0.getY(i)) : part); pv.push(...piv); } },
      geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('part', new THREE.Float32BufferAttribute(prt, 1)); g.setAttribute('piv', new THREE.Float32BufferAttribute(pv, 3)); return g; } }; }
  function infR(side) { return cache['ri' + side] ||= INFRIG.build(Rig(), TEAM[side], { Cy, Sp, Bx, Co, LACQ, STUD, SKIN, WOOD, BRONZE, CLOTH }); }
  function cavR(side, horse) { return cache['rc' + side + horse] ||= (() => { const R = Rig(), DK = 0x1d1915, team = TEAM[side];
    R.add(Sp(0.36, 12, 8), horse, 0, O3, 0, 1.0, 0, 0, 0, 0, 1.55, 0.88, 0.78);
    R.add(Bx(0.62, 0.05, 0.62), team, 0, O3, 0, 1.3, 0); R.add(Bx(0.5, 0.26, 0.03), team, 0, O3, 0, 1.16, 0.3); R.add(Bx(0.5, 0.26, 0.03), team, 0, O3, 0, 1.16, -0.3);
    for (const z of [-0.2, 0.2]) R.add(Cy(0.07, 0.06, 0.5), CLOTH, 0, O3, 0.06, 1.14, z, 0, 0, 0.3);
    R.add(Cy(0.2, 0.25, 0.18, 10), team, 0, O3, 0, 1.44, 0); R.add(Cy(0.2, 0.18, 0.4, 10), LACQ, 0, O3, 0, 1.72, 0); for (const y of [1.6, 1.7, 1.8]) R.add(Cy(0.205, 0.205, 0.014, 10), STUD, 0, O3, 0, y, 0);
    for (const z of [-0.24, 0.24]) R.add(Sp(0.11), LACQ, 0, O3, 0, 1.88, z, 0, 0, 0, 1.2, 0.7, 1.1);
    R.add(Sp(0.11, 12, 8), SKIN, 0, O3, 0, 2.03, 0); R.add(new THREE.SphereGeometry(0.125, 12, 7, 0, 6.3, 0, 1.7), LACQ, 0, O3, 0, 2.06, 0); R.add(Co(0.05, 0.16, 6), team, 0, O3, 0, 2.24, 0, Math.PI);
    [[1, 0.36, 0.14], [2, 0.36, -0.14], [3, -0.4, 0.14], [4, -0.4, -0.14]].forEach(([p, x, z]) => { const pv = [x, 0.92, z]; R.add(Cy(p > 2 ? 0.1 : 0.08, 0.05, 0.84, 7), horse, p, pv, x, 0.5, z); R.add(Cy(0.05, 0.06, 0.08, 7), DK, p, pv, x, 0.05, z); });
    { const pv = [0.45, 1.2, 0]; R.add(Cy(0.12, 0.2, 0.66, 8), horse, 5, pv, 0.6, 1.36, 0, 0, 0, -0.65); R.add(Cy(0.07, 0.13, 0.42, 8), horse, 5, pv, 0.86, 1.6, 0, 0, 0, -1.9); R.add(Bx(0.5, 0.12, 0.04), DK, 5, pv, 0.55, 1.55, 0, 0, 0, 0.95); }
    { const pv = [-0.55, 1.12, 0]; R.add(Cy(0.05, 0.02, 0.6, 6), DK, 6, pv, -0.66, 0.88, 0, 0, 0, -0.35); }
    { const pv = [0, 1.86, 0.24]; R.add(Cy(0.05, 0.045, 0.34), team, 7, pv, 0.08, 1.72, 0.26, 0, 0, 0.5); R.add(Cy(0.016, 0.016, 2.7, 5), WOOD, 7, pv, 0.16, 1.95, 0.28); R.add(Co(0.04, 0.26, 6), BRONZE, 7, pv, 0.16, 3.4, 0.28); }
    return R.geo(); })(); }
  const POSE = `attribute float part; attribute vec3 piv; uniform float uBT, uKind, uAct, uT0, uPh;
mat3 rz(float a){ float c = cos(a), s = sin(a); return mat3(c, s, 0., -s, c, 0., 0., 0., 1.); }
${INFRIG.GLSL}
vec3 pose(float p, float t, float act, float t0){
  float A = 0., P = 0., Y = 0.;
  if (uKind < .5) { infPose(act, t, clamp((uBT - t0) / .7, 0., 1.)); P = infP; Y = infY; if (p == 1.) A = infL1; if (p == 2.) A = infL2; }
  else {
    if (act < .5) { if (p == 5.) A = .1 * sin(t * 1.1) - .05; if (p == 6.) A = .3 * sin(t * 2.6); float paw = pow(max(0., sin(t * 1.3)), 6.); if (p == 1.) A = .9 * paw; }
    else if (act < 1.5) { float f = t * 4.6; if (p == 1.) A = .32 * sin(f); if (p == 4.) A = .32 * sin(f - 1.57); if (p == 2.) A = .32 * sin(f - 3.14); if (p == 3.) A = .32 * sin(f - 4.71); if (p == 5.) A = .08 * sin(2. * f); Y = .025 * abs(sin(f)); }
    else { float f = t * 9.; if (p == 1.) A = .8 * sin(f); if (p == 2.) A = .8 * sin(f - .35); if (p == 3.) A = .7 * sin(f + 2.6); if (p == 4.) A = .7 * sin(f + 2.25);
      P = .1 * sin(f + .9); Y = .11 * max(0., sin(f + .4)); if (p == 5.) A = -.25 + .18 * sin(f + 1.2); if (p == 6.) A = .6 + .2 * sin(f); if (p == 7.) A = -1.28 + .05 * sin(f); }
    if (act > 2.5 && p == 7.) A = -1.0 + .5 * sin(t * 5.);
    if (act > 4.5) { float k = clamp((uBT - t0) / .9, 0., 1.); P = -1.45 * k * k; Y = -.2 * k; }
  }
  return vec3(A, P, Y); }
`;
  function poseMat(kind) { const m = new THREE.MeshLambertMaterial({ vertexColors: true, color: 0xfefefe }), U = { uKind: { value: kind }, uAct: { value: 0 }, uT0: { value: 0 }, uPh: { value: Math.random() * 7 } };
    m.onBeforeCompile = s => { Object.assign(s.uniforms, U, { uBT: BT });
      s.vertexShader = POSE + s.vertexShader
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
          float tt = uBT + uPh; vec3 ps = pose(part, tt, uAct, uT0); mat3 RA = rz(ps.x), RP = rz(ps.y); ${INFRIG.NORMAL} objectNormal = RP * mix(RA * objectNormal, RW * objectNormal, wt);`)
        .replace('#include <begin_vertex>', `vec3 transformed = RA * (position - piv) + piv; ${INFRIG.VERTEX} vec3 bc = vec3(0., uKind < .5 ? .05 : 1., 0.); transformed = RP * (transformed - bc) + bc; transformed.y += ps.z;`); };
    m.customProgramCacheKey = () => 'bkpose' + kind; m.userData.U = U; return m; }
  let hk = 0;
  // 一個士兵或一匹馬（造型面向 +x）
  function unit(kind, side) { const m = new THREE.Mesh(kind === 'inf' ? infR(side) : cavR(side, HORSES[hk++ % 3]), poseMat(kind === 'inf' ? 0 : 1)); m.frustumCulled = false; m.userData.bk = { kind, side }; return m; }
  // 換動作：act 見上；t0 是開始倒下的時間
  function act(m, a) { const U = m.material.userData.U || (m.userData.m0 && m.userData.m0.userData.U); if (!U) return; if (a === 5 && U.uAct.value !== 5) U.uT0.value = BT.value; U.uAct.value = a; }

  // ---------- 樹：秋天的闊葉、松、楊，一種樹一次畫完；位置和地上的樹影對齊 ----------
  function treeGeo(kind) { return cache['t' + kind] ||= (() => { const B = Builder();
    if (kind === 0) { B.add(Cy(0.05, 0.08, 0.6, 6), 0x4a3524, 0, 0.3, 0); for (const [x, y, z, r] of [[0, 0.85, 0, 0.42], [0.2, 0.7, 0.12, 0.3], [-0.18, 0.72, -0.1, 0.32], [0.05, 1.08, -0.05, 0.28]]) B.add(new THREE.IcosahedronGeometry(r, 1), 0xffffff, x, y, z); }
    else if (kind === 1) { B.add(Cy(0.05, 0.07, 0.5, 6), 0x4a3524, 0, 0.25, 0); for (const [y, r, h] of [[0.6, 0.48, 0.7], [0.92, 0.38, 0.6], [1.2, 0.26, 0.5]]) B.add(Co(r, h, 8), 0xffffff, 0, y, 0); }
    else { B.add(Cy(0.04, 0.06, 0.5, 6), 0x5a4530, 0, 0.25, 0); B.add(Sp(0.24, 8, 8), 0xffffff, 0, 1.05, 0, 0, 0, 0, 1, 2.6, 1); }
    return B.geo(); })(); }
  const PAL = [[0xc98a2e, 0xb5642a, 0xd6a53c, 0x9a7a2e], [0x3f5a3a, 0x4d6640, 0x36503a], [0xd8b23a, 0xc9a22e, 0xe0c25a]];
  function trees(scene) { const byK = [[], [], []]; treeList().forEach(t => byK[t[4]].push(t)); const D = new THREE.Object3D(), C = new THREE.Color();
    byK.forEach((L, k) => { const m = new THREE.InstancedMesh(treeGeo(k), new THREE.MeshLambertMaterial({ vertexColors: true, color: 0xfefefe }), L.length);
      L.forEach((t, i) => { D.position.set(t[0], t[1] - 0.05, t[2]); D.rotation.set(0, t[0] * 7.1, 0); D.scale.setScalar(t[3]); D.updateMatrix(); m.setMatrixAt(i, D.matrix); m.setColorAt(i, C.setHex(PAL[k][i % PAL[k].length])); });
      m.userData.bkTrees = { L, k }; scene.add(m); }); }
  // 戰場迷霧：霧裡的樹變暗（一棵一棵看，和原本的畫風一樣）
  function dimTrees(m, visAt) { const { L, k } = m.userData.bkTrees, C = new THREE.Color();
    L.forEach((t, i) => m.setColorAt(i, C.setHex(PAL[k][i % PAL[k].length]).multiplyScalar(visAt(t[0], t[2]) > 0.5 ? 1 : 0.36))); m.instanceColor.needsUpdate = true; }

  // ---------- 河水：波紋、岸邊白沫、天光反射（畫面有變動時才往前流，不會一直耗電） ----------
  const T = { value: 0 }, SUN = new THREE.Vector3(-24, 20, 10).normalize();
  function water(scene) { const W = 9, g = new THREE.PlaneGeometry(W, WZ, 36, 200); g.rotateX(-Math.PI / 2); const p = g.attributes.position, dep = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i), x = p.getX(i) + riverX(z); p.setX(i, x); p.setY(i, -0.13); dep[i] = -0.13 - H2(x, z); }
    g.setAttribute('dep', new THREE.BufferAttribute(dep, 1));
    const inc = s => s.replace(/#include <(\w+)>/g, '\n#include <$1>\n');
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { t: { value: 0 }, sun: { value: SUN } }]),
      vertexShader: inc(`attribute float dep; varying float vd; varying vec3 vw; #include <fog_pars_vertex>
        void main(){ vd = dep; vec4 w = modelMatrix * vec4(position,1.); vw = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition; #include <fog_vertex> }`),
      fragmentShader: inc(`uniform float t; uniform vec3 sun; varying float vd; varying vec3 vw; #include <fog_pars_fragment>
        float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float vn(vec2 p){ vec2 i = floor(p), f = p - i, u = f*f*(3.-2.*f); return mix(mix(hs(i), hs(i+vec2(1,0)), u.x), mix(hs(i+vec2(0,1)), hs(i+vec2(1,1)), u.x), u.y); }
        float wv(vec2 p){ return vn(p*1.7 + vec2(0., t*.55)) * .6 + vn(p*4.3 + vec2(t*.2, t*1.1)) * .4; }
        void main(){
          if (vd < -0.02) discard;
          vec2 p = vw.xz; float e = .05, h = wv(p); vec3 n = normalize(vec3((h - wv(p + vec2(e,0.))) * 1.2, 1., (h - wv(p + vec2(0.,e))) * 1.2));
          vec3 V = normalize(cameraPosition - vw); float fr = pow(1. - max(dot(n, V), 0.), 3.);
          vec3 c = mix(vec3(.38,.46,.38), vec3(.16,.27,.26), smoothstep(.0, .32, vd)); c = mix(c, vec3(.66,.74,.80), .25 + .55 * fr);
          c += vec3(1.,.85,.6) * pow(max(dot(reflect(-sun, n), V), 0.), 90.) * 1.6;
          c = mix(c, vec3(.93,.91,.84), smoothstep(.07, .0, vd) * (.55 + .45 * vn(p*9. + vec2(0., t*1.4))) * .8);
          gl_FragColor = vec4(c, mix(.62, .9, smoothstep(.0, .25, vd)) * smoothstep(-.02, .03, vd));
          #include <fog_fragment>
        }`) });
    m.uniforms.t = T; const w = new THREE.Mesh(g, m); w.renderOrder = 1; scene.add(w); return w; }

  // 地面圖（先開始下載，選到這個畫風時通常已經好了）
  const IMG = new Image(); IMG.src = 'terrain_game2048.jpg?v=1';
  const ready = () => IMG.complete && IMG.naturalWidth > 0;
  return { H2, heights, treeList, unit, act, trees, dimTrees, water, T, BT, IMG, ready };
})();
