# DAY1Robotics — sitio web

Sitio estático (HTML, CSS y JS sin compilación) publicado en GitHub Pages: https://alexcarvjal.github.io/day1robotics/

**One day or DAY1**

## Estructura

```
index.html            Inicio, Nosotros, Misión, Proyectos, Equipo, Contacto
kaax.html             Página del proyecto Kaax
assets/css/styles.css Estilos (tokens de color y tipografía al inicio del archivo)
assets/js/main.js     Navegación, animaciones de scroll, año del footer, formulario
assets/js/viewer.js   Visor 3D del modelo (three.js 0.160.0 desde jsDelivr)
assets/model/kaax.glb Modelo 3D de Kaax (chasis Base V3), 2.4 MB
assets/img/           Imágenes en WebP y logotipo
assets/video/         Video de la prueba en presa
og-image.jpg, favicon-*.png, apple-touch-icon.png
```

La navegación y el footer están repetidos en `index.html` y `kaax.html`: si cambias uno, cambia el otro.

## Ver en local

```bash
python -m http.server 8095
```

y abre http://localhost:8095. El visor 3D necesita servidor: no funciona abriendo el archivo con doble clic.

## Publicar en GitHub Pages

Sube el contenido de esta carpeta a la raíz de un repositorio y activa Pages en *Settings → Pages → Deploy from branch → main / (root)*. El archivo `.nojekyll` ya está incluido.

## Agregar un proyecto

En `index.html`, sección `#proyectos`, hay una plantilla comentada de `<article class="project">`. Cópiala y crea su página a partir de `kaax.html`.
Regla: toda presentación de proyecto lleva **"One day or DAY1"** y la frase propia del proyecto.

## Marcadores pendientes

Busca `PENDIENTE` en el proyecto. Los visibles en pantalla usan la clase `.pending`.

| Dónde | Qué falta |
|---|---|
| `index.html` · Contacto | Correo de contacto |
| `index.html` · Contacto y footer de ambas páginas | Perfil de LinkedIn (u otras redes) |
| `index.html` · formulario | ID del servicio de envío (p. ej. Formspree) en `action="https://formspree.io/f/PENDIENTE"` |
| `kaax.html` · Ficha técnica K-17 a K-20 | Dimensiones, peso, velocidad máxima y autonomía de batería |

## Notas sobre el modelo 3D

`assets/model/kaax.glb` es el export de Onshape aligerado: se unieron las piezas por material (de 1,567 a 30 llamadas de dibujo), se quitaron coordenadas de textura que no se usaban y las normales van cuantizadas (`KHR_mesh_quantization`, compatible con three.js). Pasó de 6.5 MB a 2.4 MB sin cambiar la geometría.
