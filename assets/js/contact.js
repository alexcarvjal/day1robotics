/* DAY1Robotics — formulario de contacto.
   Guarda cada mensaje en la colección "mensajes" de Firestore. El SDK se descarga sólo al
   enviar, para no cargar peso a quien no usa el formulario. Las reglas (firestore.rules)
   repiten estos límites: el navegador valida por comodidad, el servidor por seguridad. */
import { firebaseConfig, appCheckKey } from "./firebase-config.js";

const SDK = "https://www.gstatic.com/firebasejs/13.5.1";
const TIMEOUT = 15000;
const form = document.querySelector("#contact-form");

let dbPromise;
function connect() {
  dbPromise ??= (async () => {
    const [{ initializeApp }, fs] = await Promise.all([
      import(`${SDK}/firebase-app.js`),
      import(`${SDK}/firebase-firestore-lite.js`),
    ]);
    const app = initializeApp(firebaseConfig);
    if (appCheckKey) {
      const { initializeAppCheck, ReCaptchaEnterpriseProvider } = await import(`${SDK}/firebase-app-check.js`);
      initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(appCheckKey), isTokenAutoRefreshEnabled: true });
    }
    return { fs, db: fs.getFirestore(app) };
  })().catch((err) => { dbPromise = undefined; throw err; });   // permite reintentar
  return dbPromise;
}

async function save(data) {
  const { fs, db } = await connect();
  await fs.addDoc(fs.collection(db, "mensajes"), { ...data, creado: fs.serverTimestamp() });
}

const withTimeout = (p) => Promise.race([
  p, new Promise((_, no) => setTimeout(() => no(new Error("timeout")), TIMEOUT)),
]);

form?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const status = form.querySelector(".form-status");
  const button = form.querySelector("button[type=submit]");
  if (button.disabled) return;

  const f = new FormData(form);
  const data = {};
  for (const k of ["nombre", "correo", "mensaje"]) {
    data[k] = String(f.get(k) ?? "").trim();
    if (!data[k]) {   // "required" acepta espacios; aquí no
      status.textContent = "Completa todos los campos para enviar tu mensaje.";
      form.elements[k].focus();
      return;
    }
  }
  if (!firebaseConfig.projectId) {
    status.textContent = "El formulario todavía no está activo. Escríbenos por Instagram: @day1robotics.";
    return;
  }

  button.disabled = true;
  status.textContent = "Enviando…";
  try {
    if (!f.get("sitio_web")) await withTimeout(save(data));   // campo trampa: sólo lo llena un bot
    form.reset();
    status.textContent = "Recibimos tu mensaje. Te respondemos por correo.";
  } catch (err) {
    console.warn("Contacto:", err);
    status.textContent = "No pudimos confirmar el envío. Revisa tu conexión e intenta de nuevo; tu mensaje sigue aquí.";
  } finally {
    button.disabled = false;
  }
});
