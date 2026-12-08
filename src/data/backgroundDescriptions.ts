import type { BibleLang } from '../types/verse';

export interface BackgroundMeta {
  fileName: string;
  label: string;
}

const RAW_BACKGROUND_FILES: readonly string[] = [
  'default.png',
  'bread.jpg',
  'calm_ocean.png',
  'dawn_sky.png',
  'forest_mist.png',
  'golden_horizon.png',
  'jesus_1.jpg',
  'jesus_2.jpg',
  'jesus_path.jpg',
  'leaf.jpg',
  'minimal_slate.png',
  'mountains.jpg',
  'nature_scene_1.jpg',
  'nature_scene_2.jpg',
  'nature_scene_3.jpg',
  'nature_scene_4.jpg',
  'nature_scene_5.jpg',
  'night and sea.jpg',
  'path.jpg',
  'path1.jpg',
  'people_world.jpg',
  'pray_1.jpg',
  'pray_2.jpg',
  'River.jpg',
  'Sea and boat.jpg',
  'serene_light_1.jpg',
  'serene_light_2.jpg',
  'serene_light_3.jpg',
  'serene_light_4.jpg',
  'serene_light_5.jpg',
  'serene_light_6.jpg',
  'soft_parchment.png',
  'starry_night.png',
  'warm_terracotta.png',
];

export const BUILTIN_BACKGROUNDS: string[] = [
  'default.png',
  ...RAW_BACKGROUND_FILES.filter((f) => f !== 'default.png').sort((a, b) =>
    a.toLowerCase().localeCompare(b.toLowerCase()),
  ),
];

