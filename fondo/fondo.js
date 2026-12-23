/* DAY1Robotics — fondo animado "Expediente DAY1".
   Todo el dibujo es función del tiempo t (0–50 s), así que el bucle cierra sin corte
   y el mismo código sirve en vivo y para exportar video (ver tools/fondo/).
   Los datos de cada escena están en ESCENAS; los colores, en C. */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const T = 50, FASE = 10;                       // duración del bucle y de cada escena
const C = { ink: "#0a0b0b", land: "#141717", land2: "#0e1010", paper: "#f2efe8", muted: "#a4a8a5", acc: "#3fc8ba" };
const F = (w, s) => `${w} ${s}px "Inter Tight", system-ui, sans-serif`;
const src = (id, url) => window.RECURSOS?.[id] ?? url;   // la versión de un solo archivo trae todo incrustado

// Sin fetch para lo incrustado: algunas páginas anfitrionas lo bloquean.
const binario = async (id, url) => window.RECURSOS?.[id] ? Uint8Array.from(atob(window.RECURSOS[id].split(",")[1]), (c) => c.charCodeAt(0)).buffer : (await fetch(url)).arrayBuffer();

/* Las cifras y sus fuentes son las publicadas en el sitio (index.html y kaax.html).
   Coordenadas aproximadas a una décima de grado. La del entorno privado no se publica. */
const ESCENAS = [
  { at: [-87.1, 20.7], coord: "20.7° N, 87.1° O", sitio: "Quintana Roo", tipo: "Objetivo", titulo: "Sargazo", cifra: "156,631 t",
    texto: ["recolectadas en 2026, récord histórico.", "Solo el 16.4 % se recogió en el mar."], fuente: "SEMA Quintana Roo, 4 de noviembre de 2026" },
  { at: [-99.4, 20.1], coord: "20.1° N, 99.4° O", sitio: "Presa Endhó, Hidalgo", tipo: "Objetivo", titulo: "Lirio acuático", cifra: "65 %",
    texto: ["de la presa estaba cubierta el 16 de", "diciembre de 2026: 817 hectáreas."], fuente: "Monitoreo de la UAM, La Jornada Hidalgo" },
  { at: [-99.3, 19.7], coord: "19.7° N, 99.3° O", sitio: "Presa La Concepción", tipo: "Operación", titulo: "Kaax en agua abierta",
    texto: ["Flotó, se desplazó y se mantuvo", "sellado en todas las pruebas."], camara: "foto" },
  { at: [-93.6, 24.3], secreto: true, sitio: "Entorno privado", tipo: "Operación", titulo: "Entre alga flotante",
    texto: ["Prueba de recolección,", "noviembre de 2026."], camara: "video" },
  { at: [-102.2, 23.6], todo: true, sitio: "México", tipo: "Agentes", agentes: [
      ["D", "Diego", "Hardware, firmware y control de la flota"],
      ["A", "Alejandro", "Área comercial, logística e investigación"],
      ["Y", "Yael", "Diseño mecánico y desarrollo"]] },
];
const HECHOS = [["Estado", "Prototipo validado en agua"], ["Propulsión", "100 % eléctrica"], ["Control", "Teleoperado"], ["Captación", "Modular"]];
// Recuadro de Kaax en el video, un punto por segundo (x, y, ancho, alto sobre 480×270).
const PISTA = [[165,35,270,155],[172,78,232,140],[158,90,215,134],[132,80,220,128],[116,68,216,120],[126,68,196,100],[136,74,180,86],[138,74,174,88],[112,68,166,84],[78,64,182,94]];

const cv = document.getElementById("fondo"), g = cv.getContext("2d", { alpha: false });
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x) => { x = clamp(x); return x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2; };
const out = (x) => 1 - (1 - clamp(x)) ** 4;
const lerp = (a, b, k) => a + (b - a) * k;
const rnd = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const img = (u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });

/* ---------- Lienzo y mapa ---------- */
let S = 1, W = 1920, H = 1080, vertical = false, K = 40, base, trama = [], corrientes = [], mapa;
const merc = (la) => Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360)) * 180 / Math.PI;
const px = ([lo, la]) => vertical
  ? [W * .5 + (lo + 101.5) * K, H * .43 - (merc(la) - merc(23)) * K]
  : [W * .535 + (lo + 99) * K, H * .41 - (merc(la) - merc(22)) * K];

