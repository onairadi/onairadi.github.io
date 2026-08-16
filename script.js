(() => {
  "use strict";

  const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduceMotion = reduceMotionQuery.matches;
  reduceMotionQuery.addEventListener("change", (e) => { reduceMotion = e.matches; });

  const isHidden = () => document.visibilityState === "hidden";

  /* =========================================================
     SEGMENT 1 — HERO CAROUSEL
     ========================================================= */
  (function initCarousel() {
    const root = document.getElementById("carousel");
    if (!root) return;

    const slides = Array.from(root.querySelectorAll(".slide"));
    const caption = document.getElementById("carouselCaption");
    const track = document.getElementById("carouselTrack");
    const prevBtn = document.getElementById("carouselPrev");
    const nextBtn = document.getElementById("carouselNext");
    const INTERVAL = 5000;

    let active = slides.findIndex((s) => s.classList.contains("is-active"));
    if (active < 0) active = 0;
    let timer = null;
    let inView = true;

    // Build progress segments
    const segments = slides.map((_, i) => {
      const seg = document.createElement("button");
      seg.className = "carousel__segment";
      seg.setAttribute("role", "tab");
      seg.setAttribute("aria-selected", i === 0 ? "true" : "false");
      seg.setAttribute("aria-label", `Go to photograph ${i + 1}`);
      const fill = document.createElement("span");
      fill.className = "carousel__segment-fill";
      seg.appendChild(fill);
      seg.addEventListener("click", () => goTo(i, true));
      track.appendChild(seg);
      return seg;
    });

    function render() {
      slides.forEach((s, i) => s.classList.toggle("is-active", i === active));
      caption.classList.add("is-fading");
      window.setTimeout(() => {
        caption.textContent = slides[active].dataset.caption || "";
        caption.classList.remove("is-fading");
      }, reduceMotion ? 0 : 150);

      segments.forEach((seg, i) => {
        seg.classList.toggle("is-active", i === active);
        seg.classList.toggle("is-complete", false);
        seg.setAttribute("aria-selected", i === active ? "true" : "false");
        seg.style.setProperty("--carousel-interval", `${INTERVAL}ms`);
      });
    }

    function goTo(i, manual) {
      active = (i + slides.length) % slides.length;
      render();
      if (manual) restart();
    }

    function next() { goTo(active + 1); }

    function start() {
      stop();
      if (reduceMotion || !inView || isHidden()) return;
      timer = window.setInterval(next, INTERVAL);
    }
    function stop() {
      if (timer) { window.clearInterval(timer); timer = null; }
    }
    function restart() { start(); }

    prevBtn.addEventListener("click", () => goTo(active - 1, true));
    nextBtn.addEventListener("click", () => goTo(active + 1, true));

    root.addEventListener("mouseenter", stop);
    root.addEventListener("mouseleave", start);
    root.addEventListener("focusin", stop);
    root.addEventListener("focusout", start);

    root.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { goTo(active + 1, true); e.preventDefault(); }
      if (e.key === "ArrowLeft") { goTo(active - 1, true); e.preventDefault(); }
    });

    document.addEventListener("visibilitychange", () => {
      if (isHidden()) stop(); else start();
    });

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        inView = entry.isIntersecting;
        if (inView) start(); else stop();
      });
    }, { threshold: 0.2 });
    io.observe(root);

    render();
    start();
  })();

  /* =========================================================
     SEGMENT 1 — HERO PARALLAX
     ========================================================= */
  (function initHeroParallax() {
    const hero = document.getElementById("hero");
    const text = hero && hero.querySelector(".hero__text");
    const photo = hero && hero.querySelector(".hero__carousel-col");
    if (!hero || !text || !photo || reduceMotion) return;

    let ticking = false;
    let active = false;

    function apply() {
      const scrollY = window.scrollY;
      text.style.transform = `translateY(${Math.max(-80, -scrollY * 0.12)}px)`;
      photo.style.transform = `translateY(${Math.max(-30, -scrollY * 0.04)}px)`;
      ticking = false;
    }
    function onScroll() {
      if (!active || ticking) return;
      ticking = true;
      window.requestAnimationFrame(apply);
    }

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        active = entry.isIntersecting;
        if (active) {
          text.style.willChange = "transform";
          photo.style.willChange = "transform";
          window.addEventListener("scroll", onScroll, { passive: true });
          onScroll();
        } else {
          window.removeEventListener("scroll", onScroll);
          text.style.willChange = "";
          photo.style.willChange = "";
        }
      });
    }, { threshold: 0 });
    io.observe(hero);
  })();

  /* =========================================================
     SEGMENT 2 — PREVIOUS WORK
     ========================================================= */
  (function initWork() {
    const STAGES = [
      { label: "Radio", orgs: ["FM Rainbow", "Radio City"] },
      { label: "Advertising", orgs: ["Hero", "Mattel", "Cadbury", "Bajaj", "Sab TV", "OnePlus", "Fortune"] },
      { label: "Building IPs", orgs: ["Times of India", "Hindustan Times", "Audible", "Spotify", "Rajasthan Royals", "GlaxoSmithKline", "Moneyview", "Acko"] },
      { label: "Building Personal Brands", orgs: ["Dheeraj Sinha", "Cuterus", "Divija Bhasin", "Masoom Minawala"] },
      { label: "Leading Brand", orgs: ["Marzi"], annotation: "Current role" },
    ];

    const stageRow = document.getElementById("stageRow");
    const stageRowMobile = document.getElementById("stageRowMobile");
    const orgItems = document.getElementById("orgItems");
    const orgPanel = document.getElementById("orgPanel");
    const stageCounter = document.getElementById("stageCounter");
    const section = document.getElementById("work");
    if (!stageRow || !orgItems) return;

    const ADVANCE_MS = 4500;
    const RESUME_DELAY_MS = 8000;

    let active = 0;
    let advanceTimer = null;
    let resumeTimer = null;
    let inView = true;
    let paused = false;

    // ---- Build desktop stage row ----
    const stageEls = STAGES.map((stage, i) => {
      const btn = document.createElement("button");
      btn.className = "stage";
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", i === 0 ? "true" : "false");
      btn.innerHTML = `
        <span class="stage__fill" aria-hidden="true"></span>
        <span class="stage__num">${String(i + 1).padStart(2, "0")}</span>
        <span class="stage__label">${stage.label}</span>
      `;
      btn.addEventListener("click", () => select(i, true));
      btn.addEventListener("mouseenter", () => select(i, false, true));
      btn.addEventListener("focus", () => select(i, false, true));
      stageRow.appendChild(btn);

      if (i < STAGES.length - 1) {
        const arrow = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        arrow.setAttribute("class", "stage-arrow");
        arrow.setAttribute("width", "20");
        arrow.setAttribute("height", "12");
        arrow.setAttribute("viewBox", "0 0 20 12");
        arrow.setAttribute("fill", "none");
        arrow.setAttribute("aria-hidden", "true");
        arrow.innerHTML = '<path d="M1 6H19M19 6L13 1M19 6L13 11" stroke="currentColor" stroke-width="1.3"/>';
        stageRow.appendChild(arrow);
      }
      return btn;
    });

    // ---- Build mobile stacked blocks ----
    const mobileBlocks = STAGES.map((stage, i) => {
      const block = document.createElement("div");
      block.className = "stage-block";
      const head = document.createElement("div");
      head.className = "stage-block__head";
      head.setAttribute("role", "tab");
      head.setAttribute("aria-selected", i === 0 ? "true" : "false");
      head.tabIndex = 0;
      head.innerHTML = `<span class="stage__num">${String(i + 1).padStart(2, "0")}</span><span class="stage-block__label">${stage.label}</span>`;
      head.addEventListener("click", () => select(i, true));
      head.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(i, true); }
      });
      const orgsWrap = document.createElement("div");
      orgsWrap.className = "stage-block__orgs";
      stage.orgs.forEach((org) => {
        const span = document.createElement("span");
        span.className = "org-item";
        span.textContent = org;
        orgsWrap.appendChild(span);
      });
      block.appendChild(head);
      block.appendChild(orgsWrap);
      stageRowMobile.appendChild(block);
      return block;
    });

    function renderOrgs(stage) {
      orgItems.innerHTML = "";
      orgPanel.classList.toggle("org-panel--solo", stage.orgs.length === 1);
      stage.orgs.forEach((org, i) => {
        const span = document.createElement("span");
        span.className = "org-item org-item--enter";
        span.textContent = org;
        orgItems.appendChild(span);
        window.setTimeout(() => {
          span.classList.remove("org-item--enter");
        }, reduceMotion ? 0 : 20 + i * 40);
      });
      if (stage.annotation) {
        const note = document.createElement("span");
        note.className = "org-panel__annotation mono-label";
        note.textContent = stage.annotation;
        orgItems.appendChild(note);
      }
    }

    function select(i, isClick, isHover) {
      active = i;
      stageEls.forEach((el, idx) => {
        el.classList.toggle("is-active", idx === i);
        el.setAttribute("aria-selected", idx === i ? "true" : "false");
      });
      mobileBlocks.forEach((el, idx) => {
        el.classList.toggle("is-active", idx === i);
        const head = el.querySelector(".stage-block__head");
        if (head) head.setAttribute("aria-selected", idx === i ? "true" : "false");
      });
      renderOrgs(STAGES[i]);
      stageCounter.textContent = `${String(i + 1).padStart(2, "0")} / ${String(STAGES.length).padStart(2, "0")}`;

      if (isClick || isHover) {
        paused = true;
        clearTimers();
        if (!reduceMotion) {
          resumeTimer = window.setTimeout(() => {
            paused = false;
            startAdvance();
          }, RESUME_DELAY_MS);
        }
      }
    }

    function advance() {
      select((active + 1) % STAGES.length, false, false);
    }

    function startAdvance() {
      clearAdvance();
      if (reduceMotion || paused || !inView || isHidden()) return;
      advanceTimer = window.setInterval(advance, ADVANCE_MS);
    }
    function clearAdvance() {
      if (advanceTimer) { window.clearInterval(advanceTimer); advanceTimer = null; }
    }
    function clearTimers() {
      clearAdvance();
      if (resumeTimer) { window.clearTimeout(resumeTimer); resumeTimer = null; }
    }

    section.addEventListener("mouseleave", () => {
      if (!reduceMotion) {
        paused = false;
        startAdvance();
      }
    });

    document.addEventListener("visibilitychange", () => {
      if (isHidden()) clearAdvance(); else if (!paused) startAdvance();
    });

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        inView = entry.isIntersecting;
        if (inView && !paused) startAdvance(); else clearAdvance();
      });
    }, { threshold: 0.3 });
    io.observe(section);

    select(0, false, false);
    if (!reduceMotion) startAdvance();
  })();

  /* =========================================================
     SEGMENT 3 — VIDEO THUMBNAILS
     ========================================================= */
  (function initVideos() {
    const thumbs = Array.from(document.querySelectorAll(".video-card__thumb"));

    function loadVideo(thumb) {
      const id = thumb.dataset.videoId;
      if (!id) return;
      const iframe = document.createElement("iframe");
      iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`;
      iframe.title = thumb.getAttribute("aria-label") || "Video";
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
      iframe.allowFullscreen = true;
      thumb.innerHTML = "";
      thumb.appendChild(iframe);
      thumb.removeAttribute("role");
      thumb.removeAttribute("tabindex");
    }

    thumbs.forEach((thumb) => {
      thumb.addEventListener("click", () => loadVideo(thumb));
      thumb.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); loadVideo(thumb); }
      });
    });

    if (!reduceMotion && "IntersectionObserver" in window) {
      thumbs.forEach((thumb, i) => {
        thumb.classList.add("pre-reveal");
        // Observe the unclipped parent card, not the thumb itself — the
        // thumb's own clip-path would otherwise zero out its intersection
        // ratio and the reveal would never fire.
        const card = thumb.closest(".video-card") || thumb;
        const io = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              window.setTimeout(() => thumb.classList.add("revealed"), i * 80);
              io.disconnect();
            }
          });
        }, { threshold: 0.2 });
        io.observe(card);
      });
    }
  })();

  /* =========================================================
     SEGMENT 6 — CALENDLY CTA
     ========================================================= */
  (function initCalendly() {
    const cta = document.getElementById("calendlyCta");
    const contact = document.getElementById("contact");
    if (!cta || !contact) return;

    let scriptLoaded = false;
    let scriptLoading = false;

    function loadWidgetScript(cb) {
      if (scriptLoaded) return cb();
      if (scriptLoading) return;
      scriptLoading = true;
      const script = document.createElement("script");
      script.src = "https://assets.calendly.com/assets/external/widget.js";
      script.async = true;
      script.onload = () => { scriptLoaded = true; scriptLoading = false; if (cb) cb(); };
      script.onerror = () => { scriptLoading = false; };
      document.head.appendChild(script);
    }

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          loadWidgetScript();
          io.disconnect();
        }
      });
    }, { threshold: 0.1 });
    io.observe(contact);

    cta.addEventListener("click", () => {
      const url = cta.dataset.calendlyUrl;
      if (window.Calendly && typeof window.Calendly.initPopupWidget === "function") {
        window.Calendly.initPopupWidget({ url });
      } else if (scriptLoaded) {
        window.open(url, "_blank", "noopener,noreferrer");
      } else {
        loadWidgetScript(() => {
          if (window.Calendly && typeof window.Calendly.initPopupWidget === "function") {
            window.Calendly.initPopupWidget({ url });
          } else {
            window.open(url, "_blank", "noopener,noreferrer");
          }
        });
      }
    });
  })();

})();
