"""
The Royal Flush — AI Judge Engine
Supports local Ollama vision models (qwen2.5vl, gemma3, llama3.2-vision, llava, etc.)
with an automatic deterministic Demo AI Judge fallback when Ollama isn't running.
"""

import base64
import hashlib
import json
import re
import urllib.error
import urllib.request


DEMO_COMMENTARIES = [
    "Remarkable composure under pressure. The judges noted crisp form and fearless presence.",
    "A bold, confident deposit with undeniable Main Character Energy. Minor splash penalty, major style points.",
    "Textbook geometry! Fiber intake is clearly operating at championship levels today.",
    "An avant-garde masterpiece. Critics are divided, but the crowd is on its feet.",
    "Solid fundamentals and commanding volume. A serious contender for Pick of the Day.",
    "Pure poetry in porcelain. Effortless execution with a strong closing flourish.",
]

DEMO_AWARDS = [
    "The Sculptor",
    "Porcelain Sovereign",
    "Fiber Virtuoso",
    "Splashless Wonder",
    "Golden Ratio Champion",
    "Heavyweight Contender",
    "The Architect",
    "Peak Regularity",
]


def test_ollama_connection(ollama_url, model):
    url = ollama_url.rstrip("/") + "/api/tags"
    req = urllib.request.Request(url, method="GET")
    try:
        with urllib.request.urlopen(req, timeout=3) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            models = [m.get("name", "") for m in data.get("models", [])]
            has_model = any(
                m == model or m.startswith(model + ":") for m in models
            )
            return {
                "reachable": True,
                "models": models,
                "configured_model_available": has_model,
            }
    except Exception as e:
        return {
            "reachable": False,
            "error": str(e),
            "models": [],
            "configured_model_available": False,
        }


LANG_NAMES = {
    "en": "English",
    "es": "Spanish",
    "fr": "French",
    "de": "German",
    "pt": "Portuguese",
    "it": "Italian",
}

DEMO_COMMENTARIES_BY_LANG = {
    "es": [
        "Compostura admirable bajo presión. Los jueces destacan una forma impecable y gran presencia.",
        "Una entrega audaz con pura energía protagonista. Penalización mínima por salpicadura, máximos puntos de estilo.",
        "¡Geometría de manual! Tu ingesta de fibra está claramente a nivel de campeonato.",
        "Una obra maestra vanguardista. La crítica está dividida, pero el público aplaude de pie.",
    ],
    "fr": [
        "Un calme remarquable sous la pression. Les juges saluent une forme impeccable.",
        "Une performance audacieuse pleine de panache. Points de style au sommet !",
        "Géométrie d'école ! Votre apport en fibres joue clairement en ligue des champions.",
    ],
    "de": [
        "Bemerkenswerte Haltung unter Druck. Die Jury lobt klare Form und furchtlose Präsenz.",
        "Ein mutiger Auftritt mit echter Hauptrollen-Energie. Volle Punktzahl für Stil!",
        "Lehrbuch-Geometrie! Die Ballaststoffzufuhr spielt heute klar in der Champions League.",
    ],
    "pt": [
        "Compostura admirável sob pressão. Os juízes destacaram forma impecável e presença marcante.",
        "Uma entrega ousada com energia de protagonista. Pontuação máxima em estilo!",
        "Geometria de livro! A ingestão de fibras está claramente em nível de campeonato.",
    ],
    "it": [
        "Compostezza ammirevole sotto pressione. I giudici lodano forma impeccabile e grande presenza.",
        "Un'opera audace con pura energia da protagonista. Punti stile alle stelle!",
        "Geometria da manuale! Le fibre oggi giocano decisamente in Champions League.",
    ],
}

