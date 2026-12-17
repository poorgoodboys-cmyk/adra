{
const $ = i => document.getElementById(i), P = AdraShoe.PALETTES;
let panel = 'asl', shoe = null; const arShoes = [];

// logotip SVG
$('lg').innerHTML = AdraShoe.paths.map(d => `<path d="${d}"/>`).join('');

// ---------- panel tanlash
const swatches = {};
for (const k in P) swatches[k] = AdraShoe.adras(k).toDataURL('image/jpeg', .8);
function setPanel(k) {
  panel = k; document.documentElement.style.setProperty('--st', P[k].stage);
  document.querySelectorAll('.sw button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k));
  if (shoe) { shoe.userData.setPanel(k); steps(); }
  arShoes.forEach(s => s.userData.setPanel(k));
}
for (const id of ['sw', 'sw2']) {
  $(id).innerHTML = Object.keys(P).map(k => `<button data-k="${k}"><i style="background-image:url(${swatches[k]})"></i>${P[k].name}</button>`).join('');
  $(id).onclick = e => { const b = e.target.closest('button'); if (b) setPanel(b.dataset.k); };
}

// ---------- 3D ko'rgazma
const light = s => {
  const d = new THREE.DirectionalLight('#fff8ee', 1.5); d.position.set(16, 2, 42); d.target.position.set(0, 14, 4); d.castShadow = true;
  d.shadow.mapSize.set(1024, 1024); Object.assign(d.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 5, far: 80 }); d.shadow.radius = 4; d.shadow.bias = -.0006; d.shadow.normalBias = .06;
  s.add(d, d.target); return d;
};
const setup = r => { r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .95; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; };
let R, S, C, rot = -.5, tilt = .28, vel = 0, drag = null, dirty = true;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
try {
  R = new THREE.WebGLRenderer({ canvas: $('cv'), antialias: true, alpha: true }); setup(R);
  S = new THREE.Scene(); S.environment = AdraShoe.studio(R); light(S);
  shoe = AdraShoe.build(); S.add(shoe);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ opacity: .3 })); fl.receiveShadow = true; S.add(fl);
  C = new THREE.PerspectiveCamera(22, 1, 1, 400); C.up.set(0, 0, 1);
} catch (e) { $('note').hidden = false; $('note').textContent = "Bu brauzer 3D grafikani ko'rsata olmadi. Sahifani Chrome yoki Safari'da oching."; }
const aim = (cam, a, t, dist) => { cam.position.set(Math.cos(a) * Math.cos(t) * dist, 14.5 + Math.sin(a) * Math.cos(t) * dist, 6 + Math.sin(t) * dist); cam.lookAt(0, 14.5, 6); };
function size() {
  const w = $('stage').clientWidth, h = $('stage').clientHeight; R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.setSize(w, h, false);
  C.aspect = w / h; C.userData.d = Math.max(89, 16.6 / (.1944 * w / h)); C.setViewOffset(w, h, w > 900 ? -w * .06 : 0, w > 900 ? -h * .05 : -h * .01, w, h); dirty = true;
}
function steps() {                      // uch qadam rasmlari shu modeldan olinadi
  const ks = Object.keys(P), next = ks[(ks.indexOf(panel) + 1) % 4];
  const cs = [['s1', 0, .16, 'bosh'], ['s2', 0, .16, next], ['s3', .62, .42, next]], cam = new THREE.PerspectiveCamera(20, 4 / 3, 1, 400); cam.up.set(0, 0, 1);
  const r2 = steps.r || (steps.r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })); if (!steps.s) { setup(r2); r2.setSize(720, 540); steps.s = new THREE.Scene(); steps.s.environment = AdraShoe.studio(r2); light(steps.s); steps.m = AdraShoe.build({ res: .5 }); steps.s.add(steps.m); }
  cs.forEach(([id, a, t, k]) => { steps.m.userData.setPanel(k); aim(cam, a, t, 78); r2.render(steps.s, cam); const c = $(id); c.width = 720; c.height = 540; const g = c.getContext('2d'); g.fillStyle = '#d8cabb'; g.fillRect(0, 0, 720, 540); g.drawImage(r2.domElement, 0, 0); });
}
if (C) {
  new ResizeObserver(size).observe($('stage')); size();
  const cv = $('cv');
  cv.onpointerdown = e => { drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = e => { if (!drag) return; vel = -(e.clientX - drag[0]) * .008; rot += vel; if (e.pointerType === 'mouse') tilt = Math.max(-.12, Math.min(1.35, tilt + (e.clientY - drag[1]) * .006)); drag = [e.clientX, e.clientY]; dirty = true; };
  cv.onpointerup = cv.onpointercancel = () => drag = null;
  cv.tabIndex = 0; cv.onkeydown = e => { const d = { ArrowLeft: -.15, ArrowRight: .15 }[e.key]; if (d) { rot += d; dirty = true; e.preventDefault(); } };
  let vis = true; new IntersectionObserver(e => vis = e[0].isIntersecting).observe($('stage'));
  const tick = () => {
    requestAnimationFrame(tick); if (!vis || !$('ar').hidden) return;
    if (!drag) { vel *= .94; if (!calm) vel += (-.0025 - vel) * .03; rot += vel; if (Math.abs(vel) > 1e-4) dirty = true; }
    if (dirty) { dirty = false; aim(C, rot, tilt, C.userData.d); R.render(S, C); }
  };
  tick(); setTimeout(() => { steps(); }, 300);
}
setPanel('asl');

// ---------- kamera
const PP = document.permissionsPolicy || document.featurePolicy;
const camOK = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && !(PP && PP.allowsFeature && !PP.allowsFeature('camera'));
const phone = matchMedia('(pointer:coarse)').matches;
if (!camOK) { $('go').hidden = true; $('note').hidden = false; $('note').textContent = location.protocol === 'http:' ? "Kamera faqat https:// manzilda ishlaydi." : "Bu sahifa 3D ko'rgazma. Kamera bilan kiyib ko'rish ADRA saytining o'zida ishlaydi."; }
$('go').onclick = () => {
  if (phone) return openAR();
  const q = qrcode(0, 'M'); q.addData(location.href.split('#')[0]); q.make(); $('qrs').innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); $('qr').showModal();
};
$('qx').onclick = () => $('qr').close(); $('here').onclick = () => { $('qr').close(); openAR(); };
$('cl').onclick = () => location.reload();       // kamerani to'liq o'chirishning eng ishonchli yo'li
$('retry').onclick = () => location.reload();

