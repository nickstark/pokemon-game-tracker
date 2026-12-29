# Pokémon Game Tracker

A small, installable web app for checking off the Pokémon you've caught in each game you play. It is plain HTML, CSS and JavaScript. There is no build step, no backend, no account and no dependencies, and it works offline. Your progress is saved on your own device.

Open `index.html` to run it. Host the folder anywhere that serves static files (this repo uses GitHub Pages from `main`) and add it to your Home Screen to use it like an app.

## Contents

- [Features](#features)
- [Games included](#games-included)
- [Using the app](#using-the-app)
- [Forms](#forms)
- [Backups: export and import](#backups-export-and-import)
- [Where your data lives](#where-your-data-lives)
- [Running and publishing](#running-and-publishing)
- [How the code is organised](#how-the-code-is-organised)
- [Data model](#data-model)
- [Adding a game](#adding-a-game)
- [Where the data comes from](#where-the-data-comes-from)
- [Known limitations](#known-limitations)
- [Status and roadmap](#status-and-roadmap)

## Features

- **One check per Pokémon, per game.** Every game keeps its own progress. Catching Pikachu in one game never touches another game, because the games have separate Pokédexes.
- **Linked entries inside a game.** A Pokémon that appears in several dexes of the same game is one shared check. Tick it in the Galar dex and it is ticked in the Isle of Armor and Crown Tundra dexes too. Progress counts each Pokémon once.
- **Sprites on every card**, loaded from Pokémon DB. Dex numbers, version-exclusive badges and a green check on caught cards.
- **Detail sheet.** Tapping a card opens a bottom sheet with the sprite, a caught toggle, every evolution and form in its line (each one is tappable) and a link to the Pokémon's Serebii page. Marking something caught takes a deliberate tap in the sheet, so a stray tap on the grid can't change your progress.
- **Search** with a clear button. Search ignores the "Not caught" filter, so a search always shows every match. The floating button in the lower right clears the search, focuses it and jumps back to the top.
- **All / Not caught** toggle in one tap.
- **Collapsible sections** with their own counts. A section you have finished shows "Complete" while "Not caught" is on, and a search with no matches says so.
- **Catch history.** The History button lists what you caught, grouped by day, with undated catches at the end.
- **Alternate forms.** In games with form data, regional forms and others such as Rotom's appliances or Squawkabilly's plumages can be tracked as their own entries, each with its own sprite and check. See [Forms](#forms).
- **Completion charts.** A "Dex entries" ring under the header shows how much of the game's dex you have caught. Forms mode adds a second ring, "Total forms".
- **Undo.** After you mark or unmark a Pokémon, an Undo button appears for a few seconds. It restores the original catch date too.
- **Works offline.** Once you have opened the app online, it opens without a connection and shows the sprites you have already seen.
- **Refresh app.** A button in the footer that fetches the latest version if the app seems stuck on an old one. Your progress is kept.
- **Manage games.** Set each game to Dex, Forms or Hidden. Hidden games leave the quick-switch menu but keep their progress.
- **Backup and restore** as a plain JSON file.
- **Installable.** Home Screen icon, standalone window and dark theme.

## Games included

| Game | Entries | Sections |
| --- | --- | --- |
| Pokémon Sword & Shield | 584 | Galar Dex (400), Isle of Armor (211), Crown Tundra (210). Entries appear in more than one section, so the game total is 584 unique Pokémon |
| Pokémon Scarlet & Violet | 664, or 849 with forms | Paldea Dex (400, or 500 with forms), The Teal Mask's Kitakami Dex (200, or 238) and The Indigo Disk's Blueberry Dex (243, or 351). Entries appear in more than one section, so the totals count each Pokémon once |
| Pokémon GO | 1025 | The National Dex split into nine generations, Kanto to Paldea |
| Pokémon FireRed & LeafGreen | 151 | Kanto |
| Pokémon Brilliant Diamond & Shining Pearl | 493 | Sinnoh Dex (151) and National Dex (493, includes the Sinnoh entries) |
| Pokémon Legends: Z-A | 364, or 445 with forms | Lumiose Dex (232, or 289 with forms) and the Mega Dimension Hyperspace Dex (132, or 156) |
| Sword & Shield: Gigantamax | 33 | One section with every Gigantamax-capable form. Both Urshifu styles are separate cards |

Version-exclusive badges are shown for Sword & Shield, Scarlet & Violet, FireRed & LeafGreen, Brilliant Diamond & Shining Pearl and the Gigantamax list (the Sword- and Shield-specific entries). The badges are defined per game, so adding them for another game is only data.

## Using the app

- **Switch game:** the button in the header opens the quick-switch menu. "Manage games…" at the bottom controls which games appear there and whether each one tracks forms.
- **Catch a Pokémon:** tap its card, then tap "Mark as caught" in the sheet. Tap again to unmark it. If that was a mistake, tap Undo at the top of the screen, which keeps the original catch date.
- **Find one:** type in the search box. Names match anywhere in the name.
- **See what's left:** set the toggle to "Not caught".
- **See evolutions:** open a card. The sheet lists the whole evolution line, including alternate forms. Tap one to open it.
- **Find its box:** open a card. "Box position" shows the box, row and column it has when you store the whole dex in order, in boxes of 5 rows of 6. Each section starts a new box, and box numbers carry on from the section before. In Forms mode every form has its own slot; in Dex mode a species has one. A Pokémon listed in several sections shows a position for each.
- **Check your log:** History in the header.

## Forms

**Manage games** has a three-way setting for each game:

| Mode | What it does |
| --- | --- |
| **Dex** | Tracks dex entries only. Alternate forms are not shown or counted separately. The default for games without form data |
| **Forms** | Also shows and counts alternate forms as their own entries. Only available for games with form data |
| **Hidden** | Removes the game from the quick-switch menu and keeps its progress. Not available for the current game |

Two games have form data, and both start in Forms mode: **Scarlet & Violet** and **Legends: Z-A**. A form is included if the Pokémon keeps it by itself and can be in the game.

### Legends: Z-A forms

This game adds 81 forms:

| Forms | Count |
| --- | --- |
| Regional: Alolan (4), Galarian (8), Hisuian (4) | 16 |
| Vivillon: every pattern except Meadow, which is the regular card | 19 |
| Flabébé, Floette and Florges: Blue, Yellow, Orange and White flowers, plus Eternal Floette | 13 |
| Furfrou: nine trims | 9 |
| Pumpkaboo and Gourgeist: Small, Large and Jumbo | 6 |
| Rotom: Heat, Wash, Frost, Fan and Mow | 5 |
| Squawkabilly: Blue, Yellow and White plumages | 3 |
| Tatsugiri: Droopy and Stretchy | 2 |
| Female Meowstic and Indeedee, Low Key Toxtricity, Resolute Keldeo, Hoopa Unbound, 10% Zygarde, Roaming Gimmighoul, Original Color Magearna | 8 |

The regular card stands for the default form, such as Squawkabilly (Green) or Pumpkaboo (Medium).

**Some forms need Pokémon HOME.** Twenty can't be found in Z-A and have to be transferred in: every Vivillon pattern except Meadow and Garden, Roaming Gimmighoul and Original Color Magearna. Completing "Total forms" depends on them. "Dex entries" doesn't.

These are left out:

- **Temporary forms and forms that depend on a held item:** Mega Evolutions, Complete Forme Zygarde and Genesect's drives.
- **Ordinary gender differences**, such as Pyroar's mane.

Some forms belong to a Pokémon you can only catch once, such as Keldeo, Hoopa and Zygarde. Switch its form and mark each one as you go.

### Scarlet & Violet forms

This game adds 185 forms:

| Forms | Count |
| --- | --- |
| Alcremie: every cream and sweet combination except Vanilla Cream with Strawberry, which is the regular card | 62 |
| Regional: Hisuian (16), Alolan (15), Galarian (5), Blaze, Aqua and Kantonian Tauros, Johtonian Wooper | 40 |
| Vivillon: every pattern except Fancy, which is the regular card | 19 |
| Flabébé, Floette and Florges: Blue, Yellow, Orange and White flowers | 12 |
| Pikachu's caps | 8 |
| Minior: every core colour except Red | 6 |
| Deerling and Sawsbuck: Summer, Autumn and Winter | 6 |
| Rotom: Heat, Wash, Frost, Fan and Mow | 5 |
| Antique Sinistea and Polteageist, Artisan Poltchageist, Masterpiece Sinistcha | 4 |
| Female Meowstic, Indeedee, Basculegion and Oinkologne | 4 |
| Oricorio: Pom-Pom, Pa'u and Sensu | 3 |
| Squawkabilly: Blue, Yellow and White plumages | 3 |
| Basculin (Blue- and White-Striped), Lycanroc (Midnight and Dusk), Tatsugiri (Droopy and Stretchy), East Sea Shellos and Gastrodon | 8 |
| Low Key Toxtricity, Family of Three Maushold, Three-Segment Dudunsparce, Bloodmoon Ursaluna, Roaming Gimmighoul | 5 |

The regular Wooper and Tauros cards are the Paldean ones (Combat Breed for Tauros), as in the Paldea Dex. The Blueberry Dex shows Kantonian Tauros in the game, but the two dexes share one card here.

**Some entries need another game.** These 25 forms can only be transferred from Pokémon HOME: Pikachu's eight caps, Alolan Raichu, Galarian Weezing, Poké Ball Vivillon, Roaming Gimmighoul and the Hisuian forms other than Growlithe, Arcanine and Qwilfish. The regular Ursaluna also has to be transferred, but catching Bloodmoon Ursaluna in Kitakami completes its dex entry. The other Vivillon patterns need postcards from Pokémon GO.

These are left out:

- **Pokémon that aren't in any of the three dexes:** the Snacksworth legendaries, Meloetta, Perrserker and those that can only be transferred in, such as Mewtwo.
- **Temporary forms and forms that depend on a held item:** Ogerpon's masks, Terapagos's Terastal and Stellar Forms, Hero Form Palafin and similar battle changes.
- **Forms that look the same:** Own Tempo Rockruff, and the patterns that Scatterbug and Spewpa carry.
- **Ordinary gender differences**, such as Pyroar's mane.

### How the modes work

In Forms mode:

- A form sits next to its base Pokémon with the same dex number, a dashed border and the form in its name. It has its own check, so catching Raichu does not catch Alolan Raichu.
- The section counts include the forms.
- A second completion chart, **Total forms**, appears next to **Dex entries** and counts every card. Dex entries counts a Pokémon once if any of its forms is caught.

In Dex mode:

- Each species has one card, which is caught if any of its forms is. Catching only Alolan Raichu marks Raichu as caught.
- Only the Dex entries chart is shown.

In both modes, the detail sheet lists every evolution and form in the line, and highlights the ones you have caught. Tap one to switch to it, then mark it as caught. In Dex mode, a card opens on the form you have caught, if it isn't the regular one.

The charts are hidden while you search.

Switching modes never changes what you have logged, because every form keeps its own check. To clear a species in Dex mode, unmark each of its caught forms. History lists the exact forms you caught in both modes.

## Backups: export and import

The footer has **Export backup** and **Import backup**.

**Export.** On a phone or tablet it opens the system share sheet with the JSON file attached (on iOS choose "Save to Files"). On a desktop browser it downloads `pokedex-tracker-backup-YYYY-MM-DD.json`. If the share sheet is cancelled, nothing else happens.

**The file is plain, indented JSON you can edit by hand:**

```json
{
  "exportedFrom": "pokedex-tracker",
  "exportedAt": "2026-12-27T15:00:00.000Z",
  "schemaVersion": 2,
  "currentGame": "sword-shield",
  "games": {
    "sword-shield": {
      "caught": {
        "pikachu": 1790000000000,
        "eevee": true
      }
    }
  }
}
```

Each key under `caught` is a Pokémon's slug: its lowercase name with hyphens, such as `mr-mime`, `nidoran-f` or `type-null`. The value is the time you caught it in milliseconds since 1970, or `true` if the time is unknown. Entries with `true` have no date, so History lists them under "Date unknown". Delete a line to uncatch a Pokémon. To mark a whole section as caught, add every slug from that section.

**Import replaces everything.** The confirmation names the games in the file, but the import replaces all saved progress with the file's contents, including games that are not in the file. Always import a full export, never a file trimmed down to one game. See [Known limitations](#known-limitations).

**Game modes are not in the backup.** The Dex / Forms / Hidden settings stay on the device: an export leaves them out and an import doesn't change them. Caught forms are included, under slugs such as `raichu-alolan`.

## Where your data lives

Everything is stored in the browser's `localStorage` under the key `pokemon-tracker-v2`:

```json
{
  "schemaVersion": 2,
  "currentGame": "sword-shield",
  "games": { "<gameId>": { "caught": { "<slug>": 1790000000000 } } },
  "gameModes": { "legends-za": "formdex", "fire-leaf": "hidden" }
}
```

- `gameModes` holds the settings from Manage games: `dex`, `formdex` (shown as "Forms") or `hidden`. A game that isn't listed uses its own `defaultMode`, or `dex` if it has none. The current game is always in the quick-switch menu.
- The older `enabledGames` list is converted the first time the new version loads: every game missing from it becomes `hidden`, and the list is then removed.
- Forms were first tried in a separate game, `legends-za-forms`. Its progress is merged into `legends-za` when the app loads, or when you import a backup that still has it. If it had been filled in from the regular game, its choice of form wins for each species.
- An older single-game key, `pokedex-sword-shield-v1`, is migrated automatically the first time the new version loads.
- Nothing is ever sent anywhere. There are no analytics and no accounts.

**What this means in practice**

- Progress is per browser and per device. To move it, export on one and import on the other.
- The Home Screen app and the same site in Safari do not share storage on iOS. They are separate copies.
- **On iOS, deleting the Home Screen icon deletes its saved progress.** Export a backup first.
- Clearing site data, private browsing and some browser cleanup tools erase it too. Back up now and then.

## Running and publishing

**Run it locally.** Open `index.html` in a browser (it needs the rest of the folder next to it), or serve the folder:

```sh
python3 -m http.server 8000
# then visit http://localhost:8000
```

A file opened directly and the same page served over HTTP have separate saved data, because browsers key storage by origin. A fresh local copy starts empty, so you can try changes without touching your real progress. Sprites need an internet connection.

**Publish.** The repo is served by GitHub Pages from the `main` branch, so pushing to `main` updates the site. Pages usually redeploys within a minute or two.

**Offline support.** `sw.js` is a service worker, a script the browser runs between the app and the network. It needs HTTPS or `localhost`, so it does nothing when you open the file directly.

- **The page** always comes from the network when there is one. The saved copy is used when you are offline, when the server has an error, or when there is no answer within 4 seconds.
- **Sprites** are saved as you see them and then loaded from the saved copy. Some browsers count each one as several MB of storage. If the page itself no longer fits, the saved sprites are cleared to make room and build up again as you browse.
- **Files the page links to** (scripts, styles and icons on the same site) are found in `index.html` and saved together with it as one set, so there is no list to maintain. A new version is only used once all of its files have arrived, so versions never mix.
- If you change what is cached or how, raise the version number in the cache name in `sw.js` so old copies are cleared. The sprite cache name is also used in `js/main.js`.

**Updating an installed copy.** The app gets the latest version each time it opens with a working connection. If an old version shows once GitHub Pages has redeployed, tap **Refresh app** at the bottom of the page. It downloads the latest version, removes the service worker and reloads, which sets offline support up again. Without a connection it changes nothing. Your progress and saved sprites are kept either way. The first update to a version with offline support may take a second try. Do not delete and re-add the icon as a shortcut, because that erases saved progress.

## How the code is organised

| Path | What it holds |
| --- | --- |
| `index.html` | The markup, and the list of files to load |
| `css/app.css` | All CSS. Colours are CSS variables, with a dark theme through `prefers-color-scheme` |
| `data/games.js` | Creates the empty `GAMES` object |
| `data/<game-id>.js` | One game each, with one species per line |
| `js/forms.js` | Forms, game modes, and what counts as caught |
| `js/storage.js` | Loading, migrating and saving progress |
| `js/progress.js` | Section counts and completion charts |
| `js/sections.js` | The legend, sections and cards |
| `js/detail.js` | The detail sheet and box positions |
| `js/undo.js` | The Undo button |
| `js/filters.js` | Search and the All / Not caught toggle |
| `js/game-menu.js` | The game switcher and the manage-games sheet |
| `js/history.js` | The catch history sheet |
| `js/backup.js` | Reset, export and import |
| `js/main.js` | Offline support and Refresh app, then draws the page for the first time |
| `sw.js` | The service worker |
| `manifest.webmanifest`, `icons/` | Home Screen name, colours and icons. Keep the manifest in the main folder, because its start address is relative to it |

The scripts are ordinary ones that share their functions and variables, not JavaScript modules, because browsers don't load modules when a page is opened directly from disk. `index.html` loads them in order: the data in menu order, then the app code. `forms.js` comes before `storage.js`, which loads saved progress straight away, and `main.js` comes last. To add a file, add its `<script>` or `<link>` tag to `index.html`; offline support picks it up from there.

**Running the tests.** They need Node.js and Python 3, and are only for development:

```sh
npm install
npx playwright install chromium   # first time only
npm test
```

They cover the game data (sizes, missing or misplaced entries), catching, undo, search, forms, older saved data, backups and offline use. GitHub also runs them on every pull request and on `main`. When you add or change a dex list, update the expected sizes in `tests/data.spec.js`.

**Checking an edit quickly.** From the repo folder, run a syntax check on the scripts:

```sh
for f in sw.js js/*.js data/*.js; do node --check "$f"; done
```

## Data model

Each game is an object in `GAMES`, set by its own file in `data/` and keyed by its game id (`sword-shield`, `scarlet-violet`, `pokemon-go`, `fire-leaf`, `brilliant-shining`, `legends-za`, `sword-shield-gmax`):

```js
{
  label: "Pokémon Sword & Shield",       // title shown in the header
  shortLabel: "Sword & Shield",           // used in menus
  defaultMode: "dex",                     // "dex" or "formdex" (optional, "dex" if missing)
  species: {                              // every Pokémon in the game, by slug
    "grookey": {
      n: "Grookey",                       // display name
      i: "https://img.pokemondb.net/sprites/.../grookey.jpg",   // sprite URL
      t: ["Grass"],                       // types
      c: "430",                           // evolution chain id (optional)
      v: "sword",                         // key into versionBadges (optional)
      num: 810                            // fixed display number (optional)
    }
  },
  sections: [                             // how the game is grouped on screen
    { id: "base", label: "Galar Dex (Base Game)", slugs: ["grookey", "thwackey"] }
  ],
  chains: { "430": ["grookey", "thwackey", "rillaboom"] },   // evolution lines
  versionBadges: {                        // optional
    sword: { label: "Sword exclusive", short: "SW", color: "#42bae8" }
  }
}
```

A form is a species entry with two extra fields:

```js
"raichu-alolan": {
  n: "Alolan Raichu",
  i: "https://img.pokemondb.net/sprites/.../raichu-alolan.jpg",
  t: ["Electric", "Psychic"],
  c: "10",
  b: "raichu",                            // slug of the base Pokémon
  fl: "Alolan"                            // form label
}
```

The base species can have `fl` as well, to name its own form. `squawkabilly` has `fl: "Green"`, so in Forms mode and on the detail sheet it reads "Squawkabilly (Green)". Other forms put the full name in `n`.

How the pieces behave:

- **The slug is the identity.** It is the key in `species`, the value in `sections[].slugs`, and the key in the caught map. A Pokémon listed in several sections is a single shared check.
- **Dex number on a card** is `num` if set, otherwise its position (starting at 1) within its section. Forms are skipped when counting positions and reuse the number of the entry before them. So a regional dex section is numbered by its own order. The GO sections set `num` to the national number, and the Brilliant Diamond / Shining Pearl National section lists every entry in national order starting at 1, so both show national numbers.
- **Progress** counts unique slugs across all sections, so overlapping dexes aren't double counted. In Forms mode each form counts separately. In Dex mode a species counts once if any of its forms is caught.
- **Forms** are any species with `b`. A game with at least one can use Forms mode. The Serebii link on a form's detail sheet goes to the base Pokémon's page.
- **Evolution lines** come from `chains`. A species points at its chain with `c`. The detail sheet lists the members that exist in that game, each followed by its forms, so chains only need base slugs.
- **Badges** show when a species has `v` and the game defines that key in `versionBadges`. The legend under the header is built from the same list.
- **Sprites** are image URLs loaded at runtime. A failed image is simply hidden, never an error.

## Adding a game

1. Get the dex list for the game, in order, with each Pokémon's name. Pokémon DB has per-game dex pages (`pokemondb.net/pokedex/game/<game>`).
2. Turn each name into a slug (lowercase, hyphens, no accents or punctuation: `Farfetch'd` → `farfetchd`, `Mr. Mime` → `mr-mime`, `Flabébé` → `flabebe`). The GO game already has an entry for all 1025 species, so an easy approach is to copy species objects from there by slug.
3. Fill in `species`, `sections`, `chains` and, if wanted, `versionBadges`. Reuse the GO species for names, types and chain ids. Chains are best built once from PokeAPI and filtered to the species in the new game.
4. Save it as `data/<game-id>.js`, in the form `GAMES["<game-id>"] = { ... };`, and add its `<script>` tag to `index.html` with the other games. The order of the tags is the order in the menu. The game appears in the game menu automatically, in Dex mode unless you set `defaultMode`. The exception is a device still holding an old `enabledGames` list, where it starts hidden.
5. Add the game's sizes to `EXPECTED` in `tests/data.spec.js`.
6. To support forms, add each one to `species` with `b` and `fl`, and put its slug directly after its base in `sections[].slugs`, so it gets the right dex number.
7. Run the tests (see above), open the game, and confirm the section counts and a couple of linked entries.

Use a different sprite folder when a game has its own art. Brilliant Diamond / Shining Pearl, for example, uses its own sprites for the Sinnoh Dex, and the rest use Pokémon HOME sprites (`img.pokemondb.net/sprites/home/normal/2x/<slug>.jpg`), which exist for every species.

## Where the data comes from

- **Dex lists and sprites:** [Pokémon DB](https://pokemondb.net/). Per-game dex pages give the entries and their order; its image server hosts the sprites.
- **Names, types and evolution chains:** the [PokeAPI](https://github.com/PokeAPI/pokeapi) CSV data (species, types and `evolves_from_species_id` / `evolution_chain_id`), precomputed into the `chains` objects.
- **Generation boundaries for GO:** National Dex ranges (1–151, 152–251, 252–386, 387–493, 494–649, 650–721, 722–809, 810–905, 906–1025).
- **Legends: Z-A and Gigantamax checks:** Nintendo Life and Bulbapedia, cross-checked against Pokémon DB.
- **Z-A alternate forms:** Serebii's form change and transfer-only lists, and each Pokémon's Bulbapedia page.
- **Scarlet & Violet:** the dex order was checked against both Pokémon DB and Serebii. Version exclusives, transfer-only forms and form changes come from Serebii's Scarlet & Violet pages, and form types from PokeAPI.
- **Links on the detail sheet:** [Serebii](https://www.serebii.net/).

The data was assembled with one-off scripts that are not kept in this repo. If you regenerate or extend it, verify the lists against the sources above before shipping, since dex membership and version exclusives are easy to get subtly wrong.

Pokémon and its characters are trademarks of Nintendo, Game Freak and The Pokémon Company. This is a personal, non-commercial tool and is not affiliated with or endorsed by them.

## Known limitations

- **Import replaces all progress**, not only the games named in the file. A file containing one game wipes the others. Import a full export. (Fixing this to merge per game is a small change.)
- **Local storage only.** No sync between devices. Use export and import to move progress.
- **Offline, only sprites you have seen are available.** Other cards show without an image. The app has to be opened online once first.
- **Some catches have no date.** Entries set to `true` by hand, or imported that way, appear in History under "Date unknown" instead of a day.
- **Mixed sprite styles** where a game has its own art for some entries and Pokémon HOME art for the rest.
- **Forms cover two games**, Scarlet & Violet and Legends: Z-A. Every other game is Dex only.
- **The detail sheet doesn't show what evolves into what.** It lists the whole line, but not, for example, that only Galarian Meowth evolves into Perrserker.
- **Game modes are not backed up.** Set them again after moving to another device.
- **Version-exclusive badges** are only present for the games listed above. Brilliant Diamond / Shining Pearl badges cover the Sinnoh entries but not the added National Dex entries.
- **Sprite URLs** point at a third-party server. If it moves or blocks hotlinking, images disappear (the app still works).

## Status and roadmap

- **Ideas:** a per-game import that merges instead of replaces, version-exclusive badges for the Brilliant Diamond / Shining Pearl National Dex, and forms for other games.

## Working on this repo

- Keep changes small and scoped, and commit in natural steps so any one step can be rolled back with a revert.
- Work on a branch before a risky change.
- Don't commit your personal backup files.
