# Zlatarna Popović

Stranica zlatarne: film od komada zlata do vera, isprobavanje gravure, kamenje, sat, galerija i upit za termin.
Astro, EmDash i React na Cloudflareu (Worker, D1, R2).

Uživo: https://zlatarna-popovic.pop-sites.workers.dev

## Lokalno

```sh
npm install
npm run dev
```

Stranica je na `http://localhost:4321`. Lokalni admin bez lozinke:
`http://localhost:4321/_emdash/api/setup/dev-bypass?redirect=/_emdash/admin`.

## Admin

Adresa je `/admin`.

| Što | Gdje u adminu |
| --- | --- |
| Upiti za termin | **Termini** (pod Plugins) |
| Nakit u galeriji i na naslovnici | **Komadi** |
| Gumbi s primjerima slika za privjesak | **Primjeri gravure** |
| Adresa, telefon, e-mail, radno vrijeme | **Kontakt i radno vrijeme** |
| Naslovi i tekstovi, opisi kamenja | **Tekstovi naslovnice** |

Promjena se vidi na stranici tek nakon **Publish changes**.

Slika komada: kvadratna, prozirna pozadina, oko 1000 × 1000 px, `webp` ili `png`. Dok komad nema svoju
sliku, vrijedi ona iz dizajna. Na naslovnicu ide najviše deset komada.

Radno vrijeme se piše u punim satima, npr. `9-18`. Prazno polje znači zatvoreno. Iz njega se slažu i
kalendar, i ponuđeni sati, i poruka „Salon je sada otvoren“.

Termin je upit: stranica ne zna što je zauzeto, nego zlatarna potvrđuje telefonom.
Obavijest o novom upitu se ne šalje, zato treba gledati **Termini**.

## U kodu

| Što | Gdje |
| --- | --- |
| Izbornik, usluge, boje zlata, izvorni tekstovi | `src/zlatarna/content.js` |
| Skrol i redoslijed scena | `src/zlatarna/scene.js` |
| Dolazak i odlazak teksta | `src/zlatarna/arrivals.js`, `src/zlatarna/text-effects.js` |
| Slova za gravuru, poveznica na galeriju (`SHOW_GALLERY`) | `src/zlatarna/content.js` |
| Izgled | `src/zlatarna/zlatarna.css` |
| Čitanje iz CMS-a | `src/lib/content.ts` |
| Provjera i spremanje termina | `src/lib/bookings.ts` |

- Koraka zlata mora biti pet, jer su vezani za film.
- Slike kamenja se zovu `k_zlato_kamen.webp`. Iskre su namještene na kamen u `SPARKLES` u `StonePicker.jsx`.
- Uz novu sliku privjeska treba promijeniti i položaj gravure: `.pendant canvas` u `zlatarna.css`.
- Skrol samo bira scenu, a animacija se uvijek odigra do kraja. `RING_SCENES` i `WATCH_SCENES` u `scene.js`
  kažu na kojem dijelu filma scena smije stajati: samo na cijelom prstenu i cijelom satu.
- Animacije se prikazuju svima, i kad je u sustavu uključeno „smanji kretanje“.

## Objava

Svaki push na `master` objavljuje Cloudflare Workers Builds:

| Postavka | Vrijednost |
| --- | --- |
| Build command | `npm run build` |
| Deploy command | `npx cf deploy --prebuilt` |

Prvi admin se otvara na `/_emdash/admin/setup?key=SETUP_KEY`. `SETUP_KEY` je tajna na Workeru, samo od slova
i brojki. Bez nje je postavljanje zaključano. Ne brisati je ni poslije: štiti i zapis protiv spama u obrascu. Prijava (passkey) vrijedi samo za adresu na kojoj je napravljena:
za novu domenu treba promijeniti `site` u `astro.config.mjs` i prijaviti se ponovno.