const script = s => new Promise((ok, no) => { const e = document.createElement('script'); e.src = s; e.onload = ok; e.onerror = () => no(new Error('net')); document.head.append(e); });
const say = (t, p, err) => { $('msg').hidden = false; $('mt').textContent = t; $('mp').textContent = p; $('bar').hidden = !!err; $('retry').hidden = !err; };
const bar = f => $('bar').firstChild.style.width = Math.min(100, f * 100) + '%';
async function loadNN(url, total) {
  const r = await fetch(url); if (!r.ok) throw new Error('net');
  const rd = r.body.getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; bar(n / total); }
  return URL.createObjectURL(new Blob(parts, { type: 'application/json' }));
}
// krasovka -> kuzatuvchi koordinatalari (1 birlik taxminan 22 sm)
const FIT = { scale: .0445, y: -.615, z: -.3 };
let grab = false, other = false;
// "Boshqa odam" rejimi: kuzatuvchi uchi tepaga qaragan oyoqni taniydi, shuning uchun
// ro'paradagi oyoq tasviri 180 gradus aylantirib beriladi, ekranda esa qaytarib aylantiriladi.
async function source() {
  const st = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } });
  const v = document.createElement('video'); v.muted = v.playsInline = true; v.setAttribute('playsinline', ''); v.srcObject = st; await v.play();
  const c = document.createElement('canvas'), g = c.getContext('2d'), k = Math.min(1, 960 / Math.max(v.videoWidth, v.videoHeight));
  const draw = () => {
    const w = Math.round(v.videoWidth * k), h = Math.round(v.videoHeight * k); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    g.setTransform(...(other ? [-1, 0, 0, -1, w, h] : [1, 0, 0, 1, 0, 0])); g.drawImage(v, 0, 0, w, h);
  };
  draw(); const o = document.createElement('video'); o.muted = o.playsInline = true; o.setAttribute('playsinline', ''); o.srcObject = c.captureStream(30);
  const loop = () => { draw(); requestAnimationFrame(loop); }; loop();
  Object.assign(o.style, { position: 'fixed', width: '1px', height: '1px', opacity: 0, pointerEvents: 'none' }); $('ar').append(o); await o.play();
  return o;
}
const hintText = () => $('hint').textContent = other ? "Ro'parangizdagi odamning oyog'iga tepadan qarating" : "Telefonni o'z oyog'ingizga tepadan qarating";
$('who').onclick = e => { const b = e.target.closest('button'); if (!b) return; other = b.dataset.o === '1'; for (const x of $('who').children) x.setAttribute('aria-pressed', x === b); for (const i of ['HTC', 'ARC']) $(i).style.transform = other ? 'rotate(180deg)' : ''; hintText(); };
hintText();
async function openAR() {
  $('ar').hidden = false; document.body.style.overflow = 'hidden'; say("Tayyorlanmoqda", "Birinchi ochilishda 10–20 MB yuklanadi. Kamera tasviri telefoningizdan chiqmaydi."); bar(0);
  try {
    const q = new URLSearchParams(location.search);
    const [nn] = await Promise.all([loadNN('lib/NN_FOOT_31.json', 19597238),
      script('lib/WebARRocksHand.js'), script('lib/HandTrackerThreeHelper.js'), script('lib/OneEuroLMStabilizer.js')]);
    say("Kameraga ruxsat bering", "Krasovkani oyog'ingizda ko'rsatish uchun kamera kerak.");
    const k = Math.min(devicePixelRatio || 1, 1.5), fit = () => [Math.round(innerWidth * k), Math.round(innerHeight * k)], H = HandTrackerThreeHelper;
    for (const c of [$('HTC'), $('ARC')]) [c.width, c.height] = fit();
    let seen = 0, lost = 0; const videoElement = await source();
    const three = await H.init({
      poseLandmarksLabels: ['ankleBack', 'ankleOut', 'ankleIn', 'ankleFront', 'heelBackOut', 'heelBackIn', 'pinkyToeBaseTop', 'middleToeBaseTop', 'bigToeBaseTop'],
      enableFlipObject: true, cameraZoom: 1, freeZRot: false, threshold: +(q.get('th') || .85),
      scanSettings: { multiDetectionSearchSlotsRate: .5, multiDetectionMaxOverlap: .3, multiDetectionOverlapScaleXY: [.5, 1], multiDetectionEqualizeSearchSlotScale: true, multiDetectionForceSearchOnOtherSide: true, multiDetectionForceChirality: 1, disableIsRightHandNNEval: true, overlapFactors: [1, 1, 1], translationScalingFactors: [.3, .3, 1], nScaleLevels: 2, scale0Factor: .5 },
      VTOCanvas: $('ARC'), handTrackerCanvas: $('HTC'), NNsPaths: [nn], videoSettings: { videoElement }, maxHandsDetected: 2,
      stabilizationSettings: { NNSwitchMask: { isRightHand: false, isFlipped: false } }, landmarksStabilizerSpec: { minCutOff: .001, beta: 5 },
      callbackTrack: st => {
        const on = [].concat(st).some(d => d.isDetected); on ? (seen++, lost = 0) : lost++;
        $('hint').hidden = on || lost < 12;
        window.__adra = { seen, st };
        if (grab) { grab = false; const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = $('HTC').width; c.height = $('HTC').height; if (other) g.setTransform(-1, 0, 0, -1, c.width, c.height); g.drawImage($('HTC'), 0, 0); g.drawImage($('ARC'), 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); const w = c.width * .16, m = c.width * .04; AdraShoe.logo(g, c.width - m - w / 2, m + w * .4, w, '#fff'); c.toBlob(photo, 'image/jpeg', .92); }
      }
    });
    $('HTC').style.zIndex = 3; setup(three.renderer); three.renderer.toneMappingExposure = .9; three.scene.environment = AdraShoe.studio(three.renderer);
    const occ = new THREE.ShaderMaterial({ vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(0.);}', colorWrite: false, side: THREE.DoubleSide });
    for (const left of [false, true]) {
      const s = AdraShoe.build({ left, panel, res: .5 }); arShoes.push(s); s.traverse(o => { if (o.material && o.material.bumpMap) o.material.bumpScale *= FIT.scale; });
      // boldir: krasovkaning oyoq orqasida qoladigan qismini yashiradi
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(5, 2.6, 34, 24, 1, true), occ); leg.rotation.x = Math.PI / 2; leg.scale.z = 1.22; leg.position.set(0, 5.7, 25.5); leg.renderOrder = -1e6; leg.frustumCulled = false;
      const w = new THREE.Group(); w.add(s, leg); w.scale.setScalar(FIT.scale); w.position.set(0, FIT.y, FIT.z);
      (left ? three.trackersLeft : three.trackersRight).forEach((t, i) => t.add(i ? w.clone() : w));
    }
    const sun = new THREE.DirectionalLight('#fff', 1.1); sun.position.set(3, 10, 6); three.scene.add(sun); three.renderer.shadowMap.enabled = false;
    addEventListener('resize', () => { const [a, b] = fit(); H.resize(a, b); });
    $('msg').hidden = true; $('aui').hidden = $('hint').hidden = false;
  } catch (e) {
    console.log('ADRA', e); const s = String(e && (e.name || e.message) || e) + String(e);
    const inapp = /Instagram|FBAN|FBAV|Telegram/i.test(navigator.userAgent);
    if (/net|fetch/i.test(s)) say("Yuklab bo'lmadi", "Internetni tekshirib, qayta urinib ko'ring.", 1);
    else if (/GL|COMPATIB/i.test(s) && !/WEBCAM/i.test(s)) say("Bu telefon mos kelmadi", "Oyoqni kuzatish uchun yangiroq telefon yoki brauzer kerak.", 1);
    else say("Kamera ochilmadi", inapp ? "Havolani Chrome yoki Safari'da oching: ilova ichidagi brauzer kamerani to'sib qo'yadi." : "Brauzer sozlamalarida kameraga ruxsat bering yoki havolani Chrome yoki Safari'da oching.", 1);
  }
}
$('snap').onclick = () => grab = true;
let file;
function photo(b) { file = new File([b], 'adra.jpg', { type: 'image/jpeg' }); $('si').src = $('dl').href = URL.createObjectURL(b); $('share').hidden = !(navigator.canShare && navigator.canShare({ files: [file] })); $('shot').hidden = false; }
$('share').onclick = () => navigator.share({ files: [file] }).catch(() => {});
$('back').onclick = () => $('shot').hidden = true;
}
