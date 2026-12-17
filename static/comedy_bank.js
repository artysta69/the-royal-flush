/**
 * The Royal Flush — Mega-Massive Comedy Bank (EN & ES)
 * Combines curated classics + combinatorial generators for thousands of unique
 * titles, backstories, judge reviews, and award titles without repeating!
 */

window.ROYAL_COMEDY = (() => {
  const TITLE_PARTS = {
    en: {
      poop: {
        adj: [
          "The Legendary", "Operation", "Revenge of the", "The Forbidden", "Midnight",
          "The Olympic", "Double Espresso", "The Majestic", "Chronicles of the", "The Unstoppable",
          "Secret", "The Titanium", "Royal", "The Post-Buffet", "The Splashless",
          "Nuclear", "The Renaissance", "Monday Morning", "The Heavyweight", "The Golden",
          "The Mysterious", "Turbo", "The Glacial", "The Cosmic", "The Unholy",
        ],
        noun: [
          "Monolith", "Swirl", "Kebab Aftermath", "Taco Reckoning", "Porcelain Miracle",
          "Fiber Sculpture", "Throne Drop", "Express Delivery", "Ceramic Tower", "Masterpiece",
          "Tribute", "Earthquake", "Log of Destiny", "Plumbing Challenge", "Rocket Launch",
          "Sovereign", "Zen Garden", "Colossus", "Artifact", "Grand Finale",
          "Volcano", "Comet", "Symphony", "Masterclass", "Plot Twist",
        ],
        suffix: [
          "", " #2", ": Director's Cut", " (No Wi-Fi Edition)", " on Company Time",
          " 4K Ultra HD", " — Stall 2", " at 7 AM", " Returns", " Unleashed",
          ": The Reckoning", " Deluxe", " Pro Max", " (Zero Splash)",
        ],
      },
      fart: {
        adj: [
          "The Seismic", "Symphony of the", "Hallway", "Turbo", "The Forbidden",
          "Carnegie Hall", "Midnight", "Category 5", "The Velvet", "Acoustic",
          "Diesel", "The Legendary", "Sub-Bass", "Stealth", "The Opera of",
          "Bathroom Reverb", "The Phantom", "Thunderous", "One-Take", "Baritone",
        ],
        noun: [
          "Trombone", "Subwoofer", "Foghorn", "Bean Rocket", "Brass Solo",
          "Chair-Shaker", "Cheese Concerto", "Richter 5.0", "Jazz Riff", "Sonic Boom",
          "Wind Gust", "Trumpet Encore", "Echo Chamber", "Airhorn", "Crescendo",
          "Bass Drop", "Earthquake", "Tuba Blast", "Whistle", "Plot Twist",
        ],
        suffix: [
          "", " in C-Minor", " (Live Mic)", " Unplugged", " — Remix",
          " 4K Dolby Atmos", " at High Noon", " (No Autotune)", " Extended Mix",
        ],
      },
    },
    es: {
      poop: {
        adj: [
          "El Legendario", "Operación", "La Venganza del", "El Prohibido", "Misión",
          "El Olímpico", "Doble Espresso:", "El Majestuoso", "Crónica del", "El Imparable",
          "Secreto:", "El Titánico", "Real", "El Post-Buffet:", "El Sin Salpicadura:",
          "Nuclear:", "El Renacentista", "Lunes Mañanero:", "El Peso Pesado:", "El Dorado",
          "El Misterioso", "Turbo", "El Cósmico", "El Épico", "El Histórico",
        ],
        noun: [
          "Monolito", "Remolino", "Kebab de las 2 AM", "Taco Picante", "Milagro de Porcelana",
          "Escultura de Fibra", "Terremoto del Trono", "Envío Exprés", "Torre de Cerámica", "Obra Maestra",
          "Tributo", "Desembarco", "Tronco del Destino", "Reto de Fontanería", "Lanzamiento Espacial",
          "Soberano", "Jardín Zen", "Coloso", "Artefacto", "Gran Final",
          "Volcán", "Cometa", "Sinfonía", "Clase Magistral", "Giro de Guion",
        ],
        suffix: [
          "", " #2", ": Versión del Director", " (Sin Wi-Fi)", " en Horario Laboral",
          " 4K Ultra HD", " — Baño 2", " a las 7 AM", " Regresa", " Sin Piedad",
          " Deluxe", " Pro Max", " (Cero Salpicaduras)",
        ],
      },
      fart: {
        adj: [
          "El Sísmico", "Sinfonía del", "Eco de Pasillo:", "Turbo", "El Prohibido",
          "Filarmónica:", "Medianoche:", "Huracán Categoría 5:", "Trompeta de", "Acústico:",
          "Motor Diésel:", "El Legendario", "Sub-Graves:", "Sigiloso:", "Ópera del",
          "Reverb de Azulejo:", "El Fantasma del", "Atronador:", "En Una Toma:", "Barítono:",
        ],
        noun: [
          "Trombón", "Subwoofer", "Sirena de Barco", "Cohete de Alubias", "Solo de Metales",
          "Temblor de Silla", "Concierto de Queso", "Escala 5.0", "Solo de Jazz", "Estallido Sónico",
          "Vendaval", "Bis de Trompeta", "Cámara de Eco", "Bocina", "Crescendo",
          "Golpe de Bajo", "Terremoto", "Tuba Mortal", "Silbido", "Giro Sorpresa",
        ],
        suffix: [
          "", " en Do Menor", " (En Vivo)", " Unplugged", " — Remix",
          " Dolby Atmos", " (Sin Autotune)", " Versión Extendida",
        ],
      },
    },
  };

  const CAPTION_PARTS = {
    en: {
      poop: {
        fuel: [
          "Two double espressos and a dream.",
          "Last night's extra-spicy tacos just clocked in.",
          "Sponsored by 3 coffees, half a salad, and pure willpower.",
          "Yesterday's all-you-can-eat buffet has officially resigned.",
          "Powered by cold brew, beans, and questionable life choices.",
          "Held it through 40 minutes of bumper-to-bumper traffic.",
          "Skipped a pointless Zoom meeting to create this legend.",
          "Walked in at 3% battery with zero Wi-Fi and survived.",
          "Ten minutes reading shampoo ingredients finally paid off.",
          "My boss thinks I'm building a Q4 spreadsheet right now.",
          "A peaceful 6-minute vacation from adult responsibilities.",
          "Olympic-level fiber intake finally paying dividends.",
        ],
        punch: [
          "Zero splash, Swiss-watch precision.",
          "Plumbing department is now on yellow alert.",
          "If this doesn't win Pick of the Day, I demand a recount.",
          "Walked in a mortal, walked out a porcelain sovereign.",
          "My grandma would hang this scorecard on the fridge.",
          "The bathroom fan is working overtime today.",
          "Frame it and put it in the Louvre immediately.",
          "Personal best of the entire fiscal quarter.",
          "Not a single ripple out of place. Pure art.",
          "The judges better stand up and applaud this one.",
        ],
      },
      fart: {
        fuel: [
          "Beans put in serious overtime for this solo.",
          "Yesterday's cheese platter demanded a live concert.",
          "Recorded in tiled-bathroom reverb for Carnegie Hall acoustics.",
          "No autotune, 100% raw acoustic power in a single take.",
          "Garlic, broccoli, and pure brass-section ambition.",
          "That midnight kebab just dropped its debut album.",
          "Held this symphony in during an entire elevator ride.",
          "Pure diaphragm control worthy of an opera singer.",
        ],
        punch: [
          "Rattled the chair legs and startled the neighbor's cat.",
          "Pretty sure a car alarm went off outside.",
          "My dog left the room in sheer disbelief.",
          "Headphones strongly recommended for maximum sub-bass.",
          "Beethoven himself couldn't write a crescendo like that.",
          "The awkward silence afterward lasted 45 full seconds.",
          "Sound engineers are still recalibrating the mic.",
          "Short, punchy, and guaranteed to clear a room.",
        ],
      },
    },
    es: {
      poop: {
        fuel: [
          "Dos cafés dobles, un croissant y pura fe.",
          "Los tacos extra picantes de anoche acaban de fichar entrada.",
          "Patrocinado por 3 cafés, media ensalada y pura fuerza de voluntad.",
          "El buffet libre de ayer acaba de presentar su dimisión oficial.",
          "Impulsado por alubias, café solo y decisiones cuestionables.",
          "Aguanté 40 minutos de atasco para llegar a mi trono.",
          "Me salté una reunión eterna de Zoom para esculpir esta leyenda.",
          "Entré con 3% de batería y sin Wi-Fi, y salí victorioso.",
          "Diez minutos leyendo etiquetas de champú valieron cada segundo.",
          "Mi jefe cree que estoy preparando un informe urgente.",
          "Unas mini vacaciones espirituales de 6 minutos lejos del mundo.",
          "Ingesta de fibra a nivel olímpico dando sus frutos.",
        ],
        punch: [
          "Cero salpicaduras, precisión suiza certificada.",
          "El departamento de fontanería está en alerta amarilla.",
          "Si esto no gana la Elección del Día, pido recuento.",
          "Entré ciudadano normal, salí soberano de la porcelana.",
          "Mi abuela colgaría esta puntuación en la nevera.",
          "El extractor del baño está haciendo horas extra hoy.",
          "Enmarcar y enviar directo al Museo del Prado.",
          "Récord personal de todo el trimestre.",
          "Ni una gota fuera de sitio. Puro arte.",
          "Los jueces deberían aplaudir de pie.",
        ],
      },
      fart: {
        fuel: [
          "Las alubias hicieron horas extra para este solo.",
          "La tabla de quesos de anoche exigió concierto en vivo.",
          "Grabado con reverb natural de azulejos nivel auditorio.",
          "Sin autotune, 100% potencia acústica en una sola toma.",
          "Ajo, brócoli y pura ambición de sección de metales.",
          "El kebab de medianoche acaba de lanzar su primer álbum.",
          "Aguanté esta sinfonía durante todo un viaje en ascensor.",
          "Control de diafragma digno de cantante de ópera.",
        ],
        punch: [
          "Temblaron hasta las patas de la silla y se asustó el gato.",
          "Juraría que saltó la alarma de un coche en la calle.",
          "Mi perro salió de la habitación decepcionado.",
          "Se recomiendan auriculares con buenos graves.",
          "Ni Beethoven compuso un crescendo semejante.",
          "El silencio incómodo después duró 45 segundos.",
          "Los técnicos de sonido siguen recalibrando el micro.",
          "Corto, seco y capaz de vaciar una sala entera.",
        ],
      },
    },
  };

  // Combinatorial Judge Commentary Parts (10 judges × 6 openers × 6 bodies × 6 closers = 2,160+ lines per language!)
  const JUDGE_COMBOS = {
    en: {
      ramsay: {
        open: ["BLOODY HELL!", "LOOK AT THAT!", "STUNNING!", "WAKE UP!", "FINALLY!", "OH MY GOODNESS!"],
        mid: [
          "Now THAT is Michelin-star fiber execution.",
          "Crisp geometry, bold seasoning, zero excuses.",
          "The presentation alone puts half this league to shame.",
          "Raw ambition paired with absolute porcelain discipline.",
          "Look at the texture—fearless, cohesive, and properly rested.",
          "My gran couldn't plate a cleaner drop if she tried.",
        ],
        close: [
          "Frame it and move on!",
          "Five stars—just don't let it go to your head!",
          "Yes, chef! Championship material!",
          "Zero splash, maximum respect!",
          "Put it straight on the tasting menu!",
          "Best thing I've seen in this bloody bathroom all week!",
        ],
      },
      karen: {
        open: ["Excuse me?!", "Unbelievable!!", "I am LITERALLY shaking!", "Hold EVERYTHING!", "Do you have a permit?!", "I want the MANAGER!"],
        mid: [
          "I was about to leave a 1-star Yelp review, yet the symmetry is shockingly tidy.",
          "I'm calling the HOA right now—although I admit the form is weirdly impressive.",
          "This is a FAMILY restroom! Still, I have to respect that level of commitment.",
          "I'm posting this straight to the neighborhood Facebook group immediately.",
          "Nobody warned me about this volume, yet somehow it's cleaner than my neighbor's lawn.",
          "Did you even wash your hands?! Fine, great execution, I'll allow it THIS once.",
        ],
        close: [
          "4.5 stars, and I'm STILL watching you!",
          "Consider yourself officially warned—and highly rated!",
          "My husband WILL be hearing about this scorecard!",
          "I'll let it slide today, but next time I expect a warning sign!",
          "Honestly? Better than half the people in this HOA.",
          "High score, sure, but I'm still leaving a strongly worded note!",
        ],
      },
      attenborough: {
        open: ["Behold.", "Remarkable.", "Quiet now…", "Observe closely.", "Dawn breaks.", "Truly astonishing."],
        mid: [
          "Here in its tranquil porcelain habitat emerges a rare alpha specimen.",
          "Against all dietary odds, nature crafts a sculpture of quiet, timeless dignity.",
          "Gravity, caffeine, and patience unite in an ancient morning ritual.",
          "Notice the serene poise beneath the water's surface—pure evolutionary triumph.",
          "Few explorers ever witness such undisturbed cylindrical harmony in the wild.",
          "Centuries of human digestion have culminated in this exact fleeting marvel.",
        ],
        close: [
          "Soon it shall return to the great plumbing cycle.",
          "A magnificent victory for the natural world.",
          "Nature, once again, leaves us utterly speechless.",
          "Truly a crown jewel of the porcelain savanna.",
          "An unforgettable chapter in the story of life.",
          "Silent, majestic, and undeniably championship-grade.",
        ],
      },
      sports: {
        open: ["UNBELIEVABLE!!", "STOP EVERYTHING!!", "GOOOAAAL!!", "ABSOLUTE SCENES!!", "FROM DOWNTOWN!!", "WHAT A PLAY!!"],
        mid: [
          "Textbook form, clutch timing, and straight to the top of the highlights reel!",
          "Not a single ripple out of place—pure athletic greatness in the Porcelain Arena!",
          "They left it all on the ceramic tonight with a fearless title-winning finish!",
          "The stadium is shaking! That's the single boldest deposit of the entire season!",
          "No VAR needed—clean landing, massive presence, and ice in the veins!",
          "Defying the odds in overtime with a display of pure championship DNA!",
        ],
        close: [
          "The crowd goes WILD!",
          "Put this one straight into the Hall of Fame!",
          "Undisputed MVP of the week!",
          "The judges are on their feet!",
          "Instant replay on loop all night long!",
          "Give them the Golden Plunger right now!",
        ],
      },
      art_critic: {
        open: ["Magnifique.", "Bravissimo!", "Exquisite.", "Sublime.", "Oh, how daring.", "Astounding."],
        mid: [
          "A bold post-modern meditation on espresso, gravity, and the fragility of porcelain.",
          "The negative space against white ceramic evokes early Picasso—with far more fiber.",
          "Brutalist yet tender, capturing the artist's inner duel between salad and tacos.",
          "Notice the chiaroscuro lighting and fearless silhouette—pure museum-grade digestion.",
          "A provocative rejection of conformity with an earthy, unapologetic palette.",
          "One weeps at the sheer emotional vulnerability of this avant-garde sculpture.",
        ],
        close: [
          "Sotheby's would bid millions—behind very thick glass.",
          "Truly belongs in the Louvre!",
          "A generational visionary of the ceramic arts.",
          "Five stars from Paris, darling.",
          "Simply unforgettable—a triumph of form.",
          "The gallery world will talk about this for decades.",
        ],
      },
      grandma: {
        open: ["Oh bless your heart!", "Ay mi amor!", "Goodness gracious!", "Oh my stars!", "Look at my sweet baby!", "Well aren't you wonderful!"],
        mid: [
          "Such a strong, healthy little masterpiece—Grandma is SO proud of you!",
          "Just like your grandfather back in 1974—pure championship regularity!",
          "Look how neat and tidy that is, darling! You've been eating your vegetables!",
          "That's a strong belly right there—now come eat three bowls of my soup!",
          "Make sure you drink plenty of water and wear a sweater in that cold bathroom!",
          "I'm printing this scorecard and putting it right on the refrigerator!",
        ],
        close: [
          "Have a cookie, sweetie, you earned it!",
          "Tell your friends Grandma says you're #1!",
          "Big hugs and top marks from Nana!",
          "Eat a little more broccoli tomorrow and you'll win the whole league!",
          "You're the most handsome champion in the world!",
          "Don't forget to call your grandmother!",
        ],
      },
      cowboy: {
        open: ["Yeehaw, partner!", "Well butter my biscuit!", "Whoa there, stallion!", "High noon at the saloon!", "Saddle up!", "Hot diggity!"],
        mid: [
          "That's the biggest outlaw deposit this side of the Rio Grande!",
          "You drew fastest on the trigger and didn't get a drop of splash on your boots!",
          "Pure frontier grit right there—solid as oak and twice as bold.",
          "I've ridden across seven counties and never seen a trailblazer drop one like that!",
          "Held on for the full eight seconds and stuck a certified rodeo landing!",
          "The sheriff just rode into town and pinned a gold star on this scorecard!",
        ],
        close: [
          "Tip o' the hat, cowboy!",
          "Ring the dinner bell, we've got a new legend!",
          "Ride off into the sunset, champ!",
          "Best sharpshooting in the Wild West!",
          "Pour a sarsaparilla for this legend!",
          "That's how the West was flushed!",
        ],
      },
      alien: {
        open: ["Fascinating.", "Log Entry 402:", "Alert the Mothership!", "Bio-scan complete.", "Extraordinary!", "Greetings, Earthling."],
        mid: [
          "The human has produced a high-density organic sculpture without anti-gravity.",
          "Our probes detect traces of caffeine, legumes, and fearless terrestrial ambition.",
          "Structural integrity exceeds 94% of all observed mammals in this galaxy.",
          "Human digestive propulsion continues to baffle the Galactic High Council.",
          "Remarkable carbon geometry! Our Mars lab technicians are applauding with six tentacles.",
          "Telemetry confirms peak hydration and heroic fiber consumption.",
        ],
        close: [
          "Specimen cleared for the Intergalactic Archive.",
          "Upgrading Earth's championship threat level.",
          "Transmitting scorecard to Andromeda immediately.",
          "We came in peace, yet we leave deeply impressed.",
          "Your species has earned 10,000 galactic credits.",
          "Beam this masterpiece straight to the leaderboard!",
        ],
      },
      pirate: {
        open: ["Shiver me timbers!", "Ahoy, matey!", "Blimey!", "Yo ho ho!", "By Blackbeard's beard!", "Avast ye landlubbers!"],
        mid: [
          "That be the finest buried treasure ever dropped in Davy Jones' porcelain locker!",
          "A mighty cannonball worthy of the Seven Seas—solid as a ship's mast!",
          "Behold a kraken-sized marvel rising from the deep blue bowl!",
          "Smooth sailing, crisp form, and zero mutiny in the bowels!",
          "That's a treasure map worth framing right inside the captain's cabin!",
          "A five-star buccaneer claiming the weekly booty with fearless swagger!",
        ],
        close: [
          "Hoist the Golden Plunger! Arrr!",
          "Ten gold doubloons to this scallywag!",
          "Pour the rum and fire the cannons!",
          "King of the Porcelain Sea!",
          "Steady as she goes, champion!",
          "No plank-walking for you today, legend!",
        ],
      },
      noir: {
        open: ["It was a rainy Tuesday.", "Listen up, kid.", "No alibi, no splash.", "The city never sleeps.", "Case closed.", "Dark night, bold drop."],
        mid: [
          "I've worked this beat for twenty years and never seen a silhouette that guilty of greatness.",
          "Every clue pointed to midnight tacos, yet the execution stayed ice-cold and clean.",
          "It dropped into the bowl quiet, left a legend behind, and vanished before the fan kicked on.",
          "In a town full of fakes, this specimen was the real deal—dense, bold, and unapologetic.",
          "The coffee was black, the fiber was high, and the evidence spoke for itself.",
          "I lit a match, stared at the scorecard, and knew we had a prime suspect for #1.",
        ],
        close: [
          "Some mysteries deserve a trophy.",
          "Guilty on all counts of pure perfection.",
          "Another legend written in the neon shadows.",
          "Book 'em—straight to the Hall of Fame.",
          "No witnesses, no regrets.",
          "That's just how the porcelain crumbles, sweetheart.",
        ],
      },
    },
    es: {
      ramsay: {
        open: ["¡BRUTAL!", "¡MIRA ESA PRESENTACIÓN!", "¡ESPECTACULAR!", "¡DESPIERTA!", "¡POR FIN!", "¡MADRE MÍA!"],
        mid: [
          "¡ESTO sí es fibra con estrella Michelin!",
          "Geometría nítida, actitud valiente y cero excusas.",
          "Solo la presentación ya deja en ridículo a media liga.",
          "Ambición pura combinada con disciplina absoluta en porcelana.",
          "Mira esa textura: firme, valiente y en su punto exacto.",
          "Emplatado de cinco estrellas sin una sola salpicadura.",
        ],
        close: [
          "¡Enmárcalo y seguimos!",
          "Cinco estrellas... ¡pero no te confíes!",
          "¡Sí, chef! Material de campeón.",
          "¡Cero salpicaduras, máximo respeto!",
          "¡Directo al menú degustación!",
          "¡Lo mejor que he visto en este baño toda la semana!",
        ],
      },
      karen: {
        open: ["¡Perdona?!", "¡Inaceptable!!", "¡Estoy TEMBLANDO!", "¡Un momento!", "¿Tienes permiso?!", "¡Quiero al ENCARGADO!"],
        mid: [
          "Iba a poner una reseña de 1 estrella, pero admito que la simetría es impecable.",
          "Voy a llamar al presidente de la comunidad... aunque la forma es sorprendentemente buena.",
          "¡Esto es un baño FAMILIAR! Qué descaro, pero respeto semejante compromiso.",
          "Le hago foto ahora mismo para el grupo de WhatsApp del barrio.",
          "Nadie me avisó de este volumen, y aun así está más ordenado que el jardín de mi vecino.",
          "¿Te has lavado las manos?! Vale, buena ejecución, pasa SOLO por esta vez.",
        ],
        close: [
          "4.5 estrellas, ¡y te sigo vigilando!",
          "Quedas avisado... ¡y muy bien puntuado!",
          "¡Mi marido se va a enterar de esta tarjeta!",
          "Hoy lo dejo pasar, pero la próxima pon un cartel.",
          "Sinceramente, mejor que medio vecindario.",
          "Buena nota, sí, ¡pero igual dejo una queja formal!",
        ],
      },
      attenborough: {
        open: ["Contemplad.", "Extraordinario.", "Silencio...", "Observad de cerca.", "Amanece.", "Asombroso."],
        mid: [
          "Aquí, en su sereno hábitat de porcelana, emerge un raro espécimen alfa.",
          "Contra todo pronóstico dietético, la naturaleza esculpe una obra de dignidad eterna.",
          "Gravedad, cafeína y paciencia se unen en un ritual matutino ancestral.",
          "Notad la calma bajo la superficie: un triunfo evolutivo indiscutible.",
          "Pocos exploradores presencian semejante armonía cilíndrica en estado puro.",
          "Siglos de evolución digestiva culminan en este fugaz instante.",
        ],
        close: [
          "Pronto volverá al gran ciclo de las tuberías.",
          "Una victoria magnífica del mundo natural.",
          "La naturaleza nos deja sin palabras una vez más.",
          "Una joya indiscutible de la sabana de porcelana.",
          "Un capítulo inolvidable en la historia de la vida.",
          "Silencioso, majestuoso y digno de campeonato.",
        ],
      },
      sports: {
        open: ["¡INCREÍBLE!!", "¡PARAD TODO!!", "¡GOOOOOLAZO!!", "¡HISTÓRICO!!", "¡DESDE FUERA DEL ÁREA!!", "¡QUÉ JUGADA!!"],
        mid: [
          "¡Técnica de manual, timing perfecto y directo al resumen de las mejores jugadas!",
          "¡Ni una gota fuera de sitio: grandeza atlética pura en la Arena de Porcelana!",
          "¡Lo dejó todo en la cerámica esta noche con un remate de campeón!",
          "¡Tiembla el estadio! ¡Podría ser la entrega más valiente de toda la temporada!",
          "¡Sin necesidad de VAR: aterrizaje limpio, presencia brutal y sangre fría!",
          "¡Remontada en el descuento con ADN puro de campeón!",
        ],
        close: [
          "¡El estadio se viene abajo!",
          "¡Directo al Salón de la Fama!",
          "¡MVP indiscutible de la semana!",
          "¡Los jueces aplauden de pie!",
          "¡Repetición en bucle toda la noche!",
          "¡Dadle el Desatascador de Oro ya mismo!",
        ],
      },
      art_critic: {
        open: ["Magnifique.", "¡Bravissimo!", "Exquisito.", "Sublime.", "Qué osadía.", "Asombroso."],
        mid: [
          "Una audaz meditación posmoderna sobre el café, la gravedad y la porcelana.",
          "El espacio negativo sobre cerámica blanca evoca al primer Picasso, con más fibra.",
          "Brutalista pero tierno: refleja la lucha interior entre la ensalada y los tacos.",
          "Fíjense en el claroscuro y la silueta valiente: digestión digna de museo.",
          "Un rechazo provocador al conformismo con una paleta terrosa magistral.",
          "Uno casi llora ante semejante vulnerabilidad escultórica vanguardista.",
        ],
        close: [
          "En subasta pagarían millones... detrás de un cristal muy grueso.",
          "¡Digno del Museo del Prado!",
          "Un visionario generacional del arte cerámico.",
          "Cinco estrellas desde París, mon ami.",
          "Simplemente inolvidable.",
          "El mundo del arte hablará de esto durante décadas.",
        ],
      },
      grandma: {
        open: ["¡Ay mi vida!", "¡Cariño!", "¡Madre mía!", "¡Qué tesoro!", "¡Mira mi niño!", "¡Qué maravilla!"],
        mid: [
          "¡Qué obra más sanita! La abuela está orgullosísima de ti.",
          "¡Igualito que tu abuelo en 1974: pura regularidad de campeón!",
          "¡Mira qué apañado y limpio! Se nota que estás comiendo verdurita.",
          "¡Qué barriguita más fuerte! Ahora ven a comerte dos platos de cocido.",
          "Bebe mucha agüita y ponte una rebeca no cojas frío en el baño.",
          "¡Esta puntuación la imprimo y la cuelgo en la nevera con un imán!",
        ],
        close: [
          "¡Toma una galleta, te la has ganado!",
          "¡Dile a tus amigos que la abuela dice que eres el #1!",
          "¡Besos enormes y sobresaliente de la yaya!",
          "Mañana un poquito más de brócoli y ganas la liga entera.",
          "¡Eres el campeón más guapo del mundo!",
          "¡Y no te olvides de llamar a tu abuela!",
        ],
      },
      cowboy: {
        open: ["¡Yeehaw, forastero!", "¡Arre, vaquero!", "¡Sujeta el caballo!", "¡Mediodía en el salón!", "¡Ensilla el potro!", "¡Caramba!"],
        mid: [
          "¡Ese es el depósito más grande al oeste del Río Grande!",
          "¡Desenfundaste el más rápido y sin una gota en las botas!",
          "Pura bravura de la frontera: firme como un roble y el doble de audaz.",
          "He cabalgado siete condados y jamás vi una huella así.",
          "¡Aguantó los ocho segundos del rodeo y clavó el aterrizaje!",
          "¡El sheriff acaba de clavar una estrella de oro en esta tarjeta!",
        ],
        close: [
          "¡Me quito el sombrero, vaquero!",
          "¡Tocad la campana, llegó una nueva leyenda!",
          "¡Cabalga hacia el atardecer, campeón!",
          "¡La mejor puntería del Salvaje Oeste!",
          "¡Servid zarzaparrilla para esta leyenda!",
          "¡Así se conquistó la porcelana!",
        ],
      },
      alien: {
        open: ["Fascinante.", "Bitácora 402:", "¡Avisad a la Nave Nodriza!", "Bio-escáner listo.", "¡Extraordinario!", "Saludos, terrícola."],
        mid: [
          "El humano ha creado una escultura orgánica de alta densidad sin antigravedad.",
          "Nuestros sensores detectan cafeína, legumbres y ambición terrestre sin miedo.",
          "La integridad estructural supera al 94% de los mamíferos de esta galaxia.",
          "La propulsión digestiva humana sigue desconcertando al Consejo Galáctico.",
          "¡Geometría de carbono notable! En Marte aplauden con seis tentáculos.",
          "La telemetría confirma hidratación óptima y fibra heroica.",
        ],
        close: [
          "Espécimen aprobado para el Archivo Intergaláctico.",
          "Subiendo el nivel de amenaza campeona de la Tierra.",
          "Transmitiendo puntuación a Andrómeda ahora mismo.",
          "Vinimos en paz, pero nos marchamos muy impresionados.",
          "Tu especie ha ganado 10.000 créditos galácticos.",
          "¡Teletransportad esta obra al ranking ya!",
        ],
      },
      pirate: {
        open: ["¡Mil rayos!", "¡Ahoy, grumete!", "¡Al abordaje!", "¡Yo ho ho!", "¡Por Barbanegra!", "¡A la vista!"],
        mid: [
          "¡Es el mejor tesoro jamás caído en el cofre de porcelana de Davy Jones!",
          "¡Un cañonazo digno de los Siete Mares, firme como el mástil de un galeón!",
          "¡Una bestia digna del Kraken emerge de las profundidades!",
          "¡Viento en popa, forma impecable y cero motines en la tripulación!",
          "¡Este mapa del tesoro merece colgarse en el camarote del capitán!",
          "¡Un bucanero cinco estrellas reclamando el botín semanal!",
        ],
        close: [
          "¡Izad el Desatascador de Oro! ¡Arrr!",
          "¡Diez doblones de oro para este corsario!",
          "¡Servid el ron y disparad los cañones!",
          "¡Rey del Mar de Porcelana!",
          "¡Viento en popa, campeón!",
          "¡Hoy nadie camina por la tabla, leyenda!",
        ],
      },
      noir: {
        open: ["Era un martes lluvioso.", "Escucha, chico.", "Sin coartada.", "La ciudad nunca duerme.", "Caso cerrado.", "Noche oscura."],
        mid: [
          "Llevo veinte años en este oficio y nunca vi una silueta tan culpable de grandeza.",
          "Todas las pistas apuntaban a tacos de madrugada, pero la ejecución fue impecable.",
          "Cayó en silencio, dejó una leyenda atrás y desapareció antes del extractor.",
          "En una ciudad llena de farsantes, este ejemplar era auténtico y valiente.",
          "El café estaba cargado, la fibra era alta y las pruebas hablaban solas.",
          "Miré la puntuación bajo el neón y supe que teníamos sospechoso para el #1.",
        ],
        close: [
          "Algunos misterios merecen un trofeo.",
          "Culpable de perfección absoluta.",
          "Otra leyenda escrita en las sombras.",
          "Directo al Salón de la Fama.",
          "Sin testigos, sin remordimientos.",
          "Así rueda la porcelana, cariño.",
        ],
      },
    },
  };

  function pick(arr, seed) {
    if (seed !== undefined) return arr[Math.abs(seed) % arr.length];
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function makeRandomTitle(lang, division) {
    const l = lang === "es" ? "es" : "en";
    const d = division === "fart" ? "fart" : "poop";
    const p = TITLE_PARTS[l][d];
    return `${pick(p.adj)} ${pick(p.noun)}${pick(p.suffix)}`.trim();
  }

  function makeRandomCaption(lang, division) {
    const l = lang === "es" ? "es" : "en";
    const d = division === "fart" ? "fart" : "poop";
    const p = CAPTION_PARTS[l][d];
    return `${pick(p.fuel)} ${pick(p.punch)}`;
  }

  function makeJudgeComment(persona, lang, digest) {
    const l = lang === "es" ? "es" : "en";
    const bank = (JUDGE_COMBOS[l] && JUDGE_COMBOS[l][persona]) || JUDGE_COMBOS[l].sports;
    const o = pick(bank.open, digest[13] + digest[14]);
    const m = pick(bank.mid, digest[15] + digest[16]);
    const c = pick(bank.close, digest[17] + digest[18]);
    return `${o} ${m} ${c}`;
  }

  // Index-matched bidirectional translator for ALL combinatorial judge reviews, titles, captions & registered classic banks
  let _extraBanks = {};
  function registerBanks(banks) {
    _extraBanks = { ..._extraBanks, ...banks };
  }

  function translateText(body, targetLang) {
    const tgt = targetLang === "es" ? "es" : "en";
    const src = tgt === "es" ? "en" : "es";

    // 1) Check registered index-aligned banks (PERSONA_LINES, FART_LINES, POOP_AWARDS, FART_AWARDS, FUNNY_IDEAS)
    if (_extraBanks) {
      const { PERSONA_LINES, FART_LINES, POOP_AWARDS, FART_AWARDS, FUNNY_IDEAS } = _extraBanks;
      if (PERSONA_LINES && PERSONA_LINES[src] && PERSONA_LINES[tgt]) {
        for (const p of Object.keys(PERSONA_LINES[src])) {
          const sArr = PERSONA_LINES[src][p] || [];
          const tArr = PERSONA_LINES[tgt][p] || [];
          const idx = sArr.indexOf(body);
          if (idx !== -1 && tArr[idx]) return tArr[idx];
        }
      }
      for (const bank of [FART_LINES, POOP_AWARDS, FART_AWARDS]) {
        if (bank && bank[src] && bank[tgt]) {
          const idx = bank[src].indexOf(body);
          if (idx !== -1 && bank[tgt][idx]) return bank[tgt][idx];
        }
      }
      if (FUNNY_IDEAS && FUNNY_IDEAS[src] && FUNNY_IDEAS[tgt]) {
        for (const div of ["poop", "fart"]) {
          for (const field of ["titles", "captions"]) {
            const sArr = (FUNNY_IDEAS[src][div] && FUNNY_IDEAS[src][div][field]) || [];
            const tArr = (FUNNY_IDEAS[tgt][div] && FUNNY_IDEAS[tgt][div][field]) || [];
            const idx = sArr.indexOf(body);
            if (idx !== -1 && tArr[idx]) return tArr[idx];
          }
        }
      }
    }

    // 2) Check combinatorial CAPTION_PARTS (fuel + " " + punch)
    for (const div of ["poop", "fart"]) {
      const sc = CAPTION_PARTS[src][div];
      const tc = CAPTION_PARTS[tgt][div];
      for (let fi = 0; fi < sc.fuel.length; fi++) {
        if (!body.startsWith(sc.fuel[fi] + " ")) continue;
        const rest = body.slice(sc.fuel[fi].length + 1);
        const pi = sc.punch.indexOf(rest);
        if (pi !== -1 && tc.fuel[fi] && tc.punch[pi]) {
          return `${tc.fuel[fi]} ${tc.punch[pi]}`;
        }
      }
    }

    // 3) Check combinatorial TITLE_PARTS (adj + " " + noun + suffix)
    for (const div of ["poop", "fart"]) {
      const st = TITLE_PARTS[src][div];
      const tt = TITLE_PARTS[tgt][div];
      for (let ai = 0; ai < st.adj.length; ai++) {
        if (!body.startsWith(st.adj[ai] + " ")) continue;
        const rest = body.slice(st.adj[ai].length + 1);
        for (let ni = 0; ni < st.noun.length; ni++) {
          if (!rest.startsWith(st.noun[ni])) continue;
          const tail = rest.slice(st.noun[ni].length);
          const si = st.suffix.indexOf(tail);
          if (si !== -1 && tt.adj[ai] && tt.noun[ni] !== undefined) {
            return `${tt.adj[ai]} ${tt.noun[ni]}${tt.suffix[si] || ""}`.trim();
          }
        }
      }
    }

    // 4) Check all 2,160+ combinatorial JUDGE_COMBOS (open + mid + close)
    const srcCombos = JUDGE_COMBOS[src];
    const tgtCombos = JUDGE_COMBOS[tgt];
    for (const p of Object.keys(srcCombos)) {
      const sb = srcCombos[p];
      const tb = tgtCombos[p];
      if (!tb) continue;
      for (let oi = 0; oi < sb.open.length; oi++) {
        const op = sb.open[oi];
        if (!body.startsWith(op + " ")) continue;
        const rest = body.slice(op.length + 1);
        for (let mi = 0; mi < sb.mid.length; mi++) {
          const md = sb.mid[mi];
          if (!rest.startsWith(md + " ")) continue;
          const tail = rest.slice(md.length + 1);
          const ci = sb.close.indexOf(tail);
          if (ci !== -1 && tb.open[oi] && tb.mid[mi] && tb.close[ci]) {
            return `${tb.open[oi]} ${tb.mid[mi]} ${tb.close[ci]}`;
          }
        }
      }
    }
    return null;
  }

  return {
    makeRandomTitle,
    makeRandomCaption,
    makeJudgeComment,
    registerBanks,
    translateText,
  };
})();
