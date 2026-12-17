/* ADRA krasovkasi: 3D model kod bilan quriladi. Birlik: santimetr.
   x: tashqi tomon (+), y: tovondan uchga, z: tepaga. */
const AdraShoe = (() => {
  const V3 = THREE.Vector3;
  const PALETTES = {
    asl:    { name: 'Asl',    ground: '#14264f', a: '#8f1226', b: '#ead2a0', c: '#1c5a43', stage: '#8f1a2b' },
    moviy:  { name: 'Moviy',  ground: '#123f7a', a: '#0b1f45', b: '#f0e4c8', c: '#3f8fc0', stage: '#1b4f8f' },
    qizil:  { name: 'Qizil',  ground: '#8c1023', a: '#2a0c1c', b: '#f2d59c', c: '#d2562c', stage: '#6d1020' },
    yashil: { name: 'Yashil', ground: '#0f4a38', a: '#7c1526', b: '#ecd9a4', c: '#4d8b4a', stage: '#14553f' }
  };
  const SOLE = 3.3, WHITE = '#f3f0ec';

  // ---------- shakl: har qator [tagcharm y, kenglik | og'iz y, kenglik, balandlik]
  const ROWS = [
    [0, 0, 1.0, 0, 8.7], [.5, 2.0, 1.3, 1.25, 8.6], [2.0, 3.3, 2.4, 2.25, 8.1], [4.5, 3.75, 4.6, 2.95, 6.7],
    [7.5, 3.8, 7, 3.1, 6.0], [10.5, 3.9, 9.6, 2.9, 7.0], [13, 4.2, 11.6, 2.35, 8.5], [16, 4.75, 13.8, 1.95, 8.4],
    [19, 5.15, 16.1, 1.75, 7.4], [22, 5.25, 18.2, 1.6, 6.45], [25, 4.75, 20, 1.4, 5.65], [27.6, 3.45, 21, 1.05, 5.2],
    [29.1, 1.75, 21.5, .55, 4.98], [29.5, 0, 21.6, 0, 4.95]
  ];
  const cat = (p0, p1, p2, p3, t) => .5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
  const cx = y => y > 8 ? -1.1 * ((y - 8) / 22) ** 2 : 0;
  const row = i => {
    const n = ROWS.length - 1;
    if (i < 0) { const r = ROWS[-i]; return [r[0], -r[1], r[2], -r[3], r[4]]; }
    if (i > n) { const r = ROWS[2 * n - i]; return [r[0], -r[1], r[2], -r[3], r[4]]; }
    return ROWS[i];
  };
  const half = f => {
    const n = ROWS.length - 1, k = Math.min(n - 1, Math.floor(f * n)), t = f * n - k;
    const a = row(k - 1), b = row(k), c = row(k + 1), d = row(k + 2);
    return b.map((_, i) => cat(a[i], b[i], c[i], d[i], t));
  };
  const N = 192;                       // aylana bo'yicha nuqtalar
  const ring = (() => {                // tovon -> tashqi yon -> uch -> ichki yon -> tovon
    const raw = [];
    const M = 600;
    for (let i = 0; i <= M; i++) { const r = half(i / M); raw.push([r[1] + cx(r[0]), r[0], r[3] + cx(r[2]), r[2], r[4]]); }
    for (let i = M - 1; i >= 0; i--) { const r = half(i / M); raw.push([-r[1] * .97 + cx(r[0]), r[0], -r[3] + cx(r[2]), r[2], r[4]]); }
    const L = [0];
    for (let i = 1; i < raw.length; i++) L.push(L[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
    const per = L[L.length - 1], out = [];
    let j = 0;
    for (let i = 0; i <= N; i++) {
      const s = per * i / N;
      while (j < L.length - 2 && L[j + 1] < s) j++;
      const t = (s - L[j]) / (L[j + 1] - L[j] || 1);
      out.push(raw[j].map((v, k) => v + (raw[j + 1][k] - v) * t));
    }
    out.per = per;
    out.forEach((p, i) => {
      const a = out[(i - 1 + N) % N], b = out[(i + 1) % N], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
      p.nx = dy / l; p.ny = -dx / l;
    });
    return out;
  })();
  const PER = ring.per;
  // y -> aylana bo'ylab masofa
  const arcAt = (y, medial) => {
    const h = N / 2;
    for (let i = 0; i < h; i++) {
      const a = ring[medial ? N - i : i][1], b = ring[medial ? N - i - 1 : i + 1][1];
      if (y <= b || i === h - 1) { const t = Math.max(0, Math.min(1, (y - a) / (b - a || 1))); const s = (i + t) * PER / N; return medial ? PER - s : s; }
    }
  };
  const ringAt = u => { const f = ((u % 1) + 1) % 1 * N, i = Math.floor(f), t = f - i; const a = ring[i], b = ring[i + 1]; return a.map((v, k) => v + (b[k] - v) * t); };
  const wall = (p, s) => {             // s: 0 tag, 1 og'iz
    const [bx, by, tx, ty, h] = p, toe = Math.max(0, Math.min(1, (by - 19) / 8)), q = 1 - s;
    const z1 = h * .42 + toe * .55, k = .3 + toe * .25;
    const x2 = tx + (bx - tx) * k, y2 = ty + (by - ty) * k, z2 = h * (.86 - toe * .02);
    const c0 = q * q * q, c1 = 3 * q * q * s, c2 = 3 * q * s * s, c3 = s * s * s;
    return new V3(c0 * bx + c1 * bx + c2 * x2 + c3 * tx, c0 * by + c1 * by + c2 * y2 + c3 * ty, c1 * z1 + c2 * z2 + c3 * h + SOLE);
  };
  const HMAX = 13;

  // ---------- geometriya yordamchilari
  function grid(nu, nv, fn, flip) {
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const r = fn(i / nu, j / nv); pos.push(r[0].x, r[0].y, r[0].z); uv.push(r[1], r[2]); }
    const w = nu + 1;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = j * w + i, b = a + 1, c = a + w, d = c + 1;
      flip ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  function weld(g, nu, nv) {           // aylana chokida normallarni tekislash
    const n = g.attributes.normal, w = nu + 1;
    for (let j = 0; j <= nv; j++) {
      const a = j * w, b = a + nu, v = new V3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
      n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z);
    }
    return g;
  }
  // yo'l bo'ylab ellips kesim: wd kenglik yo'nalishi
  function sweep(pts, rw, rt, widthDir, closed, seg = 10) {
    const n = pts.length, c = closed ? n : n - 1;
    return grid(seg, c, (u, v) => {
      const i = Math.round(v * c) % n, p = pts[i];
      const a = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
      const t = b.clone().sub(a).normalize(), w0 = widthDir(i, t).clone();
      const w = w0.sub(t.clone().multiplyScalar(w0.dot(t))).normalize(), k = t.clone().cross(w);
      const ang = u * Math.PI * 2, W = typeof rw === 'function' ? rw(i / n) : rw, T = typeof rt === 'function' ? rt(i / n) : rt;
      return [p.clone().addScaledVector(w, Math.cos(ang) * W).addScaledVector(k, Math.sin(ang) * T), u, v];
    });
  }
  const curve = (pts, n) => new THREE.CatmullRomCurve3(pts).getPoints(n);

  // ---------- adras matosi
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const cache = {};
  function adras(key) {
    if (cache[key]) return cache[key];
    const P = PALETTES[key], G = rgb(P.ground), A = rgb(P.a), B = rgb(P.b), C = rgb(P.c);
    const W = 640, H = 400, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d'), im = x.createImageData(W, H);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const jit = []; for (let i = 0; i < W / 4; i++) jit.push((rnd() - .5) * 46 + (i % 2 ? 9 : -9));
    const fr = v => v - Math.floor(v);
    for (let px = 0; px < W; px++) {
      const j = jit[px >> 2], u = px / W;
      for (let py = 0; py < H; py++) {
        const v = (py + j) / H, vs = (py + j * .3) / H; let c = G;
        if (u < .36) {                 // tor yo'llar
          const s = u / .09, k = Math.floor(s), q = Math.abs(fr(s) - .5) * 2, d = Math.abs(fr(vs * 4 + (k & 1) * .5) - .5) * 2;
          const bg = [A, C, G, A][k], m = q * .75 + d;
          c = q > .93 ? B : m < .34 ? (k === 1 ? A : B) : m < .62 ? (k === 1 ? B : k === 2 ? C : G) : bg;
        } else {                       // katta naqsh
          const q = Math.abs((u - .68) / .32), k = fr(v * 1 - q * .62 + .2);
          c = k < .17 ? A : k < .34 ? B : k < .62 ? G : k < .7 ? (q < .5 ? B : G) : k < .8 ? (q < .42 ? A : G) : k < .86 ? (q > .6 ? B : G) : G;
        }
        const n = 1 + ((py % 4 < 2) === (px % 4 < 2) ? .07 : -.1) + (rnd() - .5) * .12, o = (py * W + px) * 4;
        im.data[o] = c[0] * n; im.data[o + 1] = c[1] * n; im.data[o + 2] = c[2] * n; im.data[o + 3] = 255;
      }
    }
    x.putImageData(im, 0, 0);
    return cache[key] = cv;
  }

  // ---------- logotip (taqdimotdagi belgidan chizib olingan)
  const MARK = [
    [[523, 103], [543, 175], [438, 378], [336, 430]], [[565, 62], [775, 403], [762, 415], [690, 360], [640, 300], [566, 178], [544, 105]],
    [[490, 374], [530, 332], [562, 316], [608, 340], [648, 374], [610, 393], [590, 380]], [[378, 456], [447, 402], [560, 406], [600, 424], [637, 456]],
    [[610, 400], [664, 385], [744, 436], [722, 456], [658, 456]]
  ];
  const LETTERS = [
    [[65, 779], [165, 559], [216, 559], [317, 779], [264, 779], [243, 731], [136, 731], [115, 779], 0, [154, 691], [227, 691], [190, 608]],
    [[343, 779], [343, 559], [455, 559], [515, 575], [550, 618], [558, 669], [550, 720], [515, 763], [455, 779], 0, [390, 738], [450, 738], [490, 725], [510, 669], [490, 613], [450, 600], [390, 600]],
    [[594, 779], [594, 559], [700, 559], [760, 578], [790, 632], [775, 680], [735, 700], [797, 779], [744, 779], [686, 705], [641, 705], [641, 779], 0, [641, 664], [695, 664], [730, 655], [743, 632], [730, 608], [695, 600], [641, 600]],
    [[814, 779], [914, 559], [966, 559], [1065, 779], [1013, 779], [992, 731], [886, 731], [865, 779], 0, [903, 691], [976, 691], [939, 608]]
  ];
  function logo(g, x, y, w, col, mirror, part) {   // x,y markaz; w kenglik
    const k = w / 1000, top = part === 'word' ? 559 : 62, bot = 779;
    g.save(); g.translate(x, y); g.scale(mirror ? -k : k, k); g.translate(-565, -(top + bot) / 2); g.fillStyle = col;
    for (const s of part === 'word' ? LETTERS : MARK.concat(LETTERS)) {
      g.beginPath(); let start = true;
      for (const p of s) { if (!p) { g.closePath(); start = true; continue; } start ? g.moveTo(...p) : g.lineTo(...p); start = false; }
      g.closePath(); g.fill('evenodd');
    }
    g.restore();
  }

  const paths = MARK.concat(LETTERS).map(s => { let d = '', st = 1; for (const p of s) { if (!p) { d += 'Z'; st = 1; continue; } d += (st ? 'M' : 'L') + p.join(' '); st = 0; } return d + 'Z'; });

  // ---------- teksturalar
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function paintUpper(cv, bp, key, mirror) {
    const W = cv.width, H = cv.height, kx = W / PER, ky = H / HMAX, g = cv.getContext('2d'), b = bp.getContext('2d');
    const rb = bp.width / W;
    b.setTransform(rb, 0, 0, rb, 0, 0);
    g.fillStyle = WHITE; g.fillRect(0, 0, W, H); b.fillStyle = '#999'; b.fillRect(0, 0, W, H);
    for (let i = 0; i < 9000; i++) { b.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.07)'; b.fillRect(Math.random() * W, Math.random() * H, 5, 4); }
    const empty = key === 'bosh', pat = g.createPattern(adras(empty ? 'asl' : key), 'repeat');
    const sc = kx * 13 / 640, at = u => pat.setTransform(new DOMMatrix().translate((u - 8.84) * kx, H - 4.6 * ky).scale(sc, sc * ky / kx));
    for (const med of [false, true]) {
      const P = ([y, h]) => [arcAt(y, med) * kx, H - h * ky];
      const path = (c, pts, close) => { // silliq chiziq
        const q = pts.map(P); c.beginPath(); c.moveTo(...q[0]);
        for (let i = 0; i < q.length - 1; i++) {
          const a = q[Math.max(0, i - 1)], p = q[i], d = q[i + 1], e = q[Math.min(q.length - 1, i + 2)];
          c.bezierCurveTo(p[0] + (d[0] - a[0]) / 6, p[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - p[0]) / 6, d[1] - (e[1] - p[1]) / 6, ...d);
        }
        if (close) close.forEach(p => c.lineTo(...P(p)));
      };
      const cloth = (pts, close) => {
        path(g, pts, close); g.closePath(); g.fillStyle = pat; g.fill();
        path(b, pts, close); b.closePath(); b.fillStyle = '#4c4c4c'; b.fill();
      };
      const seam = (pts, off) => {
        path(g, pts); g.lineWidth = .07 * kx; g.strokeStyle = 'rgba(70,62,60,.5)'; g.stroke();
        path(b, pts); b.lineWidth = .16 * kx; b.strokeStyle = '#333'; b.stroke();
        const s = pts.map(([y, h]) => [y + off[0], h + off[1]]);
        for (const [c, col] of [[g, 'rgba(120,112,108,.75)'], [b, '#555']]) { path(c, s); c.setLineDash([.2 * kx, .13 * kx]); c.lineWidth = .065 * kx; c.strokeStyle = col; c.stroke(); c.setLineDash([]); }
      };
      const top = [[4.3, 3.8], [6.4, 3.5], [8.7, 3.9], [11, 3.6], [13.2, 3.0], [15.3, 2.4], [16.8, 1.5], [17.9, 0]];
      at(arcAt(10.4, med)); cloth(top, [[4.3, 0]]);
      if (empty) { path(g, top, [[4.3, 0]]); g.closePath(); g.fillStyle = '#b9b2ab'; g.fill(); for (const q of [[6.2, 2.5], [15, 1]]) { const p = P(q); for (const [rr, col] of [[.42, '#8a8580'], [.2, '#3f3b38']]) { g.beginPath(); g.arc(p[0], p[1], rr * kx, 0, 7); g.fillStyle = col; g.fill(); } } } at(med ? PER : 0);
      cloth([[0, 2.1], [2, 2.15], [4.1, 2.5]], [[5.6, 5.2], [4.6, 6.2], [3.2, 7.2], [2.2, 13], [0, 13]]);
      // tovon tirgagi
      const cnt = [[0, 2.1], [2, 2.15], [3.8, 2.2], [5.4, 1.6], [6.6, .7], [7.3, 0]];
      path(g, cnt, [[0, 0]]); g.closePath(); g.fillStyle = WHITE; g.fill(); path(b, cnt, [[0, 0]]); b.closePath(); b.fillStyle = '#999'; b.fill();
      seam(cnt, [-.15, -.28]); seam(top, [.12, .3]);
      seam([[4.1, 2.5], [4.9, 3.9], [5.6, 5.2], [4.6, 6.1], [3.2, 7.1], [2.2, 8.4]], [.2, .12]);
      seam([[10.8, 8.6], [13.5, 7.0], [16.5, 5.5], [19.4, 3.7], [20, 3.1], [19.7, 1.6], [19.4, 0]], [-.2, -.18]);
      seam([[8.8, 3.9], [10.8, 5.4], [12.6, 6.9]], [.1, .22]);
      seam([[20, 3], [20.8, 2.3], [22, 2.3], [25, 2.5], [27.5, 2.6], [29.5, 2.6]], [0, .26]);
      const lp = P([12.6, 5.0]); logo(g, lp[0], lp[1], 2.5 * kx, '#b98a2d', mirror);
    }
  }
  const PROF = [[-.5, 0], [.1, .04], [.3, .35], [.4, 1], [.46, 2.4], [.42, 2.72], [.3, 2.8], [.44, 2.92], [.46, 3.3], [.34, 3.58], [.05, 3.68], [-.35, 3.6]];
  const PL = PROF.reduce((a, p, i) => (a.push(i ? a[i - 1] + Math.hypot(p[0] - PROF[i - 1][0], p[1] - PROF[i - 1][1]) : 0), a), []), PLT = PL[PL.length - 1];
  const vz = z => { for (let i = 1; i < 10; i++) if (z <= PROF[i][1]) return (PL[i - 1] + (PL[i] - PL[i - 1]) * (z - PROF[i - 1][1]) / (PROF[i][1] - PROF[i - 1][1])) / PLT; return .8; };
  function paintSole(cv, bp, mirror) {
    const W = cv.width, H = cv.height, kx = W / PER, g = cv.getContext('2d'), b = bp.getContext('2d');
    g.fillStyle = '#f1eeea'; g.fillRect(0, 0, W, H); b.fillStyle = '#999'; b.fillRect(0, 0, W, H);
    for (let i = 0; i < 5000; i++) { b.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.08)' : 'rgba(0,0,0,.08)'; b.fillRect(Math.random() * W, Math.random() * H, 4, 3); }
    for (const med of [false, true]) {
      const P = (y, z) => [arcAt(y, med) * kx, H - vz(z) * H];
      for (const [c, col] of [[g, '#15264f'], [b, '#777']]) {
        c.beginPath(); c.moveTo(...P(0, 2.5)); c.lineTo(...P(4, 2.45)); c.bezierCurveTo(...P(6.4, 2.4), ...P(7, 1.6), ...P(8.2, .06));
        c.lineTo(...P(5.6, .06)); c.bezierCurveTo(...P(5, 1.1), ...P(4.8, 1.35), ...P(3.6, 1.4)); c.lineTo(...P(0, 1.45)); c.closePath(); c.fillStyle = col; c.fill();
      }
      for (let y = 9.5; y < 27; y += 1.75) for (const [c, col] of [[g, '#aaa39d'], [b, '#111']]) { c.fillStyle = col; const p = P(y, .5); c.fillRect(p[0], p[1], .16 * kx, H); }
      const p = P(11.4, 1.6); logo(g, p[0], p[1], 3 * kx, '#d3cdc8', mirror, 'word'); logo(b, p[0], p[1], 3 * kx, '#4a4a4a', mirror, 'word');
    }
  }
  function paintTongue(cv, key, mirror) {
    const W = cv.width, H = cv.height, g = cv.getContext('2d');
    const pat = g.createPattern(adras(key === 'bosh' ? 'asl' : key), 'repeat'); pat.setTransform(new DOMMatrix().scale(W / 420));
    g.fillStyle = pat; g.fillRect(0, 0, W, H);
    g.fillStyle = WHITE; g.fillRect(W * .29, 0, W * .42, H); g.fillRect(0, 0, W, H * .035);
    g.strokeStyle = 'rgba(110,100,96,.7)'; g.lineWidth = 2; g.setLineDash([7, 5]);
    for (const x of [.31, .69]) { g.beginPath(); g.moveTo(W * x, 0); g.lineTo(W * x, H); g.stroke(); } g.setLineDash([]);
    logo(g, W / 2, H * .15, W * .33, '#b98a2d', mirror);
  }

  // ---------- poyabzalni yig'ish
  function build({ left = false, panel = 'asl', res = 1 } = {}) {
    const grp = new THREE.Group(), tex = [];
    const T = c => { const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; tex.push(t); return t; };
    const Bm = c => { const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; tex.push(t); return t; };
    const mat = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .62, metalness: 0, side: THREE.DoubleSide }, o));
    const add = (g, m) => {
      if (left) {                      // chap poy: x bo'yicha ko'zgu
        g.scale(-1, 1, 1); const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; }
        const n = g.attributes.normal; g.computeVertexNormals(); if (g.userData.weld) weld(g, ...g.userData.weld);
      }
      const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.castShadow = me.receiveShadow = true; grp.add(me); return me;
    };
    const ringGrid = (nv, fn, flip) => { const g = weld(grid(N, nv, fn, flip), N, nv); g.userData.weld = [N, nv]; return g; };

    // ustki qism
    const NV = 26, lens = ring.map(p => { const a = [0]; let q = wall(p, 0); for (let j = 1; j <= NV; j++) { const r = wall(p, j / NV); a.push(a[j - 1] + r.distanceTo(q)); q = r; } return a; });
    const cU = mk(4096 * res, 1024 * res), bU = mk(2048 * res, 512 * res); paintUpper(cU, bU, panel, left);
    const tU = T(cU), tB = Bm(bU);
    add(ringGrid(NV, (u, v) => { const i = Math.round(u * N), j = Math.round(v * NV); return [wall(ring[i], v), u, lens[i][j] / HMAX]; }), mat({ map: tU, bumpMap: tB, bumpScale: .05 }));

    // taglik
    const lift = y => y > 21 ? .9 * ((y - 21) / 8.5) ** 2 : 0;
    const cS = mk(4096 * res, 256 * res), bS = mk(2048 * res, 128 * res); paintSole(cS, bS, left);
    const pv = []; for (let i = 0; i < PROF.length - 1; i++) for (let k = 0; k < 3; k++) pv.push([i, k / 3]); pv.push([PROF.length - 2, 1]);
    add(ringGrid(pv.length - 1, (u, v) => {
      const p = ring[Math.round(u * N)], [i, t] = pv[Math.round(v * (pv.length - 1))], a = PROF[i], b = PROF[i + 1];
      const o = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
      return [new V3(p[0] + p.nx * o, p[1] + p.ny * o, z + lift(p[1]) * (1 - z / 3.7)), u, (PL[i] + (PL[i + 1] - PL[i]) * t) / PLT];
    }), mat({ map: T(cS), bumpMap: Bm(bS), bumpScale: .06, roughness: .55 }));
    // ostki yuza
    const bt = mk(256, 256), bg = bt.getContext('2d'); bg.fillStyle = '#e4dfda'; bg.fillRect(0, 0, 256, 256); bg.strokeStyle = '#bdb6b0'; bg.lineWidth = 9;
    for (let i = -1; i < 9; i++) { bg.beginPath(); for (let x = 0; x <= 256; x += 32) bg.lineTo(x, i * 32 + (x / 32 % 2 ? 18 : 0)); bg.stroke(); }
    const bT = T(bt); bT.wrapT = THREE.RepeatWrapping;
    const disc = (z, k, flip) => ringGrid(6, (u, v) => { const p = ring[Math.round(u * N)], c = cx(p[1]), q = new V3(c + (p[0] - c) * v * k, 14.5 + (p[1] - 14.5) * (.02 + .98 * v) * (k + (1 - k) * .5), z); if (!flip) q.z += lift(q.y); return [q, q.x / 6, q.y / 6]; }, flip);
    add(disc(.02, .97), mat({ map: bT }));

    // astar va patak
    const lin = mat({ color: '#d9d4cf', roughness: .95 });
    add(ringGrid(8, (u, v) => {
      const p = ring[Math.round(u * N)], a = wall(p, 1), c = cx(a.y), by = p[1] > 14 ? 14 + (p[1] - 14) * .8 : p[1] + .5 * (1 - p[1] / 14);
      const b = new V3(cx(by) + (p[0] - cx(p[1])) * .82, by, SOLE + .7), s = v * v * .25 + v * .75;
      const q = a.clone(); q.x = c + (a.x - c) * .97; return [q.lerp(b, s).add(new V3(0, 0, -Math.sin(v * 3.14) * .1)), u, v];
    }, true), lin);
    add(disc(SOLE + .72, .84, true), mat({ color: '#e9e4de', roughness: 1 }));

    // og'iz hoshiyasi
    const rim = ring.slice(0, N).map(p => wall(p, 1));
    const soft = i => { const y = rim[Math.round(i * N) % N].y; return .1 + .3 * (1 - Math.max(0, Math.min(1, (y - 8) / 5))); };
    add(sweep(rim.map((p, i) => p.clone().add(new V3(0, 0, -.06))), soft, soft, () => new V3(0, 0, 1), true, 10), mat({ color: WHITE, roughness: .8 }));

    // til
    const TC = new THREE.CatmullRomCurve3([[21.2, 4.5], [18, 5.9], [15, 7.4], [12.6, 8.9], [11, 10.6], [10.2, 12.2]].map(([y, h]) => new V3(cx(y), y, h + SOLE)));
    const tw = s => (1.1 + 1.3 * Math.min(1, s / .75)) * (s > .86 ? Math.sqrt(1 - ((s - .86) / .14) ** 2 * .62) : 1);
    const tongue = (off, flip) => grid(16, 40, (u, v) => {
      const p = TC.getPoint(v), t = TC.getTangent(v), n = new V3(0, -t.z, t.y).negate(); if (n.z < 0) n.negate();
      const x = (u - .5) * 2, w = tw(v); p.x += x * w; p.addScaledVector(n, off * (1 - x ** 4) - x * x * .55 * (.4 + v)); return [p, u, v];
    }, flip);
    const cT = mk(512, 1024); paintTongue(cT, panel, left); const tT = T(cT);
    // u o'qi: tepadan qaraganda to'g'ri o'qilishi uchun
    const tg = tongue(.22, true), uvA = tg.attributes.uv; for (let i = 0; i < uvA.count; i++) uvA.setX(i, 1 - uvA.getX(i));
    add(tg, mat({ map: tT, roughness: .85 })); add(tongue(-.14), lin);
    const edge = []; for (let i = 0; i <= 30; i++) edge.push([0, i / 30]); for (let i = 1; i < 12; i++) edge.push([i / 12, 1]); for (let i = 30; i >= 0; i--) edge.push([1, i / 30]);
    add(sweep(edge.map(([u, v]) => { const p = TC.getPoint(v), t = TC.getTangent(v), n = new V3(0, -t.z, t.y); if (n.z < 0) n.negate(); const x = (u - .5) * 2; p.x += x * tw(v); return p.addScaledVector(n, .04 - x * x * .55 * (.4 + v)); }), .17, .17, () => new V3(0, .3, 1), false, 8), mat({ color: WHITE }));

    // teshikchalar va bog'ich
    const wm = mat({ color: '#e9e5df', roughness: .85 }), dark = mat({ color: '#3a3432', roughness: 1 }), hole = [];
    const onWall = (u, s) => { const p = ringAt(u), a = wall(p, s), n = wall(p, s + .02).sub(wall(p, s - .02)).normalize(), t = wall(ringAt(u + .004), s).sub(wall(ringAt(u - .004), s)).normalize(); return [a, t.clone().cross(n).normalize()]; };
    const place = (g, p, n, o) => { g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), n)); const q = p.clone().addScaledVector(n, o); g.translate(q.x, q.y, q.z); return g; };
    const uFor = (ty, med) => { let best = 0, e = 9; for (let i = 0; i <= N / 2; i++) { const k = med ? N - i : i, d = Math.abs(ring[k][3] - ty); if (d < e) { e = d; best = k; } } return best / N; };
    for (let j = 0; j < 6; j++) { const y = 12.4 + j * 1.5, pr = [false, true].map(m => onWall(uFor(y, m), .91)); hole.push(pr); for (const [p, n] of pr) { add(place(new THREE.TorusGeometry(.24, .085, 8, 18), p, n, .05), wm); add(place(new THREE.CircleGeometry(.2, 14), p, n, .05), dark); } }
    const lace = (A, B, lift) => {
      const m = A[0].clone().add(B[0]).multiplyScalar(.5), c = TC.points.length; m.z += lift;
      const q1 = A[0].clone().lerp(m, .35), q2 = B[0].clone().lerp(m, .35); q1.z += lift * .55; q2.z += lift * .55;
      const pts = curve([A[0].clone().addScaledVector(A[1], .02), q1, m, q2, B[0].clone().addScaledVector(B[1], .02)], 22);
      add(sweep(pts, .33, .1, (i, t) => t.clone().cross(new V3(0, .45, 1)), false, 10), wm);
    };
    lace(hole[5][0], hole[5][1], .5);
    for (let j = 5; j > 0; j--) { lace(hole[j][0], hole[j - 1][1], .52); lace(hole[j][1], hole[j - 1][0], .72); }
    lace(hole[0][0], hole[0][1], .72);

    // uch teshikchalari
    for (let r = 0; r < 5; r++) for (let k = -3; k <= 3; k++) {
      const n = 3 - Math.floor(r / 2); if (Math.abs(k) > n) continue;
      const X = k * .52, Y = 22.7 + r * .75 - Math.abs(k) * .1; let b = null, e = 9;
      for (let i = N * .36; i < N * .64; i += .5) for (let s = .45; s < 1; s += .02) { const p = wall(ringAt(i / N), s), d = Math.hypot(p.x - cx(Y) - X, p.y - Y); if (d < e) { e = d; b = [i / N, s]; } }
      const [p, nn] = onWall(...b); add(place(new THREE.CircleGeometry(.075, 8), p, nn, .025), dark);
    }
    // tovon halqasi
    const loop = curve([[1.0, 6.8], [.35, 8.2], [-.45, 10.2], [-.35, 11.5], [.5, 11.8], [1.1, 10.9], [1.2, 9.4], [1.45, 8.2]].map(([y, h]) => new V3(0, y, h + SOLE)), 40);
    add(sweep(loop, .52, .1, () => new V3(1, 0, 0), false, 12), wm);

    grp.userData = {
      setPanel(k) { paintUpper(cU, bU, k, left); paintTongue(cT, k, left); tU.needsUpdate = tB.needsUpdate = tT.needsUpdate = true; },
      dispose() { tex.forEach(t => t.dispose()); grp.traverse(o => o.geometry && o.geometry.dispose()); }
    };
    return grp;
  }

  // studiya yorug'ligi (aks etish uchun)
  function studio(renderer) {
    const s = new THREE.Scene(), box = (c, i, sx, sy, sz, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); s.add(m); };
    box('#8b8682', .4, 40, 40, 40, 0, 0, 0); box('#fff', 2.6, 16, 16, .2, -4, 4, 18); box('#fff6ea', 2.2, .2, 18, 10, 18, 0, 6); box('#e8f0ff', 2, .2, 18, 10, -18, 0, 4); box('#fff', 1.6, 18, .2, 8, 0, 18, 6);
    const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .04).texture; p.dispose(); return t;
  }
  return { build, studio, adras, logo, paths, PALETTES, SOLE };
})();
