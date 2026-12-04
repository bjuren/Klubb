# Årdal Dartklubb – nettside

Nettsiden til Årdal Dartklubb: terminliste med kalenderabonnement, resultater og statistikk fra internturneringene, nyheter, Årdal Open, bli med og om klubben.

Siden er statisk (HTML, CSS og JavaScript), uten database og uten informasjonskapsler. Den publiseres gratis med GitHub Pages.

## Publisere

1. Gå til **Settings → Pages** i repoet.
2. Under **Source** velger du **Deploy from a branch**, så `main` og `/docs`, og trykker **Save**.
3. Etter et par minutter ligger siden på `https://bjuren.github.io/klubb/`.

Har klubben et eget domene, legger du det inn under **Custom domain** på samme side.

## Endre innhold (uten å kunne koding)

Alt innhold ligger i tre filer i mappen [`docs/innhold`](docs/innhold). Du kan endre dem rett på github.com, også fra mobilen. Åpne filen, trykk blyanten (**Edit**), gjør endringen og trykk **Commit changes**. Siden er oppdatert etter et minutt eller to.

| Fil | Innhold |
| --- | --- |
| `klubb.json` | Fakta om klubben: spillekvelder, lokale, kontakt, kontingent, styre, Årdal Open og vanlige spørsmål |
| `terminliste.json` | Alle arrangementer i terminlisten |
| `nyheter.json` | Nyhetssaker, nyeste først |

Tips for å unngå feil:

- Behold anførselstegn, komma og klammer som de står. Én manglende komma gjør at siden ikke får lastet innholdet.
- Tekst i `[hakeparenteser]` er plassholdere. De vises med gul markering på siden, og det står «Under arbeid» øverst til alle er byttet ut.
- Arrangementer med `"eksempel": true` får merket «Eksempel». Fjern linjen når datoen er bekreftet.
- Typer i terminlisten: `internturnering`, `klubbkveld`, `ardal-open` og `ekstern`.

Eksempel på et arrangement:

```json
{ "id": "mnd-jan-2027", "navn": "Månedscup januar", "type": "internturnering", "dato": "2027-01-23", "tid": "12:00", "sted": "Klubblokalet", "info": "Teller i klubbrankingen." }
```

`id` må være unik og uten mellomrom. `sluttdato` brukes bare ved arrangementer over flere dager. `pamelding` eller `lenke` gir en knapp til påmelding eller mer info.

## Kalenderabonnement

`docs/kalender.ics` er terminlisten som kalenderfil. Medlemmer som abonnerer, får nye og endrede arrangementer automatisk på telefonen. Filen bygges av `build.py`, og GitHub Actions kjører den automatisk når `terminliste.json` endres (se [`.github/workflows/bygg.yml`](.github/workflows/bygg.yml)).

## Resultater fra internturneringene

Resultatsiden henter plasseringer og statistikk fra nettbrett-appen ([bjuren/adk](https://github.com/bjuren/adk)). Det skjer bare når klubben har slått det på:

1. I nettbrett-appen: **Innstillinger → Publiser resultater på klubbens nettside**.
2. I Firebase-konsollen: publiser de oppdaterte reglene fra `adk/firebase/firestore.rules`. De gir alle lesetilgang til resultatsammendraget, men ikke til noe annet.

Klubbrankingen gir poeng etter plassering i hver internturnering: 25, 20, 16 og 13 for plass 1–4, 10 for plass 5–8, 6 for plass 9–16 og 3 for resten.

## Utvikling

```
src/partials/   felles topp og bunn
src/pages/      én fil per side, starter med <!-- title | page | nav | desc -->
assets/         css, js og skrift (Archivo, SIL OFL – lastes ikke fra Google)
docs/innhold/   innholdet (redigeres for hånd, røres ikke av byggingen)
build.py        bygger alt til docs/ og lager kalender.ics
```

Bygg: `python3 build.py`. Forhåndsvis lokalt: `cd docs && python3 -m http.server`.
