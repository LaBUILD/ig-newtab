// Roda no "mundo" da própria página (world: MAIN), antes dos scripts do Instagram.
// Lê as respostas da lista de curtidos e monta um mapa "miniatura -> link do post".
// Conversa com o content.js por atributos no elemento clicado (data-igx-*).
(() => {
  // nome do arquivo da miniatura -> URL do post (com limite de tamanho)
  const urlMap = new Map();
  const MAX_ENTRIES = 6000;
  const MAX_BODY = 4 * 1024 * 1024; // ignora respostas maiores que 4 MB

  const fileKey = (u) => {
    try { return new URL(u).pathname.split("/").pop() || null; } catch (_) { return null; }
  };

  // A lista de curtidos vem em /async/wbloks/fetch (formato "Bloks", não é JSON comum). Cada item é:
  //   (dkc, "<media_id>", "<media_code>", "<tipo>", (ety, N), "<url da miniatura>", ...)
  const BLOKS_RE = /(\d{15,}_\d+)\\*"\s*,\s*\\*"([A-Za-z0-9_-]{8,15})\\*"\s*,\s*\\*"([a-z_]+)\\*"[\s,()\w]{0,40}?\\*"(https?:(?:[^"\\]|\\[^"])*?)\\*"/g;

  function ingest(text) {
    // Pré-filtro barato: só processa texto que realmente tem itens da lista.
    if (!text || text.length < 100 || text.indexOf("media_code") === -1) return;
    BLOKS_RE.lastIndex = 0;
    let m;
    while ((m = BLOKS_RE.exec(text))) {
      const f = m[4].replace(/\\/g, "").match(/\/([\w.-]+\.(?:jpg|jpeg|webp|png|heic))(?:\?|$)/);
      if (!f) continue;
      if (urlMap.size >= MAX_ENTRIES) urlMap.delete(urlMap.keys().next().value); // descarta o mais antigo
      urlMap.set(f[1], `https://www.instagram.com/${m[3] === "clips" ? "reel" : "p"}/${m[2]}/`);
    }
  }

  const isTextual = (ct) => /json|text|javascript/i.test(ct || "");
  // A lista de curtidos só existe nessa área; nas outras páginas (posts, feed) não lê nada.
  const onLikesArea = () => location.pathname.startsWith("/your_activity");

  // fetch: só lê respostas de TEXTO e pequenas (não mexe em vídeo, imagem etc.)
  const origFetch = window.fetch;
  if (origFetch) {
    window.fetch = function (...args) {
      const p = origFetch.apply(this, args);
      p.then((res) => {
        try {
          if (!onLikesArea() || !isTextual(res.headers.get("content-type"))) return;
          const len = parseInt(res.headers.get("content-length") || "0", 10);
          if (len > MAX_BODY) return;
          res.clone().text().then(ingest).catch(() => {});
        } catch (_) {}
      }).catch(() => {});
      return p;
    };
  }

  // XMLHttpRequest: mesma regra.
  const origSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send = function (...args) {
    this.addEventListener("load", () => {
      try {
        if (!onLikesArea()) return;
        if (this.responseType !== "" && this.responseType !== "text") return;
        if (!isTextual(this.getResponseHeader("content-type"))) return;
        const t = this.responseText;
        if (t && t.length <= MAX_BODY) ingest(t);
      } catch (_) {}
    });
    return origSend.apply(this, args);
  };

  // Dados que já vêm embutidos no HTML da página (primeira leva da lista).
  function scanEmbedded() {
    if (!onLikesArea()) return;
    document.querySelectorAll('script[type="application/json"]:not([data-igx-done])').forEach((s) => {
      s.setAttribute("data-igx-done", "1");
      if (s.textContent.length <= MAX_BODY) ingest(s.textContent);
    });
  }
  document.addEventListener("DOMContentLoaded", scanEmbedded);
  window.addEventListener("load", scanEmbedded);

  function lookup(target) {
    for (let e = target, i = 0; e && i < 6; e = e.parentElement, i++) {
      const im = e.tagName === "IMG" ? e : e.querySelector && e.querySelector("img");
      const src = im && (im.currentSrc || im.src);
      if (src) { const k = fileKey(src); return k ? urlMap.get(k) || null : null; }
      const vid = e.tagName === "VIDEO" ? e : e.querySelector && e.querySelector("video[poster]");
      if (vid && vid.poster) { const k = fileKey(vid.poster); return k ? urlMap.get(k) || null : null; }
    }
    return null;
  }

  // Pedido do content.js: o elemento clicado vem marcado com data-igx-q; a resposta vai em data-igx-url.
  document.addEventListener("igx-q", () => {
    const t = document.querySelector("[data-igx-q]");
    if (!t) return;
    t.removeAttribute("data-igx-q");
    scanEmbedded();
    t.setAttribute("data-igx-url", lookup(t) || "");
  });

  // ---- Economia: vídeos de abas em segundo plano ficam pausados ----
  // Abas abertas em segundo plano começam a tocar o vídeo (e as prévias de "Mais posts") sozinhas,
  // gastando processador, rede e disco. Aqui elas ficam pausadas até você abrir a aba.
  const PAUSE_IN_BACKGROUND = false; // desligado por padrão (mude para true para pausar vídeos de abas em segundo plano)
  if (PAUSE_IN_BACKGROUND) {
    const origPlay = HTMLMediaElement.prototype.play;
    const waiting = new Set(); // vídeos que queriam tocar enquanto a aba estava oculta

    // O Instagram chama play(): com a aba oculta, responde "ok" sem tocar (assim ele não tenta de novo).
    HTMLMediaElement.prototype.play = function () {
      if (document.hidden && this.tagName === "VIDEO") {
        waiting.add(this);
        return Promise.resolve();
      }
      return origPlay.apply(this, arguments);
    };

    // Vídeo que começou sozinho (atributo autoplay) com a aba oculta: pausa uma vez.
    document.addEventListener("play", (e) => {
      const v = e.target;
      if (document.hidden && v && v.tagName === "VIDEO") {
        waiting.add(v);
        v.pause();
      }
    }, true);

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        // A aba acabou de ir para segundo plano: pausa o que estiver tocando.
        for (const v of document.querySelectorAll("video")) {
          if (!v.paused) { waiting.add(v); v.pause(); }
        }
      } else {
        // Voltou para a aba: retoma o que foi pausado por nós.
        for (const v of waiting) {
          if (v.isConnected) origPlay.call(v).catch(() => {});
        }
        waiting.clear();
      }
    });
  }
})();