DEMO_AWARDS_BY_LANG = {
    "es": ["El Escultor", "Soberano de Porcelana", "Virtuoso de la Fibra", "Proporción Áurea", "El Arquitecto"],
    "fr": ["Le Sculpteur", "Souverain de Porcelaine", "Virtuose des Fibres", "L'Architecte"],
    "de": ["Der Bildhauer", "Porzellan-König", "Ballaststoff-Virtuose", "Der Architekt"],
    "pt": ["O Escultor", "Soberano da Porcelana", "Virtuoso das Fibras", "O Arquiteto"],
    "it": ["Lo Scultore", "Sovrano di Porcellana", "Virtuoso delle Fibre", "L'Architetto"],
}


PERSONA_INSTRUCTIONS = {
    "ramsay": "Speak like an intensely dramatic, fiery celebrity chef (Gordon Ramsay style): critique 'seasoning', 'raw fiber', 'execution', and 'presentation' with hilarious intensity (keep it playful, no slurs).",
    "attenborough": "Speak like a hushed, poetic British nature documentary narrator (David Attenborough style) marveling at a rare specimen in its porcelain habitat.",
    "sports": "Speak like an overhyped World Cup / Olympic sports commentator screaming with excitement over a championship-winning play.",
    "art_critic": "Speak like a hilariously pretentious Parisian museum art critic analyzing composition, post-modern boldness, and avant-garde form.",
    "karen": "Speak like an outraged stereotypical 'Karen' demanding to speak to the manager of the bathroom, threatening a 1-star Yelp review and complaining about HOA rules.",
    "grandma": "Speak like a sweet, overly concerned grandmother (abuela) praising her precious grandchild while insisting they need more homemade soup and vegetables.",
    "cowboy": "Speak like a gritty Wild West sheriff at high noon sizing up the biggest outlaw deposit this side of the Rio Grande.",
    "alien": "Speak like a baffled extraterrestrial scientist documenting a fascinating Earthling biological ritual for the Galactic Council.",
    "pirate": "Speak like a boisterous 17th-century pirate captain discovering legendary treasure in Davy Jones' porcelain locker.",
    "noir": "Speak like a cynical 1940s hardboiled detective narrating a rainy midnight crime scene in a smoky film noir.",
}

PERSONA_TAGS = {
    "ramsay": "👨‍🍳 Chef Ramsay",
    "attenborough": "🎩 Attenborough",
    "sports": "⚽ Sports Desk",
    "art_critic": "🎨 Art Critic",
    "karen": "💁‍♀️ Karen",
    "grandma": "👵 Grandma",
    "cowboy": "🤠 Sheriff Cowboy",
    "alien": "👽 Alien Lab",
    "pirate": "🏴‍☠️ Capt. Flushbeard",
    "noir": "🕵️ Detective Noir",
}

