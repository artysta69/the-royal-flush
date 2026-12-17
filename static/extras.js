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
    },
  };

  function getCelebQuotes(sub, lang, count = 1) {
    const isFart = (sub && sub.division) === "wind";
    const div = isFart ? "wind" : "poop";
    const pool = (CELEB_QUOTES[div] && CELEB_QUOTES[div][lang === "es" ? "es" : "en"]) || CELEB_QUOTES[div].en;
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
    renderTradingCard,
  };
})();
