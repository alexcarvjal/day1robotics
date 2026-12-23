/* DAY1Robotics — visor 3D del modelo de Kaax (three.js desde CDN, ver import map en el HTML).

   Contenedores admitidos:
     <div data-viewer="hero">   portada: gira lento y con el scroll; no se toca.
     <div data-viewer="orbit">  página de Kaax: el visitante lo gira con el ratón.

   - El GLB (assets/model/kaax.glb) se descarga una sola vez y se clona por visor.
   - Cada visor se crea al acercarse a la pantalla y deja de renderizar fuera de ella.
   - Con prefers-reduced-motion no hay giro automático.
   - Si WebGL o la descarga fallan, el contenedor conserva su imagen de respaldo. */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const MODEL_URL = "assets/model/kaax.glb";
// Onshape exporta con el eje largo en Y; girando -90° en X el catamarán queda flotando.
const MODEL_FIX_X = -Math.PI / 2;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const coarse = matchMedia("(pointer: coarse)").matches;

let modelPromise;
const loadModel = () => (modelPromise ??= new GLTFLoader().loadAsync(MODEL_URL).then((g) => g.scene));

function createViewer(host, mode) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(mode === "hero" ? 30 : 36, 1, 0.1, 100);
  camera.position.set(0, mode === "hero" ? 0.3 : 0.42, 1).normalize();

  // Luz sobria: relleno neutro, luz principal blanca y un contraluz con el acento teal.
  // En la portada la luz es más baja para que el titular mantenga contraste sobre el modelo.
  const hero = mode === "hero";
  scene.add(new THREE.HemisphereLight(0xffffff, 0x1a1d1d, hero ? 0.55 : 1.25));
  const key = new THREE.DirectionalLight(0xffffff, hero ? 1.5 : 2.2); key.position.set(4, 7, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0x3fc8ba, 1.4); rim.position.set(-5, 2, -4); scene.add(rim);

  const pivot = new THREE.Group();
  scene.add(pivot);
  const margin = mode === "hero" ? 0.98 : 1.1;

  // Aleja la cámara lo justo para que la esfera envolvente (radio 1) quepa a lo alto y a lo ancho.
  function frame() {
    const v = (camera.fov * Math.PI) / 180;
    const h = 2 * Math.atan(Math.tan(v / 2) * camera.aspect);
    camera.position.setLength(Math.max(1 / Math.sin(v / 2), 1 / Math.sin(h / 2)) * margin);
    camera.lookAt(0, 0, 0);
  }
  function resize() {
    const r = host.getBoundingClientRect();
    if (!r.width || !r.height) return;
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    camera.updateProjectionMatrix();
    frame();
  }
  new ResizeObserver(resize).observe(host);
  resize();

  // Normaliza por la esfera envolvente (no cambia al girar): el modelo nunca se recorta.
  // En la portada el modelo va en un solo material grafito: el titular blanco se lee encima.
  const graphite = hero && new THREE.MeshStandardMaterial({ color: 0x4a5151, metalness: 0.35, roughness: 0.5 });

  function place(obj) {
    if (graphite) obj.traverse((m) => { if (m.isMesh) m.material = graphite; });
    obj.rotation.x = MODEL_FIX_X;
    const sphere = new THREE.Box3().setFromObject(obj).getBoundingSphere(new THREE.Sphere());
    const k = 1 / (sphere.radius || 1);
    obj.scale.setScalar(k);
    obj.position.copy(sphere.center).multiplyScalar(-k);
    pivot.add(obj);
  }

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(host);

  let tick;
  if (mode === "hero") {
    // Gira con el progreso del scroll a través de la portada, más una deriva lenta.
    let target = 0, current = 0;
    const progress = () => {
      const r = host.getBoundingClientRect();
      target = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
    };
    addEventListener("scroll", progress, { passive: true });
    progress();
    tick = () => {
      current += (target - current) * 0.08;
      const drift = reduced ? 0 : performance.now() * 0.00006;
      pivot.rotation.y = -0.7 + current * Math.PI * 0.9 + drift;
      pivot.rotation.x = 0.08 + current * 0.25;
      pivot.position.y = 0.2 - current * 0.4;
    };
  } else {
    const ctrl = new OrbitControls(camera, renderer.domElement);
    ctrl.enableDamping = true;
    ctrl.enablePan = false;
    ctrl.enableZoom = false;          // la rueda sigue desplazando la página
    ctrl.enabled = !coarse;           // en táctil, arrastrar debe seguir haciendo scroll
    ctrl.autoRotate = !reduced;
    ctrl.autoRotateSpeed = 0.8;
    ctrl.minPolarAngle = 0.25;
    ctrl.maxPolarAngle = Math.PI * 0.8;
    renderer.domElement.addEventListener("pointerdown", () => { ctrl.autoRotate = false; }, { once: true });
    renderer.domElement.style.touchAction = coarse ? "pan-y" : "none";
    tick = () => ctrl.update();
  }

  renderer.setAnimationLoop(() => {
    if (!visible) return;
    tick();
    renderer.render(scene, camera);
  });

  loadModel()
    .then((model) => { place(model.clone(true)); host.classList.add("is-ready"); })
    .catch((err) => { console.warn("Kaax 3D: no se pudo cargar el modelo", err); renderer.setAnimationLoop(null); renderer.domElement.remove(); });
}

// Crea cada visor al acercarse a la pantalla (la portada queda visible de inmediato).
const hosts = document.querySelectorAll("[data-viewer]");
const webgl = (() => { try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; } })();
if (webgl) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      createViewer(e.target, e.target.dataset.viewer);
    });
  }, { rootMargin: "300px 0px" });
  hosts.forEach((h) => io.observe(h));
}
