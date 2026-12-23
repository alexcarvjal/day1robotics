/* Une el fondo en un solo HTML que funciona sin internet y con doble clic. Uso:
     node tools/fondo/empaquetar.cjs <node_modules con esbuild, three y @fontsource-variable/inter-tight> <salida.html> */
const fs = require("fs"), path = require("path"), [mods, salida] = process.argv.slice(2), raiz = path.resolve(__dirname, "../.."), M = path.resolve(mods);
const uri = (f, t) => `data:${t};base64,${fs.readFileSync(f).toString("base64")}`;
const js = require(M + "/esbuild").buildSync({ entryPoints: [raiz + "/fondo/fondo.js"], bundle: true, minify: true, format: "esm", write: false, legalComments: "inline", charset: "utf8",
  alias: { "three/addons": M + "/three/examples/jsm", three: M + "/three/build/three.module.js" } }).outputFiles[0].text;
const R = { kaax: uri(raiz + "/assets/model/kaax.glb", "model/gltf-binary"), logo: uri(raiz + "/assets/img/day1robotics-logo.png", "image/png"), foto: uri(raiz + "/assets/img/kaax-lago.webp", "image/webp"),
  camara: uri(raiz + "/fondo/camara.mp4", "video/mp4"), mapa: uri(raiz + "/fondo/mapa.json", "application/json") };
const h = fs.readFileSync(raiz + "/fondo/index.html", "utf8")
  .replace(/<script type="importmap">[\s\S]*?<\/script>\n/, "")
  .replace(/https:\/\/cdn[^"]+woff2/, () => uri(M + "/@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal.woff2", "font/woff2"))
  .replace('<script type="module" src="fondo.js"></script>', () => `<script>window.RECURSOS=${JSON.stringify(R)}</script>\n<script type="module">${js.replace(/<\/script/g, "<\\/script")}</script>`);
fs.writeFileSync(salida, h); console.log(salida, (h.length / 1e6).toFixed(1) + " MB");
