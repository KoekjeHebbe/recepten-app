// Volgorde = looproute in onze Colruyt: alcohol, vlees, droge voeding (ook bokalen),
// frisdrank, chips en noten, ui, look en eieren, koelafdeling (groenten, fruit, vis,
// zuivel), diepvries, conserven.
export const WINKELINDELING: { naam: string; keywords: string[] }[] = [
  {
    naam: 'Wijn & Bier',
    keywords: [
      'wijn', 'witte wijn', 'rode wijn', 'bier', 'leffe', 'sherry', 'porto', 'cognac',
      'whisky', 'wodka', 'cava', 'prosecco', 'champagne', 'cider', 'jenever',
    ],
  },
  {
    naam: 'Vlees',
    keywords: [
      'gehakt', 'kip', 'lam', 'lamsvlees', 'varken', 'varkensvlees', 'spek', 'chorizo',
      'pancetta', 'worst', 'rib', 'ribben', 'shoarma', 'kebab', 'doner', 'filet',
      'kipfilet', 'steak', 'biefstuk', 'bacon', 'entrecote', 'tartaar', 'pulled',
      'drumstick', 'dij', 'borst', 'kalfs', 'kalkoen', 'eend', 'konijn', 'ham',
      'boerenham', 'hamburger', 'salami', 'prosciutto', 'rund', 'rundvlees',
      'kalfsvlees', 'merguez', 'gyros', 'kippendij', 'kipdij', 'rosbief', 'ossenstaart',
      'hertenragout', 'hertengebraad', 'reeragout', 'everzwijn', 'bacobreepjes',
      'baconreepjes',
    ],
  },
  {
    naam: 'Droge voeding',
    keywords: [
      'pasta', 'spaghetti', 'tagliatelle', 'orzo', 'penne', 'rigatoni', 'fusilli',
      'rijst', 'bloem', 'brood', 'pita', 'flatbread', 'linzen', 'polenta', 'couscous',
      'rozijn', 'harissa', 'quinoa', 'bulgur', 'havermout', 'crackers', 'tortilla',
      'wraps', 'panko', 'paneermeel', 'suiker', 'honing', 'siroop', 'jam', 'confituur',
      'gedroogd', 'meel', 'amandelmeel', 'psyllium', 'psylliumvezels', 'bakpoeder',
      'maizena', 'noedels', 'noodles', 'lasagne', 'pappardelle', 'broodkruim',
      'chiazaad', 'sesamzaad', 'knackebrod', 'knäckebröd', 'stevia', 'erythritol',
      'sukrin', 'dextrose', 'gist', 'baksoda', 'guar', 'schär mix', 'cranberries',
      'pruimen', 'kombu', 'nori', 'pappadum', 'tahin', 'maple syrup', 'ahornsiroop',
      'chocolade', 'pindakaas', 'pindasaus', 'boterham', 'boterwafel', 'maiswafel',
      'maïswafel', 'maïsmeel', 'maismeel', 'passata', 'tomaten passata', 'tomatenpuree',
      'kapper', 'augurk', 'zilverui', 'gedroogde tomaten', 'gedroogde kerstomaten',
      'geroosterde rode paprika',
      'kokosmelk', 'kokosroom',
    ],
  },
  {
    naam: 'Kruiden & Specerijen',
    keywords: [
      'tijm', 'rozemarijn', 'oregano', 'salie', 'laurier', 'dragon', 'kurkuma',
      'paprikapoeder', 'komijn', 'korianderzaad', 'kardemom', 'kaneel', 'nootmuskaat',
      'kruidnagel', 'piment', 'steranijs', 'ras el hanout', 'kerrie', 'curry',
      'garam masala', 'cayenne', 'sumak', 'za\'atar', 'baharat', 'dukkah', 'berbere',
      'saffraan', 'zout', 'zwarte peper', 'witte peper', 'peper en zout',
      'zout en peper', 'uienpoeder', 'knoflookpoeder', 'gemberpoeder', 'kerriepoeder',
      'currypoeder', 'chilivlokken', 'chilipoeder', 'gochugaru', 'kruiden', 'kruidenmix',
      'gerookte paprika', 'foelie', 'jeneverbes', 'gemalen gember', 'venkelzaad',
      'peper & zout', 'peperkorrel', 'pepervlokken', 'chiliflakes',
    ],
  },
  {
    naam: 'Sauzen & Condimenten',
    keywords: [
      'sojasaus', 'ketjap', 'oestersaus', 'vissaus', 'worcestershire', 'tabasco',
      'sriracha', 'sambal', 'mosterd', 'mayonaise', 'ketchup', 'pesto', 'tapenade',
      'hummus', 'tahini', 'miso', 'hoisin', 'teriyaki', 'barbecuesaus', 'sweet chili',
      'chutney', 'dijon', 'dijonmosterd', 'mayo', 'chipotle', 'salsa', 'dressing',
      'pili-pili', 'gochujang', 'worcestersaus', 'hete saus', 'crispy chilli', 'wasabi',
      'mirin', 'tzatziki',
    ],
  },
  {
    naam: 'Olie & Azijn',
    keywords: [
      'olijfolie', 'zonnebloemolie', 'kokosolie', 'sesamolie', 'koolzaadolie', 'ghee',
      'azijn', 'balsamico', 'appelazijn', 'rijstazijn', 'wijnazijn', 'sherryazijn',
      'witte wijnazijn', 'rode wijnazijn', 'rodewijnazijn', 'neutrale olie',
      'plantaardige olie', 'arachideolie', 'olie', 'appelciderazijn',
    ],
  },
  {
    naam: 'Bouillon',
    keywords: [
      'bouillon', 'kippenbouillon', 'groentebouillon', 'vleesbouillon', 'fond', 'stock',
      'bouillonblokje', 'bouillo',
    ],
  },
  {
    naam: 'Frisdrank & Water',
    keywords: [
      'frisdrank', 'cola', 'limonade', 'ice tea', 'tonic', 'bruiswater', 'spuitwater',
      'mineraalwater', 'fruitsap', 'appelsap', 'sinaasappelsap', 'tomatensap',
    ],
  },
  {
    naam: 'Chips & Noten',
    keywords: [
      'noten', 'pijnboom', 'amandelen', 'walnoot', 'hazelnoot', 'cashew', 'pistache',
      'pecan', 'pinda', 'zonnebloempit', 'pompoenpit', 'chips', 'nacho', 'popcorn',
    ],
  },
  {
    naam: 'Ui, Look & Eieren',
    keywords: [
      'ajuin', 'ui', 'knoflook', 'rode ui', 'look', 'sjalot', 'uien', 'ei', 'eieren',
      'eiwit', 'eidooier', 'eigeel',
    ],
  },
  {
    naam: 'Groenten & Fruit',
    keywords: [
      'wortel', 'selder', 'tomaat', 'paprika', 'courgette', 'aubergine', 'champignon',
      'prei', 'spinazie', 'sla', 'rucola', 'citroen', 'limoen', 'avocado', 'aardappel',
      'patata', 'lente-ui', 'chilipeper', 'chili', 'peper', 'appel', 'peer', 'banaan',
      'aardbei', 'blauwe bes', 'mango', 'ananas', 'druif', 'granaatappel', 'venkel',
      'knolselder', 'pastinaak', 'biet', 'rode biet', 'zoete aardappel', 'butternut',
      'pompoen', 'broccoli', 'bloemkool', 'spruitjes', 'asperge', 'artisjok', 'erwt',
      'edamame', 'raap', 'radijs', 'komkommer', 'ijsbergsla', 'veldsla', 'witloof',
      'uitjes', 'bleekselderij', 'spitskool', 'kool', 'rode kool', 'boontjes',
      'sperziebonen', 'gember', 'lente ui', 'bosui', 'jalapeño', 'jalapeno', 'paksoi',
      'taugé', 'bloemkoolrijst', 'tomaten', 'tomaatjes', 'kerstomaat', 'koolrabi',
      'kers', 'tuinkers', 'waterkers', 'framboos', 'frambozen', 'bessen', 'mandarijn',
      'sinaasappel', 'vijg', 'dadel', 'pomelo', 'witlof', 'sugar snaps', 'oesterzwam',
      'portobello', 'paddenstoel', 'watermeloen', 'meloen', 'salade', 'saladeblaadjes',
      'salade mix', 'winterpeen', 'kastanje', 'peterselie', 'basilicum', 'munt',
      'koriander', 'bieslook', 'dille', 'snijbonen', 'snijboon', 'doperwt',
      'mierikswortel', 'citroengras', 'spaghettipompoen', 'roerbakgroenten', 'olijven',
    ],
  },
  {
    naam: 'Vis & Zeevruchten',
    keywords: [
      'forel', 'zalm', 'garnalen', 'gambas', 'shrimp', 'tonijn', 'ansjovis', 'inktvis',
      'scampi', 'zeevruchten', 'vis', 'kabeljauw', 'tilapia', 'mosselen', 'oesters',
      'kreeft', 'krab', 'zeebaars', 'makreel', 'haring', 'zalmfilet', 'visfilet',
      'forelfilet', 'kabeljauwfilet', 'tonijnsteak', 'zalmsteak', 'sardien',
      'ansjovisreepjes', 'ansjovisfilet', 'surimi', 'zeewolf', 'zeekraal',
      'bonitovlokken',
    ],
  },
  {
    naam: 'Zuivel',
    keywords: [
      'kaas', 'room', 'slagroom', 'boter', 'yoghurt', 'melk', 'hüttenkäse', 'mozzarella',
      'halloumi', 'feta', 'parmezaan', 'pecorino', 'mascarpone', 'crème',
      'creme fraiche', 'zure room', 'brie', 'camembert', 'ricotta', 'cottage cheese',
      'gouda', 'emmental', 'gruyère', 'roomkaas', 'philadelphia', 'philadelhia', 'kwark',
      'skyr', 'kookroom', 'parmigiano', 'reggiano', 'grana padano', 'burrata',
      'manchego', 'cheddar', 'cottagecheese', 'kefir', 'amandelmelk', 'sojamelk',
      'havermelk', 'gorgonzola', 'chavroux', 'grana pada', 'parm.reg',
    ],
  },
  {
    naam: 'Diepvries',
    keywords: [
      'diepvries', 'bevroren', 'frozen', 'endamame', 'edamame',
    ],
  },
  {
    naam: 'Conserven',
    keywords: [
      'bonen', 'tomatenblokjes', 'blik', 'kikkererwt', 'kidneyboon', 'witte boon',
      'zwarte boon', 'conserven', 'ingeblikt', 'tomatenstukjes', 'cannellini',
      'kidneybonen', 'gepelde tomaten', 'zongedroogde tomaten',
      'tonijnstuk', 'mais', 'maïs',
    ],
  },
  {
    naam: 'Kuisproducten',
    keywords: [],
  },
]

