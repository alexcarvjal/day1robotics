/* DAY1Robotics — película de la portada.

   El <video> no trae src en el HTML: aquí se elige la versión horizontal o vertical y
   se carga una sola. Los textos (.film__line) son HTML y aparecen según data-from / data-to,
   en segundos del video.

   Estados en data-state de .film:
     static   se ve el titular sobre la imagen fija. Es el estado inicial y el de respaldo:
              sin JS, sin archivo de video, con error de carga o con autoplay bloqueado.
     playing  corre la película; el titular espera.
     paused   pausada por el visitante.
   Arranca sola cada vez que se entra a la página, en cuanto la portada está a la vista.
   Con prefers-reduced-motion o ahorro de datos empieza en static y se ofrece "Ver película". */

const film = document.querySelector(".film");
const video = film?.querySelector("video");
const vertical = matchMedia("(max-width: 700px) and (orientation: portrait)").matches;
const src = video && (vertical ? video.dataset.mobile : video.dataset.desktop);

if (film && src) {
  const lines = [...film.querySelectorAll(".film__line")].map((el) => ({
    el, from: parseFloat(el.dataset.from), to: parseFloat(el.dataset.to),
  }));
  const btnPause = film.querySelector("[data-film-pause]");
  const btnSkip = film.querySelector("[data-film-skip]");
  const btnPlay = film.querySelector("[data-film-play]");
  const titleAt = parseFloat(film.dataset.titleAt);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData;
  let autoStart = !calm;   // pendiente de arrancar sola; ocurre una vez por carga
  // Con un enlace a otra sección (#equipo), el navegador pasa un instante por la portada
  // antes de bajar: ese instante no cuenta como estar a la vista.
  const target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
  let passing = Boolean(target) && target.getBoundingClientRect().top + scrollY > innerHeight / 2;

  function setState(state) {
    film.dataset.state = state;
    btnPause.textContent = state === "paused" ? "Reanudar" : "Pausar";
    if (state === "static") lines.forEach((l) => l.el.classList.remove("is-on"));
  }

  function frame() {
    if (film.dataset.state !== "playing") return;
    const t = video.currentTime;
    lines.forEach((l) => l.el.classList.toggle("is-on", t >= l.from && t < l.to));
    // El titular entra con la última toma, sin esperar a que termine el video.
    if (t >= titleAt) { finish(); return; }
    requestAnimationFrame(frame);
  }

  function finish() { setState("static"); }

  async function play(fromStart) {
    autoStart = false;
    if (!video.src) video.src = src;
    if (fromStart) video.currentTime = 0;
    try {
      await video.play();
      film.classList.add("has-video");
      setState("playing");
      requestAnimationFrame(frame);
    } catch { setState("static"); }   // autoplay bloqueado: queda el titular y el botón
  }

  video.addEventListener("error", () => { film.classList.remove("has-video"); btnPlay.hidden = true; setState("static"); });

  btnPlay.hidden = false;
  btnPlay.addEventListener("click", async () => { await play(true); if (film.dataset.state === "playing") btnPause.focus({ preventScroll: true }); });
  btnPause.addEventListener("click", () => {
    if (film.dataset.state === "playing") { video.pause(); setState("paused"); } else play(false);
  });
  btnSkip.addEventListener("click", () => {
    video.currentTime = Math.max(video.currentTime, titleAt);
    finish();
    film.querySelector("h1").focus({ preventScroll: true });
  });

  // Arranca al quedar a la vista: así también funciona al entrar por un enlace a otra sección.
  // Fuera de pantalla no se gasta batería; al volver sigue donde iba, salvo pausa manual.
  new IntersectionObserver(([e]) => {
    if (e.intersectionRatio < .5) passing = false;
    else if (autoStart && !passing) { play(true); return; }
    if (film.dataset.state !== "playing") return;
    if (e.isIntersecting) video.play().catch(() => {}); else video.pause();
  }, { threshold: [0, .5] }).observe(film);
}
