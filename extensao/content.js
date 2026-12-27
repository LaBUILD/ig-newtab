(() => {
  const POST_RE = /\/(p|reel|reels|tv)\/([\w-]+)/;

  // ---------- 1) Abrir post em nova aba (botão do scroll / Ctrl+clique) ----------

  const onLikesPage = () => location.pathname.startsWith("/your_activity");

  function linkFromAnchor(a) {
    if (!a || !a.getAttribute) return null;
    const m = (a.getAttribute("href") || "").match(POST_RE);
    return m ? `https://www.instagram.com/${m[1] === "reels" ? "reel" : m[1]}/${m[2]}/` : null;
  }

  // Se o item for (ou tiver) um link <a> de verdade, usa ele.
  function findViaDom(target) {
    let el = target;
    for (let i = 0; i < 10 && el && el !== document.body; i++, el = el.parentElement) {
      const l = linkFromAnchor(el.closest && el.closest("a[href]"));
      if (l) return l;
      const inner = el.querySelector && el.querySelector('a[href*="/p/"], a[href*="/reel/"], a[href*="/reels/"], a[href*="/tv/"]');
      const l2 = linkFromAnchor(inner);
      if (l2) return l2;
    }
    return null;
  }

  // Pede ao main.js (mundo da página) o link do post a partir da miniatura clicada.
  function findViaMain(target) {
    target.setAttribute("data-igx-q", "1");
    document.dispatchEvent(new CustomEvent("igx-q"));
    const url = target.getAttribute("data-igx-url");
    target.removeAttribute("data-igx-q");
    target.removeAttribute("data-igx-url");
    return url || null;
  }

  const findPostUrl = (target) => findViaDom(target) || findViaMain(target);

  function toast(text) {
    const t = document.createElement("div");
    t.className = "igx-toast";
    t.textContent = text;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2500);
  }

  let lastOpen = 0;
  const block = (e) => {
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
  };

  function handle(e, active) {
    if (!onLikesPage()) return;
    // Vários eventos (mouseup/auxclick/click) podem chegar para o mesmo clique: abre só uma vez.
    if (Date.now() - lastOpen < 500) { block(e); return; }
    const url = findPostUrl(e.target);
    lastOpen = Date.now();
    block(e);
    if (url) chrome.runtime.sendMessage({ type: "open-post", url, active });
    else toast("Não achei o link desse item. Tente de novo em instantes.");
  }

  // Escuta em "window" na fase de captura, antes de qualquer handler do próprio Instagram.
  const opts = { capture: true, passive: false };

  // Evita o "autoscroll" do Windows ao apertar o botão do meio.
  for (const type of ["mousedown", "pointerdown"]) {
    window.addEventListener(type, (e) => {
      if (e.button === 1 && onLikesPage()) e.preventDefault();
    }, opts);
  }

  // Botão do meio: mouseup, pointerup e auxclick (o que chegar primeiro abre; os outros são ignorados)
  for (const type of ["mouseup", "pointerup", "auxclick"]) {
    window.addEventListener(type, (e) => {
      if (e.button === 1) handle(e, false);
    }, opts);
  }

  // Ctrl+clique (nova aba em segundo plano); Ctrl+Shift+clique (nova aba em primeiro plano)
  window.addEventListener("click", (e) => {
    if (e.button === 0 && (e.ctrlKey || e.metaKey)) handle(e, e.shiftKey);
  }, opts);

  // ---------- 2) Barra de progresso nos vídeos ----------

  const fmt = (s) => {
    if (!isFinite(s)) return "0:00";
    const m = Math.floor(s / 60), r = Math.floor(s % 60);
    return `${m}:${String(r).padStart(2, "0")}`;
  };

  const bars = new Map(); // video -> {bar, fill, time}

  function makeBar(video) {
    const bar = document.createElement("div");
    bar.className = "igx-bar";
    bar.innerHTML = '<div class="igx-time"></div><div class="igx-track"><div class="igx-fill"></div></div>';
    document.body.appendChild(bar);
    const fill = bar.querySelector(".igx-fill");
    const time = bar.querySelector(".igx-time");

    const seek = (ev) => {
      const r = bar.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width));
      if (isFinite(video.duration)) video.currentTime = p * video.duration;
    };
    bar.addEventListener("pointerdown", (ev) => {
      ev.preventDefault(); ev.stopPropagation();
      bar.setPointerCapture(ev.pointerId);
      bar.classList.add("igx-drag");
      seek(ev);
    });
    bar.addEventListener("pointermove", (ev) => {
      if (bar.classList.contains("igx-drag")) seek(ev);
    });
    const end = (ev) => { bar.classList.remove("igx-drag"); ev.stopPropagation(); };
    bar.addEventListener("pointerup", end);
    bar.addEventListener("pointercancel", end);
    bar.addEventListener("click", (ev) => { ev.preventDefault(); ev.stopPropagation(); });

    const o = { bar, fill, time };
    bars.set(video, o);
    return o;
  }

  // Atualiza as barras. Devolve true se algum vídeo visível está tocando.
  function update() {
    const vh = window.innerHeight, vw = window.innerWidth;
    let playing = false;

    for (const v of document.querySelectorAll("video")) {
      const r = v.getBoundingClientRect();
      const visibleH = Math.min(r.bottom, vh) - Math.max(r.top, 0);
      const visibleW = Math.min(r.right, vw) - Math.max(r.left, 0);
      const show = r.width > 120 && r.height > 120 && visibleH > r.height * 0.6 && visibleW > r.width * 0.6;
      let o = bars.get(v);
      if (!show) { if (o && o.shown !== false) { o.bar.style.display = "none"; o.shown = false; } continue; }
      if (!o) o = makeBar(v); // só cria a barra quando o vídeo está de fato visível
      // Só escreve no DOM quando algo mudou (evita repintar à toa).
      if (o.shown !== true) { o.bar.style.display = "block"; o.shown = true; }
      const left = Math.round(r.left) + "px", width = Math.round(r.width) + "px";
      const top = Math.round(Math.min(r.bottom, vh) - 14) + "px";
      if (o.left !== left) { o.bar.style.left = left; o.left = left; }
      if (o.width !== width) { o.bar.style.width = width; o.width = width; }
      if (o.top !== top) { o.bar.style.top = top; o.top = top; }
      const d = v.duration;
      const pct = isFinite(d) && d > 0 ? ((v.currentTime / d) * 100).toFixed(1) + "%" : "0%";
      if (o.pct !== pct) { o.fill.style.width = pct; o.pct = pct; }
      const txt = `${fmt(v.currentTime)} / ${fmt(d)}`; // muda só 1 vez por segundo
      if (o.txt !== txt) { o.time.textContent = txt; o.txt = txt; }
      if (!v.paused) playing = true;
    }

    // Limpa as barras de vídeos que saíram da página.
    for (const [v, o] of bars) {
      if (!v.isConnected) { o.bar.remove(); bars.delete(v); }
    }
    return playing;
  }

  // Ritmo leve: ~8 vezes por segundo com vídeo tocando (a barra desliza suave por CSS);
  // ~2 vezes por segundo parado; quase nada com a aba em segundo plano.
  function loop() {
    if (document.hidden) { setTimeout(loop, 2000); return; }
    setTimeout(loop, update() ? 125 : 500);
  }
  loop();

  // Ao rolar a página, reposiciona as barras na hora (sem esperar o próximo ciclo).
  let scheduled = false;
  window.addEventListener("scroll", () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => { scheduled = false; update(); });
  }, { capture: true, passive: true });
})();
