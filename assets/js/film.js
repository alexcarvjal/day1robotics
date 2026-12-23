/* DAY1Robotics — película de la portada.

   El <video> no trae src en el HTML: aquí se elige la versión horizontal o vertical y
   se carga una sola. Los textos (.film__line) son HTML y aparecen según data-from / data-to,
   en segundos del video.

   Estados en data-state de .film:
     static   se ve el titular sobre la imagen fija. Es el estado inicial y el de respaldo:
              sin JS, sin archivo de video, con error de carga o con autoplay bloqueado.
     playing  corre la película; el titular espera.
     paused   pausada por el visitante.
   Con prefers-reduced-motion, ahorro de datos, o si ya se vio en esta visita, empieza en
   static y se ofrece "Ver película". */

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
  const SEEN = "day1-film";
  let onScreen = true;

  const seen = () => { try { return sessionStorage.getItem(SEEN) === "1"; } catch { return false; } };
  const markSeen = () => { try { sessionStorage.setItem(SEEN, "1"); } catch { /* modo privado */ } };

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

  function finish() { markSeen(); setState("static"); }

  async function play(fromStart) {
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

  // Fuera de pantalla no se gasta batería; al volver sigue donde iba, salvo pausa manual.
  new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting;
    if (film.dataset.state !== "playing") return;
    if (onScreen) video.play().catch(() => {}); else video.pause();
  }).observe(film);

  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData;
  if (!calm && !seen() && !location.hash) play(true);
}
