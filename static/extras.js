/**
 * The Royal Flush — Sound FX (Web Audio API) & Gold Trading Card Exporter (Canvas)
 * Zero external dependencies.
 */

window.RoyalExtras = (() => {
  let audioCtx = null;
  let sfxEnabled = localStorage.getItem("tr_sfx") !== "off";

  function getCtx() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function isSfxEnabled() {
    return sfxEnabled;
  }

  function toggleSfx() {
    sfxEnabled = !sfxEnabled;
    localStorage.setItem("tr_sfx", sfxEnabled ? "on" : "off");
    if (sfxEnabled) playFanfare(true);
    return sfxEnabled;
  }

  // Synthesized toilet flush whoosh using filtered noise + descending swirl
  function playFlush() {
    if (!sfxEnabled) return;
    const ctx = getCtx();
    if (!ctx) return;

    const duration = 1.35;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.6;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 2.2;
    filter.frequency.setValueAtTime(1100, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(240, ctx.currentTime + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.01, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.28, ctx.currentTime + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.005, ctx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
    noise.stop(ctx.currentTime + duration);
  }

  // Royal brass trumpet fanfare for high scores (85+), combos, or battle victories
  function playFanfare(short = false) {
    if (!sfxEnabled) return;
    const ctx = getCtx();
    if (!ctx) return;

    const notes = short
      ? [
          [523.25, 0.0, 0.12],
          [659.25, 0.12, 0.18],
        ]
      : [
          [392.0, 0.0, 0.12],
          [523.25, 0.13, 0.12],
          [659.25, 0.26, 0.14],
          [783.99, 0.42, 0.36],
        ];

    notes.forEach(([freq, start, dur]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + start);

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 1800;

      gain.gain.setValueAtTime(0.001, ctx.currentTime + start);
      gain.gain.linearRampToValueAtTime(0.14, ctx.currentTime + start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + dur + 0.02);
    });
  }

  // Render a FIFA / Pokémon-style Gold Royal Trading Card onto a <canvas>
  function renderTradingCard(canvas, sub, rubric, blurPhoto, lang = "en") {
    const W = 440;
    const H = 620;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // Outer Gold Foil Gradient Background
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#fef08a");
    bg.addColorStop(0.28, "#f59e0b");
    bg.addColorStop(0.55, "#b45309");
    bg.addColorStop(0.85, "#fbbf24");
    bg.addColorStop(1, "#78350f");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Inner Royal Navy Card Panel
    ctx.fillStyle = "#0b1120";
    roundRect(ctx, 14, 14, W - 28, H - 28, 20);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#fbbf24";
    ctx.stroke();

    // Header bar
    const isFart = sub.division === "fart" || sub.media_type === "audio";
    const isEs = lang === "es";
    ctx.fillStyle = "#fbbf24";
    ctx.font = "800 13px system-ui, sans-serif";
    ctx.fillText("👑 THE ROYAL FLUSH", 30, 44);

    ctx.textAlign = "right";
    ctx.fillStyle = isFart ? "#38bdf8" : "#34d399";
    ctx.fillText(
      isFart
        ? (isEs ? "💨 DIVISIÓN VIENTO" : "💨 WIND DIVISION")
        : (isEs ? "💩 DIVISIÓN TRONO" : "💩 THRONE DIVISION"),
      W - 30,
      44
    );
    ctx.textAlign = "left";

    // Overall rating badge (FIFA style top-left)
    ctx.fillStyle = "#fbbf24";
    ctx.font = "900 42px system-ui, sans-serif";
    ctx.fillText(String(sub.total_points), 30, 96);
    ctx.font = "700 11px system-ui, sans-serif";
    ctx.fillStyle = "#94a3b8";
    ctx.fillText(isEs ? "PTS TOTAL" : "OVR PTS", 32, 112);

    // Award title + Bristol/ELO on right
    const trText = (s) => (window.translateSavedText ? window.translateSavedText(s, lang) : s);
    ctx.textAlign = "right";
    ctx.fillStyle = "#fde68a";
    ctx.font = "800 14px system-ui, sans-serif";
    ctx.fillText(`🏅 ${trText(sub.ai_title_award || "Contender")}`, W - 30, 80);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "600 12px system-ui, sans-serif";
    const subTag = isFart
      ? `ELO ${sub.elo_rating || 1200} • AUDIO`
      : `${isEs ? "BRISTOL TIPO" : "BRISTOL TYPE"} ${sub.ai_bristol_type} • ELO ${sub.elo_rating || 1200}`;
    ctx.fillText(subTag, W - 30, 102);
    ctx.textAlign = "left";

    // Left Media Frame (compact square-ish on the left)
    const fx = 30, fy = 128, fw = 176, fh = 186;
    ctx.save();
    roundRect(ctx, fx, fy, fw, fh, 14);
    ctx.clip();
    ctx.fillStyle = "#131c31";
    ctx.fillRect(fx, fy, fw, fh);

    const drawRightAndBottom = () => {
      ctx.restore();
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 2;
      roundRect(ctx, fx, fy, fw, fh, 14);
      ctx.stroke();

      // Right-Side Scorecard (clean rows, no blue bars)
      const rx = fx + fw + 16;
      const rw = W - 30 - rx;
      ctx.fillStyle = "#131c31";
      roundRect(ctx, rx, fy, rw, fh, 14);
      ctx.fill();
      ctx.strokeStyle = "rgba(251, 191, 36, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const scores = sub.ai_scores || {};
      const items = (rubric || []).slice(0, 10);
      const count = Math.max(1, items.length);
      const rowStep = Math.min(28, Math.floor((fh - 14) / count));
      const fontSize = count > 7 ? 10 : 11.5;
      items.forEach((cat, i) => {
        const y = fy + Math.round(rowStep * 0.85) + i * rowStep;
        const val = scores[cat.key] ?? 0;
        const label = cat.displayName || cat.name;

        ctx.fillStyle = "#cbd5e1";
        ctx.font = `600 ${fontSize}px system-ui, sans-serif`;
        ctx.fillText(truncate(label, count > 7 ? 20 : 19), rx + 10, y);

        ctx.textAlign = "right";
        ctx.fillStyle = "#fbbf24";
        ctx.font = `800 ${fontSize + 0.5}px system-ui, sans-serif`;
        ctx.fillText(`${val}/${cat.max_points}`, rx + rw - 10, y);
        ctx.textAlign = "left";

        if (i < count - 1) {
          ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(rx + 10, y + Math.round(rowStep * 0.28));
          ctx.lineTo(rx + rw - 10, y + Math.round(rowStep * 0.28));
          ctx.stroke();
        }
      });

      // Title & Player below the split row
      ctx.fillStyle = "#f8fafc";
      ctx.font = "800 21px system-ui, sans-serif";
      ctx.fillText(truncate(trText(sub.title), 30), 30, 346);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "600 13px system-ui, sans-serif";
      ctx.fillText(`${sub.avatar_emoji || "🚽"} ${sub.username}`, 30, 368);

      // Full Word-Wrapped AI Commentary + Parody Newspaper Press Box
      const bx = 30, by = 382, bw = W - 60, bh = 186;
      ctx.fillStyle = "#131c31";
      roundRect(ctx, bx, by, bw, bh, 14);
      ctx.fill();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // 1) Top half: AI Judge commentary
      let rawComment = String(trText(sub.ai_commentary || "")).trim();
      let speaker = "🤖 AI";
      const match = rawComment.match(/^\[([^\]]+)\]\s*(.*)$/);
      if (match) {
        speaker = match[1].trim();
        rawComment = match[2].trim();
      }
      const saysWord = {
        es: "dice:",
        fr: "dit :",
        de: "sagt:",
        pt: "diz:",
        it: "dice:",
      }[lang] || "says:";

      ctx.fillStyle = "#38bdf8";
      ctx.font = "800 12.5px system-ui, sans-serif";
      ctx.fillText(`${speaker} ${saysWord}`, bx + 14, by + 23);

      ctx.fillStyle = "#e2e8f0";
      ctx.font = "500 12.5px system-ui, sans-serif";
      drawWrappedText(ctx, `"${rawComment}"`, bx + 14, by + 44, bw - 28, 17, 3);

      // Divider between AI Judge and Newspaper Press Quote
      const divY = by + 98;
      ctx.strokeStyle = "rgba(251, 191, 36, 0.28)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(bx + 14, divY);
      ctx.lineTo(bx + bw - 14, divY);
      ctx.stroke();

      // 2) Bottom half: Parody Newspaper Review Quote
      const press = pickPressQuote(sub, lang);
      const stars =
        sub.total_points >= 95
          ? "★★★★★"
          : sub.total_points >= 78
          ? "★★★★☆"
          : "★★★☆☆";

      ctx.fillStyle = "#fbbf24";
      ctx.font = "800 12px Georgia, serif";
      ctx.fillText(`📰 ${press.paper}`, bx + 14, divY + 21);

      ctx.textAlign = "right";
      ctx.fillStyle = "#fde047";
      ctx.font = "700 12px system-ui, sans-serif";
      ctx.fillText(stars, bx + bw - 14, divY + 21);
      ctx.textAlign = "left";

      ctx.fillStyle = "#cbd5e1";
      ctx.font = "italic 12px Georgia, serif";
      drawWrappedText(ctx, `"${press.quote}"`, bx + 14, divY + 41, bw - 28, 17, 3);

      // Footer
      ctx.fillStyle = "#fbbf24";
      ctx.font = "700 10.5px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        isEs
          ? "COLECCIONABLE OFICIAL • LIGA THE ROYAL FLUSH"
          : "OFFICIAL COLLECTIBLE • THE ROYAL FLUSH LEAGUE",
        W / 2,
        590
      );
      ctx.textAlign = "left";
    };

    if (isFart) {
      const grad = ctx.createRadialGradient(fx + fw / 2, fy + fh / 2, 8, fx + fw / 2, fy + fh / 2, 110);
      grad.addColorStop(0, "rgba(56, 189, 248, 0.35)");
      grad.addColorStop(1, "#091224");
      ctx.fillStyle = grad;
      ctx.fillRect(fx, fy, fw, fh);

      const bars = [26, 52, 84, 44, 98, 72, 54, 88, 36];
      const startX = fx + (fw - bars.length * 15) / 2;
      bars.forEach((h, i) => {
        ctx.fillStyle = i % 2 === 0 ? "#38bdf8" : "#a78bfa";
        roundRect(ctx, startX + i * 15, fy + (fh - h) / 2, 8, h, 4);
        ctx.fill();
      });
      ctx.fillStyle = "#fde68a";
      ctx.font = "800 11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("💨 CERTIFIED AUDIO", fx + fw / 2, fy + fh - 14);
      ctx.textAlign = "left";
      drawRightAndBottom();
    } else {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        // Center-crop image nicely into the left frame
        const scale = Math.max(fw / img.width, fh / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        const dx = fx + (fw - dw) / 2;
        const dy = fy + (fh - dh) / 2;

        if (blurPhoto && !sub.is_demo_svg) {
          ctx.filter = "blur(18px)";
        }
        ctx.drawImage(img, dx, dy, dw, dh);
        ctx.filter = "none";
        if (blurPhoto && !sub.is_demo_svg) {
          ctx.fillStyle = "rgba(11, 17, 32, 0.45)";
          ctx.fillRect(fx, fy, fw, fh);
          ctx.fillStyle = "#fff";
          ctx.font = "800 13px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("🙈 SAFE BLUR", fx + fw / 2, fy + fh / 2 + 5);
          ctx.textAlign = "left";
        }
        drawRightAndBottom();
      };
      img.onerror = drawRightAndBottom;
      img.src = sub.image_path;
    }
  }

  const PRESS_QUOTES = {
    en: [
      { paper: "The Daily Plunge", quote: "A bold triumph of gravity and fiber. You will laugh, you will cry, you will flush twice." },
      { paper: "The Porcelain Post", quote: "Critics agree: the most ambitious bathroom release of the entire fiscal quarter." },
      { paper: "Rolling Stool", quote: "An instant classic. A standing ovation from the plumbing department." },
      { paper: "The Flush Street Journal", quote: "Markets surged 4% upon witnessing this level of structural integrity." },
      { paper: "Toilet Times", quote: "Rarely does modern digestion achieve such effortless cinematic drama." },
      { paper: "Vogue Porcelain", quote: "Daring, sculptural, and unapologetically chic. This season's must-see drop." },
      { paper: "The New York Flush", quote: "A towering achievement in ceramic realism. Five stars without hesitation." },
      { paper: "National Plunger", quote: "Scientists are baffled. Plumbers are humbled. Humanity peaks right here." },
    ],
    es: [
      { paper: "El Diario del Trono", quote: "Un triunfo audaz de la gravedad y la fibra. Reirás, llorarás y tirarás dos veces de la cadena." },
      { paper: "La Gaceta de Porcelana", quote: "La crítica coincide: el lanzamiento más ambicioso del trimestre en el baño." },
      { paper: "El Mundo del Desagüe", quote: "Un clásico instantáneo. Ovación de pie por parte del departamento de fontanería." },
      { paper: "Financial Flush", quote: "Los mercados subieron un 4% al presenciar semejante nivel de integridad estructural." },
      { paper: "El País de la Fibra", quote: "Pocas veces la digestión moderna alcanza semejante drama cinematográfico." },
      { paper: "Rolling Stool España", quote: "Atrevido, escultural y con un aura irrepetible. Imprescindible de la temporada." },
      { paper: "The New York Flush", quote: "Un logro colosal del realismo cerámico. Cinco estrellas sin dudarlo." },
      { paper: "La Vanguardia del Trono", quote: "Los científicos están perplejos y los fontaneros aplauden de pie." },
    ],
  };

  function pickPressQuote(sub, lang) {
    return getPressQuotes(sub, lang, 1)[0];
  }

  function getPressQuotes(sub, lang, count = 3) {
    const pool = PRESS_QUOTES[lang === "es" ? "es" : "en"] || PRESS_QUOTES.en;
    const seedStr = `${sub.id || 0}:${sub.title || ""}`;
    let hash = 0;
    for (let i = 0; i < seedStr.length; i++) {
      hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
    }
    const stars =
      (sub.total_points || 0) >= 95
        ? "★★★★★"
        : (sub.total_points || 0) >= 78
        ? "★★★★☆"
        : "★★★☆☆";
    const out = [];
    for (let k = 0; k < Math.min(count, pool.length); k++) {
      const item = pool[(hash + k * 3) % pool.length];
      out.push({ ...item, stars });
    }
    return out;
  }

  function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const words = text.split(/\s+/);
    let line = "";
    let lineCount = 0;
    for (let i = 0; i < words.length; i++) {
      const test = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        lineCount++;
        if (lineCount >= maxLines) {
          ctx.fillText(truncate(line, line.length - 1) + "…", x, y);
          return;
        }
        ctx.fillText(line, x, y);
        line = words[i];
        y += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, y);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function truncate(str, n) {
    str = String(str || "");
    return str.length > n ? str.slice(0, n - 1) + "…" : str;
  }

  // Funny Clash-Royale-style startup jingle: royal trumpet + comic cartoon "plop!" + quick flush
  function playStartupJingle() {
    if (!sfxEnabled) return;
    const ctx = getCtx();
    if (!ctx) return;

    // 1) Crisp 3-note royal brass fanfare
    const notes = [
      [523.25, 0.0, 0.11],
      [659.25, 0.11, 0.11],
      [783.99, 0.22, 0.24],
      [1046.5, 0.46, 0.34],
    ];
    notes.forEach(([freq, start, dur]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + start);
      gain.gain.linearRampToValueAtTime(0.18, ctx.currentTime + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + dur + 0.02);
    });

    // 2) Comic water "PLOP!" sound at t=0.45s
    const plop = ctx.createOscillator();
    const plopGain = ctx.createGain();
    plop.type = "sine";
    plop.frequency.setValueAtTime(170, ctx.currentTime + 0.42);
    plop.frequency.exponentialRampToValueAtTime(580, ctx.currentTime + 0.56);
    plopGain.gain.setValueAtTime(0.001, ctx.currentTime + 0.42);
    plopGain.gain.linearRampToValueAtTime(0.28, ctx.currentTime + 0.45);
    plopGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.58);
    plop.connect(plopGain);
    plopGain.connect(ctx.destination);
    plop.start(ctx.currentTime + 0.42);
    plop.stop(ctx.currentTime + 0.6);

    // 3) Quick playful flush whoosh at t=0.62s
    setTimeout(() => playFlush(), 580);
  }

  return {
    isSfxEnabled,
    toggleSfx,
    playFlush,
    playFanfare,
    playStartupJingle,
    getPressQuotes,
    renderTradingCard,
  };
})();