PERSONA_DEMO_LINES = {
    "en": {
        "ramsay": [
            "LOOK AT THE PRESENTATION! Finally, someone who respects fiber! Stunning execution—just don't get cocky.",
            "It's RAW ambition! Bold texture, decent geometry, though the landing nearly woke the whole kitchen!",
            "Bloody hell, that's Michelin-star porcelain work. Crisp, clean, and zero excuses!",
        ],
        "attenborough": [
            "Here, in the quiet stillness of its porcelain habitat, we witness a truly majestic specimen of nature.",
            "Remarkable. Against all dietary odds, this rare formation emerges with quiet, timeless dignity.",
            "Observe the delicate geometry—a fleeting masterpiece that will soon return to the great plumbing cycle.",
        ],
        "sports": [
            "UNBELIEVABLE! ABSOLUTE SCENES IN THE BATHROOM! The crowd goes WILD for this championship contender!",
            "WHAT A FINISH! Textbook form, clutch timing, and straight to the top of the highlights reel!",
            "AND THEY'VE DONE IT! A fearless performance under pressure—the judges are on their feet!",
        ],
        "art_critic": [
            "Magnifique. A daring post-modern meditation on espresso, gravity, and the fragility of porcelain.",
            "Sublime minimalism with provocative silhouette. Truly belongs in a gallery—behind very thick glass.",
            "Avant-garde yet classical. One senses the artist's bold struggle between salad and late-night tacos.",
        ],
        "karen": [
            "Excuse me?! I would like to speak to the manager of this bathroom IMMEDIATELY. Leaving a 1-star Yelp review—actually, fine, great form, 4 stars.",
            "Do you have a permit for this?! I am calling the HOA right now—although I must admit, the symmetry is surprisingly tidy.",
            "Unacceptable! Nobody warned me about this level of volume! Still, I'm taking a photo for the neighborhood Facebook group.",
        ],
        "grandma": [
            "Oh bless your heart, sweetie! Such a healthy little masterpiece—now come eat three bowls of my soup, you look too skinny!",
            "Ay mi amor, Grandma is SO proud of you! Eat a little more broccoli tomorrow and you'll win the whole league!",
            "Look how nice and tidy that is, darling! I'm putting this scorecard right on the refrigerator!",
        ],
        "cowboy": [
            "Well butter my biscuit, partner! That's the biggest outlaw deposit this side of the Rio Grande. Yeehaw!",
            "High noon at the Porcelain Saloon, and you just drew fastest on the trigger. Tip o' the hat, cowboy!",
            "Whoa there, stallion! That's pure frontier grit right there—solid as oak and twice as bold.",
        ],
        "alien": [
            "Fascinating. The Earthling has produced a high-density organic sculpture. Transmitting telemetry to Mothership immediately.",
            "Log Entry 402: Human digestive propulsion continues to baffle the Galactic Council. Specimen rated highly impressive.",
            "Remarkable carbon geometry! Our probes detect traces of caffeine and questionable late-night Earth cuisine.",
        ],
        "pirate": [
            "Shiver me timbers! That be the finest buried treasure ever dropped into Davy Jones' porcelain locker! Arr!",
            "Blimey, matey! A mighty cannonball splash worthy of the Seven Seas! Hoist the Golden Plunger!",
            "Yo ho ho! Solid as a ship's mast and twice as legendary. Ten doubloons to this scallywag!",
        ],
        "noir": [
            "It was a dark, rainy Tuesday when it dropped into the bowl. No alibi, no splash—just cold, hard perfection.",
            "I've worked this beat for twenty years, kid, and I've never seen a silhouette that guilty of greatness.",
            "The coffee was hot, the fiber was high, and the evidence spoke for itself. Case closed.",
        ],
    },
    "es": {
        "ramsay": [
            "¡MIRA ESA PRESENTACIÓN! ¡Por fin alguien que respeta la fibra! Ejecución de estrella Michelin.",
            "¡Pura ambición CRUDA! Textura atrevida y buena geometría, ¡aunque el aterrizaje casi despierta a toda la cocina!",
            "¡Brutal! Trabajo impecable en porcelana, limpio y sin excusas. ¡Bravo!",
        ],
        "attenborough": [
            "Aquí, en la quietud de su hábitat de porcelana, presenciamos un espécimen verdaderamente majestuoso.",
            "Extraordinario. Contra todo pronóstico dietético, esta rara formación emerge con dignidad serena.",
            "Observad la delicada geometría: una obra efímera destinada a volver al gran ciclo del agua.",
        ],
        "sports": [
            "¡INCREÍBLE! ¡GOOOLAZO EN EL TRONO! ¡El estadio se viene abajo ante semejante exhibición de campeonato!",
            "¡QUÉ REMATE! Técnica de manual, timing perfecto y directo al resumen de las mejores jugadas.",
            "¡HISTÓRICO! Actuación sin miedo bajo presión: los jueces aplauden de pie.",
        ],
        "art_critic": [
            "Magnifique. Una audaz meditación posmoderna sobre el café, la gravedad y la fragilidad de la porcelana.",
            "Minimalismo sublime con silueta provocadora. Digno de museo... detrás de un cristal muy grueso.",
            "Vanguardista pero clásico. Se percibe la lucha interior del artista entre la ensalada y los tacos.",
        ],
        "karen": [
            "¡Perdona?! ¡Quiero hablar con el encargado de este baño AHORA MISMO! Voy a poner una reseña... bueno, vale, buena forma, 4 estrellas.",
            "¿Tienes permiso de la comunidad de vecinos para esto? ¡Voy a llamar al presidente, aunque admito que la simetría es impecable!",
            "¡Inaceptable! ¡Nadie me avisó de semejante volumen! Le hago foto para el grupo de WhatsApp del barrio.",
        ],
        "grandma": [
            "¡Ay mi vida, qué obra más sanita! La abuela está orgullosísima, pero ven a comerte dos platos de cocido que estás muy flaco.",
            "¡Qué maravilla, cariño! Mañana un poquito más de verdura y ganas toda la liga seguro.",
            "¡Mira qué apañado y perfecto! Esta puntuación la cuelgo en la nevera con un imán.",
        ],
        "cowboy": [
            "¡Arre, forastero! Ese es el depósito más grande al oeste del Río Grande. ¡Yeehaw!",
            "Mediodía en el Salón Porcelana y fuiste el más rápido desenfundando. ¡Me quito el sombrero, vaquero!",
            "¡Sujeta el caballo! Pura bravura de la frontera: firme como un roble y el doble de audaz.",
        ],
        "alien": [
            "Fascinante. El terrícola ha producido una escultura orgánica de alta densidad. Enviando datos a la Nave Nodriza.",
            "Bitácora 402: La propulsión digestiva humana sigue desconcertando al Consejo Galáctico. Espécimen sobresaliente.",
            "¡Geometría de carbono notable! Nuestros sensores detectan cafeína y tacos nocturnos cuestionables.",
        ],
        "pirate": [
            "¡Mil rayos y centellas! ¡Es el mejor tesoro jamás arrojado al cofre de porcelana de Davy Jones! ¡Arr!",
            "¡Al abordaje, grumete! Un cañonazo digno de los Siete Mares. ¡Izad el Desatascador de Oro!",
            "¡Yo ho ho! Firme como el mástil de un galeón. ¡Diez doblones de oro para este bucanero!",
        ],
        "noir": [
            "Era un martes lluvioso cuando cayó en la taza. Sin coartada, sin salpicaduras... solo perfección fría y dura.",
            "Llevo veinte años en este oficio, chico, y nunca vi una silueta tan culpable de grandeza.",
            "El café estaba cargado, la fibra era alta y las pruebas hablaban por sí solas. Caso cerrado.",
        ],
    },
}


