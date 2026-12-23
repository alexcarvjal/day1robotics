/* DAY1Robotics — comportamiento compartido por todas las páginas.
   - Navegación: fondo al hacer scroll y menú móvil accesible.
   - Aparición suave de elementos .reveal al entrar en pantalla.
   - Desplazamiento leve (parallax) de elementos [data-parallax].
   - Año actual en el footer y aviso del formulario mientras no esté conectado.
   Todo respeta prefers-reduced-motion. */

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Navegación ---------- */
const nav = document.querySelector(".nav");
const toggle = document.querySelector(".nav__toggle");

function onScroll() {
  nav?.classList.toggle("is-scrolled", scrollY > 8);
}
addEventListener("scroll", onScroll, { passive: true });
onScroll();

function setMenu(open) {
  nav.classList.toggle("is-open", open);
  toggle.setAttribute("aria-expanded", String(open));
  toggle.textContent = open ? "Cerrar" : "Menú";
  document.body.style.overflow = open ? "hidden" : "";
}
toggle?.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
// Cerrar al elegir un enlace o con Escape (y devolver el foco al botón).
nav?.querySelectorAll(".nav__links a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav?.classList.contains("is-open")) { setMenu(false); toggle.focus(); }
});
// Si se agranda la ventana con el menú abierto, se cierra para no dejar el scroll bloqueado.
matchMedia("(min-width: 861px)").addEventListener("change", (e) => e.matches && setMenu(false));

/* ---------- Aparición al hacer scroll ---------- */
const revealables = document.querySelectorAll(".reveal");
if (reduced || !("IntersectionObserver" in window)) {
  revealables.forEach((el) => el.classList.add("is-in"));
} else {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  revealables.forEach((el) => io.observe(el));
}

/* ---------- Parallax leve ---------- */
const parallax = [...document.querySelectorAll("[data-parallax]")];
if (!reduced && parallax.length) {
  let ticking = false;
  const update = () => {
    parallax.forEach((el) => {
      const k = parseFloat(el.dataset.parallax) || 0.15;
      el.style.transform = `translate3d(0, ${Math.min(scrollY, innerHeight) * k}px, 0)`;
    });
    ticking = false;
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
}

/* ---------- Año del footer ---------- */
document.querySelectorAll("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });

/* ---------- Formulario de contacto ----------
   GitHub Pages no procesa formularios: el envío lo recibe un servicio externo
   (p. ej. Formspree) definido en el atributo action. Mientras el action siga
   con el marcador PENDIENTE, se avisa en pantalla en lugar de enviar a una URL rota. */
const form = document.querySelector("#contact-form");
form?.addEventListener("submit", (e) => {
  if (form.action.includes("PENDIENTE")) {
    e.preventDefault();
    form.querySelector(".form-status").textContent =
      "El formulario aún no está conectado. Mientras tanto, escríbenos por Instagram.";
  }
});
