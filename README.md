# DAY1Robotics — sitio web

Sitio estático (HTML, CSS y JS sin compilación) publicado en GitHub Pages: https://alexcarvjal.github.io/day1robotics/

**One day or DAY1**

## Estructura

```
index.html                   Película, El problema, Kaax, En campo, Nosotros, Misión, Equipo, Contacto
kaax.html                    Página del proyecto Kaax
privacidad.html              Aviso de privacidad
assets/css/styles.css        Estilos (tokens de color y tipografía al inicio del archivo)
assets/js/main.js            Navegación, animaciones de scroll, año del footer
assets/js/film.js            Película de la portada y sus textos sincronizados
assets/js/viewer.js          Visor 3D del modelo (three.js 0.160.0 desde jsDelivr)
assets/js/contact.js         Formulario: guarda los mensajes en Firebase
assets/js/firebase-config.js Datos públicos del proyecto de Firebase
firestore.rules              Reglas de seguridad de la base de datos
docs/FIREBASE.md             Guía para conectar el formulario
tools/build-film.sh          Monta la película a partir de los clips originales
assets/model/kaax.glb        Modelo 3D de Kaax (chasis Base V3), 2.4 MB
assets/img/, assets/video/   Imágenes en WebP, logotipo y videos
fondo/                       Fondo animado "Expediente DAY1" (independiente del sitio)
tema-claude/                 Tema "Expediente DAY1" para Claude Code (plugin, independiente del sitio)
tools/fondo/                 Exporta el fondo a video 4K o a un solo HTML
anterior/                    Versión anterior del sitio (diciembre de 2026), completa e independiente
```

La navegación y el footer están repetidos en `index.html`, `kaax.html` y `privacidad.html`: si cambias uno, cambia los otros.

## Ver en local

```bash
python -m http.server 8095
```

y abre http://localhost:8095. El visor 3D necesita servidor: no funciona abriendo el archivo con doble clic.

## Publicar en GitHub Pages

Sube el contenido de esta carpeta a la raíz de un repositorio y activa Pages en *Settings → Pages → Deploy from branch → main / (root)*. El archivo `.nojekyll` ya está incluido.

## Película de la portada

Está en `assets/video/intro-desktop.mp4` e `intro-mobile.mp4`. Para volver a montarla:

1. Junta en una carpeta **fuera del repositorio** los clips de Vecteezy [5144571](https://www.vecteezy.com/video/5144571), [36370674](https://www.vecteezy.com/video/36370674), [25176491](https://www.vecteezy.com/video/25176491), [25666517](https://www.vecteezy.com/video/25666517) y [2021647](https://www.vecteezy.com/video/2021647), más el video propio `IMG_0194.MOV`.
2. `tools/build-film.sh <carpeta-de-clips> assets/video` (necesita ffmpeg).
3. Si cambian las duraciones, ajusta `data-from`, `data-to` y `data-title-at` en `index.html`.

No subas los clips originales: la licencia prohíbe redistribuirlos sueltos y los videos del teléfono llevan la ubicación GPS. La licencia gratuita exige el crédito del footer.

## Fondo animado

`fondo/index.html` es un fondo de estilo agencia de inteligencia: mapa de México, Kaax en 3D y fichas que se desclasifican. Bucle de 50 s; `?t=20` lo abre en ese segundo. Los textos y cifras están en `ESCENAS`, al inicio de `fondo/fondo.js`. Las corrientes del mapa son ilustrativas.

```bash
node tools/fondo/exportar.cjs <carpeta-de-trabajo>                       # video 4K, 30 fps
node tools/fondo/empaquetar.cjs <carpeta-node_modules> fondo-day1.html   # un solo archivo sin internet
```

Mapa: Natural Earth (dominio público).

## Agregar un proyecto

En `index.html`, copia la sección `#proyectos` y crea su página a partir de `kaax.html`.
Regla: toda presentación de proyecto lleva **"One day or DAY1"** y la frase propia del proyecto.

## Datos que faltan

Están comentados en el HTML, no se ven en el sitio. Busca `Falta`: correo de contacto, LinkedIn y domicilio del responsable en el aviso de privacidad.

## Notas sobre el modelo 3D

`assets/model/kaax.glb` es el export de Onshape aligerado: se unieron las piezas por material (de 1,567 a 30 llamadas de dibujo), se quitaron coordenadas de textura que no se usaban y las normales van cuantizadas (`KHR_mesh_quantization`, compatible con three.js). Pasó de 6.5 MB a 2.4 MB sin cambiar la geometría.