function trazar(c, anillos) {
  c.beginPath();
  for (const r of anillos) { r.forEach((p, i) => { const [x, y] = px(p); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); }
}

/* Corrientes: el campo sigue las corrientes reales (Caribe → Yucatán → Golfo → Florida; California hacia el sur). */
const GUIAS = [
  [[-52,11],[-62,13],[-70,14.5],[-77,15.5],[-82,17.5],[-85.3,19.8],[-86,22],[-87.3,24.6],[-86,26.6],[-84.3,24.6],[-81,24],[-79.6,27],[-78,32]],
  [[-80,16.6],[-84,18],[-86.6,19.4],[-87.2,20.6]],
  [[-87.5,24.5],[-91,25.5],[-95,24.5],[-96.5,22],[-94.5,20],[-91.5,21],[-90,23.5]],
  [[-128,40],[-122,33],[-117,27],[-113,22],[-117,17.5],[-126,14],[-142,12]],
  [[-84,8],[-92,12],[-99,15],[-105,18],[-109,21],[-113,20]],
  [[-60,22],[-68,22.5],[-74,24.5],[-78,28],[-76,33]],
].map((l) => l.slice(1).map((b, i) => { const a = l[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, b, d, u: [(b[0] - a[0]) / d, (b[1] - a[1]) / d] }; })).flat();
function campo(x, y) {
  let vx = -.10, vy = -.03;
  for (const s of GUIAS) {
    const k = clamp(((x - s.a[0]) * s.u[0] + (y - s.a[1]) * s.u[1]) / s.d);
    const e = Math.exp(-(((x - lerp(s.a[0], s.b[0], k)) ** 2 + (y - lerp(s.a[1], s.b[1], k)) ** 2) / 7));
    vx += s.u[0] * e; vy += s.u[1] * e;
  }
  const m0 = Math.min(1, Math.hypot(vx, vy)); vx += .16 * m0 * Math.sin(y * 1.1 + x * .35); vy += .16 * m0 * Math.cos(x * .9 - y * .4);
  const m = Math.hypot(vx, vy) || 1; return [vx / m, vy / m];
}

function preparar() {
  const w = innerWidth, h = innerHeight, d = window.ESCALA ?? Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(w * d); cv.height = Math.round(h * d);
  vertical = h > w * 1.1;
  S = vertical ? Math.min(cv.width / 1080, cv.height / 1920) : Math.min(cv.width / 1920, cv.height / 1080);
  W = cv.width / S; H = cv.height / S;
  K = vertical ? 32 : 40 * Math.max(1, W / 1920 * .9, H / 1080 * .9);

  // Máscara de tierra a baja resolución para sembrar corrientes y la trama de México.
  const mk = (anillos) => { const m = document.createElement("canvas"); m.width = W; m.height = H; const c = m.getContext("2d", { willReadFrequently: true }); trazar(c, anillos); c.fill("evenodd"); const a = c.getImageData(0, 0, m.width, m.height); return (x, y) => x >= 0 && y >= 0 && x < a.width && y < a.height && a.data[((y | 0) * a.width + (x | 0)) * 4 + 3] > 90; };
  const enMx = mk(mapa.mx), enResto = mk(mapa.rest);
  trama = [];
  for (let y = 4, f = 0; y < H; y += 8, f++) for (let x = f % 2 ? 4 : 8.5; x < W; x += 9) if (enMx(x, y)) trama.push([x, y, rnd(x * 3.1 + y)]);

  const inv = (x, y) => { // inversa de px
    const lo = vertical ? (x - W * .5) / K - 101.5 : (x - W * .535) / K - 99;
    const m = vertical ? merc(23) - (y - H * .43) / K : merc(22) - (y - H * .41) / K;
    return [lo, (Math.atan(Math.exp(m * Math.PI / 180)) - Math.PI / 4) * 360 / Math.PI];
  };
  corrientes = [];
  const N = Math.round(W * H / 1250);
  for (let i = 0; i < N; i++) {
    const X = rnd(i + .3) * (W + 200) - 100, Y = rnd(i * 1.7 + 9) * (H + 200) - 100;
    let [x, y] = inv(X, Y); const pts = [];
    for (let j = 0; j < 64; j++) {
      const [sx, sy] = px([x, y]);
      if (enMx(sx, sy) || enResto(sx, sy)) break;
      pts.push(sx, sy);
      const [vx, vy] = campo(x, y); x += vx * .13; y += vy * .13;
    }
    if (pts.length < 32) continue;
    { // descarta remolinos cerrados: avanzan poco para lo que recorren
      let largo = 0; for (let j = 2; j < pts.length; j += 2) largo += Math.hypot(pts[j] - pts[j - 2], pts[j + 1] - pts[j - 1]);
      const m = pts.length; if (Math.hypot(pts[m - 2] - pts[0], pts[m - 1] - pts[1]) < largo * .3) continue;
    }
    // Resalta lo que llega a la costa de Quintana Roo.
    const [qx, qy] = px([-87, 20.4]); const n = pts.length;
    const cerca = Math.hypot(pts[n - 2] - qx, pts[n - 1] - qy) < K * 1.9;
    corrientes.push({ p: pts, n: n / 2, v: 4 + Math.floor(rnd(i + 5) * 4), o: rnd(i + 77), cerca, a: .3 + rnd(i + 31) * .45 });
  }

  base = document.createElement("canvas"); base.width = cv.width; base.height = cv.height;
  const c = base.getContext("2d"); c.fillStyle = C.ink; c.fillRect(0, 0, base.width, base.height); c.scale(S, S);
  c.strokeStyle = "rgba(242,239,232,.05)"; c.lineWidth = 1;
  for (let lo = -150; lo <= -50; lo += 5) { const x = px([lo, 0])[0]; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
  for (let la = -5; la <= 50; la += 5) { const y = px([0, la])[1]; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  c.lineJoin = "round";
  trazar(c, mapa.rest); c.fillStyle = C.land2; c.fill(); c.strokeStyle = "rgba(242,239,232,.15)"; c.lineWidth = .9; c.stroke();
  trazar(c, mapa.mx); c.fillStyle = C.land; c.fill(); c.strokeStyle = "rgba(242,239,232,.6)"; c.lineWidth = 1.3; c.stroke();
}

/* ---------- Kaax en 3D: mitad plano, mitad sólido, con un corte que lo recorre ---------- */
const K3 = { listo: false };
async function cargarKaax() {
  const r = K3.r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.localClippingEnabled = true; r.outputColorSpace = THREE.SRGBColorSpace;
  const e = K3.e = new THREE.Scene(), cam = K3.cam = new THREE.PerspectiveCamera(21.5, 1.6, .1, 50);
  cam.position.set(0, 1.5, 4.1); cam.lookAt(0, -.02, 0);
  e.add(new THREE.HemisphereLight(0xffffff, 0x101414, .42));
  const key = new THREE.DirectionalLight(0xfff6e8, 1.75); key.position.set(4, 6, 4); e.add(key);
  const rim = new THREE.DirectionalLight(0x3fc8ba, 1.7); rim.position.set(-5, 2, -4); e.add(rim);
  const piv = K3.piv = new THREE.Group(); e.add(piv);
  const m = (await new GLTFLoader().parseAsync(await binario("kaax", "../assets/model/kaax.glb"), "")).scene;
  m.rotation.x = -Math.PI / 2;
  const sp = new THREE.Box3().setFromObject(m).getBoundingSphere(new THREE.Sphere());
  m.scale.setScalar(1 / sp.radius); m.position.copy(sp.center).multiplyScalar(-1 / sp.radius); piv.add(m); piv.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(m); K3.bb = bb;
  K3.p1 = new THREE.Plane(); K3.p2 = new THREE.Plane();
  const mallas = []; m.traverse((o) => o.isMesh && mallas.push(o));
  const linea = new THREE.LineBasicMaterial({ color: 0xf2efe8, transparent: true, opacity: .9, clippingPlanes: [K3.p2] });
  const relleno = new THREE.MeshBasicMaterial({ color: 0x0c0e0e, clippingPlanes: [K3.p2], polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  for (const o of mallas) {
    const l = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 32), linea); o.add(l);
    const f = new THREE.Mesh(o.geometry, relleno); o.add(f);
    o.material = o.material.clone(); o.material.clippingPlanes = [K3.p1]; o.material.side = THREE.DoubleSide;
  }
  // Ondas en la línea de flotación.
  K3.ondas = [0, 1, 2, 3].map(() => {
    const q = []; for (let i = 0; i < 96; i++) { const a = i / 96 * Math.PI * 2; q.push(Math.cos(a), 0, Math.sin(a)); }
    const b = new THREE.BufferGeometry(); b.setAttribute("position", new THREE.Float32BufferAttribute(q, 3));
    const o = new THREE.LineLoop(b, new THREE.LineBasicMaterial({ color: 0x3fc8ba, transparent: true })); e.add(o); return o;
  });
  // Marco del corte.
  const alto = bb.max.y - bb.min.y, ancho = bb.max.z - bb.min.z;
  const q = [[-1,-1],[1,-1],[1,1],[-1,1]].flatMap(([z, y]) => [0, (bb.max.y + bb.min.y) / 2 + y * alto * .5, z * ancho * .54]);
  const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.Float32BufferAttribute(q, 3));
  K3.marco = new THREE.LineLoop(bg, new THREE.LineBasicMaterial({ color: 0x3fc8ba })); piv.add(K3.marco);
  K3.listo = true;
}
function dibujarKaax(t, x, y, w, h) {
  if (!K3.listo) return;
  const pw = Math.round(w * S), ph = Math.round(h * S);
  if (K3.pw !== pw || K3.ph !== ph) { K3.r.setPixelRatio(1); K3.r.setSize(K3.pw = pw, K3.ph = ph, false); K3.cam.aspect = w / h; K3.cam.updateProjectionMatrix(); }
  const { piv, bb } = K3;
  piv.rotation.y = -.65 + t / T * Math.PI * 2; piv.position.y = Math.sin(t / T * Math.PI * 2 * 10) * .012; piv.rotation.z = Math.sin(t / T * Math.PI * 2 * 7) * .012;
  piv.updateMatrixWorld(true);
  const s = .5 - .5 * Math.cos(t / T * Math.PI * 2 * 4);           // 4 recorridos por bucle
  const cx = lerp(lerp(bb.min.x, bb.max.x, .22), bb.max.x * 1.06, s);
  K3.p1.set(new THREE.Vector3(-1, 0, 0), cx).applyMatrix4(piv.matrixWorld);
  K3.p2.set(new THREE.Vector3(1, 0, 0), -cx).applyMatrix4(piv.matrixWorld);
  K3.marco.position.x = cx;
  K3.ondas.forEach((o, i) => { const k = (t / 10 + i / 4) % 1; o.scale.set(.75 + k * 1.1, 1, .75 + k * 1.1); o.position.y = bb.min.y * .62; o.material.opacity = .62 * Math.sin(k * Math.PI) ** 1.5; });
  K3.r.render(K3.e, K3.cam);
  g.drawImage(K3.r.domElement, x, y, w, h);
}

/* ---------- Texto censurado: una barra tapa cada línea y se retira ---------- */
function linea(txt, x, y, font, color, k, fin = 0, barra = C.paper) {
  // k: 0 nada · 0–.4 entra la barra · .4–1 se retira y queda el texto; fin: 0–1 la barra vuelve y se va
  if (k <= 0 || fin >= 1) return 0;
  g.font = font; const s = parseFloat(font.split(" ")[1]), w = g.measureText(txt).width, top = y - s * .8, alto = s * 1.02;
  const entra = ease(k / .4), sale = ease((k - .4) / .6), v = ease(fin / .5), q = ease((fin - .5) / .5);
  g.save();
  if (sale > 0 && v < 1) {
    g.beginPath(); g.rect(x - 4, top - s * .3, (w + 8) * (fin ? 1 - v : sale), s * 1.7); g.clip();
    g.fillStyle = color; g.fillText(txt, x, y);
  }
  g.restore(); g.fillStyle = barra;
  if (fin > 0) g.fillRect(x + w * (1 - v), top, w * Math.max(0, v - q), alto);
  else if (sale < 1) g.fillRect(x + w * sale, top, w * Math.max(0, entra - sale), alto);
  return w;
}
const plano = (txt, x, y, font, color, a = 1) => { g.globalAlpha = a; g.font = font; g.fillStyle = color; g.fillText(txt, x, y); g.globalAlpha = 1; };

let logo, foto, video;
/* Emblema: el logotipo dentro de un anillo de texto que da una vuelta por bucle. */
function emblema(cx, cy, r, t) {
  g.save(); g.translate(cx, cy);
  g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = C.ink; g.fill();
  g.strokeStyle = C.paper; g.lineWidth = 1.6; g.stroke();
  g.lineWidth = 1; g.beginPath(); g.arc(0, 0, r * .74, 0, 7); g.stroke();
  const txt = "DAY1ROBOTICS  ·  MÉXICO  ·  ONE DAY OR DAY1  ·  AGUAS LIMPIAS  ·  "; g.font = F(600, r * .135); g.fillStyle = C.paper;
  g.textAlign = "center"; g.rotate(t / T * Math.PI * 2);
  const an = [...txt].map((c) => g.measureText(c).width), tot = an.reduce((a, b) => a + b, 0);
  let ac = 0; [...txt].forEach((c, i) => { const a = (ac + an[i] / 2) / tot * Math.PI * 2; ac += an[i]; g.save(); g.rotate(a); g.fillText(c, 0, -r * .825); g.restore(); });
  g.restore(); g.textAlign = "left";
  const lw = r * 1.08, lh = lw * logo.height / logo.width; g.drawImage(logo, cx - lw / 2, cy - lh / 2, lw, lh);
}
function sello(x, y, t) {
  const k = clamp((t - 21.6) / .22), f = clamp((t - 48.2) / .8); if (k <= 0 || f >= 1) return;  // cae al validar en agua
  g.save(); g.translate(x, y); g.rotate(-.13); const z = lerp(1.7, 1, out(k)); g.scale(z, z); g.globalAlpha = k * (1 - f) * .95;
  g.font = F(750, 30); const a = "Desclasificado", w = g.measureText(a).width + 36;
  g.strokeStyle = g.fillStyle = C.acc; g.lineWidth = 3.5; g.strokeRect(-w / 2, -30, w, 58); g.lineWidth = 1.2; g.strokeRect(-w / 2 + 6, -24, w - 12, 46);
  g.textAlign = "center"; g.fillText(a, 0, 9); g.restore(); g.textAlign = "left";
}
function esquinas(x, y, w, h, l, col, lw) {
  g.strokeStyle = col; g.lineWidth = lw; g.beginPath();
  for (const [a, b, i, j] of [[x, y, 1, 1], [x + w, y, -1, 1], [x + w, y + h, -1, -1], [x, y + h, 1, -1]]) { g.moveTo(a + i * l, b); g.lineTo(a, b); g.lineTo(a, b + j * l); }
  g.stroke();
}

function dibujar(t) {
  t = ((t % T) + T) % T;
  const n = Math.floor(t / FASE), f = t - n * FASE, e = ESCENAS[n], ant = ESCENAS[(n + ESCENAS.length - 1) % ESCENAS.length];
  const fin = clamp((f - 9.1) / .9);
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(base, 0, 0); g.setTransform(S, 0, 0, S, 0, 0); g.textBaseline = "alphabetic";

  // Corrientes
  g.lineCap = "round";
  const calor = n === 0 ? clamp(f / 1.5) * (1 - fin) : 0;
  for (const c of corrientes) {
    const s = (t / T * c.v + c.o) % 1, L = 15, cab = s * (c.n + L), ap = Math.sin(Math.PI * s) ** .6;
    for (let k = 0; k < 3; k++) {
      const a = Math.max(0, cab - L * (1 - k / 3)), b = Math.min(c.n - 1, cab - L * (1 - (k + 1) / 3)); if (b <= a) continue;
      const P = (q) => { const i = Math.min(c.n - 2, q | 0), r = q - i; return [lerp(c.p[i * 2], c.p[i * 2 + 2], r), lerp(c.p[i * 2 + 1], c.p[i * 2 + 3], r)]; };
      g.beginPath(); g.moveTo(...P(a)); for (let i = Math.ceil(a); i < b; i++) g.lineTo(c.p[i * 2], c.p[i * 2 + 1]); g.lineTo(...P(b));
      g.globalAlpha = clamp((c.a + (c.cerca ? .3 + .4 * calor : 0)) * ap * (k + 1) / 3); g.strokeStyle = c.cerca ? C.acc : "#8fa19e"; g.lineWidth = c.cerca ? 1.5 + calor * .8 : 1.15; g.stroke();
    }
  }
  g.globalAlpha = 1;

  // Trama de México: una onda sale del objetivo activo
  const via = ease(f / 1.5), A = px(ant.at), B = px(e.at), rx = lerp(A[0], B[0], via), ry = lerp(A[1], B[1], via);
  const R = (f - 1.2) * 190;
  g.fillStyle = C.paper;
  for (const [x, y, r] of trama) {
    const d = Math.hypot(x - B[0], y - B[1]); let a = .13 + r * .09;
    if (R > 0) a += .75 * Math.exp(-(((d - R) / 46) ** 2)) * clamp(1.25 - R / 1300);
    if (e.todo) a += .22 * clamp((f - 1.5) / 2) * (1 - fin);
    const z = 1.5 + a * 1.5; g.globalAlpha = a; g.fillRect(x - z / 2, y - z / 2, z, z);
  }
  g.globalAlpha = 1;

  // Sitios y retícula
  for (const s of ESCENAS) if (!s.secreto && !s.todo) { const [x, y] = px(s.at); g.fillStyle = C.paper; g.fillRect(x - 3, y - 3, 6, 6); }
  g.strokeStyle = "rgba(63,200,186,.3)"; g.lineWidth = 1; g.beginPath(); g.moveTo(0, ry); g.lineTo(W, ry); g.moveTo(rx, 0); g.lineTo(rx, H); g.stroke();
  const tam = (s) => s.todo ? [W - 56, H - 56] : [76, 76], ta = tam(ant), tb = tam(e), cierre = ant.todo || e.todo ? 1 : 1 + .5 * Math.sin(Math.PI * clamp(f / 1.5));
  const ctr = (s, q) => s.todo ? [W / 2, H / 2] : q, qa = ctr(ant, A), qb = ctr(e, B), ox = lerp(qa[0], qb[0], via), oy = lerp(qa[1], qb[1], via);
  const bw = lerp(ta[0], tb[0], via) * cierre, bh = lerp(ta[1], tb[1], via) * cierre;
  const PL = vertical ? { ficha: [70, 330], cam: [W - 560, 330, 490, 276], kaax: [W / 2 - 500, H - 740, 1000, 480], datos: [70, H - 150], sello: [W - 230, H - 175] }
    : { ficha: [W - 500, 96], cam: [W - 500, H - 400, 440, 248], kaax: [10, H - 640, 860, 500], datos: [64, H - 128], sello: [862, H - 140] };

  // Zonas de lectura: el mapa se apaga detrás del texto
  const sombra = (x, y, rx, ry, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(10,11,11,${a})`); q.addColorStop(.55, `rgba(10,11,11,${a * .85})`); q.addColorStop(1, "rgba(10,11,11,0)"); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
  sombra(PL.ficha[0] + 220, PL.ficha[1] + 150, vertical ? 620 : 460, vertical ? 300 : 340, .94);
  sombra(PL.kaax[0] + PL.kaax[2] / 2 - 20, PL.kaax[1] + PL.kaax[3] * .62, vertical ? 720 : 620, 400, .95);
  if (!vertical) { sombra(300, 150, 420, 240, 1); sombra(330, 155, 330, 110, 1); }

  esquinas(ox - bw / 2, oy - bh / 2, bw, bh, lerp(ant.todo ? 40 : 18, e.todo ? 40 : 18, via), C.acc, 2.4);
  if (!e.todo && f > 1.4) for (let i = 0; i < 2; i++) { const k = ((f - 1.4) / 2.4 + i / 2) % 1; g.globalAlpha = (1 - k) * .7 * (1 - fin); g.strokeStyle = C.acc; g.lineWidth = 1.4; g.beginPath(); g.arc(B[0], B[1], 6 + k * 62, 0, 7); g.stroke(); }
  g.globalAlpha = 1;
  if (!e.todo) {
    const lx = B[0] - 38, ly = B[1] + 66; sombra(lx + 90, ly + 8, 190, 62, .8 * clamp(f - 1) * (1 - fin)); const k = clamp((f - 1.3) / 1);
    linea(e.sitio, lx, ly, F(600, 21), C.paper, k, fin);
    if (e.secreto) { const w = 150 * ease((f - 1.6) / .5) * (1 - ease(fin)); g.fillStyle = C.paper; g.fillRect(lx, ly + 11, w, 19); }
    else linea(e.coord, lx, ly + 27, F(450, 18), C.muted, clamp((f - 1.6) / 1), fin);
  }

  // Emblema y expediente
  const ex = vertical ? 160 : 152, ey = vertical ? 175 : 158;
  emblema(ex, ey, 98, t);
  plano("Expediente 001", ex + 128, ey - 8, F(600, 34), C.paper); plano("Acceso restringido", ex + 128, ey + 24, F(450, 20), C.muted);

  // Ficha del objetivo
  let [x, y] = PL.ficha; const d = (s) => clamp((f - 1.2 - s) / 1.1);
  linea(e.tipo, x, y, F(500, 20), C.acc, d(0), fin, C.acc);
  if (e.agentes) e.agentes.forEach(([l, nombre, rol], i) => {
    const yy = y + 98 + i * 112, k = clamp((f - 1.4 - i * .35) / .5);
    plano(l, x, yy, F(700, 92), C.paper, k * (1 - fin)); const c = x + 84;
    linea(nombre, c, yy - 34, F(600, 34), C.paper, d(1.1 + i * .7), fin); linea(rol, c, yy - 2, F(450, 19), C.muted, d(1.4 + i * .7), fin);
  });
  else {
    linea(e.titulo, x, y + 50, F(600, 42), C.paper, d(.15), fin); let q = y + 96;
    if (e.cifra) { linea(e.cifra, x - 4, y + 152, F(650, 104), C.paper, d(.45), fin); q = y + 200; }
    e.texto.forEach((s, i) => linea(s, x, q + i * 30, F(450, 23), C.paper, d(.8 + i * .2), fin));
    if (e.fuente) linea(e.fuente, x, q + 72, F(450, 16.5), C.muted, d(1.3), fin);
  }

  // Cámara de campo
  if (e.camara) {
    const [cx, cy, cw, ch] = PL.cam, k = ease((f - 1.7) / .9) * (1 - ease(fin)), yy = vertical ? cy + 0 : cy;
    if (k > 0) {
      g.strokeStyle = "rgba(63,200,186,.55)"; g.lineWidth = 1.2; g.beginPath(); const X0 = B[0] + 38, X1 = cx + 30, Lh = X1 - X0, Lt = Lh + yy - B[1], L = Lt * k; g.moveTo(X0, B[1]); if (!vertical) { g.lineTo(X0 + Math.min(L, Lh), B[1]); if (L > Lh) g.lineTo(X1, B[1] + L - Lh); g.stroke(); }
      g.save(); g.beginPath(); g.rect(cx, yy + ch * (1 - k) / 2, cw, ch * k); g.clip(); g.fillStyle = "#000"; g.fillRect(cx, yy, cw, ch);
      const M = cw / 480; let caja;
      if (e.camara === "video") {
        const v = window.CUADRO ? window.CUADRO(f) : video; if (v) g.drawImage(v, cx, yy, cw, ch);
        const i = clamp((window.CUADRO ? f : video?.currentTime ?? f) - .5, 0, 8.999), a = i | 0, r = i - a; caja = PISTA[a].map((q, j) => lerp(q, PISTA[a + 1][j], r) * M);
      } else {
        const z = 1.06 + f * .02, iw = foto.width, sw = iw / z, sh = sw * ch / cw, sx = (iw - sw) * .7, sy = (foto.height - sh) * .92; g.drawImage(foto, sx, sy, sw, sh, cx, yy, cw, ch);
        const u = cw / sw; caja = [(400 * foto.width / 1100 - sx) * u, (372 * foto.width / 1100 - sy) * u, 460 * foto.width / 1100 * u, 215 * foto.width / 1100 * u];
      }
      const c = ease((f - 2.6) / .7); if (c > 0) { const p = 8 + (1 - c) * 60; g.globalAlpha = c; esquinas(cx + caja[0] - p, yy + caja[1] - p, caja[2] + p * 2, caja[3] + p * 2, 16, C.acc, 2.2); g.font = F(600, 17); const tw = g.measureText("Kaax").width; g.fillStyle = C.acc; g.fillRect(cx + caja[0] - p, yy + caja[1] - p - 25, tw + 14, 22); g.fillStyle = C.ink; g.fillText("Kaax", cx + caja[0] - p + 7, yy + caja[1] - p - 8.5); g.globalAlpha = 1; }
      g.restore(); g.strokeStyle = "rgba(242,239,232,.5)"; g.lineWidth = 1; g.strokeRect(cx, yy + ch * (1 - k) / 2, cw, ch * k);
    }
  }

  // Kaax
  dibujarKaax(t, ...PL.kaax);
  [x, y] = PL.datos;
  plano("Kaax", x - 4, y, F(700, 84), C.paper);
  g.font = F(700, 84); const kx = x + g.measureText("Kaax").width + 26;
  plano("One day or DAY1", kx, y - 32, F(600, 24), C.paper); plano("Limpiando las aguas de México desde el día uno", kx, y - 3, F(450, 19), C.muted);
  // Cada dato se vuelve a tapar por turnos: siempre hay uno en proceso de desclasificarse
  let fx = x;
  HECHOS.forEach(([a, b], i) => {
    plano(a, fx, y + 38, F(450, 16.5), C.muted); g.font = F(550, 19); const w = g.measureText(b).width;
    plano(b, fx, y + 63, F(550, 19), C.paper);
    const q = (t + 50 - i * 12.5 - 3) % 50, p = ease(q / .6) * (q < 6 ? 1 : 0), s = ease((q - 4) / .9); if (q < 6 && p > s) { g.fillStyle = C.paper; g.fillRect(fx - 3 + (w + 6) * s, y + 45, (w + 6) * (p - s), 23); }
    fx += Math.max(w, 80) + 38;
  });
  sello(...PL.sello, t);
}

/* ---------- Arranque ---------- */
[mapa, logo, foto] = await Promise.all([
  binario("mapa", "mapa.json").then((b) => JSON.parse(new TextDecoder().decode(b))),
  img(src("logo", "../assets/img/day1robotics-logo.png")), img(src("foto", "../assets/img/kaax-lago.webp")),
  document.fonts.load('600 20px "Inter Tight"').catch(() => {}),
]);
{ // la foto pasa a gris una sola vez
  const c = document.createElement("canvas"); c.width = foto.width; c.height = foto.height; const q = c.getContext("2d");
  q.filter = "grayscale(1) contrast(1.15) brightness(.85)"; q.drawImage(foto, 0, 0); foto = c;
}
preparar();
await cargarKaax().catch((e) => console.warn("Kaax 3D no disponible:", e));
window.dibujar = dibujar;

if (!window.EXPORTAR) {
  addEventListener("resize", () => { preparar(); });
  video = Object.assign(document.createElement("video"), { src: src("camara", "camara.mp4"), muted: true, playsInline: true, preload: "auto" });
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");
  let t = +new URLSearchParams(location.search).get("t") || 0, antes = performance.now() - 40;
  (function ciclo(ahora) {
    requestAnimationFrame(ciclo);
    if (ahora - antes < 30) return;              // unos 30 cuadros por segundo: suficiente y cuida la batería
    const dt = Math.max(0, Math.min(.1, (ahora - antes) / 1000 || 0)); antes = ahora;
    if (quieto.matches) t = 25; else t = (t + dt) % T;
    const f = t % FASE, activa = ESCENAS[Math.floor(t / FASE)].camara === "video";
    if (activa && video.paused && f < 9.5) { video.currentTime = f; video.play().catch(() => {}); } else if (!activa && !video.paused) video.pause();
    dibujar(t);
  })(performance.now());
}
