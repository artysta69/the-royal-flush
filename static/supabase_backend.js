/**
 * The Royal Flush — Pure-Browser Supabase Cloud Backend Adapter
 * Intercepts /api/* calls and executes them directly against Supabase Postgres & Storage
 * whenever window.ROYAL_SUPABASE.url and anonKey are configured.
 */

(function () {
  const cfg = window.ROYAL_SUPABASE || {};
  if (!cfg.url || !cfg.anonKey) return; // Fall back to local Python server when unconfigured

  const SB_URL = cfg.url.replace(/\/+$/, "");
  const SB_KEY = cfg.anonKey.trim();
  const BUCKET = "royal-flush-media";
  const REAL_FETCH = window.fetch.bind(window);

  const DEFAULT_RUBRIC = [
    { key: "bristol_scale", name: "Bristol Scale Perfection", max_points: 20, description: "How close to the mythical Type 4 (smooth, soft, cohesive)." },
    { key: "volume_mass", name: "Volume & Mass", max_points: 20, description: "Sheer scale, density, and ambition of the deposit." },
    { key: "color_vitality", name: "Color & Vitality", max_points: 15, description: "Classic healthy earth tones vs. questionable mystery hues." },
    { key: "structural_integrity", name: "Structural Integrity", max_points: 15, description: "Cohesiveness, coil geometry, and splash resistance." },
    { key: "artistic_composition", name: "Artistic Composition", max_points: 15, description: "Bowl framing, symmetry, spiral aesthetics, or recognizable shapes." },
    { key: "x_factor", name: "X-Factor / Aura", max_points: 15, description: "Pure comedic, dramatic, or awe-inspiring presence." },
    { key: "coil_geometry", name: "Coil & Swirl Geometry", max_points: 15, description: "Soft-serve spiral precision, Fibonacci curve, or accidental lookalike." },
    { key: "buoyancy", name: "Buoyancy / Submersion", max_points: 10, description: "Sinker vs. floater drama and majestic waterline poise." },
    { key: "cinematography", name: "Lighting & Cinematography", max_points: 10, description: "Framing, focus, dramatic shadows, and zero awkward foot-in-frame." },
    { key: "plumbers_nightmare", name: "Plumber's Nightmare", max_points: 15, description: "How close this came to requiring the Golden Plunger." },
  ];

  const DEFAULT_FART_RUBRIC = [
    { key: "resonance_bass", name: "Resonance & Bass", max_points: 20, description: "Depth, rumble, and sub-woofer impact of the acoustics." },
    { key: "duration_sustain", name: "Duration & Sustain", max_points: 20, description: "Endurance, length, and impressive breath control." },
    { key: "musicality_pitch", name: "Musicality & Pitch", max_points: 20, description: "Tonal shifts, vibrato, melody, or brass-instrument vibes." },
    { key: "acoustic_clarity", name: "Acoustic Clarity", max_points: 15, description: "Crispness, room reverb, and clean audio capture." },
    { key: "comedic_timing", name: "Comedic Timing", max_points: 15, description: "Surprise factor, dramatic pause, or punchline finish." },
    { key: "shockwave_aura", name: "Shockwave / Aura", max_points: 10, description: "Pure legendary room-clearing presence." },
    { key: "brass_realism", name: "Brass / Instrument Realism", max_points: 15, description: "How closely it mimics a trombone, tuba, motorcycle, or duck call." },
    { key: "plot_twist", name: "Plot Twist / Two-Parter", max_points: 10, description: "Surprise pause followed by an unexpected encore squeak." },
    { key: "risk_factor", name: "Risk Factor / Wetness Gamble", max_points: 10, description: "Dangerous acoustic texture that had the judges holding their breath." },
  ];

  const PERSONA_TAGS = {
    ramsay: "👨‍🍳 Chef Ramsay",
    attenborough: "🎩 Attenborough",
    sports: "⚽ Sports Desk",
    art_critic: "🎨 Art Critic",
    karen: "💁‍♀️ Karen",
    grandma: "👵 Grandma",
    cowboy: "🤠 Sheriff Cowboy",
    alien: "👽 Alien Lab",
    pirate: "🏴‍☠️ Capt. Flushbeard",
    noir: "🕵️ Detective Noir",
  };

  const PERSONA_LINES = {
    en: {
      ramsay: [
        "LOOK AT THE PRESENTATION! Finally, someone who respects fiber! Stunning execution—just don't get cocky.",
        "It's RAW ambition! Bold texture, decent geometry, though the landing nearly woke the whole kitchen!",
        "Bloody hell, that's Michelin-star porcelain work. Crisp, clean, and zero excuses!",
        "WHERE IS THE FIBER?! Actually—wait—look at that coil. Gorgeous. Simply gorgeous. Move on!",
        "My gran could do better—no, actually she couldn't. That's a five-star plating job right there!",
        "IT'S SEASONED TO PERFECTION! Bold silhouette, fearless landing, zero splash. Respect!",
        "Wake up! You call that a normal Tuesday?! That's championship-level gastronomy right there!",
        "Don't just stand there—frame it! Best execution I've seen all week in this bloody league!",
      ],
      attenborough: [
        "Here, in the quiet stillness of its porcelain habitat, we witness a truly majestic specimen of nature.",
        "Remarkable. Against all dietary odds, this rare formation emerges with quiet, timeless dignity.",
        "Observe the delicate geometry—a fleeting masterpiece that will soon return to the great plumbing cycle.",
        "Dawn breaks, coffee is consumed, and once again nature performs its most ancient morning ritual.",
        "Few travelers are privileged to witness such an undisturbed, sculptural marvel in the wild.",
        "Notice the calm poise beneath the surface—a triumph of patience, fiber, and gravity.",
        "In the grand tapestry of digestion, this specimen stands tall as an undisputed alpha.",
        "Truly astonishing. Centuries of human evolution have culminated in this exact porcelain moment.",
      ],
      sports: [
        "UNBELIEVABLE! ABSOLUTE SCENES IN THE BATHROOM! The crowd goes WILD for this championship contender!",
        "WHAT A FINISH! Textbook form, clutch timing, and straight to the top of the highlights reel!",
        "AND THEY'VE DONE IT! A fearless performance under pressure—the judges are on their feet!",
        "HE SCORES! SHE SCORES! EVERYBODY SCORES! Put this one straight into the Hall of Fame!",
        "STOP EVERYTHING! We are witnessing pure athletic greatness in the Porcelain Arena tonight!",
        "FROM DOWNTOWN—SPLASHLESS!! Not a single ripple out of place! Pure clutch DNA!",
        "THE STADIUM IS SHAKING! That might be the single greatest deposit of the entire season!",
        "WHAT A COMEBACK! Left it all on the porcelain and walked away with a legendary scorecard!",
      ],
      art_critic: [
        "Magnifique. A daring post-modern meditation on espresso, gravity, and the fragility of porcelain.",
        "Sublime minimalism with provocative silhouette. Truly belongs in a gallery—behind very thick glass.",
        "Avant-garde yet classical. One senses the artist's bold struggle between salad and late-night tacos.",
        "Bravissimo! The negative space against the white ceramic evokes early Picasso—with more fiber.",
        "A brutalist triumph. Raw, unapologetic, and emotionally resonant. Sotheby's would bid millions.",
        "Notice the chiaroscuro lighting and fearless asymmetry. Truly a generational visionary.",
        "Exquisite! A bold rejection of conformity—bold curves, earthy palette, zero hesitation.",
        "One weeps at the sheer vulnerability of this sculpture. Pure museum-grade digestion.",
      ],
      karen: [
        "Excuse me?! I would like to speak to the manager of this bathroom IMMEDIATELY. Leaving a 1-star Yelp review—actually, fine, great form, 4 stars.",
        "Do you have a permit for this?! I am calling the HOA right now—although I must admit, the symmetry is surprisingly tidy.",
        "Unacceptable! Nobody warned me about this level of volume! Still, I'm taking a photo for the neighborhood Facebook group.",
        "I am literally shaking right now! Do you know who my husband is?! Okay fine, solid Type 4, I'll allow it THIS time.",
        "This is a FAMILY restroom! Honestly, the audacity—though I have to admit it's cleaner than my neighbor's lawn.",
        "I'm posting this straight to Nextdoor! Wait… why is the presentation actually kind of impressive?!",
        "Hold on, did you wash your hands?! I'm watching you! High score, sure, but I'm STILL leaving a strongly worded comment.",
        "Excuse me, I was NEXT in line! Though I suppose art of this magnitude cannot be rushed.",
      ],
      grandma: [
        "Oh bless your heart, sweetie! Such a healthy little masterpiece—now come eat three bowls of my soup, you look too skinny!",
        "Ay mi amor, Grandma is SO proud of you! Eat a little more broccoli tomorrow and you'll win the whole league!",
        "Look how nice and tidy that is, darling! I'm putting this scorecard right on the refrigerator!",
        "Goodness gracious, that's a strong healthy belly right there! Have a cookie, you earned it!",
        "Sweetheart, make sure you drink plenty of water! Grandma gives you top marks and a big hug!",
        "Oh my stars! Just like your grandfather back in 1974—pure championship regularity!",
        "You're doing so well, honey! Take a sweater so you don't catch a cold in that bathroom!",
        "What a lovely little sculpture, dear! Tell your friends Grandma says you're #1!",
      ],
      cowboy: [
        "Well butter my biscuit, partner! That's the biggest outlaw deposit this side of the Rio Grande. Yeehaw!",
        "High noon at the Porcelain Saloon, and you just drew fastest on the trigger. Tip o' the hat, cowboy!",
        "Whoa there, stallion! That's pure frontier grit right there—solid as oak and twice as bold.",
        "I've ridden across seven counties and never seen a trailblazer drop one quite like that!",
        "Saddle up, buckaroo! The sheriff just pinned a gold star right onto this scorecard!",
        "That right there is a certified rodeo champion. Held on for the full eight seconds and stuck the landing!",
        "Giddyup! Not a drop of splash on your boots—that's true Wild West sharpshooting!",
        "Ring the dinner bell, boys! We've got a new legend riding into town today!",
      ],
      alien: [
        "Fascinating. The Earthling has produced a high-density organic sculpture. Transmitting telemetry to Mothership immediately.",
        "Log Entry 402: Human digestive propulsion continues to baffle the Galactic Council. Specimen rated highly impressive.",
        "Remarkable carbon geometry! Our probes detect traces of caffeine and questionable late-night Earth cuisine.",
        "Scanning complete: Structural integrity exceeds 94% of observed terrestrial mammals. Upgrading Earth's threat level.",
        "Alert the High Commander! This Earthling has achieved near-perfect cylindrical symmetry without anti-gravity.",
        "Extraordinary! Our lab technicians on Mars are applauding with all six tentacles.",
        "Bio-scan confirms peak hydration and heroic fiber consumption. Specimen cleared for intergalactic archive.",
        "We came in peace, yet we leave humbled by the sheer ambition of this porcelain artifact.",
      ],
      pirate: [
        "Shiver me timbers! That be the finest buried treasure ever dropped into Davy Jones' porcelain locker! Arr!",
        "Blimey, matey! A mighty cannonball splash worthy of the Seven Seas! Hoist the Golden Plunger!",
        "Yo ho ho! Solid as a ship's mast and twice as legendary. Ten doubloons to this scallywag!",
        "Avast ye landlubbers! Behold a kraken-sized marvel rising from the deep blue bowl!",
        "By Blackbeard's beard! That's a treasure map worth framing in the captain's cabin!",
        "Steady as she goes, sailor! Smooth sailing, crisp form, and zero mutiny in the bowels!",
        "Batten down the hatches! We've got a five-star buccaneer claiming the weekly booty!",
        "Arrr! Pour the rum and sound the brass—this pirate just conquered the Porcelain Sea!",
      ],
      noir: [
        "It was a dark, rainy Tuesday when it dropped into the bowl. No alibi, no splash—just cold, hard perfection.",
        "I've worked this beat for twenty years, kid, and I've never seen a silhouette that guilty of greatness.",
        "The coffee was hot, the fiber was high, and the evidence spoke for itself. Case closed.",
        "She walked in quiet, left a legend behind, and vanished before the fan even kicked on.",
        "In a city full of fakes, this specimen was the real deal—dense, bold, and unapologetic.",
        "Every clue pointed to late-night tacos, yet somehow the execution stayed ice-cold and clean.",
        "I poured myself a black coffee and stared at the scorecard. Some mysteries deserve a trophy.",
        "No witnesses, no regrets—just one unforgettable drop in the middle of a neon night.",
      ],
    },
    es: {
      ramsay: [
        "¡MIRA ESA PRESENTACIÓN! ¡Por fin alguien que respeta la fibra! Ejecución de estrella Michelin.",
        "¡Pura ambición CRUDA! Textura atrevida y buena geometría, ¡aunque el aterrizaje casi despierta a toda la cocina!",
        "¡Brutal! Trabajo impecable en porcelana, limpio y sin excusas. ¡Bravo!",
        "¿DÓNDE ESTÁ LA FIBRA?! Ah, espera... mira esa espiral. Magnífica. ¡Simplemente magnífica!",
        "¡Emplatado de cinco estrellas! Silueta valiente, cero salpicaduras y pura disciplina.",
        "¡Despierta! ¿A esto le llamas un martes normal? ¡Esto es alta gastronomía de campeonato!",
        "¡Enmárcalo ahora mismo! La mejor ejecución que he visto en toda la semana en esta liga.",
        "Textura impecable, temperatura perfecta, actitud ganadora. ¡Sí, chef!",
      ],
      attenborough: [
        "Aquí, en la quietud de su hábitat de porcelana, presenciamos un espécimen verdaderamente majestuoso.",
        "Extraordinario. Contra todo pronóstico dietético, esta rara formación emerge con dignidad serena.",
        "Observad la delicada geometría: una obra efímera destinada a volver al gran ciclo del agua.",
        "Amanece, llega el primer café y la naturaleza ejecuta una vez más su ritual más antiguo.",
        "Pocos exploradores tienen el privilegio de contemplar semejante escultura en estado puro.",
        "Notad la calma bajo la superficie: un triunfo de la paciencia, la fibra y la gravedad.",
        "En el gran tapiz de la digestión, este ejemplar destaca como un auténtico alfa.",
        "Asombroso. Siglos de evolución humana han culminado en este preciso instante de porcelana.",
      ],
      sports: [
        "¡INCREÍBLE! ¡GOOOLAZO EN EL TRONO! ¡El estadio se viene abajo ante semejante exhibición de campeonato!",
        "¡QUÉ REMATE! Técnica de manual, timing perfecto y directo al resumen de las mejores jugadas.",
        "¡HISTÓRICO! Actuación sin miedo bajo presión: los jueces aplauden de pie.",
        "¡PARAD TODO! ¡Estamos presenciando historia pura del deporte esta noche en la Arena!",
        "¡DESDE FUERA DEL ÁREA Y SIN SALPICAR! Ni una gota fuera de sitio. ¡Sangre fría total!",
        "¡TIEMBLA EL ESTADIO! ¡Podría ser la mejor entrega de toda la temporada!",
        "¡REMONTADA ÉPICA! Lo dejó todo en la porcelana y se lleva una puntuación legendaria.",
        "¡MVP INDUDABLE! Directo al Salón de la Fama sin pasar por el VAR.",
      ],
      art_critic: [
        "Magnifique. Una audaz meditación posmoderna sobre el café, la gravedad y la fragilidad de la porcelana.",
        "Minimalismo sublime con silueta provocadora. Digno de museo... detrás de un cristal muy grueso.",
        "Vanguardista pero clásico. Se percibe la lucha interior del artista entre la ensalada y los tacos.",
        "¡Bravissimo! El espacio negativo sobre la cerámica blanca recuerda al primer Picasso, pero con más fibra.",
        "Un triunfo brutalista. Crudo, valiente y emocionante. En una subasta pagarían millones.",
        "Fíjense en el claroscuro y esa asimetría sin complejos. Un verdadero visionario generacional.",
        "¡Exquisito! Curvas audaces, paleta terrosa y cero dudas en el trazo final.",
        "Uno casi llora ante semejante vulnerabilidad escultórica. Digestión digna del Prado.",
      ],
      karen: [
        "¡Perdona?! ¡Quiero hablar con el encargado de este baño AHORA MISMO! Voy a poner una reseña... bueno, vale, buena forma, 4 estrellas.",
        "¿Tienes permiso de la comunidad de vecinos para esto? ¡Voy a llamar al presidente, aunque admito que la simetría es impecable!",
        "¡Inaceptable! ¡Nadie me avisó de semejante volumen! Le hago foto para el grupo de WhatsApp del barrio.",
        "¡Estoy temblando! ¿Sabes quién es mi marido?! Bueno, vale, es un Tipo 4 decente, pasa por esta vez.",
        "¡Esto es un baño FAMILIAR! Qué descaro... aunque reconozco que está más limpio que el jardín de mi vecino.",
        "¡Voy a denunciar esto en Facebook! Espera... ¿por qué la presentación es tan buena?!",
        "¿Te has lavado las manos?! ¡Te estoy vigilando! Buena nota, sí, pero igual dejo una queja formal.",
        "¡Perdona, yo estaba PRIMERA en la cola! Aunque supongo que el arte de este nivel no se puede apresurar.",
      ],
      grandma: [
        "¡Ay mi vida, qué obra más sanita! La abuela está orgullosísima, pero ven a comerte dos platos de cocido que estás muy flaco.",
        "¡Qué maravilla, cariño! Mañana un poquito más de verdura y ganas toda la liga seguro.",
        "¡Mira qué apañado y perfecto! Esta puntuación la cuelgo en la nevera con un imán.",
        "¡Madre mía, qué barriguita más sana! Toma una galleta, te la has ganado con creces.",
        "¡Bebe mucha agüita, cielo! La abuela te pone sobresaliente y te manda un achuchón enorme.",
        "¡Igualito que tu abuelo en 1974! Pura regularidad de campeón.",
        "¡Qué bien lo haces, tesoro! Ponte una rebequita no vayas a coger frío en el baño.",
        "¡Qué escultura más mona, mi niño! Dile a tus amigos que la abuela dice que eres el #1.",
      ],
      cowboy: [
        "¡Arre, forastero! Ese es el depósito más grande al oeste del Río Grande. ¡Yeehaw!",
        "Mediodía en el Salón Porcelana y fuiste el más rápido desenfundando. ¡Me quito el sombrero, vaquero!",
        "¡Sujeta el caballo! Pura bravura de la frontera: firme como un roble y el doble de audaz.",
        "He cabalgado siete condados y jamás vi un pistolero dejar una huella así.",
        "¡Ensilla el potro! El sheriff acaba de clavar una estrella de oro en esta tarjeta.",
        "¡Campeón certificado del rodeo! Aguantó los ocho segundos enteros y clavó el aterrizaje.",
        "¡Ni una gota en las botas! Eso es puntería auténtica del Salvaje Oeste.",
        "¡Tocad la campana, muchachos! Hoy cabalga una nueva leyenda por el pueblo.",
      ],
      alien: [
        "Fascinante. El terrícola ha producido una escultura orgánica de alta densidad. Enviando datos a la Nave Nodriza.",
        "Bitácora 402: La propulsión digestiva humana sigue desconcertando al Consejo Galáctico. Espécimen sobresaliente.",
        "¡Geometría de carbono notable! Nuestros sensores detectan cafeína y tacos nocturnos cuestionables.",
        "Escaneo completo: la integridad estructural supera al 94% de los mamíferos terrestres.",
        "¡Avisad al Alto Comandante! Este humano logró simetría perfecta sin tecnología antigravedad.",
        "¡Extraordinario! Nuestros científicos en Marte aplauden con sus seis tentáculos.",
        "El bio-escáner confirma hidratación óptima y fibra heroica. Aprobado para el archivo intergaláctico.",
        "Vinimos en son de paz, pero nos marchamos humillados ante semejante obra de porcelana.",
      ],
      pirate: [
        "¡Mil rayos y centellas! ¡Es el mejor tesoro jamás arrojado al cofre de porcelana de Davy Jones! ¡Arr!",
        "¡Al abordaje, grumete! Un cañonazo digno de los Siete Mares. ¡Izad el Desatascador de Oro!",
        "¡Yo ho ho! Firme como el mástil de un galeón. ¡Diez doblones de oro para este bucanero!",
        "¡A la vista, marineros! Una bestia digna del Kraken emerge de las profundidades.",
        "¡Por la barba de Barbanegra! Este mapa del tesoro merece colgarse en el camarote del capitán.",
        "¡Viento en popa! Navegación suave, forma impecable y cero motines en la tripulación.",
        "¡Asegurad las escotillas! Un pirata cinco estrellas acaba de reclamar el botín semanal.",
        "¡Arrr! Servid el ron y que suenen los cañones: este corsario conquistó el Mar de Porcelana.",
      ],
      noir: [
        "Era un martes lluvioso cuando cayó en la taza. Sin coartada, sin salpicaduras... solo perfección fría y dura.",
        "Llevo veinte años en este oficio, chico, y nunca vi una silueta tan culpable de grandeza.",
        "El café estaba cargado, la fibra era alta y las pruebas hablaban por sí solas. Caso cerrado.",
        "Entró en silencio, dejó una leyenda atrás y desapareció antes de que se encendiera el extractor.",
        "En una ciudad llena de impostores, este ejemplar era auténtico: denso, valiente y sin disculpas.",
        "Todas las pistas apuntaban a tacos de madrugada, y aun así la ejecución fue impecable.",
        "Me serví un café solo y miré la puntuación. Algunos misterios merecen un trofeo.",
        "Sin testigos, sin remordimientos... solo una entrega inolvidable bajo las luces de neón.",
      ],
    },
  };

  const FART_LINES = {
    en: [
      "Rich brass resonance with an unforgettable finale. The judges felt that bass in their chairs.",
      "Crisp acoustic clarity and bold sustain. A true symphony of wind.",
      "Impressive pitch bend and fearless comedic timing. Instant Wind Division contender.",
      "Seismic low-end rumble! Sound engineers are still recalibrating the microphones.",
      "That vibrato could shatter a wine glass at ten paces. Pure concert-hall majesty!",
      "A bold two-part harmony with a surprise plot twist at the end. Standing ovation!",
      "Unbelievable lung—er, gut—capacity! Sustained like a championship foghorn!",
      "Clean attack, crisp decay, and zero hesitation. Sound design perfection!",
      "The room reverb turned a simple toot into an IMAX theatrical experience!",
      "Sub-bass frequencies normally reserved for monster truck rallies. Respect!",
      "A cheeky little staccato riff that caught the entire judging panel off guard!",
      "Grammy-nominated acoustics right there. Somebody sign this artist immediately!",
      "Short, punchy, and devastatingly funny. Pure comedic timing gold!",
      "Measured 4.2 on the Richter scale and 10/10 on our hearts. Legendary!",
    ],
    es: [
      "Resonancia de metales digna de orquesta. Los jueces sintieron ese bajo en sus sillas.",
      "Claridad acústica impecable y duración heroica. Una auténtica sinfonía del viento.",
      "Increíble modulación tonal y timing cómico perfecto. Serio candidato en División Viento.",
      "¡Retumbo sísmico! Los técnicos de sonido siguen recalibrando los micrófonos.",
      "Ese vibrato podría romper una copa de cristal a diez metros. ¡Majestuoso!",
      "Una armonía en dos tiempos con giro sorpresa al final. ¡Ovación de pie!",
      "¡Aguante legendario! Sostenido como la bocina de un transatlántico.",
      "Ataque limpio, eco de baño impecable y cero vergüenza. ¡Perfección sonora!",
      "La acústica de los azulejos convirtió esto en una experiencia de cine IMAX.",
      "Graves profundos dignos de un festival de música electrónica. ¡Respeto!",
      "Un solo travieso en staccato que pilló desprevenido a todo el jurado.",
      "Acústica nominada al Grammy. ¡Que alguien le haga contrato discográfico ya!",
      "Corto, seco y letalmente gracioso. Oro puro en timing cómico.",
      "Registró 4.2 en la escala Richter y un 10/10 en nuestros corazones. ¡Leyenda!",
    ],
  };

  const POOP_AWARDS = {
    en: [
      "The Sculptor", "Porcelain Sovereign", "Fiber Virtuoso", "Splashless Wonder",
      "Golden Ratio Champion", "The Architect", "Peak Regularity", "The Michelangelo",
      "Heavyweight Legend", "Silent Assassin", "Morning Royalty", "The Monolith",
      "Ceramic Picasso", "Titanium Core", "Crown Jewel", "Smooth Operator",
      "Gravity Master", "The Grand Finale",
    ],
    es: [
      "El Escultor", "Soberano de Porcelana", "Virtuoso de la Fibra", "Maravilla sin Salpicadura",
      "Proporción Áurea", "El Arquitecto", "Regularidad Máxima", "El Miguel Ángel",
      "Leyenda Peso Pesado", "Asesino Silencioso", "Realeza Matutina", "El Monolito",
      "Picasso Cerámico", "Núcleo de Titanio", "Joya de la Corona", "Operador Suave",
      "Maestro de la Gravedad", "El Gran Final",
    ],
  };

  const FART_AWARDS = {
    en: [
      "Trombone Virtuoso", "Subwoofer Legend", "The Brass Section", "Acoustic Thunder",
      "Wind Maestro", "Foghorn Champion", "Bass Drop King", "Reverb Royalty",
      "Symphony of Gas", "Seismic Soloist", "The Velvet Trumpet", "Echo Warrior",
      "Turbo Tooter", "Baritone Boss",
    ],
    es: [
      "Virtuoso del Trombón", "Leyenda Subwoofer", "Sección de Metales", "Trueno Acústico",
      "Maestro del Viento", "Campeón Sirena", "Rey del Bajo", "Realeza del Eco",
      "Sinfonía del Gas", "Solista Sísmico", "Trompeta de Terciopelo", "Guerrero del Reverb",
      "Turbo Viento", "Jefe Barítono",
    ],
  };

  if (window.ROYAL_COMEDY && window.ROYAL_COMEDY.registerBanks) {
    window.ROYAL_COMEDY.registerBanks({ PERSONA_LINES, FART_LINES, POOP_AWARDS, FART_AWARDS });
  }

  // --- Supabase REST helpers ---
  function sbHeaders(extra = {}) {
    const h = {
      apikey: SB_KEY,
      "Content-Type": "application/json",
      ...extra,
    };
    if (SB_KEY.startsWith("eyJ")) {
      h.Authorization = `Bearer ${SB_KEY}`;
    }
    return h;
  }

  async function sbRest(path, opts = {}) {
    const res = await REAL_FETCH(`${SB_URL}/rest/v1/${path}`, {
      ...opts,
      headers: sbHeaders(opts.headers || {}),
    });
    const text = await res.text();
    const data = text ? JSON.parse(text) : null;
    if (!res.ok) {
      throw new Error((data && (data.message || data.hint || data.error)) || `Supabase error ${res.status}`);
    }
    return data;
  }

  async function sbUploadMedia(dataUrl, division) {
    const [header, b64] = dataUrl.split(",", 2);
    const mimeMatch = header.match(/data:([^;]+);/);
    const mime = mimeMatch ? mimeMatch[1] : (division === "fart" ? "audio/webm" : "image/jpeg");
    let ext = division === "fart" ? "webm" : "jpg";
    if (mime.includes("png")) ext = "png";
    else if (mime.includes("webp")) ext = "webp";
    else if (mime.includes("wav")) ext = "wav";
    else if (mime.includes("mpeg") || mime.includes("mp3")) ext = "mp3";
    else if (mime.includes("ogg")) ext = "ogg";
    else if (mime.includes("mp4") || mime.includes("m4a")) ext = "m4a";

    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const blob = new Blob([bytes], { type: mime });
    const fname = `${division}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const uploadHeaders = {
      apikey: SB_KEY,
      "Content-Type": mime,
      "x-upsert": "true",
    };
    if (SB_KEY.startsWith("eyJ")) {
      uploadHeaders.Authorization = `Bearer ${SB_KEY}`;
    }
    const res = await REAL_FETCH(`${SB_URL}/storage/v1/object/${BUCKET}/${fname}`, {
      method: "POST",
      headers: uploadHeaders,
      body: blob,
    });
    if (!res.ok) {
      const errTxt = await res.text();
      throw new Error(`Storage upload failed: ${errTxt}`);
    }
    return {
      publicUrl: `${SB_URL}/storage/v1/object/public/${BUCKET}/${fname}`,
      bytes,
    };
  }

  async function sha256Hex(str) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  async function hashPin(pin) {
    return "sha256$" + (await sha256Hex("royal-flush-salt:" + pin));
  }

  function computeAgeBracket(age) {
    if (age === null || age === undefined || age === "") return [null, "open"];
    const a = Number(age);
    if (isNaN(a) || a < 18) return [null, "open"];
    const clamped = Math.min(120, Math.floor(a));
    if (clamped <= 24) return [clamped, "rookie"];
    if (clamped <= 39) return [clamped, "prime"];
    if (clamped <= 54) return [clamped, "veteran"];
    return [clamped, "senior"];
  }

  async function getSettingsMap() {
    const rows = await sbRest("rf_settings?select=*");
    const map = {};
    (rows || []).forEach((r) => (map[r.key] = r.value));
    map.rubric = map.rubric_json ? JSON.parse(map.rubric_json) : DEFAULT_RUBRIC;
    map.fart_rubric = map.fart_rubric_json ? JSON.parse(map.fart_rubric_json) : DEFAULT_FART_RUBRIC;
    const defaultStats = {
      total_visits: 0,
      unique_visitors: 0,
      today_date: "",
      today_visits: 0,
      mobile_visits: 0,
      desktop_visits: 0,
      last_visit_at: null,
      recent: [],
    };
    try {
      map.visitor_stats = map.visitor_stats_json
        ? { ...defaultStats, ...JSON.parse(map.visitor_stats_json) }
        : defaultStats;
    } catch (e) {
      map.visitor_stats = defaultStats;
    }
    return map;
  }

  async function isAdminReq(headers) {
    const tok = headers && (headers["X-Admin-Token"] || headers["x-admin-token"]);
    if (!tok) return false;
    const settings = await getSettingsMap();
    const expected = await sha256Hex("admin-tok:" + (settings.admin_password || "royal123"));
    return tok === expected;
  }

  async function verifyPlayerToken(username, headers) {
    const rows = await sbRest(`rf_users?username=eq.${encodeURIComponent(username)}&select=id,pin_hash`);
    if (!rows || !rows.length || !rows[0].pin_hash) return true;
    const tok = headers && (headers["X-Player-Token"] || headers["x-player-token"]);
    const expected = await sha256Hex("player-tok:" + username + ":" + rows[0].pin_hash);
    return tok === expected;
  }

  async function getOrCreateUser(username, avatar = "🚽", age = null) {
    username = String(username || "").trim().slice(0, 24) || "AnonymousThrone";
    const [cleanAge, bracket] = computeAgeBracket(age);
    const existing = await sbRest(`rf_users?username=eq.${encodeURIComponent(username)}&select=*`);
    if (existing && existing.length) {
      const u = existing[0];
      if (cleanAge !== null && (u.age !== cleanAge || u.avatar_emoji !== avatar)) {
        const updated = await sbRest(`rf_users?id=eq.${u.id}`, {
          method: "PATCH",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify({ age: cleanAge, age_bracket: bracket, avatar_emoji: avatar || u.avatar_emoji }),
        });
        return updated[0];
      }
      return u;
    }
    const created = await sbRest("rf_users", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        username,
        avatar_emoji: avatar || "🚽",
        age: cleanAge,
        age_bracket: bracket,
        streak_days: 0,
        bonus_points: 0,
      }),
    });
    return created[0];
  }

  async function awardBadge(userId, key, name, emoji, pts) {
    const existing = await sbRest(`rf_badges?user_id=eq.${userId}&badge_key=eq.${encodeURIComponent(key)}&select=id`);
    if (existing && existing.length) return null;
    await sbRest("rf_badges", {
      method: "POST",
      body: JSON.stringify({ user_id: userId, badge_key: key, badge_name: name, badge_emoji: emoji, points_awarded: pts }),
    });
    const u = await sbRest(`rf_users?id=eq.${userId}&select=bonus_points`);
    const curPts = (u && u[0] ? u[0].bonus_points : 0) + pts;
    await sbRest(`rf_users?id=eq.${userId}`, {
      method: "PATCH",
      body: JSON.stringify({ bonus_points: curPts }),
    });
    return { badge_key: key, badge_name: name, badge_emoji: emoji, points_awarded: pts };
  }

  async function runAiJudge(bytes, rubric, title, caption, lang, division, persona) {
    const sample = Array.from(bytes.slice(0, 64)).join(",") + "|" + title + "|" + caption + "|" + persona;
    const hex = await sha256Hex(sample);
    const digest = [];
    for (let i = 0; i < 32; i++) digest.push(parseInt(hex.slice(i * 2, i * 2 + 2), 16));

    const scores = {};
    rubric.forEach((item, idx) => {
      const maxPts = Math.max(1, Number(item.max_points));
      const ratio = 0.56 + (digest[idx % digest.length] / 255) * 0.42;
      scores[item.key] = Math.min(maxPts, Math.max(1, Math.round(maxPts * ratio)));
    });
    const totalScore = Object.values(scores).reduce((a, b) => a + b, 0);
    const lKey = lang === "es" ? "es" : "en";
    const tag = PERSONA_TAGS[persona] || "🤖 Royal AI";

    if (division === "fart") {
      const lines = FART_LINES[lKey] || FART_LINES.en;
      const awards = FART_AWARDS[lKey] || FART_AWARDS.en;
      return {
        engine: "royal-ai",
        bristol_type: 0,
        out_in_the_wild: false,
        scores,
        total_score: totalScore,
        title_award: awards[digest[12] % awards.length],
        commentary: `[${tag}] ${lines[digest[11] % lines.length]}`,
      };
    }

    const bristolPool = [3, 4, 4, 4, 5, 3, 2, 4];
    const bristol = bristolPool[digest[10] % bristolPool.length];
    const personaPool = (PERSONA_LINES[lKey] || PERSONA_LINES.en)[persona] || PERSONA_LINES.en.sports;
    const awards = POOP_AWARDS[lKey] || POOP_AWARDS.en;
    const wildWords = ["wild", "camp", "woods", "forest", "nature", "hike", "trail", "campo", "bosque", "naturaleza", "montaña", "monte"];
    const combined = `${title} ${caption}`.toLowerCase();
    const outInTheWild = wildWords.some((w) => combined.includes(w));

    // Blend curated classics (35%) with mega-massive combinatorial judge lines (65%) for 2,000+ unique verdicts!
    const useCombo = window.ROYAL_COMEDY && (digest[19] % 100) >= 35;
    const line = useCombo
      ? window.ROYAL_COMEDY.makeJudgeComment(persona, lKey, digest)
      : personaPool[digest[11] % personaPool.length];

    return {
      engine: "royal-ai",
      bristol_type: bristol,
      out_in_the_wild: outInTheWild,
      scores,
      total_score: totalScore,
      title_award: awards[digest[12] % awards.length],
      commentary: `[${tag}] ${line}`,
    };
  }

  function jsonResp(data, status = 200) {
    return new Response(JSON.stringify(data), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  }

  async function buildState(currentUsername) {
    const [users, subs, badges, votes, reactions, comments, hof, settings] = await Promise.all([
      sbRest("rf_users?select=*"),
      sbRest("rf_submissions?select=*&order=created_at.desc"),
      sbRest("rf_badges?select=*"),
      sbRest("rf_votes?select=*"),
      sbRest("rf_reactions?select=*"),
      sbRest("rf_comments?select=*&order=created_at.asc"),
      sbRest("rf_weekly_champions?select=*&order=id.desc&limit=20"),
      getSettingsMap(),
    ]);

    const userById = {};
    let curUser = null;
    (users || []).forEach((u) => {
      userById[u.id] = u;
      if (currentUsername && u.username === currentUsername) curUser = u;
    });

    const rxCounts = {}, myRx = {};
    (reactions || []).forEach((rx) => {
      rxCounts[rx.submission_id] = rxCounts[rx.submission_id] || {};
      rxCounts[rx.submission_id][rx.emoji] = (rxCounts[rx.submission_id][rx.emoji] || 0) + 1;
      if (curUser && rx.user_id === curUser.id) {
        myRx[rx.submission_id] = myRx[rx.submission_id] || [];
        myRx[rx.submission_id].push(rx.emoji);
      }
    });

    const cmBySub = {};
    (comments || []).forEach((c) => {
      const cu = userById[c.user_id] || { username: "Player", avatar_emoji: "🚽" };
      cmBySub[c.submission_id] = cmBySub[c.submission_id] || [];
      cmBySub[c.submission_id].push({ ...c, username: cu.username, avatar_emoji: cu.avatar_emoji });
    });

    const submissions = (subs || []).map((s) => {
      const u = userById[s.user_id] || { username: "Player", avatar_emoji: "🚽", age: null, age_bracket: "open", streak_days: 0 };
      return {
        ...s,
        username: u.username,
        avatar_emoji: u.avatar_emoji,
        age: u.age,
        age_bracket: u.age_bracket,
        streak_days: u.streak_days,
        ai_scores: typeof s.ai_scores_json === "string" ? JSON.parse(s.ai_scores_json) : (s.ai_scores_json || {}),
        timing_bonus_labels: typeof s.timing_bonus_labels === "string" ? JSON.parse(s.timing_bonus_labels) : (s.timing_bonus_labels || []),
        fuel_tags: typeof s.fuel_tags === "string" ? JSON.parse(s.fuel_tags) : (s.fuel_tags || []),
        reactions: rxCounts[s.id] || {},
        my_reactions: myRx[s.id] || [],
        comments: cmBySub[s.id] || [],
      };
    });

    const now = Date.now();
    const dayAgo = now - 86400 * 1000;
    const weekAgo = now - 7 * 86400 * 1000;

    const getPotd = (div) => {
      const divSubs = submissions.filter((s) => s.division === div);
      const recent = divSubs.filter((s) => new Date(s.created_at).getTime() >= dayAgo);
      const pool = recent.length ? recent : divSubs;
      if (!pool.length) return null;
      return [...pool].sort((a, b) => b.total_points - a.total_points)[0];
    };

    const badgesByUser = {};
    (badges || []).forEach((b) => {
      badgesByUser[b.user_id] = badgesByUser[b.user_id] || [];
      badgesByUser[b.user_id].push(b);
    });

    const leaderboard = (users || [])
      .map((u) => {
        const wSubs = submissions.filter(
          (s) => s.user_id === u.id && new Date(s.created_at).getTime() >= weekAgo
        );
        const subPts = wSubs.reduce((a, s) => a + (s.total_points || 0), 0);
        const poopPts = wSubs.filter((s) => s.division === "poop").reduce((a, s) => a + (s.total_points || 0), 0);
        const fartPts = wSubs.filter((s) => s.division === "fart").reduce((a, s) => a + (s.total_points || 0), 0);
        const allUserSubs = submissions.filter((s) => s.user_id === u.id);
        const tpRolls = allUserSubs.reduce((a, s) => a + (s.upvotes || 0), 0);
        const best = wSubs.reduce((m, s) => Math.max(m, s.total_points || 0), 0);
        return {
          id: u.id,
          username: u.username,
          avatar_emoji: u.avatar_emoji,
          age: u.age,
          age_bracket: u.age_bracket,
          streak_days: u.streak_days,
          bonus_points: u.bonus_points,
          weekly_uploads: wSubs.length,
          submission_points: subPts,
          poop_points: poopPts,
          fart_points: fartPts,
          poop_uploads: wSubs.filter((s) => s.division === "poop").length,
          fart_uploads: wSubs.filter((s) => s.division === "fart").length,
          tp_rolls: tpRolls,
          best_single_score: best,
          total_weekly_points: subPts + (u.bonus_points || 0),
          badges: badgesByUser[u.id] || [],
        };
      })
      .sort((a, b) => b.total_weekly_points - a.total_weekly_points || b.best_single_score - a.best_single_score)
      .map((u, idx) => ({ ...u, rank: idx + 1 }));

    const bracket_champions = {};
    for (const bk of ["rookie", "prime", "veteran", "senior"]) {
      const champ = leaderboard.find((u) => u.age_bracket === bk);
      if (champ) bracket_champions[bk] = champ;
    }

    const user_votes = {};
    if (curUser) {
      (votes || [])
        .filter((v) => v.voter_user_id === curUser.id)
        .forEach((v) => {
          user_votes[String(v.submission_id)] = user_votes[String(v.submission_id)] || [];
          user_votes[String(v.submission_id)].push(v.vote_type);
        });
    }

    const fuelAgg = {};
    submissions.forEach((s) => {
      (s.fuel_tags || []).forEach((tag) => {
        fuelAgg[tag] = fuelAgg[tag] || { tag, count: 0, sumAi: 0, sumTot: 0 };
        fuelAgg[tag].count += 1;
        fuelAgg[tag].sumAi += s.ai_total_score || 0;
        fuelAgg[tag].sumTot += s.total_points || 0;
      });
    });
    const fuel_stats = Object.values(fuelAgg)
      .map((v) => ({
        tag: v.tag,
        count: v.count,
        avg_ai: Math.round((v.sumAi / v.count) * 10) / 10,
        avg_total: Math.round((v.sumTot / v.count) * 10) / 10,
      }))
      .sort((a, b) => b.avg_total - a.avg_total);

    const d = new Date();
    const daysAhead = ((7 - ((d.getDay() + 6) % 7)) % 7) || 7;
    const nextMon = new Date(d.getFullYear(), d.getMonth(), d.getDate() + daysAhead, 0, 0, 0);
    const seconds_to_weekly_reset = Math.max(0, Math.floor((nextMon.getTime() - now) / 1000));

    return {
      pick_of_the_day: getPotd("poop"),
      picks_of_the_day: { poop: getPotd("poop"), fart: getPotd("fart") },
      weekly_leader: leaderboard[0] || null,
      bracket_champions,
      leaderboard,
      hall_of_fame: hof || [],
      fuel_stats,
      submissions,
      user_votes,
      seconds_to_weekly_reset,
      settings: {
        ai_mode: settings.ai_mode || "demo",
        ollama_url: settings.ollama_url || "http://localhost:11434",
        ollama_model: settings.ollama_model || "qwen2.5vl:3b",
        rubric: settings.rubric,
        fart_rubric: settings.fart_rubric,
        points: {
          upvote: Number(settings.points_upvote || 2),
          golden_plunger: Number(settings.points_golden_plunger || 5),
          early_bird: Number(settings.points_early_bird || 5),
          midnight_drop: Number(settings.points_midnight_drop || 5),
          company_time: Number(settings.points_company_time || 8),
          streak_per_day: Number(settings.points_streak_per_day || 5),
          pick_of_day: Number(settings.points_pick_of_day || 25),
          weekly_champion: Number(settings.points_weekly_champion || 100),
        },
      },
    };
  }

  // --- Intercept /api/* requests ---
  window.fetch = async function (input, init = {}) {
    const urlStr = typeof input === "string" ? input : input.url;
    if (!urlStr || !urlStr.startsWith("/api/")) {
      return REAL_FETCH(input, init);
    }

    const u = new URL(urlStr, window.location.origin);
    const path = u.pathname;
    const method = (init.method || "GET").toUpperCase();
    const headers = init.headers || {};
    const body = init.body ? JSON.parse(init.body) : {};

    try {
      if (path === "/api/state" && method === "GET") {
        const username = u.searchParams.get("username");
        return jsonResp(await buildState(username));
      }

      if (path === "/api/profile" && method === "POST") {
        const username = (body.username || "").trim().slice(0, 24);
        const avatar = (body.avatar_emoji || "🚽").trim().slice(0, 4);
        const age = body.age;
        const pin = String(body.pin || "").trim();
        if (!username) return jsonResp({ error: "Username is required" }, 400);
        if (age !== null && age !== undefined && age !== "" && Number(age) < 18) {
          return jsonResp({ error: "Players must be 18+ to join an age bracket" }, 400);
        }
        if (pin && pin.length < 4) {
          return jsonResp({ error: "PIN / Password must be at least 4 characters" }, 400);
        }
        const existing = await sbRest(`rf_users?username=eq.${encodeURIComponent(username)}&select=*`);
        if (existing && existing.length && existing[0].pin_hash) {
          const validTok = await verifyPlayerToken(username, headers);
          if (!validTok) {
            if (!pin || (await hashPin(pin)) !== existing[0].pin_hash) {
              return jsonResp({ error: "This username is PIN-protected. Enter the correct PIN to sign in." }, 401);
            }
          }
        }
        const user = await getOrCreateUser(username, avatar, age);
        let pinHash = user.pin_hash;
        if (pin && !pinHash) {
          pinHash = await hashPin(pin);
          await sbRest(`rf_users?id=eq.${user.id}`, {
            method: "PATCH",
            body: JSON.stringify({ pin_hash: pinHash }),
          });
        }
        const player_token = pinHash ? await sha256Hex("player-tok:" + username + ":" + pinHash) : "";
        return jsonResp({ ok: true, user: { ...user, has_pin: Boolean(pinHash), pin_hash: undefined }, player_token });
      }

      if (path === "/api/submissions" && method === "POST") {
        const username = (body.username || "").trim();
        const title = (body.title || "").trim().slice(0, 80);
        const caption = (body.caption || "").trim().slice(0, 240);
        const division = body.division === "fart" ? "fart" : "poop";
        const mediaDataUrl = division === "fart" ? body.audio_data_url : body.image_data_url;
        if (!username || !title || !mediaDataUrl) {
          return jsonResp({ error: "Username, title, and media are required" }, 400);
        }
        if (!(await verifyPlayerToken(username, headers))) {
          return jsonResp({ error: `'${username}' is PIN-protected. Sign in via Profile first.` }, 401);
        }

        const settings = await getSettingsMap();
        const activeRubric = division === "fart" ? settings.fart_rubric : settings.rubric;
        const user = await getOrCreateUser(username, body.avatar_emoji || "🚽", body.age);
        const { publicUrl, bytes } = await sbUploadMedia(mediaDataUrl, division);
        const ai = await runAiJudge(bytes, activeRubric, title, caption, body.lang || "en", division, body.judge_persona || "sports");

        const now = new Date();
        const todayStr = now.toISOString().slice(0, 10);
        const yestStr = new Date(now.getTime() - 86400 * 1000).toISOString().slice(0, 10);
        let newStreak = 1;
        if (user.last_upload_date === todayStr) newStreak = Math.max(1, user.streak_days || 1);
        else if (user.last_upload_date === yestStr) newStreak = (user.streak_days || 0) + 1;
        await sbRest(`rf_users?id=eq.${user.id}`, {
          method: "PATCH",
          body: JSON.stringify({ streak_days: newStreak, last_upload_date: todayStr }),
        });

        let timingPts = 0;
        const timingLabels = [];
        const hr = now.getHours();
        if (hr >= 5 && hr < 8) { timingPts += 5; timingLabels.push("Early Bird (+5)"); }
        else if (hr >= 0 && hr < 3) { timingPts += 5; timingLabels.push("Midnight Drop (+5)"); }
        if (division === "poop" && body.on_company_time) { timingPts += 8; timingLabels.push("💼 Secret Company Bonus (+8)"); }
        if (division === "fart" && body.recorded_live) { timingPts += 5; timingLabels.push("🎙️ Live Mic (+5)"); }
        const fartLocs = division === "fart" && Array.isArray(body.fart_locations) ? body.fart_locations.slice(0, 10) : [];
        if (division === "fart" && fartLocs.length) {
          const locPointsMap = {
            elevator: 15,
            crowd: 12,
            car: 10,
            office: 10,
            grocery: 8,
            mall: 8,
            blankets: 8,
            gym: 8,
            public_bathroom: 5,
            outdoors: 5,
          };
          let bestLocPts = 0;
          fartLocs.forEach((loc) => {
            if ((locPointsMap[loc] || 0) > bestLocPts) bestLocPts = locPointsMap[loc];
          });
          if (bestLocPts > 0) {
            timingPts += bestLocPts;
            timingLabels.push(`🕵️ Secret Location Bonus (+${bestLocPts})`);
          }
        }
        if (user.age_bracket === "senior") { timingPts += 5; timingLabels.push("👑 Senior Wisdom (+5)"); }
        const inTheWild = division === "poop" && ai.out_in_the_wild;
        if (inTheWild) { timingPts += 10; timingLabels.push("🏕️ Out in the Wild (+10)"); }

        // Poker Combos
        const otherDiv = division === "fart" ? "poop" : "fart";
        const otherToday = await sbRest(`rf_submissions?user_id=eq.${user.id}&division=eq.${otherDiv}&created_at=gte.${todayStr}T00:00:00Z&select=id`);
        let comboHit = null;
        if (otherToday && otherToday.length) {
          if (newStreak >= 5) { timingPts += 50; timingLabels.push("👑 ROYAL FLUSH COMBO (+50)"); comboHit = "royal_flush"; }
          else { timingPts += 15; timingLabels.push("🃏 Full House Combo (+15)"); comboHit = "full_house"; }
        }

        const streakPts = Math.min(newStreak, 7) * 5;
        const totalPoints = ai.total_score + timingPts + streakPts;
        const fuelTags = Array.isArray(body.fuel_tags) ? body.fuel_tags.slice(0, 6) : [];

        const created = await sbRest("rf_submissions", {
          method: "POST",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify({
            user_id: user.id,
            division,
            media_type: division === "fart" ? "audio" : "image",
            judge_persona: body.judge_persona || "sports",
            fuel_tags: fuelTags,
            title,
            caption,
            image_path: publicUrl,
            on_company_time: Boolean(body.on_company_time),
            ai_engine: ai.engine,
            ai_bristol_type: ai.bristol_type,
            ai_scores_json: ai.scores,
            ai_total_score: ai.total_score,
            ai_commentary: ai.commentary,
            ai_title_award: ai.title_award,
            timing_bonus_points: timingPts,
            timing_bonus_labels: timingLabels,
            streak_bonus_points: streakPts,
            total_points: totalPoints,
          }),
        });
        const sub = created[0];

        // Award applicable medals
        const newBadges = [];
        const tryB = async (k, n, e, p) => { const b = await awardBadge(user.id, k, n, e, p); if (b) newBadges.push(b); };
        await tryB("first_drop", "First Flush", "👶", 5);
        if (newStreak >= 3) await tryB("streak_3", "3-Day Streak", "🔥", 20);
        if (newStreak >= 7) await tryB("streak_7", "7-Day Iron Bowel", "🌋", 35);
        if (newStreak >= 30) await tryB("streak_30", "Porcelain Immortal", "💎", 100);
        if (comboHit === "royal_flush") await tryB("royal_flush_combo", "ROYAL FLUSH", "👑", 50);
        else if (comboHit === "full_house") await tryB("full_house_combo", "Full House", "🃏", 15);
        if (totalPoints >= 100) await tryB("century_club", "The Century Club", "💯", 25);
        if (ai.total_score >= 95) await tryB("perfect_score", "The Chosen One", "🌟", 50);
        if (division === "poop") {
          if (ai.bristol_type === 4 && (ai.scores.bristol_scale || 0) >= 18) await tryB("type4_purist", "Type 4 Purist", "🎯", 15);
          if ([6, 7].includes(ai.bristol_type)) await tryB("splash_zone", "Splash Zone", "🌊", 15);
          if ([1, 2].includes(ai.bristol_type)) await tryB("diamond_hard", "The Pebble King", "🪨", 15);
          if ((ai.scores.artistic_composition || 0) >= 14) await tryB("michelangelo", "The Michelangelo", "🎨", 15);
          if ((ai.scores.volume_mass || 0) >= 18) await tryB("heavyweight", "Heavyweight Champ", "🏋️", 15);
          if ((ai.scores.structural_integrity || 0) >= 14) await tryB("structural_titan", "Structural Engineer", "🏗️", 15);
          if ((ai.scores.x_factor || 0) >= 14) await tryB("x_factor_god", "Main Character Aura", "✨", 15);
        } else {
          if ((ai.scores.resonance_bass || 0) >= 17) await tryB("brass_section", "Brass Section", "🎺", 15);
          if ((ai.scores.musicality_pitch || 0) >= 18) await tryB("maestro_pitch", "Wind Maestro", "🎻", 15);
          if ((ai.scores.duration_sustain || 0) >= 18) await tryB("endurance_lung", "Marathon Toot", "⏱️", 15);
          if ((ai.scores.acoustic_clarity || 0) >= 14) await tryB("acoustic_gold", "Studio Quality", "🎧", 15);
          if ((ai.scores.comedic_timing || 0) >= 14) await tryB("comedy_gold", "Stand-Up Legend", "🤡", 15);
          if (body.recorded_live) await tryB("live_mic", "Live Mic Legend", "🎤", 10);
          if (fuelTags.includes("cheese")) await tryB("lactose_gambler", "Lactose Gambler", "🧀", 10);
          if (fartLocs.includes("elevator")) await tryB("fart_elevator", "Elevator Menace", "🛗", 20);
          if (fartLocs.includes("crowd")) await tryB("fart_crowd", "Crowd Disperser", "👥", 20);
          if (fartLocs.includes("car")) await tryB("fart_car", "Dutch Oven Driver", "🚗", 15);
          if (fartLocs.includes("grocery")) await tryB("fart_grocery", "Aisle 7 Biohazard", "🛒", 15);
          if (fartLocs.includes("mall")) await tryB("fart_mall", "Mall Echo Chamber", "🛍️", 15);
          if (fartLocs.includes("public_bathroom")) await tryB("fart_public_bath", "Stall Symphony", "🚻", 10);
          if (fartLocs.includes("outdoors")) await tryB("fart_outdoors", "Wind of the Wild", "🌲", 10);
          if (fartLocs.includes("blankets")) await tryB("fart_blankets", "Dutch Oven Master", "🛏️", 15);
          if (fartLocs.includes("office")) await tryB("fart_office", "Conference Room Menace", "🏢", 15);
          if (fartLocs.includes("gym")) await tryB("fart_gym", "Squat Rack Thunder", "🏋️", 15);
        }
        if (division === "poop" && body.on_company_time) await tryB("paid_to_poop", "Boss Makes a Dollar", "💼", 10);
        if (inTheWild) await tryB("call_of_the_wild", "Call of the Wild", "🏕️", 15);
        if (hr >= 5 && hr < 8) await tryB("early_riser", "Early Bird Champion", "🌅", 10);
        if (hr >= 0 && hr < 3) await tryB("midnight_owl", "Midnight Phantom", "🌙", 10);
        if (hr >= 12 && hr < 14) await tryB("lunch_break", "Lunch Break Bandit", "🥪", 10);
        if (hr >= 20 && hr < 23) await tryB("dinner_digest", "Post-Dinner Digestif", "🍽️", 10);
        if ([0, 6].includes(now.getDay())) await tryB("weekend_warrior", "Weekend Warrior", "🎉", 15);
        if (now.getDay() === 1 && hr < 10) await tryB("monday_survivor", "Monday Survivor", "😵", 15);
        if (now.getDay() === 5 && hr >= 12 && hr < 18) await tryB("friday_feeling", "TGIF Flush", "🕺", 15);
        if (body.judge_persona === "ramsay" && ai.total_score >= 80) await tryB("survived_ramsay", "Survived Chef Ramsay", "👨‍🍳", 15);
        if (body.judge_persona === "attenborough") await tryB("nature_doc", "National Geographic", "🎙️", 15);
        if (body.judge_persona === "art_critic" && ai.total_score >= 80) await tryB("art_gallery", "Louvre Worthy", "🖼️", 15);
        if (fuelTags.includes("spicy") && fuelTags.includes("tacos")) await tryB("playing_with_fire", "Playing With Fire", "🌶️", 10);
        if (fuelTags.includes("salad") && ai.total_score >= 80) await tryB("fiber_overlord", "Fiber Overlord", "🥦", 10);
        if (fuelTags.includes("coffee") && hr >= 5 && hr < 11) await tryB("espresso_rocket", "Espresso Rocket", "☕", 10);
        if (fuelTags.includes("beer")) await tryB("pub_legend", "After-Party Legend", "🍺", 10);
        if (fuelTags.length >= 3) await tryB("buffet_chaos", "All-You-Can-Eat Chaos", "🍔", 10);
        if (caption.length >= 60) await tryB("storyteller", "Porcelain Poet", "📖", 10);
        if (user.age_bracket === "senior") await tryB("senior_hall_of_fame", "Senior Hall of Famer", "🏛️", 15);

        return jsonResp({
          submission: {
            ...sub,
            username: user.username,
            avatar_emoji: user.avatar_emoji,
            ai_scores: ai.scores,
            timing_bonus_labels: timingLabels,
            fuel_tags: fuelTags,
          },
          new_badges: newBadges,
        }, 201);
      }

      if (path === "/api/vote" && method === "POST") {
        const { submission_id, username, vote_type } = body;
        if (!(await verifyPlayerToken(username, headers))) {
          return jsonResp({ error: `'${username}' is PIN-protected. Sign in via Profile first.` }, 401);
        }
        const voter = await getOrCreateUser(username);
        if (vote_type === "golden_plunger") {
          const today = new Date().toISOString().slice(0, 10);
          const used = await sbRest(`rf_votes?voter_user_id=eq.${voter.id}&vote_type=eq.golden_plunger&created_at=gte.${today}T00:00:00Z&select=id`);
          if (used && used.length) {
            return jsonResp({ error: "You already awarded your 1 daily Golden Plunger today!" }, 400);
          }
        }
        try {
          await sbRest("rf_votes", {
            method: "POST",
            body: JSON.stringify({ submission_id, voter_user_id: voter.id, vote_type }),
          });
        } catch (e) {
          return jsonResp({ error: "You already cast this vote on this submission" }, 400);
        }
        const rows = await sbRest(`rf_submissions?id=eq.${submission_id}&select=*`);
        const s = rows[0];
        const addPts = vote_type === "golden_plunger" ? 5 : 2;
        const patch = vote_type === "golden_plunger"
          ? { golden_plungers: (s.golden_plungers || 0) + 1, total_points: (s.total_points || 0) + addPts }
          : { upvotes: (s.upvotes || 0) + 1, total_points: (s.total_points || 0) + addPts };
        await sbRest(`rf_submissions?id=eq.${submission_id}`, { method: "PATCH", body: JSON.stringify(patch) });

        let new_badge = null;
        if (vote_type === "golden_plunger") {
          new_badge = await awardBadge(voter.id, "golden_generosity", "Golden Benefactor", "🪠", 10);
        }
        const allVotes = await sbRest(`rf_votes?voter_user_id=eq.${voter.id}&select=id`);
        if (allVotes && allVotes.length >= 5) {
          new_badge = (await awardBadge(voter.id, "judges_critic", "Judge's Critic", "🧐", 10)) || new_badge;
        }
        if (allVotes && allVotes.length >= 15) {
          new_badge = (await awardBadge(voter.id, "super_voter", "People's Champion", "🗳️", 15)) || new_badge;
        }
        return jsonResp({ ok: true, new_badge });
      }

      if (path === "/api/react" && method === "POST") {
        const { submission_id, username, emoji } = body;
        if (!(await verifyPlayerToken(username, headers))) {
          return jsonResp({ error: `'${username}' is PIN-protected. Sign in via Profile first.` }, 401);
        }
        const user = await getOrCreateUser(username);
        const existing = await sbRest(`rf_reactions?submission_id=eq.${submission_id}&user_id=eq.${user.id}&emoji=eq.${encodeURIComponent(emoji)}&select=id`);
        if (existing && existing.length) {
          await sbRest(`rf_reactions?id=eq.${existing[0].id}`, { method: "DELETE" });
          return jsonResp({ ok: true, active: false });
        }
        await sbRest("rf_reactions", { method: "POST", body: JSON.stringify({ submission_id, user_id: user.id, emoji }) });
        return jsonResp({ ok: true, active: true });
      }

      if (path === "/api/comment" && method === "POST") {
        const { submission_id, username, body: text } = body;
        if (!(await verifyPlayerToken(username, headers))) {
          return jsonResp({ error: `'${username}' is PIN-protected. Sign in via Profile first.` }, 401);
        }
        const user = await getOrCreateUser(username);
        await sbRest("rf_comments", { method: "POST", body: JSON.stringify({ submission_id, user_id: user.id, body: String(text || "").slice(0, 220) }) });
        return jsonResp({ ok: true }, 201);
      }

      if (path === "/api/report" && method === "POST") {
        const rows = await sbRest(`rf_submissions?id=eq.${body.submission_id}&select=report_count`);
        if (!rows || !rows.length) return jsonResp({ error: "Not found" }, 404);
        await sbRest(`rf_submissions?id=eq.${body.submission_id}`, {
          method: "PATCH",
          body: JSON.stringify({ report_count: (rows[0].report_count || 0) + 1 }),
        });
        return jsonResp({ ok: true });
      }

      if (path === "/api/battle" && method === "GET") {
        const div = u.searchParams.get("division") || "all";
        const st = await buildState(null);
        let pool = st.submissions;
        if (div === "poop" || div === "fart") {
          pool = pool.filter((s) => s.division === div);
        } else {
          const p = pool.filter((s) => s.division === "poop");
          const f = pool.filter((s) => s.division === "fart");
          const valid = [p, f].filter((arr) => arr.length >= 2);
          pool = valid.length ? valid[Math.floor(Math.random() * valid.length)] : pool;
        }
        if (pool.length < 2) return jsonResp({ pair: [], error: "Need at least 2 submissions in this division to battle!" });
        const shuffled = [...pool].sort(() => Math.random() - 0.5);
        return jsonResp({ pair: [shuffled[0], shuffled[1]] });
      }

      if (path === "/api/battle/vote" && method === "POST") {
        const { winner_id, loser_id } = body;
        const [wArr, lArr] = await Promise.all([
          sbRest(`rf_submissions?id=eq.${winner_id}&select=*`),
          sbRest(`rf_submissions?id=eq.${loser_id}&select=*`),
        ]);
        const w = wArr[0], l = lArr[0];
        const rw = w.elo_rating || 1200, rl = l.elo_rating || 1200;
        const expW = 1 / (1 + Math.pow(10, (rl - rw) / 400));
        const delta = Math.max(6, Math.round(24 * (1 - expW)));
        await Promise.all([
          sbRest(`rf_submissions?id=eq.${winner_id}`, {
            method: "PATCH",
            body: JSON.stringify({ elo_rating: rw + delta, battle_wins: (w.battle_wins || 0) + 1, total_points: (w.total_points || 0) + 3 }),
          }),
          sbRest(`rf_submissions?id=eq.${loser_id}`, {
            method: "PATCH",
            body: JSON.stringify({ elo_rating: Math.max(800, rl - delta), battle_losses: (l.battle_losses || 0) + 1 }),
          }),
        ]);
        if ((w.battle_wins || 0) + 1 >= 3) {
          await awardBadge(w.user_id, "arena_gladiator", "Arena Gladiator", "⚔️", 15);
        }
        return jsonResp({ ok: true, winner_new_elo: rw + delta, elo_delta: delta });
      }

      if (path === "/api/visit" && method === "POST") {
        const settings = await getSettingsMap();
        const stats = settings.visitor_stats;
        const today = new Date().toISOString().slice(0, 10);
        if (stats.today_date !== today) {
          stats.today_date = today;
          stats.today_visits = 0;
        }
        stats.total_visits = (stats.total_visits || 0) + 1;
        stats.today_visits = (stats.today_visits || 0) + 1;
        if (body && body.is_new_unique) {
          stats.unique_visitors = (stats.unique_visitors || 0) + 1;
        }
        const dev = body && body.device === "Mobile" ? "Mobile" : "Desktop";
        if (dev === "Mobile") stats.mobile_visits = (stats.mobile_visits || 0) + 1;
        else stats.desktop_visits = (stats.desktop_visits || 0) + 1;
        const nowIso = new Date().toISOString();
        stats.last_visit_at = nowIso;
        const recent = Array.isArray(stats.recent) ? stats.recent : [];
        recent.unshift({
          at: nowIso,
          device: dev,
          lang: (body && body.lang) || "en",
          is_new: Boolean(body && body.is_new_unique),
          ref: String((body && body.ref) || "").slice(0, 40),
        });
        stats.recent = recent.slice(0, 15);
        await sbRest("rf_settings?on_conflict=key", {
          method: "POST",
          headers: { Prefer: "resolution=merge-duplicates" },
          body: JSON.stringify({ key: "visitor_stats_json", value: JSON.stringify(stats) }),
        });
        return jsonResp({ ok: true });
      }

      // --- ADMIN ROUTES ---
      if (path === "/api/admin/login" && method === "POST") {
        const settings = await getSettingsMap();
        if (String(body.password || "") !== (settings.admin_password || "royal123")) {
          return jsonResp({ error: "Incorrect admin password" }, 401);
        }
        const token = await sha256Hex("admin-tok:" + (settings.admin_password || "royal123"));
        return jsonResp({ ok: true, token });
      }

      if (path === "/api/admin/logout") return jsonResp({ ok: true });

      if (!(await isAdminReq(headers))) {
        return jsonResp({ error: "Admin privileges required" }, 403);
      }

      if (path === "/api/admin/users" && method === "GET") {
        const st = await buildState(null);
        const [allUsers, allVotes] = await Promise.all([
          sbRest("rf_users?select=*&order=created_at.desc"),
          sbRest("rf_votes?select=voter_user_id"),
        ]);
        const users = (allUsers || []).map((usr) => {
          const uSubs = st.submissions.filter((s) => s.user_id === usr.id);
          const lbEntry = st.leaderboard.find((x) => x.id === usr.id);
          return {
            ...usr,
            poop_uploads: uSubs.filter((s) => s.division === "poop").length,
            fart_uploads: uSubs.filter((s) => s.division === "fart").length,
            tp_rolls: uSubs.reduce((a, s) => a + (s.upvotes || 0), 0),
            votes_cast: (allVotes || []).filter((v) => v.voter_user_id === usr.id).length,
            medals_count: lbEntry ? lbEntry.badges.length : 0,
            total_points: uSubs.reduce((a, s) => a + (s.total_points || 0), 0) + (usr.bonus_points || 0),
          };
        });
        const settings = await getSettingsMap();
        return jsonResp({ users, visitor_stats: settings.visitor_stats });
      }

      if (path === "/api/admin/reset-visitors" && method === "POST") {
        const emptyStats = {
          total_visits: 0,
          unique_visitors: 0,
          today_date: new Date().toISOString().slice(0, 10),
          today_visits: 0,
          mobile_visits: 0,
          desktop_visits: 0,
          last_visit_at: null,
          recent: [],
        };
        await sbRest("rf_settings?on_conflict=key", {
          method: "POST",
          headers: { Prefer: "resolution=merge-duplicates" },
          body: JSON.stringify({ key: "visitor_stats_json", value: JSON.stringify(emptyStats) }),
        });
        return jsonResp({ ok: true, visitor_stats: emptyStats });
      }

      if (path === "/api/admin/delete-submission" && method === "POST") {
        await sbRest(`rf_submissions?id=eq.${body.submission_id}`, { method: "DELETE" });
        return jsonResp({ ok: true });
      }

      if (path === "/api/admin/delete-user" && method === "POST") {
        await sbRest(`rf_users?id=eq.${body.user_id}`, { method: "DELETE" });
        return jsonResp({ ok: true });
      }

      if (path === "/api/admin/delete-comment" && method === "POST") {
        await sbRest(`rf_comments?id=eq.${body.comment_id}`, { method: "DELETE" });
        return jsonResp({ ok: true });
      }

      if (path === "/api/admin/clear-reports" && method === "POST") {
        await sbRest(`rf_submissions?id=eq.${body.submission_id}`, { method: "PATCH", body: JSON.stringify({ report_count: 0 }) });
        return jsonResp({ ok: true });
      }

      if (path === "/api/admin/change-password" && method === "POST") {
        const np = String(body.new_password || "").trim();
        if (np.length < 4) return jsonResp({ error: "Password must be at least 4 characters" }, 400);
        await sbRest("rf_settings?on_conflict=key", {
          method: "POST",
          headers: { Prefer: "resolution=merge-duplicates" },
          body: JSON.stringify({ key: "admin_password", value: np }),
        });
        return jsonResp({ ok: true });
      }

      if (path === "/api/admin/crown-weekly" && method === "POST") {
        const st = await buildState(null);
        if (!st.weekly_leader) return jsonResp({ error: "No players on the leaderboard yet!" }, 400);
        const now = new Date();
        const week_label = `Week ${Math.ceil(now.getDate() / 7)}, ${now.toLocaleString("en", { month: "short" })} ${now.getFullYear()}`;
        await sbRest("rf_weekly_champions", {
          method: "POST",
          body: JSON.stringify({
            week_label,
            username: st.weekly_leader.username,
            avatar_emoji: st.weekly_leader.avatar_emoji,
            total_points: st.weekly_leader.total_weekly_points,
            potd_title: st.pick_of_the_day ? st.pick_of_the_day.title : "",
          }),
        });
        await awardBadge(st.weekly_leader.id, "weekly_champion", "Weekly Champion", "👑", 100);
        return jsonResp({ ok: true, champion: st.weekly_leader.username, week_label });
      }

      if (path === "/api/admin/reset-competition" && method === "POST") {
        await sbRest("rf_reactions?id=gt.0", { method: "DELETE" });
        await sbRest("rf_comments?id=gt.0", { method: "DELETE" });
        await sbRest("rf_votes?id=gt.0", { method: "DELETE" });
        await sbRest("rf_badges?id=gt.0", { method: "DELETE" });
        await sbRest("rf_submissions?id=gt.0", { method: "DELETE" });
        await sbRest("rf_users?id=gt.0", { method: "DELETE" });
        await sbRest("rf_weekly_champions?id=gt.0", { method: "DELETE" });
        return jsonResp({ ok: true });
      }

      if (path === "/api/admin/reevaluate-all" && method === "POST") {
        const [subs, settings] = await Promise.all([
          sbRest("rf_submissions?select=*"),
          getSettingsMap(),
        ]);
        const upPts = Number(settings.points_upvote || 2);
        const gpPts = Number(settings.points_golden_plunger || 5);
        let updatedCount = 0;

        for (const s of subs || []) {
          const isFart = s.division === "fart" || s.media_type === "audio";
          const rubric = isFart ? settings.fart_rubric : settings.rubric;
          const oldScores =
            typeof s.ai_scores_json === "string"
              ? JSON.parse(s.ai_scores_json || "{}")
              : (s.ai_scores_json || {});

          const seedHex = await sha256Hex(`${s.id}|${s.title}|${s.caption}|${s.judge_persona || "sports"}`);
          const digest = [];
          for (let i = 0; i < 32; i++) digest.push(parseInt(seedHex.slice(i * 2, i * 2 + 2), 16));

          const newScores = {};
          rubric.forEach((cat, idx) => {
            const maxPts = Math.max(1, Number(cat.max_points));
            if (oldScores[cat.key] !== undefined && oldScores[cat.key] !== null) {
              newScores[cat.key] = Math.min(maxPts, Math.max(0, Number(oldScores[cat.key])));
            } else {
              const ratio = 0.56 + (digest[idx % digest.length] / 255) * 0.42;
              newScores[cat.key] = Math.min(maxPts, Math.max(1, Math.round(maxPts * ratio)));
            }
          });

          const newAiTotal = Object.values(newScores).reduce((a, b) => a + b, 0);
          const newTotal =
            newAiTotal +
            Number(s.timing_bonus_points || 0) +
            Number(s.streak_bonus_points || 0) +
            Number(s.upvotes || 0) * upPts +
            Number(s.golden_plungers || 0) * gpPts +
            Number(s.battle_wins || 0) * 3;

          await sbRest(`rf_submissions?id=eq.${s.id}`, {
            method: "PATCH",
            body: JSON.stringify({
              ai_scores_json: newScores,
              ai_total_score: newAiTotal,
              total_points: newTotal,
            }),
          });
          updatedCount++;
        }
        return jsonResp({ ok: true, updated_count: updatedCount });
      }

      if (path === "/api/settings" && method === "POST") {
        const upserts = [];
        if (body.ai_mode) upserts.push({ key: "ai_mode", value: body.ai_mode });
        if (body.ollama_url) upserts.push({ key: "ollama_url", value: body.ollama_url });
        if (body.ollama_model) upserts.push({ key: "ollama_model", value: body.ollama_model });
        if (body.rubric) upserts.push({ key: "rubric_json", value: JSON.stringify(body.rubric) });
        if (body.fart_rubric) upserts.push({ key: "fart_rubric_json", value: JSON.stringify(body.fart_rubric) });
        if (body.reset_rubric) {
          upserts.push({ key: "rubric_json", value: JSON.stringify(DEFAULT_RUBRIC) });
          upserts.push({ key: "fart_rubric_json", value: JSON.stringify(DEFAULT_FART_RUBRIC) });
        }
        if (upserts.length) {
          await sbRest("rf_settings?on_conflict=key", {
            method: "POST",
            headers: { Prefer: "resolution=merge-duplicates" },
            body: JSON.stringify(upserts),
          });
        }
        return jsonResp({ ok: true });
      }

      if (path === "/api/ollama/test") {
        return jsonResp({ reachable: false, models: [], configured_model_available: false });
      }

      return jsonResp({ error: "Not found" }, 404);
    } catch (err) {
      return jsonResp({ error: err.message || String(err) }, 500);
    }
  };
})();
