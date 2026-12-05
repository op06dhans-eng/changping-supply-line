// 步卒（面向 +x）：雙手握長戈（右手在後下、左手在前上），盾背在背上。
// 手臂用「蒙皮」：靠肩膀的地方跟著身體，靠手的地方跟著戈，所以手一直握在戈桿上。
// part：0 身體、1/2 兩腿、3 戈、5～6 右臂（5＝肩、6＝手，中間按比例跟著戈動）、7～8 左臂
window.INFRIG = (() => {
  const G = [0.30, 1.06, 0.07];          // 兩手中間的握點
  const TH = 0.44;                         // 戈桿平常往前斜約 25 度
  const d = [Math.sin(TH), Math.cos(TH)], n = [Math.cos(TH), -Math.sin(TH)];   // 桿的方向、戈刃朝的方向
  const at = (s, o = 0) => [G[0] + d[0] * s + n[0] * o, G[1] + d[1] * s + n[1] * o, G[2]];

  function seg(R, Cy, hex, a, b, r0, r1, w0, w1, base = 5) {
    const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = v.length();
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()));
    R.add(Cy(r1, r0, L, 7), hex, y => base + w0 + (w1 - w0) * Math.min(1, Math.max(0, y / L + 0.5)), [0, 0, 0], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, e.x, e.y, e.z);
  }

  function build(R, team, K) {
    const { Cy, Sp, Bx, Co, LACQ, STUD, SKIN, WOOD, BRONZE, CLOTH } = K, O = [0, 0, 0];
    // 0 身體
    R.add(Cy(0.2, 0.3, 0.36, 10), team, 0, O, 0, 0.66, 0); R.add(Cy(0.23, 0.27, 0.2, 10), LACQ, 0, O, 0, 0.62, 0); for (const y of [0.56, 0.64, 0.72]) R.add(Cy(0.272, 0.272, 0.014, 10), STUD, 0, O, 0, y, 0);
    R.add(Cy(0.215, 0.2, 0.42, 10), LACQ, 0, O, 0, 1.0, 0); for (const y of [0.86, 0.94, 1.02, 1.10, 1.18]) R.add(Cy(0.222, 0.222, 0.016, 10), STUD, 0, O, 0, y, 0);
    for (const z of [-0.25, 0.25]) R.add(Sp(0.12), LACQ, 0, O, 0, 1.17, z, 0, 0, 0, 1.1, 0.75, 1.15);
    R.add(Cy(0.055, 0.065, 0.08), SKIN, 0, O, 0, 1.25, 0); R.add(Sp(0.115, 12, 8), SKIN, 0, O, 0, 1.36, 0);
    R.add(new THREE.SphereGeometry(0.13, 12, 7, 0, 6.3, 0, 1.7), LACQ, 0, O, 0, 1.39, 0); R.add(Cy(0.13, 0.16, 0.12, 10), LACQ, 0, O, -0.03, 1.32, 0); R.add(Co(0.05, 0.16, 6), team, 0, O, 0, 1.58, 0, Math.PI);
    // 盾背在背上
    R.add(Bx(0.05, 0.62, 0.44), team, 0, O, -0.25, 0.98, 0, 0, 0, 0.08); R.add(Bx(0.055, 0.54, 0.05), STUD, 0, O, -0.255, 0.98, 0, 0, 0, 0.08); R.add(Sp(0.05), BRONZE, 0, O, -0.28, 1.02, 0);
    // 1、2 兩條腿（轉軸在髖）
    for (const [p, z] of [[1, -0.1], [2, 0.1]]) { const pv = [0, 0.5, z]; R.add(Cy(0.075, 0.065, 0.46), CLOTH, p, pv, 0, 0.27, z); R.add(Bx(0.18, 0.08, 0.11), 0x1d1915, p, pv, 0.03, 0.04, z); }
    // 3 戈：桿長 2.3，握點離桿尾 0.75；頂端橫出的戈刃朝前，上面還有一個矛尖
    const c = at(0.4), top = at(1.55), rz = -TH;
    R.add(Cy(0.017, 0.017, 2.3, 5), WOOD, 3, O, c[0], c[1], c[2], 0, 0, rz);
    { const b = at(1.39, 0.16); R.add(Bx(0.32, 0.055, 0.022), BRONZE, 3, O, b[0], b[1], b[2], 0, 0, rz - 0.12); }
    { const b = at(1.39, -0.07); R.add(Bx(0.1, 0.035, 0.022), BRONZE, 3, O, b[0], b[1], b[2], 0, 0, rz); }
    { const b = at(1.64); R.add(Co(0.035, 0.2, 6), BRONZE, 3, O, b[0], b[1], b[2], 0, 0, rz); }
    { const b = at(1.24); R.add(Co(0.045, 0.12, 6), 0xb81c1c, 3, O, b[0], b[1], b[2], 0, 0, rz + Math.PI); }
    const hR = at(-0.17), hL = at(0.17);
    R.add(Sp(0.052), SKIN, 6, O, ...hR); R.add(Sp(0.052), SKIN, 8, O, ...hL);
    // 5～6 兩隻手臂：肩 → 手肘 → 握戈的手
    for (const [sz, h, out, base] of [[0.25, hR, 0.1, 5], [-0.25, hL, -0.05, 7]]) {
      const sh = [0.02, 1.15, sz], el = [(sh[0] + h[0]) / 2 - 0.02, (sh[1] + h[1]) / 2 - 0.1, (sh[2] + h[2]) / 2 + out];
      seg(R, Cy, team, sh, el, 0.055, 0.048, 0, 0.35, base); seg(R, Cy, team, el, h, 0.048, 0.042, 0.35, 1, base);
    }
    return R.geo();
  }

  // 動作（顯示卡上算）。infW＝戈繞握點轉的角度與握點的位移；L1/L2＝兩腿；P＝全身前傾；Y＝上下
  // act：0 待命、1 行軍、2 衝鋒、3 揮戈、4 架戈防守、5 倒下（dk＝倒下的進度 0～1）、6 潰逃（丟下戈、雙手高舉亂揮、拚命跑）
  const GLSL = `
const vec3 INFG = vec3(${G.join(', ')});
vec3 infW; float infL1, infL2, infP, infY, infPan;
mat3 rxm(float a){ float c = cos(a), s = sin(a); return mat3(1., 0., 0., 0., c, s, 0., -s, c); }
void infPose(float act, float t, float dk){
  infW = vec3(0.); infL1 = 0.; infL2 = 0.; infP = 0.; infY = 0.; infPan = 0.;
  if (act < .5) { float b = sin(t * 1.6); infY = .012 * b; infW = vec3(.03 * b, 0., .01 * b); }
  else if (act < 1.5) { float s = sin(t * 9.), c = cos(t * 9.); infY = .04 * abs(c); infL1 = .45 * s; infL2 = -.45 * s; infW = vec3(.34 + .03 * s, -.05, .04 + .015 * c); }
  else if (act < 2.5) { float s = sin(t * 10.), c = cos(t * 10.); infY = .07 * abs(c); infP = -.24; infL1 = .8 * s; infL2 = -.8 * s; infW = vec3(-.92 + .03 * s, .1, -.12); }
  else if (act < 3.5) {
    float k = fract(t / 1.4);
    float a = smoothstep(0., .38, k), b = smoothstep(.4, .5, k), c = smoothstep(.56, .74, k), e = smoothstep(.78, 1., k);
    // 預備 → 舉過頭 → 往前下劈 → 勾回 → 回到預備
    vec4 w0 = vec4(0.), w1 = vec4(.55, -.08, .28, .05), w2 = vec4(-.95, .18, -.02, -.16), w3 = vec4(-.8, -.1, -.06, -.08);
    vec3 l0 = vec3(0.), l1 = vec3(0., -.05, .05), l2 = vec3(-.05, .45, -.35), l3 = vec3(-.04, .32, -.25);
    vec4 w = mix(mix(mix(mix(w0, w1, a), w2, b), w3, c), w0, e); vec3 l = mix(mix(mix(mix(l0, l1, a), l2, b), l3, c), l0, e);
    infW = w.xyz; infP = w.w; infY = l.x; infL1 = l.y; infL2 = l.z; }
  else if (act < 4.5) { float j = .02 * sin(t * 3.); infY = -.1; infL1 = .35; infL2 = -.3; infP = -.08; infW = vec3(-.72 + j, .08, -.14); }
  else if (act > 5.5) { float s = sin(t * 14.), c = cos(t * 14.); infPan = 1.; infY = .09 * abs(c); infP = -.12; infL1 = .95 * s + .11; infL2 = -.95 * s + .11; }
  else { float k = dk; infP = 1.5 * k * k; infY = -.03 * k; infL1 = .3 * k; infW = vec3(.5 * k, -.05 * k, 0.); }
  if (act < 4.5) { infL1 -= infP * .9; infL2 -= infP * .9; }   // 身體前傾時腳往前收，不會像被拖著走
}`;
  // 接在 beginnormal 後：算出手臂和戈要跟著戈轉多少（wt）
  const NORMAL = `float wt = 0.; if (uKind < .5) { if (part > 2.5 && part < 3.5) wt = 1.; else if (part > 6.5) wt = part - 7.; else if (part > 4.5) wt = part - 5.; }
    mat3 RW = rz(infW.x); float side = part > 6.5 ? -1. : 1.; bool panArm = uKind < .5 && infPan > .5 && part > 4.5;
    // 潰逃：手臂繞肩膀往上舉、向外張開，左右手交替亂揮
    if (panArm) { float fl = sin(tt * 18. + side * 1.6); RW = rxm(side * (.85 + .25 * fl)) * rz(2.2 + .45 * fl); wt = 1.; }`;
  const VERTEX = `if (panArm) { vec3 SH = vec3(.02, 1.15, .25 * side); transformed = RW * (position - SH) + SH; }
    else if (uKind < .5 && infPan > .5 && part > 2.5 && part < 3.5) transformed = vec3(0., -60., 0.);
    else if (wt > 0.) { vec3 pw = RW * (position - INFG) + INFG + vec3(infW.y, infW.z, 0.); transformed = mix(transformed, pw, wt); }`;
  return { build, GLSL, NORMAL, VERTEX };
})();
