/* Exporta el fondo animado cuadro por cuadro. Uso (desde la raíz del repo, con Playwright y ffmpeg instalados):
     node tools/fondo/exportar.cjs <carpeta-de-trabajo> [ancho] [alto] [escala] [fps] [segundos sueltos: 5,15,...]
   Con segundos sueltos solo guarda esos cuadros como PNG. Sin ellos, arma fondo-day1.mp4. */
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const [dir, w = 1920, h = 1080, esc = 2, fps = 30, sueltos] = process.argv.slice(2), raiz = path.resolve(__dirname, "../.."), HILOS = 4;
const mods = process.env.MODULOS; // carpeta node_modules con three y la fuente, si no hay acceso al CDN
const TIPO = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".mp4": "video/mp4", ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".woff2": "font/woff2" };
(async () => {
  fs.mkdirSync(path.join(dir, "cam"), { recursive: true }); fs.mkdirSync(path.join(dir, "f"), { recursive: true });
  execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", "7.5", "-t", "10", "-i", raiz + "/assets/video/kaax-recoleccion.mp4", "-vf", "hue=s=0,eq=contrast=1.12:brightness=-0.06", "-r", "30", "-q:v", "2", dir + "/cam/%03d.jpg"]);
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split("?")[0]), f = path.normalize(u.startsWith("/cam/") ? dir + u : raiz + u); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": TIPO[path.extname(f)] || "application/octet-stream" }); r.end(b); }); }).listen(0);
  await new Promise((k) => srv.once("listening", k));
  const total = 50 * fps, lista = sueltos ? sueltos.split(",").map(Number) : null; let hechos = 0; const t0 = Date.now();
  await Promise.all([...Array(lista ? 1 : HILOS)].map(async (_, k) => {
    const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +esc });
    p.on("console", (m) => /error|warn/.test(m.type()) && !/GL Driver|GPU stall/.test(m.text()) && console.log(m.text())); p.on("pageerror", (e) => console.log("ERROR", e.message));
    if (mods) await p.route("https://cdn.jsdelivr.net/npm/**", (r) => { const f = path.join(mods, r.request().url().split("/npm/")[1].replace(/@[\d.]+\//, "/")); r.fulfill({ body: fs.readFileSync(f), contentType: TIPO[path.extname(f)], headers: { "access-control-allow-origin": "*" } }); });
    await p.addInitScript((e) => { window.EXPORTAR = true; window.ESCALA = e; }, +esc);
    await p.goto(`http://localhost:${srv.address().port}/fondo/index.html`);
    await p.waitForFunction(() => window.dibujar, null, { timeout: 120000 });
    await p.evaluate(async () => { const c = await Promise.all([...Array(300)].map((_, i) => fetch(`/cam/${String(i + 1).padStart(3, "0")}.jpg`).then((r) => r.blob()).then(createImageBitmap))); window.CUADRO = (f) => c[Math.min(299, Math.floor(f * 30 + 1e-6))]; });
    const saca = async (t, f, tipo) => { const d = await p.evaluate(([t, tipo]) => { window.dibujar(t); return document.getElementById("fondo").toDataURL(tipo, .97); }, [t, tipo]); fs.writeFileSync(f, Buffer.from(d.split(",")[1], "base64")); };
    if (lista) for (const t of lista) await saca(t, `${dir}/t${t}.png`, "image/png");
    else for (let i = k; i < total; i += HILOS) { await saca(i / fps, `${dir}/f/${String(i).padStart(5, "0")}.jpg`, "image/jpeg"); if (++hechos % 100 === 0) console.log(hechos, "/", total, Math.round((Date.now() - t0) / 1000) + " s"); }
    await b.close();
  }));
  srv.close();
  if (!lista) execFileSync("ffmpeg", ["-v", "error", "-y", "-framerate", fps, "-i", dir + "/f/%05d.jpg", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", dir + "/fondo-day1.mp4"]);
})();
