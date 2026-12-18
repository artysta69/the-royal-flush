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

      // Footer with live game URL
      ctx.fillStyle = "#fbbf24";
      ctx.font = "700 10.5px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        "👑 THE ROYAL FLUSH • artysta69.github.io/the-royal-flush",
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
    ru: [
      { paper: "Фарфоровая Правда", quote: "Монументальный триумф! Критики плачут, сантехники аплодируют стоя." },
      { paper: "Комсомольская Смывка", quote: "Смело, дерзко и с неповторимой аурой. Главный хит сезона!" },
      { paper: "Вестник Бристоля", quote: "Пять звёзд без сомнений — учёные до сих пор чешут затылки." },
      { paper: "Ежедневный Вантуз", quote: "Исторический момент для мирового туалетного спорта." },
    ],
  };

  function pickPressQuote(sub, lang) {
    return getPressQuotes(sub, lang, 1)[0];
  }

  function getPressQuotes(sub, lang, count = 3) {
    const pool = PRESS_QUOTES[lang] || PRESS_QUOTES.en;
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

  const CELEB_QUOTES = {
    poop: {
      en: [
        { who: "Luke Skywalker", emoji: "⚔️", quote: "You really blew that thing home!" },
        { who: "Darth Vader", emoji: "🖤", quote: "I find your lack of fiber disturbing." },
        { who: "Yoda", emoji: "🟢", quote: "Flush or flush not. There is no try." },
        { who: "Batman", emoji: "🦇", quote: "It's not the turd Gotham deserves, but the one it needs right now." },
        { who: "The Terminator", emoji: "🤖", quote: "I'll be back... right after my second cup of coffee." },
        { who: "Gandalf", emoji: "🧙", quote: "YOU SHALL NOT PASS! ...Wait, somehow it passed." },
        { who: "Tony Stark", emoji: "🦾", quote: "I am... Iron Colon." },
        { who: "Thanos", emoji: "🧤", quote: "Perfectly coiled, as all things should be." },
        { who: "Spider-Man", emoji: "🕷️", quote: "With great fiber comes great responsibility." },
        { who: "The Hulk", emoji: "💚", quote: "HULK FLUSH! ...Why handle break?!" },
        { who: "Deadpool", emoji: "🗡️", quote: "Maximum effort! Seriously, I think I pulled a hamstring." },
        { who: "Captain America", emoji: "🛡️", quote: "I can sit on this toilet all day." },
        { who: "Thor", emoji: "⚡", quote: "Bring me the Plunger! That thing is worthy of Mjolnir." },
        { who: "Shrek", emoji: "🧅", quote: "Better out than in, I always say!" },
        { who: "Buzz Lightyear", emoji: "🚀", quote: "To the sewer... and beyond!" },
        { who: "Rocky Balboa", emoji: "🥊", quote: "Yo Adrian, I dropped it!" },
        { who: "Forrest Gump", emoji: "🏃", quote: "Life is like a box of chocolates... wait, no, definitely NOT a chocolate." },
        { who: "Capt. Jack Sparrow", emoji: "🏴‍☠️", quote: "This is the day you will always remember as the day you almost clogged the bowl." },
        { who: "Morpheus", emoji: "🕶️", quote: "What if I told you... you didn't even need to wipe?" },
        { who: "Doc Brown", emoji: "⚡", quote: "Great Scott! 1.21 gigawatts of pure porcelain impact!" },
        { who: "Homer Simpson", emoji: "🍩", quote: "D'oh! ...Wait, woo-hoo! That's a personal record!" },
        { who: "Obi-Wan Kenobi", emoji: "🌌", quote: "It's over, plunger! I have the high porcelain!" },
        { who: "Vin Diesel", emoji: "🏎️", quote: "I don't have friends. I have fiber." },
        { who: "Samuel L. Jackson", emoji: "🕶️", quote: "I've had it with these colossal snakes in this porcelain bowl!" },
        { who: "Chuck Norris", emoji: "🥋", quote: "I don't flush the toilet. I stare at the poop until it runs down the drain." },
        { who: "Maximus (Gladiator)", emoji: "⚔️", quote: "Are you not entertained?! Look upon my masterpiece!" },
        { who: "Gollum", emoji: "💍", quote: "My preciousss... wait, flush it! Cast it into the sewer!" },
        { who: "Sherlock Holmes", emoji: "🔍", quote: "Elementary, my dear Watson — clearly fueled by midnight tacos." },
      ],
      es: [
        { who: "Luke Skywalker", emoji: "⚔️", quote: "¡De verdad volaste esa cosa hasta la meta!" },
        { who: "Darth Vader", emoji: "🖤", quote: "Encuentro tu falta de fibra... perturbadora." },
        { who: "Yoda", emoji: "🟢", quote: "Jalar la cadena o no jalar. No existe el intentar." },
        { who: "Batman", emoji: "🦇", quote: "No es el mojón que Gotham merece, sino el que necesita ahora." },
        { who: "Terminator", emoji: "🤖", quote: "Volveré... justo después de mi segunda taza de café." },
        { who: "Gandalf", emoji: "🧙", quote: "¡NO PUEDES PASAR! ...Espera, de algún modo sí pasó." },
        { who: "Tony Stark", emoji: "🦾", quote: "Yo soy... Colon de Hierro." },
        { who: "Thanos", emoji: "🧤", quote: "Perfectamente enrollado, como todo debe estar." },
        { who: "Spider-Man", emoji: "🕷️", quote: "Un gran consumo de fibra conlleva una gran responsabilidad." },
        { who: "Hulk", emoji: "💚", quote: "¡HULK JALA CADENA! ...¿Por qué palanca romper?!" },
        { who: "Deadpool", emoji: "🗡️", quote: "¡Máximo esfuerzo! En serio, creo que me desgarré un músculo." },
        { who: "Capitán América", emoji: "🛡️", quote: "Puedo estar sentado en este inodoro todo el día." },
        { who: "Thor", emoji: "⚡", quote: "¡Traedme el destapacaños! Esa bestia es digna del Mjolnir." },
        { who: "Shrek", emoji: "🧅", quote: "¡Mejor afuera que adentro, siempre lo digo!" },
        { who: "Buzz Lightyear", emoji: "🚀", quote: "¡Al alcantarillado... y más allá!" },
        { who: "Rocky Balboa", emoji: "🥊", quote: "¡Ey Adrian, lo solté!" },
        { who: "Forrest Gump", emoji: "🏃", quote: "La vida es como una caja de bombones... espera, no, eso NO es un bombón." },
        { who: "Cap. Jack Sparrow", emoji: "🏴‍☠️", quote: "Este es el día que siempre recordarás como el día que casi atascas el trono." },
        { who: "Morfeo", emoji: "🕶️", quote: "¿Y si te dijera... que ni siquiera necesitaste papel?" },
        { who: "Doc Brown", emoji: "⚡", quote: "¡Santo cielo! ¡1.21 gigavatios de puro impacto en porcelana!" },
        { who: "Homer Simpson", emoji: "🍩", quote: "¡D'oh! ...Espera, ¡yuju! ¡Es un récord personal!" },
        { who: "Obi-Wan Kenobi", emoji: "🌌", quote: "¡Se acabó, destapacaños! ¡Tengo la porcelana alta!" },
        { who: "Vin Diesel", emoji: "🏎️", quote: "No tengo amigos. Tengo fibra." },
        { who: "Samuel L. Jackson", emoji: "🕶️", quote: "¡Estoy harto de estas serpientes gigantes en esta taza!" },
        { who: "Chuck Norris", emoji: "🥋", quote: "Yo no tiro de la cadena. Miro fijo al mojón hasta que huye por el desagüe." },
        { who: "Máximo (Gladiador)", emoji: "⚔️", quote: "¿Acaso no os entretenéis?! ¡Contemplad mi obra maestra!" },
        { who: "Gollum", emoji: "💍", quote: "Mi tesssoro... espera, ¡tíralo por el desagüe del Monte del Destino!" },
        { who: "Sherlock Holmes", emoji: "🔍", quote: "Elemental, mi querido Watson — claramente impulsado por tacos de medianoche." },
      ],
      ru: [
        { who: "Люк Скайуокер", emoji: "⚔️", quote: "Ты реально довёл эту штуку до финиша!" },
        { who: "Дарт Вейдер", emoji: "🖤", quote: "Мне не нравится твоя нехватка клетчатки." },
        { who: "Йода", emoji: "🟢", quote: "Смывать или не смывать. Пробовать — не существует." },
        { who: "Бэтмен", emoji: "🦇", quote: "Это не тот шедевр, которого Готэм заслуживает, но тот, что нужен сейчас." },
        { who: "Терминатор", emoji: "🤖", quote: "Я вернусь... сразу после второй чашки кофе." },
        { who: "Гэндальф", emoji: "🧙", quote: "ТЫ НЕ ПРОЙДЁШЬ! ...Постой, как-то прошло." },
        { who: "Тони Старк", emoji: "🦾", quote: "Я — Железный Кишечник." },
        { who: "Танос", emoji: "🧤", quote: "Идеально сбалансировано, как и должно быть во Вселенной." },
        { who: "Человек-Паук", emoji: "🕷️", quote: "С большой клетчаткой приходит большая ответственность." },
        { who: "Халк", emoji: "💚", quote: "ХАЛК СМЫВАТЬ! ...Почему ручка сломалась?!" },
        { who: "Дэдпул", emoji: "🗡️", quote: "Максимум усилий! Кажется, я потянул мышцу." },
        { who: "Шрек", emoji: "🧅", quote: "Лучше наружу, чем внутри — я всегда так говорю!" },
        { who: "Чак Норрис", emoji: "🥋", quote: "Я не смываю унитаз. Я смотрю на него, пока всё само не убежит." },
        { who: "Вин Дизель", emoji: "🏎️", quote: "У меня нет друзей. У меня есть клетчатка." },
      ],
    },
    wind: {
      en: [
        { who: "Vin Diesel", emoji: "🏎️", quote: "Now that was fast and furious." },
        { who: "Luke Skywalker", emoji: "⚔️", quote: "You really blew that thing home!" },
        { who: "Han Solo", emoji: "🚀", quote: "She may not sound like much, kid, but she's got it where it counts." },
        { who: "Darth Vader", emoji: "🖤", quote: "I sense a great disturbance in the atmosphere." },
        { who: "Yoda", emoji: "🟢", quote: "Strong with the gas, this one is. Open a window, we must." },
        { who: "Batman", emoji: "🦇", quote: "I'm the hero this room needs, because nobody else can breathe in here." },
        { who: "The Terminator", emoji: "🤖", quote: "Come with me if you want to breathe." },
        { who: "Tony Stark", emoji: "🦾", quote: "JARVIS, activate maximum ventilation and seal the blast doors." },
        { who: "Thanos", emoji: "🧤", quote: "With one rip, half the room's oxygen ceased to exist." },
        { who: "Thor", emoji: "⚡", quote: "By Odin's beard! That thunder rivaled Mjolnir itself!" },
        { who: "Spider-Man", emoji: "🕷️", quote: "My Spidey-Sense is tingling... wait, no, that's just my eyes watering." },
        { who: "Deadpool", emoji: "🗡️", quote: "Did someone step on a duck, or did your soul just leave your body?" },
        { who: "Gandalf", emoji: "🧙", quote: "Fly, you fools! Before the cloud reaches the hallway!" },
        { who: "Doc Brown", emoji: "⚡", quote: "When this baby hits 88 decibels, you're gonna see some serious sh*t!" },
        { who: "Buzz Lightyear", emoji: "🚀", quote: "That wasn't farting — that was propulsive thrusting with style!" },
        { who: "Shrek", emoji: "🧅", quote: "Whoa! Even my swamp doesn't smell like that — respect!" },
        { who: "Capt. Jack Sparrow", emoji: "🏴‍☠️", quote: "Why is all the fresh air always gone?!" },
        { who: "Rocky Balboa", emoji: "🥊", quote: "It ain't about how hard you rip it — it's about how long you hold the note." },
        { who: "Captain America", emoji: "🛡️", quote: "Language! ...Actually, I think that violated the Geneva Convention." },
        { who: "The Hulk", emoji: "💚", quote: "HULK SMASH... sound barrier!" },
        { who: "Obi-Wan Kenobi", emoji: "🌌", quote: "That's no trumpet... that's a methane station." },
        { who: "Homer Simpson", emoji: "🍩", quote: "Mmm... silent but deadly. *sniff* D'OH!" },
        { who: "Arnold (Predator)", emoji: "🚁", quote: "GET TO THE WINDOW!! NOW!!" },
        { who: "Samuel L. Jackson", emoji: "🕶️", quote: "Say 'excuse me' again! I dare you, I double dare you!" },
        { who: "Forrest Gump", emoji: "🏃", quote: "Mama always said that one was gonna peel the paint off the walls." },
        { who: "Morpheus", emoji: "🕶️", quote: "Do you think that's air you're breathing right now?" },
      ],
      es: [
        { who: "Vin Diesel", emoji: "🏎️", quote: "Eso sí que fue rápido y furioso." },
        { who: "Luke Skywalker", emoji: "⚔️", quote: "¡De verdad volaste esa cosa hasta la meta!" },
        { who: "Han Solo", emoji: "🚀", quote: "Puede que no suene gran cosa, chico, pero tiene potencia donde importa." },
        { who: "Darth Vader", emoji: "🖤", quote: "Siento una gran perturbación en la atmósfera." },
        { who: "Yoda", emoji: "🟢", quote: "Fuerte con el gas, este es. Abrir una ventana, debemos." },
        { who: "Batman", emoji: "🦇", quote: "Soy el héroe que esta habitación necesita, porque nadie más puede respirar aquí." },
        { who: "Terminator", emoji: "🤖", quote: "Ven conmigo si quieres respirar." },
        { who: "Tony Stark", emoji: "🦾", quote: "JARVIS, activa la ventilación máxima y sella las puertas blindadas." },
        { who: "Thanos", emoji: "🧤", quote: "Con un solo tronido, la mitad del oxígeno de la sala desapareció." },
        { who: "Thor", emoji: "⚡", quote: "¡Por las barbas de Odín! ¡Ese trueno rivalizó con el mismísimo Mjolnir!" },
        { who: "Spider-Man", emoji: "🕷️", quote: "Mi sentido arácnido se activó... espera, no, solo me lloran los ojos." },
        { who: "Deadpool", emoji: "🗡️", quote: "¿Alguien pisó un pato o tu alma acaba de abandonar tu cuerpo?" },
        { who: "Gandalf", emoji: "🧙", quote: "¡Corred, insensatos! ¡Antes de que la nube llegue al pasillo!" },
        { who: "Doc Brown", emoji: "⚡", quote: "¡Cuando esta belleza alcance los 88 decibelios, vas a ver algo serio!" },
        { who: "Buzz Lightyear", emoji: "🚀", quote: "¡Eso no fue un pedo — fue propulsión a chorro con estilo!" },
        { who: "Shrek", emoji: "🧅", quote: "¡Guau! Ni mi pantano huele así — ¡mis respetos!" },
        { who: "Cap. Jack Sparrow", emoji: "🏴‍☠️", quote: "¿Por qué siempre se acaba el aire fresco?!" },
        { who: "Rocky Balboa", emoji: "🥊", quote: "No se trata de cuán fuerte lo sueltes, sino de cuánto aguantes la nota." },
        { who: "Capitán América", emoji: "🛡️", quote: "¡Ese lenguaje! ...De hecho, creo que eso violó la Convención de Ginebra." },
        { who: "Hulk", emoji: "💚", quote: "¡HULK ROMPER... barrera del sonido!" },
        { who: "Obi-Wan Kenobi", emoji: "🌌", quote: "Eso no es una trompeta... es una estación de metano." },
        { who: "Homer Simpson", emoji: "🍩", quote: "Mmm... silencioso pero letal. *snif* ¡D'OH!" },
        { who: "Arnold (Depredador)", emoji: "🚁", quote: "¡¡CORRAN A LA VENTANA!! ¡¡AHORA!!" },
        { who: "Samuel L. Jackson", emoji: "🕶️", quote: "¡Di 'perdón' otra vez! ¡Te reto, te reto dos veces!" },
        { who: "Forrest Gump", emoji: "🏃", quote: "Mamá siempre decía que uno así despegaría la pintura de las paredes." },
        { who: "Morfeo", emoji: "🕶️", quote: "¿De verdad crees que eso que respiras ahora es aire?" },
      ],
      ru: [
        { who: "Вин Дизель", emoji: "🏎️", quote: "Вот это был настоящий Форсаж!" },
        { who: "Люк Скайуокер", emoji: "⚔️", quote: "Ты реально разнёс эту комнату в пух и прах!" },
        { who: "Дарт Вейдер", emoji: "🖤", quote: "Я чувствую великое возмущение в атмосфере." },
        { who: "Йода", emoji: "🟢", quote: "Силён в газе этот воин. Окно открыть мы должны." },
        { who: "Бэтмен", emoji: "🦇", quote: "Я герой, который нужен этой комнате, потому что дышать здесь невозможно." },
        { who: "Терминатор", emoji: "🤖", quote: "Пойдём со мной, если хочешь дышать." },
        { who: "Тони Старк", emoji: "🦾", quote: "ДЖАРВИС, включай максимальную вентиляцию и закрывай шлюзы!" },
        { who: "Танос", emoji: "🧤", quote: "Один залп — и половина кислорода в комнате исчезла." },
        { who: "Тор", emoji: "⚡", quote: "Клянусь бородой Одина! Этот гром затмил сам Мьёльнир!" },
        { who: "Гэндальф", emoji: "🧙", quote: "Бегите, глупцы! Пока облако не дошло до коридора!" },
        { who: "Шрек", emoji: "🧅", quote: "Ого! Даже моё болото так не пахнет — уважение!" },
        { who: "Халк", emoji: "💚", quote: "ХАЛК ПРОБИТЬ... звуковой барьер!" },
        { who: "Морфеус", emoji: "🕶️", quote: "Ты правда думаешь, что сейчас дышишь воздухом?" },
        { who: "Арнольд (Хищник)", emoji: "🚁", quote: "БЕГОМ К ОКНУ!! НЕМЕДЛЕННО!!" },
      ],
    },
  };

  function getCelebQuotes(sub, lang, count = 1) {
    const isFart = Boolean(sub && (sub.division === "fart" || sub.media_type === "audio"));
    const div = isFart ? "wind" : "poop";
    const pool = (CELEB_QUOTES[div] && CELEB_QUOTES[div][lang]) || CELEB_QUOTES[div].en;
    const seedStr = `celeb:${sub.id || 0}:${sub.title || ""}:${sub.created_at || ""}`;
    let hash = 0;
    for (let i = 0; i < seedStr.length; i++) {
      hash = (hash * 37 + seedStr.charCodeAt(i)) >>> 0;
    }
    const out = [];
    for (let k = 0; k < Math.min(count, pool.length); k++) {
      out.push(pool[(hash + k * 7) % pool.length]);
    }
    return out;
  }

  const THEME_SONGS = {
    poop: {
      en: [
        { artist: "Johnny Cash", line: "And it burns, burns, burns... the ring of fire." },
        { artist: "Salt-N-Pepa", line: "Ah, push it... push it real good!" },
        { artist: "Snoop Dogg", line: "Drop it like it's hot!" },
        { artist: "Queen", line: "Another one hits the bowl!" },
        { artist: "Queen", line: "Mama, just clogged a drain... put a plunger to its head." },
        { artist: "Miley Cyrus", line: "I came in like a wrecking log!" },
        { artist: "AC/DC", line: "You've been... THUNDERDUMPED!" },
        { artist: "Europe", line: "It's the final pushdown!" },
        { artist: "Bon Jovi", line: "Whoa, we're halfway there... whoa-oh, prayin' for a flush!" },
        { artist: "Adele", line: "Hello from the bathroom stall... I must have flushed a thousand times." },
        { artist: "Metallica", line: "Exit light, enter brown... off to plumber-land!" },
        { artist: "Daft Punk", line: "Harder, Better, Faster, Browner." },
        { artist: "Rick Astley", line: "Never gonna give you up, never gonna clog you down..." },
        { artist: "Survivor", line: "It's the eye of the colon, it's the thrill of the flush!" },
        { artist: "Whitney Houston", line: "And I will always flush you!" },
        { artist: "Eminem", line: "Snap back to reality, ope there goes gravity... right into the bowl." },
        { artist: "Elton John", line: "Rocket log, burning out its fuse down here alone." },
        { artist: "Journey", line: "Don't stop, pushin' on! Hold on to that porcelain!" },
        { artist: "Coldplay", line: "Look at the bowl, look how it shines for you... and it was all brown." },
        { artist: "Fleetwood Mac", line: "Thunder only happens when you're straining." },
        { artist: "Nirvana", line: "Come as you are, as you were... just please flush twice." },
        { artist: "Guns N' Roses", line: "Welcome to the bathroom, we've got fun and stains!" },
        { artist: "The Rolling Stones", line: "I see a white bowl and I want it painted brown." },
        { artist: "Led Zeppelin", line: "And it's buying a stairway to the sewer." },
        { artist: "Michael Jackson", line: "Just flush it, flush it — no one wants to see it!" },
        { artist: "Prince", line: "I only wanted to see you splashing in the porcelain rain." },
        { artist: "Madonna", line: "Like a plunger, touched for the very first time!" },
        { artist: "U2", line: "I still haven't found what I'm looking for... oh wait, there it is." },
        { artist: "Red Hot Chili Peppers", line: "Flush it away, flush it away, flush it away now!" },
        { artist: "Green Day", line: "Wake me up when my legs stop being numb." },
        { artist: "Blink-182", line: "All the... brown things! True fiber brings!" },
        { artist: "System of a Down", line: "Wake up! Grab a brush and put a little fiber up!" },
        { artist: "Rihanna", line: "Shine bright like a porcelain throne!" },
        { artist: "Beyoncé", line: "If you liked it then you shoulda put a flush on it." },
        { artist: "Lady Gaga", line: "I'm on the edge of glory... and the edge of the seat!" },
        { artist: "Bruno Mars", line: "Don't believe me? Just flush!" },
        { artist: "Drake", line: "Started from the stomach, now we're here." },
        { artist: "The Weeknd", line: "Ooh, I'm blinded by the splash!" },
        { artist: "Post Malone", line: "Congratulations... that thing weighed four pounds." },
        { artist: "Elvis Presley", line: "You ain't nothing but a brown log, sitting in the bowl." },
        { artist: "Frank Sinatra", line: "I did it... my way. On company time." },
        { artist: "The Beatles", line: "Let it go, let it go, let it go... speaking words of wisdom, flush it twice." },
        { artist: "Bob Marley", line: "No fiber, no cry... actually, definitely cry." },
        { artist: "Dolly Parton", line: "Droppin' 9 to 5, what a way to make a livin'!" },
        { artist: "Toto", line: "I bless the splashes down in the porcelain!" },
      ],
      es: [
        { artist: "Johnny Cash", line: "Y arde, arde, arde... el anillo de fuego." },
        { artist: "Salt-N-Pepa", line: "¡Ah, empuja... empuja bien fuerte!" },
        { artist: "Snoop Dogg", line: "¡Suéltalo como si quemara!" },
        { artist: "Queen", line: "¡Otro más cae en la taza!" },
        { artist: "Queen", line: "Mamá, acabo de atascar el desagüe..." },
        { artist: "Miley Cyrus", line: "¡Entré como un tronco demoledor!" },
        { artist: "AC/DC", line: "¡Has sido... TRUENO-EVACUADO!" },
        { artist: "Europe", line: "¡Es el empujón final!" },
        { artist: "Bon Jovi", line: "¡Uoh, vamos a mitad de camino... rezando para que baje!" },
        { artist: "Adele", line: "Hola desde el cubículo del baño... habré tirado mil veces." },
        { artist: "Metallica", line: "Sale la luz, entra lo marrón... rumbo al fontanero." },
        { artist: "Daft Punk", line: "Más duro, mejor, más rápido, más marrón." },
        { artist: "Rick Astley", line: "Nunca te abandonaré, nunca te atascaré..." },
        { artist: "Survivor", line: "¡Es el ojo del colon, es la emoción de la cadena!" },
        { artist: "Whitney Houston", line: "¡Y siempre jalaré la cadena por ti!" },
        { artist: "Eminem", line: "Vuelve a la realidad, ahí va la gravedad... directo a la taza." },
        { artist: "Elton John", line: "Tronco cohete, quemando su mecha aquí abajo solo." },
        { artist: "Journey", line: "¡No dejes de empujar! ¡Aférrate a esa porcelana!" },
        { artist: "Coldplay", line: "Mira la taza, mira cómo brilla para ti... y todo era marrón." },
        { artist: "Fleetwood Mac", line: "Los truenos solo pasan cuando estás haciendo fuerza." },
        { artist: "Nirvana", line: "Ven tal como eres... pero por favor tira dos veces." },
        { artist: "Guns N' Roses", line: "¡Bienvenido al baño, tenemos diversión y manchas!" },
        { artist: "The Rolling Stones", line: "Veo una taza blanca y la quiero pintada de marrón." },
        { artist: "Led Zeppelin", line: "Y está bajando por una escalera hacia el alcantarillado." },
        { artist: "Michael Jackson", line: "¡Solo baja la palanca, nadie quiere verlo!" },
        { artist: "Prince", line: "Solo quería verte salpicando bajo la lluvia de porcelana." },
        { artist: "Madonna", line: "¡Como un destapacaños, usado por primera vez!" },
        { artist: "U2", line: "Todavía no encuentro lo que busco... ah espera, ahí cayó." },
        { artist: "Red Hot Chili Peppers", line: "¡Bájalo ya, bájalo ya, bájalo ahora!" },
        { artist: "Green Day", line: "Despiértame cuando se me desentuman las piernas." },
        { artist: "Blink-182", line: "¡Todas las cosas marrones que trae la fibra!" },
        { artist: "System of a Down", line: "¡Despierta! ¡Agarra un cepillo y come un poco de fibra!" },
        { artist: "Rihanna", line: "¡Brilla fuerte como un trono de porcelana!" },
        { artist: "Beyoncé", line: "Si te gustó, deberías haberle tirado de la cadena." },
        { artist: "Lady Gaga", line: "¡Estoy al borde de la gloria... y al borde del asiento!" },
        { artist: "Bruno Mars", line: "¿No me crees? ¡Solo mira y jala!" },
        { artist: "Drake", line: "Empezamos en el estómago y ahora estamos aquí." },
        { artist: "The Weeknd", line: "¡Ooh, estoy cegado por la salpicadura!" },
        { artist: "Post Malone", line: "Felicidades... esa bestia pesó dos kilos." },
        { artist: "Elvis Presley", line: "No eres más que un tronco marrón sentado en la taza." },
        { artist: "Frank Sinatra", line: "Lo hice... a mi manera. Y en horario laboral." },
        { artist: "The Beatles", line: "Déjalo ir, déjalo ir... palabras sabias, tira dos veces." },
        { artist: "Bob Marley", line: "Sin fibra no llores... bueno, hoy sí vas a llorar." },
        { artist: "Dolly Parton", line: "¡Evacuando de 9 a 5, qué forma de ganarse la vida!" },
        { artist: "Toto", line: "¡Bendigo las salpicaduras allá abajo en la porcelana!" },
      ],
      ru: [
        { artist: "Johnny Cash", line: "И оно жжёт, жжёт, жжёт... кольцо огня." },
        { artist: "Queen", line: "Ещё один пошёл на дно унитаза!" },
        { artist: "Snoop Dogg", line: "Сбрось это, пока горячо!" },
        { artist: "AC/DC", line: "Тебя накрыло... ГРОМОСМЫВОМ!" },
        { artist: "Europe", line: "Это финальный отсчёт... и смыв!" },
        { artist: "Bon Jovi", line: "О-о, мы на полпути... молимся, чтобы смылось!" },
        { artist: "Daft Punk", line: "Сильнее, Лучше, Быстрее, Плотнее." },
        { artist: "Metallica", line: "Гасни свет, наступает момент истины..." },
        { artist: "Whitney Houston", line: "И я всегда буду смывать за тобой!" },
        { artist: "Frank Sinatra", line: "Я сделал это... по-своему. И в рабочее время." },
        { artist: "Виктор Цой (Кино)", line: "Перемен требуют наши животы!" },
        { artist: "Ленинград", line: "На фарфоре — как на троне!" },
      ],
    },
    wind: {
      en: [
        { artist: "Phil Collins", line: "I can feel it coming in the air tonight... oh Lord." },
        { artist: "Nirvana", line: "Smells Like Bean Spirit." },
        { artist: "Britney Spears", line: "Oops!... I ripped it again." },
        { artist: "Shaggy", line: "It wasn't me." },
        { artist: "The Police", line: "Every breath you take... yeah, I'd hold it for a minute." },
        { artist: "Kansas", line: "All we are is gas in the wind." },
        { artist: "Bob Dylan", line: "The answer, my friend, is blowin' in the wind." },
        { artist: "Imagine Dragons", line: "I'm waking up to ash and gas... I'm breathing in the chemicals." },
        { artist: "Celine Dion", line: "Near, far, wherever you are... I believe that the stink will go on." },
        { artist: "Michael Jackson", line: "You've been hit by, you've been struck by... a smooth silent one." },
        { artist: "Elvis Presley", line: "A little less conversation, a little more ventilation!" },
        { artist: "Katy Perry", line: "Baby, you're a firework — come on, let your methane burst!" },
        { artist: "OutKast", line: "I'm sorry Ms. Jackson, ooooh — I am for real!" },
        { artist: "Scorpions", line: "Take me to the magic of the moment, on a wind of change..." },
        { artist: "Linkin Park", line: "I tried so hard and held it in, but in the end, it had to come out!" },
        { artist: "AC/DC", line: "Dirty deeds, ripped dirt cheap!" },
        { artist: "Queen", line: "We will, we will... RIP YOU!" },
        { artist: "Aerosmith", line: "I don't wanna close my nose, I don't wanna pass out..." },
        { artist: "MC Hammer", line: "Can't smell this! ...Wait, yes you definitely can." },
        { artist: "Taylor Swift", line: "Shake it off, shake it off — wait, don't shake it, just walk away!" },
        { artist: "Queen & David Bowie", line: "Under pressure! Pushing down on me, pushing down on you..." },
        { artist: "Jimi Hendrix", line: "Excuse me while I clear this room!" },
        { artist: "Pink Floyd", line: "Breathe, breathe in the air... actually, DO NOT breathe!" },
        { artist: "Bruce Springsteen", line: "Born to rip! Baby, we were born to rip!" },
        { artist: "Bon Jovi", line: "Shot through the nose, and you're to blame!" },
        { artist: "Def Leppard", line: "Pour some Febreze on me!" },
        { artist: "Guns N' Roses", line: "Take me down to the fresh-air city where the breeze is clean!" },
        { artist: "Metallica", line: "Master of methane, I'm pulling the cheek!" },
        { artist: "Backstreet Boys", line: "Tell me why — ain't nothin' but a bean-ache!" },
        { artist: "NSYNC", line: "Gas, gas, gas — bye, bye, bye! (Everyone leaving the room)" },
        { artist: "Eminem", line: "Will the real silent-but-deadly please stand up?" },
        { artist: "50 Cent", line: "Go shawty, it's your bean day — we gonna rip like it's your bean day!" },
        { artist: "Kanye West", line: "No one man should have all that methane." },
        { artist: "Billie Eilish", line: "I'm the bad gas... duh!" },
        { artist: "Dua Lipa", line: "Don't start now — open a window first!" },
        { artist: "The Killers", line: "Coming out of my cage and I've been doing just fine... *PFFFT*" },
        { artist: "Oasis", line: "Today is gonna be the day that they're gonna blame it back on you." },
        { artist: "Radiohead", line: "I'm a creep, I'm a weirdo... what the hell did I eat here?" },
        { artist: "A-ha", line: "Take on air! (Take on air!) I'll be gone in a day or two!" },
        { artist: "Cyndi Lauper", line: "Girls just wanna have air!" },
        { artist: "Whitney Houston", line: "I wanna breathe with somebody... in a different room!" },
        { artist: "Stevie Wonder", line: "Superstition ain't the way — but garlic and beans definitely were." },
        { artist: "Marvin Gaye", line: "I heard it through the grapevine... no wait, I heard it from the couch." },
        { artist: "Earth, Wind & Fire", line: "Do you remember... the 21st rip of September?" },
        { artist: "Bee Gees", line: "Ah, ha, ha, ha, holdin' your breath, holdin' your breath!" },
      ],
      es: [
        { artist: "Phil Collins", line: "Puedo sentirlo venir en el aire esta noche... oh Señor." },
        { artist: "Nirvana", line: "Huele a espíritu de frijol." },
        { artist: "Britney Spears", line: "¡Ups!... Lo solté otra vez." },
        { artist: "Shaggy", line: "No fui yo." },
        { artist: "The Police", line: "Cada respiro que des... mejor aguántalo un minuto." },
        { artist: "Kansas", line: "Todo lo que somos es gas en el viento." },
        { artist: "Bob Dylan", line: "La respuesta, amigo mío, está soplando en el viento." },
        { artist: "Imagine Dragons", line: "Despierto entre cenizas y gas... estoy respirando químicos." },
        { artist: "Celine Dion", line: "Cerca, lejos, donde estés... creo que el olor seguirá." },
        { artist: "Michael Jackson", line: "Te golpeó, te atacó... un criminal silencioso." },
        { artist: "Elvis Presley", line: "¡Un poco menos de conversación y mucha más ventilación!" },
        { artist: "Katy Perry", line: "¡Cariño, eres un fuego artificial — deja estallar ese metano!" },
        { artist: "OutKast", line: "Lo siento Sra. Jackson, ¡ooooh, va totalmente en serio!" },
        { artist: "Scorpions", line: "Llévame a la magia del momento, en un viento de cambio..." },
        { artist: "Linkin Park", line: "¡Lo aguanté tanto tiempo, pero al final tuvo que salir!" },
        { artist: "AC/DC", line: "¡Hechos sucios, soltados bien baratos!" },
        { artist: "Queen", line: "¡Nosotros te vamos a... TRONAR!" },
        { artist: "Aerosmith", line: "No quiero taparme la nariz, no quiero desmayarme..." },
        { artist: "MC Hammer", line: "¡No puedes oler esto! ...Espera, sí que puedes." },
        { artist: "Taylor Swift", line: "Sacúdelo, sacúdelo — espera, mejor solo sal caminando." },
        { artist: "Queen y David Bowie", line: "¡Bajo presión! Empujando fuerte sin parar..." },
        { artist: "Jimi Hendrix", line: "¡Discúlpenme mientras desalojan esta sala!" },
        { artist: "Pink Floyd", line: "Respira, respira el aire... ¡en realidad NO respires!" },
        { artist: "Bruce Springsteen", line: "¡Nacidos para tronar! ¡Nacidos para el viento!" },
        { artist: "Bon Jovi", line: "¡Disparo directo a la nariz, y tú tienes la culpa!" },
        { artist: "Def Leppard", line: "¡Échame un poco de ambientador encima!" },
        { artist: "Guns N' Roses", line: "¡Llévame a la ciudad del aire fresco donde la brisa es limpia!" },
        { artist: "Metallica", line: "¡Maestro del metano, soltando los vientos!" },
        { artist: "Backstreet Boys", line: "Dime por qué — ¡no es más que un dolor de frijoles!" },
        { artist: "NSYNC", line: "¡Adiós, adiós, adiós! (Todos saliendo del cuarto)" },
        { artist: "Eminem", line: "¿Puede ponerse de pie el verdadero silencioso pero letal?" },
        { artist: "50 Cent", line: "¡Vamos, es tu día de frijoles — vamos a tronar como nunca!" },
        { artist: "Kanye West", line: "Ningún ser humano debería tener tanto poder de metano." },
        { artist: "Billie Eilish", line: "Soy el gas malo... ¡duh!" },
        { artist: "Dua Lipa", line: "¡No empieces ahora — abre una ventana primero!" },
        { artist: "The Killers", line: "Saliendo de mi jaula y todo iba perfecto... *PRRRFT*" },
        { artist: "Oasis", line: "Hoy va a ser el día en que te echen la culpa a ti." },
        { artist: "Radiohead", line: "Soy un raro... ¿qué demonios cené anoche aquí?" },
        { artist: "A-ha", line: "¡Toma aire! ¡Me iré en un segundo o dos!" },
        { artist: "Cyndi Lauper", line: "¡Las chicas solo quieren aire puro!" },
        { artist: "Whitney Houston", line: "¡Quiero respirar con alguien... pero en otra habitación!" },
        { artist: "Stevie Wonder", line: "La superstición no fue — pero el ajo y los frijoles sí." },
        { artist: "Marvin Gaye", line: "Lo oí por ahí... no espera, lo oí directo desde el sofá." },
        { artist: "Earth, Wind & Fire", line: "¿Recuerdas... el tronido número 21 de septiembre?" },
        { artist: "Bee Gees", line: "¡Ah, ja, ja, ja, aguantando el aire, aguantando el aire!" },
      ],
      ru: [
        { artist: "Phil Collins", line: "Я чувствую, как это витает в воздухе сегодня ночью..." },
        { artist: "Nirvana", line: "Пахнет Духом Гороха." },
        { artist: "Britney Spears", line: "Упс!... Я снова пустил газ." },
        { artist: "Shaggy", line: "Это был не я." },
        { artist: "Scorpions", line: "Ветер перемен... срочно откройте форточку!" },
        { artist: "Queen", line: "Мы тебя... ПРОДУЕМ!" },
        { artist: "The Police", line: "Каждый твой вдох... лучше задержи дыхание на минуту." },
        { artist: "Kansas", line: "Всё, что мы есть — это газ на ветру." },
        { artist: "Imagine Dragons", line: "Я просыпаюсь и вдыхаю химикаты..." },
        { artist: "AC/DC", line: "Грязные дела — громко и дёшево!" },
        { artist: "Linkin Park", line: "Я так долго держал в себе, но в конце оно вырвалось!" },
        { artist: "Виктор Цой (Кино)", line: "А над городом плывут облака..." },
      ],
    },
  };

  function getThemeSong(sub, lang) {
    const isFart = Boolean(sub && (sub.division === "fart" || sub.media_type === "audio"));
    const div = isFart ? "wind" : "poop";
    const pool = (THEME_SONGS[div] && THEME_SONGS[div][lang]) || THEME_SONGS[div].en;
    const seedStr = `theme:${sub.id || 0}:${sub.title || ""}:${sub.created_at || ""}`;
    let hash = 0;
    for (let i = 0; i < seedStr.length; i++) {
      hash = (hash * 41 + seedStr.charCodeAt(i)) >>> 0;
    }
    const item = pool[hash % pool.length];
    return {
      ...item,
      label: lang === "es" ? "🎵 Canción Oficial" : lang === "ru" ? "🎵 Официальный Гимн" : "🎵 Official Theme Song",
    };
  }

  function getChallengeText(sub, lang) {
    const isEs = lang === "es";
    const isRu = lang === "ru";
    const isFart = Boolean(sub && (sub.division === "fart" || sub.media_type === "audio"));
    const pts = sub?.total_points ?? sub?.ai_total_score ?? 85;
    const url = "https://artysta69.github.io/the-royal-flush/";
    if (isRu) {
      const ruPool = isFart
        ? [
            `💨⚔️ ВЫЗОВ В THE ROYAL FLUSH: Мой залп в Лиге Ветра набрал ${pts} баллов! Сможешь побить? Запиши свой и пусть ИИ-судьи оценят 👉 ${url}`,
            `🎺🔥 Я только что выдал симфонию на ${pts} баллов в The Royal Flush! Спорим, не переплюнешь? (100% анонимно) 👉 ${url}`,
          ]
        : [
            `💩⚔️ ВЫЗОВ В THE ROYAL FLUSH: Мой шедевр в Лиге Трона набрал ${pts} баллов! Сможешь лучше? (100% анонимно, размытие ВКЛ) 👉 ${url}`,
            `🏆🚽 ${pts} баллов в Фарфоровой Лиге с диагнозом от Доктора Смыва! Заходи и попробуй побить мой рекорд 👉 ${url}`,
          ];
      return ruPool[Math.floor(Math.random() * ruPool.length)];
    }
    const pool = isFart
      ? isEs
        ? [
            `💨⚔️ RETO OFICIAL EN THE ROYAL FLUSH: Mi tronido sacó ${pts} pts en la División Viento. ¿Crees que puedes superarlo? Graba el tuyo y deja que Chef Ramsay y Karen te juzguen 👉 ${url}`,
            `🎺🔥 Acabo de soltar una sinfonía de ${pts} pts en The Royal Flush. Apuesto a que no tienes pulmones ni intestinos para ganarme — demuéstralo aquí 👉 ${url}`,
            `💨👑 ¡ATENCIÓN! Mi carta de la División Viento alcanzó ${pts} pts. Sube tu mejor gas y entra a la liga más absurda del siglo (100% anónimo) 👉 ${url}`,
            `🏆💨 ${pts} puntos de puro metano certificado por IA. ¿Te atreves a desafiar mi récord en The Royal Flush? 👉 ${url}`,
          ]
        : [
            `💨⚔️ OFFICIAL FLUSH-OFF CHALLENGE: My Wind Division rip just scored ${pts} pts! Think you can beat it? Record yours & let Chef Ramsay and Karen judge you 👉 ${url}`,
            `🎺🔥 I just dropped a ${pts}-pt symphony on The Royal Flush. Bet you don't have the guts to top this score — prove me wrong 👉 ${url}`,
            `💨👑 CALLING ALL CONTENDERS: My fart trading card hit ${pts} pts. Step up to the dumbest, greatest competitive game of the century (100% anonymous) 👉 ${url}`,
            `🏆💨 ${pts} points of AI-certified methane power. Think your wind is stronger? Take the Throne here 👉 ${url}`,
          ]
      : isEs
      ? [
          `💩⚔️ RETO OFICIAL EN THE ROYAL FLUSH: Mi obra maestra sacó ${pts} pts en la División Trono. ¿Crees que puedes superarlo? Sube el tuyo y deja que la IA te juzgue (100% anónimo) 👉 ${url}`,
          `🚽🔥 Acabo de soltar una leyenda de ${pts} pts en The Royal Flush. ¡Apuesto a que no mejoras esta puntuación! (Modo Seguro activado por defecto) 👉 ${url}`,
          `👑💩 ¡DESAFÍO REAL! Mi carta coleccionable alcanzó ${pts} pts con chequeo médico del Dr. Flush incluido. ¿Tienes lo necesario para el Trono? 👉 ${url}`,
          `🏆🚽 ${pts} puntazos en la Liga de Porcelana. Entra, ponte un apodo falso y demuestra si puedes vencer mi carta 👉 ${url}`,
        ]
      : [
          `💩⚔️ OFFICIAL FLUSH-OFF CHALLENGE: My Throne masterpiece just scored ${pts} pts! Think you can beat it? Drop yours & get roasted by 10 AI Judges (100% anonymous) 👉 ${url}`,
          `🚽🔥 I just dropped a ${pts}-pt legend on The Royal Flush. Bet you can't top this score — step up to the porcelain throne (Safe Blur is on by default!) 👉 ${url}`,
          `👑💩 ROYAL CHALLENGE: My gold trading card hit ${pts} pts with a Dr. Flush medical diagnosis. Think you've got what it takes? 👉 ${url}`,
          `🏆🚽 ${pts} points in the Porcelain League! Pick a fake username and see if you can beat my card on The Royal Flush 👉 ${url}`,
        ];
    return pool[Math.floor(Math.random() * pool.length)];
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
    getCelebQuotes,
    getThemeSong,
    getChallengeText,
    renderTradingCard,
  };
})();