def _build_rubric_prompt(rubric, title, caption, lang="en", persona="sports"):
    lines = []
    score_schema = {}
    for item in rubric:
        lines.append(
            f'- "{item["key"]}" ({item["name"]}, integer 0 to {item["max_points"]}): {item["description"]}'
        )
        score_schema[item["key"]] = f"0-{item['max_points']}"

    rubric_text = "\n".join(lines)
    lang_name = LANG_NAMES.get(lang, "English")
    persona_style = PERSONA_INSTRUCTIONS.get(persona, PERSONA_INSTRUCTIONS["sports"])
    return f"""You are the official AI Judge for "The Royal Flush", a lighthearted competitive stool-rating game.
Persona style: {persona_style}
Evaluate the uploaded image strictly according to this points rubric:
{rubric_text}

Submission Title: "{title}"
User Caption: "{caption}"
Language: Write "title_award" and "commentary" in {lang_name}.

Return ONLY valid JSON (no markdown fences, no extra text) in this exact format:
{{
  "bristol_type": 4,
  "out_in_the_wild": false,
  "scores": {json.dumps(score_schema)},
  "title_award": "Short 2-3 word funny award title in {lang_name}",
  "commentary": "2-sentence witty review in your persona style in {lang_name}"
}}
Set "out_in_the_wild" to true ONLY if the photo is clearly outdoors / in nature / NOT inside a toilet bowl; otherwise set it to false.
Make sure every score in "scores" is an integer within its allowed 0 to max_points range, and bristol_type is an integer from 1 to 7."""


def _extract_json(text):
    text = text.strip()
    # Strip markdown code fences if present
    text = re.sub(r"^```(?:json)?\s*", "", text)
    text = re.sub(r"\s*```$", "", text)
    start = text.find("{")
    end = text.rfind("}")
    if start != -1 and end != -1 and end > start:
        return json.loads(text[start : end + 1])
    return json.loads(text)