export const CATEGORIE_NAMEN = WINKELINDELING.map(c => c.naam).concat(['Overig'])

// Korte trefwoorden ("ui", "ei", "kip", "ham") tellen alleen aan het begin of
// einde van een woord: anders valt "kruiden" onder Groenten (ui) en
// "champignon" onder Vlees (ham).
function komtVoor(tekst: string, kw: string): boolean {
  if (kw.length > 3) return tekst.includes(kw)
  const esc = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(^|[^a-zà-ÿ])${esc}|${esc}($|[^a-zà-ÿ])`).test(tekst)
}

// Verse kruiden liggen bij de groenten, gedroogde bij de droge voeding.
const KRUID = /peterselie|basilicum|munt|koriander|bieslook|dille|tijm|rozemarijn|salie|oregano|dragon|laurier/
const DROOG_KRUID = /gedroogd|gemalen|poeder|zaad|kruidenmix/

export function categoriseer(naam: string): string {
  // Verpakking bepaalt het rek: "tonijn in blik" ligt niet bij de vis.
  const volledig = naam.toLowerCase()
  if (/diepvries|bevroren/.test(volledig)) return 'Diepvries'
  if (/kapper|augurk|passata|tomatenpuree|kokosmelk|kokosroom/.test(volledig)) return 'Droge voeding'
  if (/(^|[^a-z])(blik|blikje|ingeblikt)([^a-z]|$)/.test(volledig)) return 'Conserven'
  if (KRUID.test(volledig)) {
    if (DROOG_KRUID.test(volledig)) return 'Kruiden & Specerijen'
    if (/(^|[^a-z])verse?([^a-z]|$)/.test(volledig)) return 'Groenten & Fruit'
  }
  // Bereidingswijze telt niet mee: "ui, gehakt" en "gehakte peterselie" zijn geen vlees.
  const lower = naam.toLowerCase()
    .split(',')[0]
    .replace(/(^|\s)(fijn)?gehakte(\s|$)/g, ' ')
    .replace(/fijngehakt|\(gehakt\)/g, ' ')
    .trim()
  // "gedroogd" is zwak: "Salie gedroogd" is een kruid, pas zonder beter trefwoord droge voeding.
  if (/gedroogde? (kers)?tomaten/.test(lower)) return 'Droge voeding'
  const zonderGedroogd = lower.replace(/gedroogde?/g, ' ')
  const beste = besteCategorie(zonderGedroogd)
  if (beste === 'Overig' && zonderGedroogd !== lower) return 'Droge voeding'
  return beste
}

// Een zelf gekozen categorie telt, behalve als die van voor de opsplitsing van
// de rekken dateert (ui stond bij groenten, blik en noten bij droge voeding).
const OPGESPLITST: Record<string, string[]> = {
  'Groenten & Fruit': ['Ui, Look & Eieren', 'Conserven'],
  'Droge voeding': ['Conserven', 'Chips & Noten'],
  'Zuivel': ['Ui, Look & Eieren'],
}
export function categorieVan(naam: string, gekozen?: string): string {
  const auto = categoriseer(naam)
  if (!gekozen || !CATEGORIE_NAMEN.includes(gekozen)) return auto
  return OPGESPLITST[gekozen]?.includes(auto) ? auto : gekozen
}

// Het langste (meest specifieke) trefwoord wint: "kippenbouillon" is bouillon,
// geen kip; "dijonmosterd" is mosterd; "kabeljauwfilet" is vis.
function besteCategorie(lower: string): string {
  let beste = 'Overig'
  let besteLengte = 0
  for (const cat of WINKELINDELING) {
    for (const kw of cat.keywords) {
      if (kw.length > besteLengte && komtVoor(lower, kw)) {
        beste = cat.naam
        besteLengte = kw.length
      }
    }
  }
  return beste
}
