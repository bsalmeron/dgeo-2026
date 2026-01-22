(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  // Footer year
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Header shadow on scroll
  const header = $(".site-header");
  const onScroll = () => {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 6);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Theme (light-first)
  const themeToggle = $(".theme-toggle");
  const storedTheme = localStorage.getItem("dgeo_theme");
  const initialTheme = storedTheme === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", initialTheme);

  const updateThemeBtn = () => {
    const current = document.documentElement.getAttribute("data-theme") || "light";
    const isDark = current === "dark";
    themeToggle?.setAttribute("aria-pressed", String(isDark));
  };
  updateThemeBtn();

  themeToggle?.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") || "light";
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("dgeo_theme", next);
    updateThemeBtn();
  });

  // Mobile menu
  const navToggle = $(".nav-toggle");
  const mobileMenu = $("#mobileMenu");
  const setMobileMenu = (open) => {
    if (!navToggle || !mobileMenu) return;
    navToggle.setAttribute("aria-expanded", String(open));
    mobileMenu.hidden = !open;
  };
  navToggle?.addEventListener("click", () => {
    const open = navToggle.getAttribute("aria-expanded") === "true";
    setMobileMenu(!open);
  });
  $$("#mobileMenu a").forEach((a) =>
    a.addEventListener("click", () => setMobileMenu(false))
  );

  // Scroll reveal
  const animated = $$("[data-animate]");
  if (animated.length) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    animated.forEach((el) => io.observe(el));
  }

  // Simple carousel (supports multiple instances)
  const carousels = $$("[data-carousel]");
  const initCarousel = (root) => {
    const track = $("[data-carousel-track]", root);
    const prev = $("[data-carousel-prev]", root);
    const next = $("[data-carousel-next]", root);
    const dotsWrap = $("[data-carousel-dots]", root);
    const slides = track ? Array.from(track.children) : [];
    if (!track || slides.length === 0) return;

    let index = 0;
    let autoplayId = null;

    // Dots
    const dots = slides.map((_, i) => {
      const b = document.createElement("button");
      b.className = "dot-btn";
      b.type = "button";
      b.setAttribute("aria-label", `Ir a slide ${i + 1}`);
      b.setAttribute("aria-selected", i === 0 ? "true" : "false");
      b.addEventListener("click", () => goTo(i, true));
      dotsWrap?.appendChild(b);
      return b;
    });

    const update = () => {
      track.style.transform = `translateX(${-index * 100}%)`;
      dots.forEach((d, i) => d.setAttribute("aria-selected", String(i === index)));
      // disable buttons at ends? keep circular
    };

    const goTo = (i, userAction = false) => {
      index = (i + slides.length) % slides.length;
      update();
      if (userAction) restartAutoplay();
    };

    prev?.addEventListener("click", () => goTo(index - 1, true));
    next?.addEventListener("click", () => goTo(index + 1, true));

    // Swipe (basic)
    let startX = 0;
    let isDown = false;

    const onDown = (e) => {
      isDown = true;
      startX = (e.touches ? e.touches[0].clientX : e.clientX);
    };
    const onUp = (e) => {
      if (!isDown) return;
      isDown = false;
      const endX = (e.changedTouches ? e.changedTouches[0].clientX : e.clientX);
      const dx = endX - startX;
      if (Math.abs(dx) > 40) goTo(index + (dx < 0 ? 1 : -1), true);
    };

    root.addEventListener("mousedown", onDown);
    root.addEventListener("mouseup", onUp);
    root.addEventListener("touchstart", onDown, { passive: true });
    root.addEventListener("touchend", onUp);

    // Autoplay (pause on hover/focus)
    const startAutoplay = () => {
      if (autoplayId) return;
      autoplayId = window.setInterval(() => goTo(index + 1, false), 5200);
    };
    const stopAutoplay = () => {
      if (!autoplayId) return;
      window.clearInterval(autoplayId);
      autoplayId = null;
    };
    const restartAutoplay = () => {
      stopAutoplay();
      startAutoplay();
    };

    root.addEventListener("mouseenter", stopAutoplay);
    root.addEventListener("mouseleave", startAutoplay);
    root.addEventListener("focusin", stopAutoplay);
    root.addEventListener("focusout", startAutoplay);

    update();
    startAutoplay();
  };
  carousels.forEach(initCarousel);

  // Contact form (frontend mailto)
  const form = $("#contactForm");
  const copyBtn = $("#copyMessageBtn");

  const setError = (fieldId, message) => {
    const err = document.querySelector(`[data-error-for="${fieldId}"]`);
    if (err) err.textContent = message || "";
  };

  const validators = {
    name: (v) => (v.trim().length >= 2 ? "" : "Ingrese su nombre"),
    email: (v) => {
      const value = v.trim();
      if (!value) return "Ingrese su correo";
      const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
      return ok ? "" : "Ingrese un correo válido";
    },
    service: (v) => (v.trim() ? "" : "Seleccione un servicio"),
    message: (v) =>
      v.trim().length >= 10 ? "" : "Describa su solicitud (mínimo 10 caracteres)",
  };

  const getFormData = () => ({
    name: $("#name")?.value || "",
    email: $("#email")?.value || "",
    service: $("#service")?.value || "",
    message: $("#message")?.value || "",
  });

  const validate = (data) => {
    const errors = {
      name: validators.name(data.name),
      email: validators.email(data.email),
      service: validators.service(data.service),
      message: validators.message(data.message),
    };

    setError("name", errors.name);
    setError("email", errors.email);
    setError("service", errors.service);
    setError("message", errors.message);

    return Object.values(errors).every((e) => !e);
  };

  const buildEmailBody = (data) => {
    return [
      "Hola D’GEO Soluciones,",
      "",
      "Me gustaría solicitar una cotización / información.",
      "",
      `Nombre: ${data.name}`,
      `Correo: ${data.email}`,
      `Servicio: ${data.service}`,
      "",
      "Detalle:",
      data.message,
      "",
      "Gracias.",
    ].join("\n");
  };

  form?.addEventListener("submit", (e) => {
    e.preventDefault();

    const data = getFormData();
    if (!validate(data)) return;

    const to = "contacto@dgeosoluciones.com"; // TODO: reemplazar correo real
    const subject = `Cotización - ${data.service}`;
    const body = buildEmailBody(data);

    const mailto = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;

    window.location.href = mailto;
  });

  copyBtn?.addEventListener("click", async () => {
    const data = getFormData();
    if (!validate(data)) return;

    try {
      await navigator.clipboard.writeText(buildEmailBody(data));
      copyBtn.textContent = "¡Copiado!";
      window.setTimeout(() => (copyBtn.textContent = "Copiar mensaje"), 1400);
    } catch {
      alert("No se pudo copiar el mensaje.");
    }
  });
})();