def _rate_with_ollama(image_bytes, rubric, title, caption, ollama_url, model, lang="en", persona="sports"):
    img_b64 = base64.b64encode(image_bytes).decode("ascii")
    prompt = _build_rubric_prompt(rubric, title, caption, lang, persona)

    payload = {
        "model": model,
        "stream": False,
        "format": "json",
        "messages": [
            {
                "role": "user",
                "content": prompt,
                "images": [img_b64],
            }
        ],
    }

    url = ollama_url.rstrip("/") + "/api/chat"
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    with urllib.request.urlopen(req, timeout=45) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    content = data.get("message", {}).get("content", "")
    parsed = _extract_json(content)

    raw_scores = parsed.get("scores", {})
    clean_scores = {}
    for item in rubric:
        key = item["key"]
        max_pts = int(item["max_points"])
        val = raw_scores.get(key, max_pts // 2)
        try:
            val = int(round(float(val)))
        except Exception:
            val = max_pts // 2
        clean_scores[key] = max(0, min(max_pts, val))

    try:
        bristol = max(1, min(7, int(parsed.get("bristol_type", 4))))
    except Exception:
        bristol = 4

    return {
        "engine": f"ollama:{model}",
        "bristol_type": bristol,
        "out_in_the_wild": bool(parsed.get("out_in_the_wild", False)),
        "scores": clean_scores,
        "total_score": sum(clean_scores.values()),
        "title_award": str(parsed.get("title_award", "Porcelain Contender"))[:60],
        "commentary": str(
            parsed.get(
                "commentary",
                "The AI Judge has spoken. A memorable performance.",
            )
        )[:400],
    }


def _rate_with_demo_judge(image_bytes, rubric, title, caption, lang="en", persona="sports"):
    """
    Deterministic, instant local judge based on image + title fingerprint
    so users can test every feature of the points system without Ollama installed.
    """
    digest = hashlib.sha256(
        image_bytes + title.encode("utf-8") + caption.encode("utf-8") + persona.encode("utf-8")
    ).digest()

    scores = {}
    for idx, item in enumerate(rubric):
        max_pts = max(1, int(item["max_points"]))
        # Produce fun, realistic scores mostly in the 55%–98% range
        byte_val = digest[idx % len(digest)]
        ratio = 0.55 + (byte_val / 255.0) * 0.43
        scores[item["key"]] = min(max_pts, max(1, int(round(max_pts * ratio))))

    # Bristol type weighted toward 3, 4, 5
    bristol_pool = [3, 4, 4, 4, 5, 3, 2, 4]
    bristol = bristol_pool[digest[10] % len(bristol_pool)]

    persona_lang_pool = PERSONA_DEMO_LINES.get(lang) or PERSONA_DEMO_LINES["en"]
    pool_c = persona_lang_pool.get(persona) or DEMO_COMMENTARIES_BY_LANG.get(lang, DEMO_COMMENTARIES)
    pool_a = DEMO_AWARDS_BY_LANG.get(lang, DEMO_AWARDS)
    commentary = pool_c[digest[11] % len(pool_c)]
    award = pool_a[digest[12] % len(pool_a)]
    persona_tag = PERSONA_TAGS.get(persona, "🤖 AI Judge")

    wild_words = (
        "wild", "camp", "woods", "forest", "nature", "hike", "trail", "bush", "tree",
        "campo", "bosque", "naturaleza", "montaña", "montana", "sendero", "monte",
    )
    combined_text = f"{title} {caption}".lower()
    in_the_wild = any(w in combined_text for w in wild_words)

    return {
        "engine": "demo",
        "bristol_type": bristol,
        "out_in_the_wild": in_the_wild,
        "scores": scores,
        "total_score": sum(scores.values()),
        "title_award": award,
        "commentary": f"[{persona_tag}] {commentary}",
    }


FART_COMMENTARIES_BY_LANG = {
    "en": [
        "Rich brass resonance with an unforgettable finale. The judges felt that bass in their chairs.",
        "Crisp acoustic clarity and bold sustain. A true symphony of wind.",
        "Impressive pitch bend and fearless comedic timing. Instant Wind Division contender.",
        "Seismic low-end rumble! Sound engineers are still recalibrating the microphones.",
    ],
    "es": [
        "Resonancia de metales digna de orquesta. Los jueces sintieron ese bajo en sus sillas.",
        "Claridad acústica impecable y duración heroica. Una auténtica sinfonía del viento.",
        "Increíble modulación tonal y timing cómico perfecto. Serio candidato en División Viento.",
        "¡Retumbo sísmico! Los técnicos de sonido siguen recalibrando los micrófonos.",
    ],
    "fr": [
        "Une résonance cuivrée digne d'un orchestre. Les juges ont ressenti les basses !",
        "Clarté acoustique remarquable et tenue héroïque. Une vraie symphonie du vent.",
        "Timing comique parfait et finale mémorable. Candidat sérieux en Division Vent.",
    ],
    "de": [
        "Satter Bläser-Klang mit unvergesslichem Finale. Die Jury spürte den Bass im Stuhl.",
        "Kristallklare Akustik und beeindruckendes Durchhaltevermögen. Eine echte Wind-Sinfonie.",
        "Perfektes komödiantisches Timing! Top-Kandidat in der Wind-Division.",
    ],
    "pt": [
        "Ressonância digna de orquestra! Os juízes sentiram o grave nas cadeiras.",
        "Clareza acústica impecável e duração heroica. Uma verdadeira sinfonia do vento.",
        "Timing cômico perfeito e final inesquecível. Forte candidato na Divisão Vento.",
    ],
    "it": [
        "Risonanza da orchestra con un finale indimenticabile. I giudici hanno sentito i bassi!",
        "Chiarezza acustica impeccabile e durata eroica. Una vera sinfonia del vento.",
        "Tempismo comico perfetto! Candidato fortissimo nella Divisione Vento.",
    ],
}

FART_AWARDS_BY_LANG = {
    "en": ["Trombone Virtuoso", "Subwoofer Legend", "The Brass Section", "Acoustic Thunder", "Wind Maestro"],
    "es": ["Virtuoso del Trombón", "Leyenda Subwoofer", "Sección de Metales", "Trueno Acústico", "Maestro del Viento"],
    "fr": ["Virtuose du Trombone", "Légende Subwoofer", "Section Cuivres", "Maestro du Vent"],
    "de": ["Posaunen-Virtuose", "Subwoofer-Legende", "Blechbläser-König", "Wind-Maestro"],
    "pt": ["Virtuoso do Trombone", "Lenda Subwoofer", "Seção de Metais", "Maestro do Vento"],
    "it": ["Virtuoso del Trombone", "Leggenda Subwoofer", "Tuono Acustico", "Maestro del Vento"],
}


def _rate_fart_with_ollama(audio_bytes, rubric, title, caption, ollama_url, model, lang="en", duration_sec=0.0, persona="sports"):
    lines = []
    score_schema = {}
    for item in rubric:
        lines.append(
            f'- "{item["key"]}" ({item["name"]}, integer 0 to {item["max_points"]}): {item["description"]}'
        )
        score_schema[item["key"]] = f"0-{item['max_points']}"
    rubric_text = "\n".join(lines)
    lang_name = LANG_NAMES.get(lang, "English")
    persona_style = PERSONA_INSTRUCTIONS.get(persona, PERSONA_INSTRUCTIONS["sports"])
    kb = round(len(audio_bytes) / 1024.0, 1)

    prompt = f"""You are the official Audio Judge for "The Royal Flush — Wind Division" (a lighthearted competitive fart-audio game).
Persona style: {persona_style}
An audio clip was submitted ({kb} KB, ~{duration_sec:.1f}s).
Submission Title: "{title}"
User Caption: "{caption}"

Score it according to this rubric:
{rubric_text}

Language: Write "title_award" and "commentary" in {lang_name}.
Return ONLY valid JSON (no markdown fences):
{{
  "scores": {json.dumps(score_schema)},
  "title_award": "Short 2-3 word funny audio award title in {lang_name}",
  "commentary": "2-sentence witty audio review in your persona style in {lang_name}"
}}"""

    payload = {
        "model": model,
        "stream": False,
        "format": "json",
        "messages": [{"role": "user", "content": prompt}],
    }
    url = ollama_url.rstrip("/") + "/api/chat"
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    content = data.get("message", {}).get("content", "")
    parsed = _extract_json(content)
    raw_scores = parsed.get("scores", {})
    clean_scores = {}
    for item in rubric:
        key = item["key"]
        max_pts = int(item["max_points"])
        val = raw_scores.get(key, max_pts // 2)
        try:
            val = int(round(float(val)))
        except Exception:
            val = max_pts // 2
        clean_scores[key] = max(0, min(max_pts, val))

    return {
        "engine": f"ollama:{model}",
        "bristol_type": 0,
        "scores": clean_scores,
        "total_score": sum(clean_scores.values()),
        "title_award": str(parsed.get("title_award", "Wind Contender"))[:60],
        "commentary": str(parsed.get("commentary", "The Audio Judge has spoken."))[:400],
    }


def _rate_fart_with_demo_judge(audio_bytes, rubric, title, caption, lang="en", persona="sports"):
    digest = hashlib.sha256(
        audio_bytes + title.encode("utf-8") + caption.encode("utf-8") + persona.encode("utf-8")
    ).digest()

    scores = {}
    for idx, item in enumerate(rubric):
        max_pts = max(1, int(item["max_points"]))
        byte_val = digest[idx % len(digest)]
        ratio = 0.58 + (byte_val / 255.0) * 0.40
        scores[item["key"]] = min(max_pts, max(1, int(round(max_pts * ratio))))

    pool_c = FART_COMMENTARIES_BY_LANG.get(lang, FART_COMMENTARIES_BY_LANG["en"])
    pool_a = FART_AWARDS_BY_LANG.get(lang, FART_AWARDS_BY_LANG["en"])
    commentary = pool_c[digest[11] % len(pool_c)]
    award = pool_a[digest[12] % len(pool_a)]
    persona_tag = PERSONA_TAGS.get(persona, "🤖 Audio Judge")

    return {
        "engine": "demo",
        "bristol_type": 0,
        "scores": scores,
        "total_score": sum(scores.values()),
        "title_award": award,
        "commentary": f"[{persona_tag}] {commentary}",
    }


def judge_submission(
    image_bytes,
    rubric,
    title,
    caption,
    settings,
    lang="en",
    division="poop",
    duration_sec=0.0,
    persona="sports",
):
    ai_mode = settings.get("ai_mode", "auto")
    ollama_url = settings.get("ollama_url", "http://localhost:11434")
    ollama_model = settings.get("ollama_model", "qwen2.5vl")

    if division == "fart":
        if ai_mode in ("auto", "ollama"):
            try:
                return _rate_fart_with_ollama(
                    image_bytes, rubric, title, caption, ollama_url, ollama_model, lang, duration_sec, persona
                )
            except Exception as e:
                if ai_mode == "ollama":
                    raise RuntimeError(
                        f"Ollama audio judge failed ({ollama_url}, model={ollama_model}): {e}"
                    )
        return _rate_fart_with_demo_judge(image_bytes, rubric, title, caption, lang, persona)

    if ai_mode in ("auto", "ollama"):
        try:
            return _rate_with_ollama(
                image_bytes, rubric, title, caption, ollama_url, ollama_model, lang, persona
            )
        except Exception as e:
            if ai_mode == "ollama":
                raise RuntimeError(
                    f"Ollama judge failed ({ollama_url}, model={ollama_model}): {e}"
                )

    return _rate_with_demo_judge(image_bytes, rubric, title, caption, lang, persona)
