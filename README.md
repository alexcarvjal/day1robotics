# DAY1Robotics — sitio web

Sitio estático (HTML, CSS y JS sin compilación) publicado en GitHub Pages: https://alexcarvjal.github.io/day1robotics/

**One day or DAY1**

## Estructura

```
index.html                   Película, El problema, Kaax, En campo, Nosotros, Misión, Equipo, Contacto
kaax.html                    Página del proyecto Kaax
assets/css/styles.css        Estilos (tokens de color y tipografía al inicio del archivo)
assets/js/main.js            Navegación, animaciones de scroll, año del footer
assets/js/film.js            Película de la portada y sus textos sincronizados
assets/js/viewer.js          Visor 3D del modelo (three.js 0.160.0 desde jsDelivr)
assets/js/contact.js         Formulario: guarda los mensajes en Firebase
assets/js/firebase-config.js Datos del proyecto de Firebase (vacíos = formulario inactivo)
firestore.rules              Reglas de seguridad de la base de datos
docs/FIREBASE.md             Guía para conectar el formulario
tools/build-film.sh          Monta la película a partir de los clips originales
assets/model/kaax.glb        Modelo 3D de Kaax (chasis Base V3), 2.4 MB
assets/img/, assets/video/   Imágenes en WebP, logotipo y videos
```

La navegación y el footer están repetidos en `index.html` y `kaax.html`: si cambias uno, cambia el otro.

## Ver en local

```bash
python -m http.server 8095
```

y abre http://localhost:8095. El visor 3D necesita servidor: no funciona abriendo el archivo con doble clic.

## Publicar en GitHub Pages

Sube el contenido de esta carpeta a la raíz de un repositorio y activa Pages en *Settings → Pages → Deploy from branch → main / (root)*. El archivo `.nojekyll` ya está incluido.

## Película de la portada

Mientras `data-desktop` y `data-mobile` estén vacíos en `index.html`, la portada muestra la foto de Kaax con el titular. Para activarla:

1. Descarga de Vecteezy, con tu cuenta y licencia gratuita, los clips [5144571](https://www.vecteezy.com/video/5144571), [36370674](https://www.vecteezy.com/video/36370674), [25176491](https://www.vecteezy.com/video/25176491), [25666517](https://www.vecteezy.com/video/25666517) y [2021647](https://www.vecteezy.com/video/2021647). Ponlos en una carpeta **fuera del repositorio** junto con la foto IMG_0195 de Drive, guardada como `kaax.jpg`.
2. `tools/build-film.sh <carpeta-de-clips> assets/video` (necesita ffmpeg).
3. En `index.html`, pon `data-desktop="assets/video/intro-desktop.mp4"` y `data-mobile="assets/video/intro-mobile.mp4"`, y descomenta el crédito del footer. La licencia gratuita lo exige.

Los clips sueltos no se suben: la licencia prohíbe redistribuirlos.

## Agregar un proyecto

En `index.html`, copia la sección `#proyectos` y crea su página a partir de `kaax.html`.
Regla: toda presentación de proyecto lleva **"One day or DAY1"** y la frase propia del proyecto.

## Datos que faltan

Están comentados en el HTML, no se ven en el sitio. Busca `Falta`: correo de contacto y LinkedIn.

## Notas sobre el modelo 3D

`assets/model/kaax.glb` es el export de Onshape aligerado: se unieron las piezas por material (de 1,567 a 30 llamadas de dibujo), se quitaron coordenadas de textura que no se usaban y las normales van cuantizadas (`KHR_mesh_quantization`, compatible con three.js). Pasó de 6.5 MB a 2.4 MB sin cambiar la geometría.
