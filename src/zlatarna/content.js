// The texts the site was designed with. They show until the CMS is set up, and fill in for fields left empty there.
// Labels tied to the code (menu, services, start of a WhatsApp chat) are changed here, the rest in the CMS.

// Pictures live in public/zlatarna.
export const asset = (name) => `/zlatarna/${name}`;

export const menu = [
  { label: 'Graviranje', href: '#graviranje' },
  { label: 'Vere i prstenje', href: '#vere' },
  { label: 'Satovi', href: '#satovi' },
];

export const PRIVACY = { label: 'Privatnost', href: '/privatnost' };

export const services = {
  rings: 'Vere i zaručničko prstenje',
  engraving: 'Graviranje teksta ili slike',
  watches: 'Satovi',
  repair: 'Popravak nakita',
  appraisal: 'Procjena vrijednosti',
  other: 'Nešto drugo',
};

/** What the form sends for "other" is the label and the visitor's own words. */
export const otherService = (reason) => `${services.other}: ${reason}`;
/** Used by the server. "Other" counts only with the visitor's words. */
export const isService = (text) => text.startsWith(otherService('')) || (text !== services.other && Object.values(services).includes(text));

/** Used by both the form and the server. */
export const isEmail = (text) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);

/** How a WhatsApp chat starts. The visitor finishes the sentence. */
export const WHATSAPP_START = 'Dobar dan, zanima me ';

// Letters for the engraving, the first one is on the ring at the start. A new font is imported in TextEngraving.jsx.
export const engravingFonts = [
  { label: 'Klasična', family: 'Forum' },
  { label: 'Elegantna', family: 'Playfair Display' },
  { label: 'Rimska', family: 'Cinzel' },
  { label: 'Pisana', family: 'Great Vibes' },
  { label: 'Rukopis', family: 'Caveat' },
];

// The gallery page works, but nothing links to it until all the pieces are in it.
export const SHOW_GALLERY = false;

export const TIME_ZONE = 'Europe/Sarajevo';
export const NAME = 'Zlatarna Popović';

export const defaults = {
  shop: {
    address: 'Vlade Marjanovića 1, 80101 Livno',
    phone: '+387 63 330 632',
    email: 'info@zlatarnapopovic.com',
  },

  // By weekday, 0 is Sunday. 8.5 is 8:30, null = closed.
  hours: [null, [8.5, 15], [8.5, 15], [8.5, 15], [8.5, 15], [8.5, 15], [8.5, 13]],

  // Five steps, tied to the animation.
  story: [
    { title: 'Sve počne od jednog komada zlata.', text: 'Obiteljska tradicija od 1917. Vere, graviranje i nakit u Livnu.' },
    { title: 'Dok je vruće, sluša ruku.', text: 'Zagrijemo ga i polako izvučemo.' },
    { title: 'Zatvorimo ga u krug.', text: 'Bez početka i bez kraja.' },
    { title: 'I komad zlata postane vera.', text: 'Jedan komad, bez spoja koji bi se vidio.' },
    { title: 'Vaš pečat za cijeli život.', text: 'Uspomena na dan kad ste rekli da, na ruci svaki dan poslije.' },
  ],

  textEngraving: {
    title: 'Riječ koja ostaje.',
    text: 'Laserom graviramo vere, narukvice i privjeske. Upišite ime, datum ili poruku, odaberite slova i pogledajte kako izgleda u zlatu.',
    start: 'Zauvijek tvoja',
  },

  photoEngraving: {
    title: 'Da voljena osoba uvijek bude blizu vas.',
    text: 'Na lančić graviramo i fotografiju. Donesite svoju, a mi je prenesemo u zlato.',
    examples: [
      { label: 'Par', src: asset('par.png') },
      { label: 'Ljubimac', src: asset('ljubimac.png') },
    ],
  },

  piecesTitle: 'Najtraženije vere i zaručničko prstenje.',
  pieces: [
    { id: 'klasicne-vere', name: 'Klasične vere', note: 'Žuto zlato, puni sjaj', category: 'Vere', featured: true, src: asset('v_klasicne.webp') },
    { id: 'dvobojna-vera', name: 'Dvobojna vera', note: 'Bijelo i žuto zlato', category: 'Vere', featured: true, src: asset('v_dvobojna.webp') },
    { id: 'vere-s-kamenjem', name: 'Vere s kamenjem', note: 'Niz utisnut u zlato', category: 'Vere', featured: true, src: asset('v_kamen.webp') },
    { id: 'bijelo-zlato', name: 'Bijelo zlato', note: 'Mat za njega, sjaj za nju', category: 'Vere', featured: true, src: asset('v_bijele.webp') },
    { id: 'prsten-s-nizom', name: 'Prsten s nizom', note: 'Kamen do kamena', category: 'Prstenje', featured: true, src: asset('v_niz.webp') },
    { id: 'zarucnicki-halo', name: 'Zaručnički halo', note: 'Veliki kamen u vijencu malih', category: 'Prstenje', featured: true, src: asset('z_halo.webp') },
  ],

  watch: {
    titles: ['Svaki zupčanik ima svoj posao.', 'Svaka kazaljka svoj ritam.', 'A vrijeme je vaše.'],
    text: 'Klasični i moderni satovi.',
  },

  booking: {
    title: 'Rezervirajte privatni termin.',
    text: 'Odaberite zbog čega dolazite, dan i sat. Odvojit ćemo vrijeme samo za vas.',
  },
};
