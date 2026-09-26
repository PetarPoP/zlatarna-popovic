import type { Language } from "@/lib/translations";

const photo = (id: string, w = 1400) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

/** One piece of an article body, in reading order. */
export type ServiceBlock =
  | { type: "heading"; text: string }
  | { type: "paragraph"; text: string }
  | { type: "quote"; text: string }
  | { type: "image"; src: string; caption: string }
  | { type: "pair"; images: [string, string]; caption: string }
  | { type: "facts"; items: { label: string; value: string }[] };

type ServiceText = {
  title: string;
  /** Short text for the card on the homepage. */
  summary: string;
  /** Opening paragraph of the article, set larger than the body. */
  lead: string;
  body: ServiceBlock[];
};

export type Service = {
  slug: string;
  cover: string;
  text: Record<Language, ServiceText>;
};

// Placeholder content: replace the text and photos with the shop's own.
export const SERVICES: Service[] = [
  {
    slug: "lasersko-graviranje",
    cover: photo("1611591437281-460bfbe1220a"),
    text: {
      hr: {
        title: "Lasersko Graviranje",
        summary:
          "Precizno lasersko graviranje za prstenje, narukvice i privjeske. Personalizirajte poruku, datum ili inicijale uz besprijekornu čistoću linija.",
        lead: "Datum, ime ili nekoliko riječi koje znače sve. Lasersko graviranje pretvara komad nakita u uspomenu koja traje, bez da mijenja njegov oblik ili sjaj.",
        body: [
          {
            type: "facts",
            items: [
              { label: "Trajanje", value: "Isti dan" },
              { label: "Materijali", value: "Zlato, srebro, platina, čelik" },
              { label: "Cijena", value: "Od 15 KM" },
            ],
          },
          { type: "heading", text: "Kako izgleda postupak" },
          {
            type: "paragraph",
            text: "Donesite svoj nakit u salon ili ga odaberite kod nas. Zajedno biramo tekst, pismo i mjesto graviranja, a prije rada vam pokažemo probni prikaz na ekranu. Graviranje traje nekoliko minuta, a većinu narudžbi završimo dok popijete kavu.",
          },
          {
            type: "pair",
            images: [
              photo("1515377905703-c4788e51af15", 900),
              photo("1599643478518-a784e5dc4c8f", 900),
            ],
            caption:
              "Vjenčano prstenje s datumom s unutarnje strane i privjesak s inicijalima.",
          },
          { type: "heading", text: "Što možemo gravirati" },
          {
            type: "paragraph",
            text: "Najčešće graviramo datume vjenčanja, inicijale i kratke poruke ljubavi. Sve češće dolaze i koordinate posebnih mjesta, rukopis voljene osobe ili otisak prsta. Graviranje je trajno i ne blijedi s vremenom.",
          },
          {
            type: "quote",
            text: "Najljepše gravure su one kratke. Dvije riječi s unutarnje strane prstena kažu više od cijele rečenice.",
          },
          {
            type: "image",
            src: photo("1573408301185-9146fe634ad0"),
            caption: "Zlatna narukvica s ugraviranim datumom.",
          },
          { type: "heading", text: "Savjeti prije narudžbe" },
          {
            type: "paragraph",
            text: "Tanko prstenje ima mjesta za oko 20 znakova. Ako želite dulji tekst, predložit ćemo manje pismo ili drugo mjesto na komadu. Provjerite pravopis imena i datuma prije nego što potvrdite narudžbu, jer se gravura ne može izbrisati.",
          },
        ],
      },
      en: {
        title: "Laser Engraving",
        summary:
          "Precise laser engraving for rings, bracelets and pendants. Personalize a message, date or initials with impeccable line clarity.",
        lead: "A date, a name, or a few words that mean everything. Laser engraving turns a piece of jewelry into a lasting keepsake, without changing its shape or shine.",
        body: [
          {
            type: "facts",
            items: [
              { label: "Time", value: "Same day" },
              { label: "Materials", value: "Gold, silver, platinum, steel" },
              { label: "Price", value: "From 15 KM" },
            ],
          },
          { type: "heading", text: "How it works" },
          {
            type: "paragraph",
            text: "Bring your jewelry to the salon or choose a piece with us. Together we pick the text, the typeface and the placement, and we show you a preview on screen before we start. Engraving takes a few minutes, and most orders are ready before you finish your coffee.",
          },
          {
            type: "pair",
            images: [
              photo("1515377905703-c4788e51af15", 900),
              photo("1599643478518-a784e5dc4c8f", 900),
            ],
            caption:
              "Wedding bands with a date inside, and a pendant with initials.",
          },
          { type: "heading", text: "What we can engrave" },
          {
            type: "paragraph",
            text: "We most often engrave wedding dates, initials and short love notes. More and more people also bring coordinates of a special place, the handwriting of a loved one, or a fingerprint. The engraving is permanent and does not fade over time.",
          },
          {
            type: "quote",
            text: "The best engravings are short. Two words inside a ring say more than a whole sentence.",
          },
          {
            type: "image",
            src: photo("1573408301185-9146fe634ad0"),
            caption: "A gold bracelet with an engraved date.",
          },
          { type: "heading", text: "Before you order" },
          {
            type: "paragraph",
            text: "A thin ring has room for about 20 characters. For a longer text, we suggest a smaller typeface or a different place on the piece. Check the spelling of names and dates before you confirm, because an engraving cannot be erased.",
          },
        ],
      },
    },
  },
  {
    slug: "prstenje-po-zelji",
    cover: photo("1605100804763-247f67b3557e"),
    text: {
      hr: {
        title: "Prstenje Po Želji",
        summary:
          "Ostvarite svoju viziju savršenog prstena. Od zaručničkog do vjenčanog, kreiramo jedinstvene komade prilagođene vašem stilu, budžetu i najdražim trenucima.",
        lead: "Svaki prsten koji izradimo po mjeri počinje razgovorom. Vi donesete ideju, a mi je pretvorimo u komad koji se ne može naći ni u jednom izlogu.",
        body: [
          {
            type: "facts",
            items: [
              { label: "Izrada", value: "3 do 6 tjedana" },
              { label: "Materijali", value: "Žuto, bijelo, ružičasto zlato" },
              { label: "Jamstvo", value: "Doživotno na izradu" },
            ],
          },
          { type: "heading", text: "Od skice do prstena" },
          {
            type: "paragraph",
            text: "Na prvoj konzultaciji razgovaramo o vašim željama, stilu i budžetu. Zatim izradimo skicu i 3D model, pa prije lijevanja možete vidjeti prsten iz svakog kuta. Tek kada ste potpuno zadovoljni, naši majstori počinju s ručnom izradom.",
          },
          {
            type: "image",
            src: photo("1738694242379-ef21044985bb"),
            caption: "Prsten od žutog zlata nakon završnog poliranja.",
          },
          { type: "heading", text: "Odabir kamena" },
          {
            type: "paragraph",
            text: "Dijamant je klasičan izbor, ali sve više parova bira safir, smaragd ili tanzanit. Svaki kamen pregledamo s vama pod povećalom i objasnimo razlike u boji, čistoći i brušenju.",
          },
          {
            type: "pair",
            images: [
              photo("1608042314453-ae338d80c427", 900),
              photo("1598560917505-59a3ad559071", 900),
            ],
            caption: "Smaragd i tanzanit: dvije boje za dva različita stila.",
          },
          {
            type: "quote",
            text: "Najdraži su nam prstenovi kojima se ne vidi odmah sva priča. Mali detalj koji zna samo onaj tko ga nosi.",
          },
          { type: "heading", text: "Nakon izrade" },
          {
            type: "paragraph",
            text: "Svaki prsten dolazi s certifikatom autentičnosti. Jednom godišnje ga možete donijeti na besplatno čišćenje i provjeru kamena, a promjenu veličine radimo i godinama kasnije.",
          },
        ],
      },
      en: {
        title: "Custom Rings",
        summary:
          "Realize your vision of the perfect ring. From engagement to wedding, we create unique pieces tailored to your style, budget and dearest moments.",
        lead: "Every custom ring we make starts with a conversation. You bring the idea, and we turn it into a piece you will not find in any shop window.",
        body: [
          {
            type: "facts",
            items: [
              { label: "Making", value: "3 to 6 weeks" },
              { label: "Materials", value: "Yellow, white, rose gold" },
              { label: "Warranty", value: "Lifetime on craftsmanship" },
            ],
          },
          { type: "heading", text: "From sketch to ring" },
          {
            type: "paragraph",
            text: "At the first consultation we talk about your wishes, your style and your budget. Then we make a sketch and a 3D model, so you can see the ring from every angle before it is cast. Only when you are fully happy do our goldsmiths start the handwork.",
          },
          {
            type: "image",
            src: photo("1738694242379-ef21044985bb"),
            caption: "A yellow gold ring after the final polish.",
          },
          { type: "heading", text: "Choosing the stone" },
          {
            type: "paragraph",
            text: "A diamond is the classic choice, but more and more couples choose a sapphire, an emerald or a tanzanite. We look at every stone with you under a loupe and explain the differences in color, clarity and cut.",
          },
          {
            type: "pair",
            images: [
              photo("1608042314453-ae338d80c427", 900),
              photo("1598560917505-59a3ad559071", 900),
            ],
            caption: "Emerald and tanzanite: two colors for two styles.",
          },
          {
            type: "quote",
            text: "Our favorite rings do not tell the whole story at first sight. A small detail that only the wearer knows.",
          },
          { type: "heading", text: "After the ring is made" },
          {
            type: "paragraph",
            text: "Every ring comes with a certificate of authenticity. Once a year you can bring it in for a free clean and a stone check, and we resize rings even years later.",
          },
        ],
      },
    },
  },
  {
    slug: "ekskluzivni-satovi",
    cover: photo("1526045612212-70caf35c14df"),
    text: {
      hr: {
        title: "Ekskluzivni Satovi",
        summary:
          "Kolekcija klasičnih i modernih satova s vrhunskim mehanizmima, ručnom završnom obradom i bezvremenskim dizajnom.",
        lead: "Sat je jedini nakit koji radi svaki dan. Zato biramo satove koji će trajati generacijama, i brinemo se o njima i nakon što izađu iz salona.",
        body: [
          {
            type: "facts",
            items: [
              { label: "Mehanizmi", value: "Mehanički, automatik, kvarc" },
              { label: "Servis", value: "U salonu" },
              { label: "Jamstvo", value: "2 godine" },
            ],
          },
          { type: "heading", text: "Kolekcija" },
          {
            type: "paragraph",
            text: "U salonu ćete pronaći satove renomiranih svjetskih proizvođača, kao i unikatne primjerke s ručnom završnom obradom. Svaki sat prolazi detaljnu provjeru autentičnosti i ispravnosti prije nego što dođe u izlog.",
          },
          {
            type: "pair",
            images: [
              photo("1524592094714-0f0654e20314", 900),
              photo("1587836374828-4dbafa94cf0e", 900),
            ],
            caption: "Ženski sat i kronograf iz trenutne kolekcije.",
          },
          { type: "heading", text: "Servis i restauracija" },
          {
            type: "paragraph",
            text: "Mijenjamo baterije i remenje, podešavamo točnost i vraćamo vodootpornost. Vintage satove rastavljamo, čistimo i sastavljamo ručno, uz originalne dijelove gdje god je to moguće.",
          },
          {
            type: "image",
            src: photo("1509048191080-d2984bad6ae5"),
            caption: "Vintage sat nakon restauracije.",
          },
          {
            type: "quote",
            text: "Mehanički sat treba servis svakih pet godina. Uz malo brige, nadživjet će i nas.",
          },
          { type: "heading", text: "Kako odabrati sat" },
          {
            type: "paragraph",
            text: "Isprobajte nekoliko veličina kućišta prije nego što odlučite, jer se sat na ruci doživljava drugačije nego u izlogu. Rado ćemo vam pomoći da nađete omjer koji odgovara vašem zapešću i stilu.",
          },
        ],
      },
      en: {
        title: "Exclusive Watches",
        summary:
          "A collection of classic and modern watches with premium mechanisms, hand finishing and timeless design.",
        lead: "A watch is the only jewelry that works every day. That is why we choose watches that last for generations, and we look after them long after they leave the salon.",
        body: [
          {
            type: "facts",
            items: [
              { label: "Movements", value: "Mechanical, automatic, quartz" },
              { label: "Service", value: "In the salon" },
              { label: "Warranty", value: "2 years" },
            ],
          },
          { type: "heading", text: "The collection" },
          {
            type: "paragraph",
            text: "In the salon you will find watches from renowned makers, as well as unique pieces with a hand finish. Every watch goes through a detailed check of authenticity and function before it reaches the display.",
          },
          {
            type: "pair",
            images: [
              photo("1524592094714-0f0654e20314", 900),
              photo("1587836374828-4dbafa94cf0e", 900),
            ],
            caption: "A ladies' watch and a chronograph from the collection.",
          },
          { type: "heading", text: "Service and restoration" },
          {
            type: "paragraph",
            text: "We replace batteries and straps, regulate accuracy and restore water resistance. We take vintage watches apart, clean them and put them back together by hand, with original parts wherever possible.",
          },
          {
            type: "image",
            src: photo("1509048191080-d2984bad6ae5"),
            caption: "A vintage watch after restoration.",
          },
          {
            type: "quote",
            text: "A mechanical watch needs a service every five years. With a little care, it will outlive us all.",
          },
          { type: "heading", text: "Choosing a watch" },
          {
            type: "paragraph",
            text: "Try a few case sizes before you decide, because a watch feels different on the wrist than in the display. We are happy to help you find the proportions that suit your wrist and your style.",
          },
        ],
      },
    },
  },
];

export function findService(slug: string) {
  return SERVICES.find((service) => service.slug === slug);
}
