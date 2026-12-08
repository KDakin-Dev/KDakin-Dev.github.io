// Мышь: ролик идёт (в цвете), пока курсор над карточкой. Тач: идёт у карточки, которая ближе к центру экрана.
// Если в системе отключена анимация, ролик запускается только по нажатию, а ролик шапки стоит на первом кадре.
(() => {
  const cards = [...document.querySelectorAll(".card")];
  const hover = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- часы: местное время того, кто смотрит сайт ----------
  const clock = document.querySelector(".clock");
  if (clock) {
    let last = "";
    const tick = () => {
      const d = new Date();
      const hh = String(d.getHours()).padStart(2, "0"), mm = String(d.getMinutes()).padStart(2, "0");
      if (hh + mm === last) return;
      last = hh + mm;
      clock.innerHTML = `${hh}<i>:</i>${mm}`;
      clock.dateTime = `${hh}:${mm}`;
    };
    tick();
    setInterval(tick, 1000);
    clock.hidden = false;
  }

  // ---------- ролик шапки: идёт, только пока шапка видна ----------
  const reel = document.querySelector(".reel");
  if (reel && !still) {
    new IntersectionObserver(([i]) => (i.isIntersecting ? reel.play().catch(() => {}) : reel.pause())).observe(reel);
  }

  // ---------- ролики в карточках ----------
  // Статистика: ролик карточки смотрели дольше 3 секунд — один раз за визит на каждую карточку.
  const seen = new Set();
  const watch = (card) => {
    if (seen.has(card.id)) return;
    card._watch = setTimeout(() => {
      if (!card.dataset.want || seen.has(card.id)) return;
      seen.add(card.id);
      if (window.goatcounter && goatcounter.count)
        goatcounter.count({ path: "clip-" + card.id.slice(2), title: card.querySelector("h3").textContent, event: true });
    }, 3000);
  };

  const start = (card) => {
    const v = card.querySelector("video");
    card.dataset.want = "1";
    v.play().then(() => { if (card.dataset.want) { card.classList.add("on"); watch(card); } else v.pause(); }).catch(() => {});
  };
  const stop = (card) => {
    const v = card.querySelector("video");
    clearTimeout(card._watch);
    delete card.dataset.want;
    card.classList.remove("on");
    v.pause();
    if (v.readyState) v.currentTime = 0;
  };

  // Заранее подгружаем ролики карточек рядом с экраном, чтобы при наведении не было паузы.
  const near = new IntersectionObserver((list) => {
    for (const i of list) if (i.isIntersecting) {
      i.target.querySelector("video").preload = "auto";
      near.unobserve(i.target);
    }
  }, { rootMargin: "200px" });
  cards.forEach((c) => near.observe(c));

  for (const card of cards) {
    const media = card.querySelector(".media");
    if (still) {
      media.addEventListener("click", () => (card.dataset.want ? stop(card) : start(card)));
      media.addEventListener("keydown", (ev) => {
        if (ev.key !== "Enter" && ev.key !== " ") return;
        ev.preventDefault();
        card.dataset.want ? stop(card) : start(card);
      });
    } else if (hover) {
      card.addEventListener("mouseenter", () => start(card));
      card.addEventListener("mouseleave", () => stop(card));
      media.addEventListener("focus", () => start(card));
      media.addEventListener("blur", () => { if (!card.matches(":hover")) stop(card); });
    }
  }

  if (!hover && !still) {
    let current = null, queued = false;
    const pick = () => {
      queued = false;
      const mid = innerHeight / 2;
      let best = null, dist = innerHeight * 0.45;
      for (const c of cards) {
        const r = c.querySelector(".media").getBoundingClientRect();
        const d = Math.abs((r.top + r.bottom) / 2 - mid);
        if (d < dist) { best = c; dist = d; }
      }
      if (best === current) return;
      if (current) stop(current);
      current = best;
      if (current) start(current);
    };
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(pick); } };
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    pick();
  }
})();