export function formatBackgroundLabel(fileName: string): string {
  const stem = fileName.replace(/\.[^.]+$/, '');
  const spaced = stem
    .replace(/[_-]+/g, ' ')
    .replace(/([a-zA-Z])(\d+)/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim();
  return spaced
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export function getBackgroundUrl(fileName: string): string {
  const base = import.meta.env.BASE_URL || './';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}backgrounds/${encodeURIComponent(fileName)}`;
}

type LocalizedDescriptions = {
  en: string;
  'pt-BR': string;
  es: string;
};

export const BUILTIN_BACKGROUND_DESCRIPTIONS: Record<
  string,
  LocalizedDescriptions
> = {
  'default.png': {
    en: 'Warm rustic wooden table with a woven basket, fresh bread, and soft greenery in gentle morning light.',
    'pt-BR':
      'Mesa rústica de madeira com cesta trançada, pães frescos e folhagem suave sob luz acolhedora da manhã.',
    es: 'Mesa rústica de madera con una cesta tejida, pan fresco y follaje suave bajo una cálida luz matutina.',
  },
  'bread.jpg': {
    en: 'Artisan loaf of bread resting on a warm wooden table in soft devotional lighting.',
    'pt-BR':
      'Pão artesanal sobre mesa de madeira aquecida por iluminação devocional suave.',
    es: 'Pan artesanal sobre una mesa de madera con iluminación devocional cálida y suave.',
  },
  'calm_ocean.png': {
    en: 'Calm ocean horizon with gentle turquoise and deep-blue waves under a peaceful sky.',
    'pt-BR':
      'Horizonte tranquilo do oceano com ondas suaves em tons de azul-turquesa e azul-profundo.',
    es: 'Horizonte tranquilo del océano con olas suaves en tonos azul turquesa y azul profundo.',
  },
  'dawn_sky.png': {
    en: 'Bright pastel dawn sky glowing with soft rose, ivory, and pale morning blue.',
    'pt-BR':
      'Céu claro de amanhecer em tons pastéis suaves de rosa, marfim e azul-celeste.',
    es: 'Cielo claro del amanecer con suaves tonos pastel rosa, marfil y azul celeste.',
  },
  'forest_mist.png': {
    en: 'Quiet evergreen forest veiled in cool morning mist and tranquil green tones.',
    'pt-BR':
      'Floresta silenciosa envolta em névoa suave da manhã em tons verdes serenos.',
    es: 'Bosque silencioso envuelto en suave niebla matutina con tonos verdes serenos.',
  },
  'golden_horizon.png': {
    en: 'Warm golden sunset glow meeting a serene distant horizon.',
    'pt-BR':
      'Brilho dourado e acolhedor do pôr do sol encontrando um horizonte sereno.',
    es: 'Cálido resplandor dorado del atardecer sobre un horizonte sereno.',
  },
  'jesus_1.jpg': {
    en: 'Oil-style devotional painting of Jesus with open welcoming arms standing among humble villagers, an elder, and a mother with her child along a sunlit countryside path at dusk.',
    'pt-BR':
      'Pintura devocional de Jesus de braços abertos acolhendo moradores humildes, um ancião e uma mãe com seu filho em uma trilha rural sob luz dourada do entardecer.',
    es: 'Pintura devocional de Jesús con los brazos abiertos acogiendo a aldeanos humildes, un anciano y una madre con su hijo en un camino rural bajo la luz dorada del atardecer.',
  },
  'jesus_2.jpg': {
    en: 'Peaceful portrait scene of Jesus bathed in gentle golden illumination.',
    'pt-BR': 'Cena devocional tranquila de Jesus iluminada por suave luz dourada.',
    es: 'Escena devocional tranquila de Jesús bañada en una suave luz dorada.',
  },
  'jesus_path.jpg': {
    en: 'Jesus walking along a sunlit country path toward a bright horizon.',
    'pt-BR':
      'Jesus caminhando por uma trilha iluminada pelo sol rumo ao horizonte.',
    es: 'Jesús caminando por un sendero iluminado por el sol hacia el horizonte.',
  },
  'leaf.jpg': {
    en: 'Close-up of natural green leaves with soft bokeh light.',
    'pt-BR':
      'Detalhe aproximado de folhas verdes naturais sob luz suave e desfocada.',
    es: 'Primer plano de hojas verdes naturales con luz suave y desenfocada.',
  },
  'minimal_slate.png': {
    en: 'Clean minimalist dark-slate matte backdrop designed for high reading contrast.',
    'pt-BR':
      'Fundo minimalista em cinza-ardósia escuro fosco projetado para alto contraste de leitura.',
    es: 'Fondo minimalista en gris pizarra oscuro mate diseñado para alto contraste de lectura.',
  },
  'mountains.jpg': {
    en: 'Majestic snow-capped mountain peaks glowing in golden sunrise light above a tranquil alpine lake, evergreen pines, and a hilltop stone fortress.',
    'pt-BR':
      'Picos nevados majestosos iluminados pela luz dourada do amanhecer sobre um lago alpino tranquilo, pinheiros e uma fortaleza de pedra no alto da colina.',
    es: 'Majestuosas cumbres nevadas iluminadas por la luz dorada del amanecer sobre un tranquilo lago alpino, pinos y una fortaleza de piedra en la colina.',
  },
  'nature_scene_1.jpg': {
    en: 'Tranquil natural landscape with soft sunlight across hills and sky.',
    'pt-BR':
      'Paisagem natural tranquila com luz suave do sol sobre colinas e céu.',
    es: 'Paisaje natural tranquilo con suave luz solar sobre colinas y cielo.',
  },
  'nature_scene_2.jpg': {
    en: 'Serene meadow and distant horizon under balanced daylight.',
    'pt-BR': 'Campo sereno e horizonte distante sob luz natural equilibrada.',
    es: 'Pradera serena y horizonte lejano bajo luz natural equilibrada.',
  },
  'nature_scene_3.jpg': {
    en: 'Peaceful waterside landscape reflecting warm sky tones.',
    'pt-BR':
      'Paisagem tranquila à beira d’água refletindo tons suaves do céu.',
    es: 'Paisaje tranquilo junto al agua reflejando tonos cálidos del cielo.',
  },
  'nature_scene_4.jpg': {
    en: 'Quiet mountain ridge silhouetted against soft twilight clouds.',
    'pt-BR':
      'Cordilheira silenciosa delineada contra nuvens suaves do entardecer.',
    es: 'Cordillera silenciosa recortada contra suaves nubes del atardecer.',
  },
  'nature_scene_5.jpg': {
    en: 'Sunlit woodland clearing with warm golden rays filtering through trees.',
    'pt-BR':
      'Clareira na mata iluminada por raios dourados suaves entre as árvores.',
    es: 'Claro del bosque iluminado por suaves rayos dorados entre los árboles.',
  },
  'night and sea.jpg': {
    en: 'Deep blue starry night sky with the Milky Way and a glowing crescent moon shining above coastal cliffs, silhouetted trees, and moonlit ocean waters.',
    'pt-BR':
      'Céu noturno estrelado em azul profundo com a Via Láctea e lua crescente brilhando sobre falésias costeiras, árvores em silhueta e o mar iluminado pelo luar.',
    es: 'Cielo nocturno estrellado en azul profundo con la Vía Láctea y una luna creciente brillando sobre acantilados costeros, árboles en silueta y el mar iluminado por la luna.',
  },
  'path.jpg': {
    en: 'Quiet winding trail leading forward through peaceful countryside.',
    'pt-BR':
      'Caminho sinuoso e tranquilo seguindo adiante pela natureza serena.',
    es: 'Sendero tranquilo y sinuoso que avanza por un paisaje sereno.',
  },
  'path1.jpg': {
    en: 'Winding sunlit country path curving through a meadow of red poppies, white daisies, and gentle hills under a soft pastel dawn sky.',
    'pt-BR':
      'Caminho rural sinuoso atravessando um campo florido com papoulas vermelhas, margaridas brancas e colinas suaves sob um céu claro de amanhecer.',
    es: 'Sendero rural sinuoso que recorre una pradera de amapolas rojas, margaritas blancas y suaves colinas bajo un cielo claro del amanecer.',
  },
  'people_world.jpg': {
    en: 'Diverse community gathered together in warm, hopeful unity.',
    'pt-BR':
      'Comunidade diversa reunida em clima acolhedor de união e esperança.',
    es: 'Comunidad diversa reunida en un ambiente cálido de unidad y esperanza.',
  },
  'pray_1.jpg': {
    en: 'Hands folded in quiet prayer bathed in soft, warm devotional light.',
    'pt-BR':
      'Mãos unidas em oração silenciosa sob luz devocional suave e acolhedora.',
    es: 'Manos unidas en oración silenciosa bajo una luz devocional cálida y suave.',
  },
  'pray_2.jpg': {
    en: 'Contemplative silhouette in prayer against a gentle dusk sky.',
    'pt-BR':
      'Silhueta contemplativa em oração diante de um céu suave de entardecer.',
    es: 'Silueta contemplativa en oración frente a un suave cielo al atardecer.',
  },
  'River.jpg': {
    en: 'Painterly forest stream with sunlit ripples flowing beside a winding woodland trail lined with golden autumn and green trees in misty morning light.',
    'pt-BR':
      'Riacho tranquilo com reflexos de sol correndo ao lado de uma trilha na mata cercada por árvores douradas e verdes sob névoa suave da manhã.',
    es: 'Arroyo sereno con reflejos de sol fluyendo junto a un sendero boscoso rodeado de árboles dorados y verdes bajo una suave niebla matutina.',
  },
  'Sea and boat.jpg': {
    en: 'Impressionist seascape at sunrise with a lone sailboat on calm pastel horizon waters, gentle rolling waves, and warm peach-and-gold clouds.',
    'pt-BR':
      'Pintura impressionista do mar ao amanhecer com um veleiro solitário no horizonte calmo, ondas suaves e nuvens em tons quentes de pêssego e dourado.',
    es: 'Pintura impresionista del mar al amanecer con un velero solitario en el horizonte tranquilo, olas suaves y nubes cálidas en tonos durazno y dorado.',
  },
  'serene_light_1.jpg': {
    en: 'Soft warm light rays diffusing gently across a calm atmospheric backdrop.',
    'pt-BR':
      'Feixes suaves de luz quente difundindo-se sobre fundo sereno e acolhedor.',
    es: 'Suaves rayos de luz cálida difundiéndose sobre un fondo atmosférico sereno.',
  },
  'serene_light_2.jpg': {
    en: 'Gentle golden bokeh glow over a quiet, shadowy background.',
    'pt-BR': 'Brilho dourado suave em desfoque sobre fundo calmo e sombreado.',
    es: 'Suave resplandor dorado desenfocado sobre un fondo tranquilo y sombreado.',
  },
  'serene_light_3.jpg': {
    en: 'Warm amber twilight gradient with tranquil soft-focus illumination.',
    'pt-BR':
      'Degradê âmbar acolhedor de crepúsculo com iluminação suave e tranquila.',
    es: 'Degradado ámbar cálido del crepúsculo con iluminación suave y tranquila.',
  },
  'serene_light_4.jpg': {
    en: 'Calm atmospheric sky with delicate morning light breaking through clouds.',
    'pt-BR':
      'Céu sereno com delicada luz da manhã atravessando nuvens suaves.',
    es: 'Cielo sereno con delicada luz matutina filtrándose entre nubes suaves.',
  },
  'serene_light_5.jpg': {
    en: 'Peaceful warm-toned textured backdrop with subtle vignette shading.',
    'pt-BR':
      'Fundo texturizado em tons quentes e serenos com vinheta suave nas bordas.',
    es: 'Fondo texturizado en tonos cálidos y serenos con sutil viñeta en los bordes.',
  },
  'serene_light_6.jpg': {
    en: 'Soft radiant horizon light blending warm gold into tranquil dusk.',
    'pt-BR':
      'Luz radiante e suave no horizonte mesclando dourado acolhedor ao entardecer.',
    es: 'Luz suave y radiante en el horizonte mezclando dorado cálido con el atardecer.',
  },
  'soft_parchment.png': {
    en: 'Light warm ivory parchment paper texture suited for dark ink typography.',
    'pt-BR':
      'Textura clara de pergaminho marfim aquecido ideal para tipografia escura.',
    es: 'Textura clara de pergamino marfil cálido ideal para tipografía oscura.',
  },
  'starry_night.png': {
    en: 'Deep midnight-blue starry night sky with quiet celestial shimmer.',
    'pt-BR':
      'Céu noturno estrelado em azul-meia-noite profundo com brilho celeste sereno.',
    es: 'Cielo nocturno estrellado en azul medianoche profundo con suave brillo celeste.',
  },
  'warm_terracotta.png': {
    en: 'Earthy terracotta and muted clay gradient with warm matte texture.',
    'pt-BR':
      'Degradê terroso de terracota e argila suave com textura fosca acolhedora.',
    es: 'Degradado terroso de terracota y arcilla suave con cálida textura mate.',
  },
};

export function lookupBackgroundDescription(
  lang: string,
  fileName: string,
): string | null {
  const rawName = fileName.split('/').pop()?.split('\\').pop()?.trim() ?? '';
  let entry = BUILTIN_BACKGROUND_DESCRIPTIONS[rawName];
  if (!entry && rawName.includes('%')) {
    try {
      entry = BUILTIN_BACKGROUND_DESCRIPTIONS[decodeURIComponent(rawName)];
    } catch {
      // ignore invalid URI encoding
    }
  }
  if (!entry) return null;
  const lower = lang.toLowerCase();
  if (lower.startsWith('en')) return entry.en;
  if (lower.startsWith('es')) return entry.es;
  return entry['pt-BR'];
}

export function normalizeLangCode(lang: string): BibleLang {
  const lower = lang.toLowerCase();
  if (lower.startsWith('en')) return 'en';
  if (lower.startsWith('es')) return 'es';
  return 'pt';
}
