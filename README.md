# Pokémon Game Tracker

A one-file, installable web app for checking off the Pokémon you've caught in each game you play. It is plain HTML, CSS and JavaScript with the data embedded in the page. There is no build step, no backend, no account and no dependencies. Your progress is saved on your own device.

The whole app is `index.html`. Host it anywhere that serves static files (this repo uses GitHub Pages from `main`) and add it to your Home Screen to use it like an app.

## Contents

- [Features](#features)
- [Games included](#games-included)
- [Using the app](#using-the-app)
- [Backups: export and import](#backups-export-and-import)
- [Where your data lives](#where-your-data-lives)
- [Running and publishing](#running-and-publishing)
- [How the file is organised](#how-the-file-is-organised)
- [Data model](#data-model)
- [Adding a game](#adding-a-game)
- [Where the data comes from](#where-the-data-comes-from)
- [Known limitations](#known-limitations)
- [Status and roadmap](#status-and-roadmap)

## Features

- **One check per Pokémon, per game.** Every game keeps its own progress. Catching Pikachu in one game never touches another game, because the games have separate Pokédexes.
- **Linked entries inside a game.** A Pokémon that appears in several dexes of the same game is one shared check. Tick it in the Galar dex and it is ticked in the Isle of Armor and Crown Tundra dexes too. Progress counts each Pokémon once.
- **Sprites on every card**, loaded from Pokémon DB. Dex numbers, version-exclusive badges and a green check on caught cards.
- **Detail sheet.** Tapping a card opens a bottom sheet with the sprite, a caught toggle, the full evolution line (each member is tappable) and a link to the Pokémon's Serebii page. Marking something caught takes a deliberate tap in the sheet, so a stray tap on the grid can't change your progress.
- **Search** with a clear button. Search ignores the "Not caught" filter, so a search always shows every match. The floating button in the lower right clears the search, focuses it and jumps back to the top.
- **All / Not caught** toggle in one tap.
- **Collapsible sections** with their own counts, and a progress bar for the whole game. A section you have finished shows "Complete" while "Not caught" is on, and a search with no matches says so.
- **Catch history.** The History button lists what you caught, grouped by day.
- **Manage games.** Choose which games appear in the quick-switch menu. Hidden games keep their progress.
- **Backup and restore** as a plain JSON file.
- **Installable.** Home Screen icon, standalone window and dark theme.

## Games included

| Game | Entries | Sections |
| --- | --- | --- |
| Pokémon Sword & Shield | 584 | Galar Dex (400), Isle of Armor (211), Crown Tundra (210). Entries appear in more than one section, so the game total is 584 unique Pokémon |
| Pokémon GO | 1025 | The National Dex split into nine generations, Kanto to Paldea |
| Pokémon FireRed & LeafGreen | 151 | Kanto |
| Pokémon Brilliant Diamond & Shining Pearl | 493 | Sinnoh Dex (151) and National Dex (493, includes the Sinnoh entries) |
| Pokémon Legends: Z-A | 364 | Lumiose Dex (232) and the Mega Dimension Hyperspace Dex (132) |
| Sword & Shield: Gigantamax | 33 | One section with every Gigantamax-capable form. Both Urshifu styles are separate cards |

Version-exclusive badges are shown for Sword & Shield, FireRed & LeafGreen, Brilliant Diamond & Shining Pearl and the Gigantamax list (the Sword- and Shield-specific entries). The badges are defined per game, so adding them for another game is only data.

## Using the app

- **Switch game:** the button in the header opens the quick-switch menu. "Manage games…" at the bottom controls which games appear there.
- **Catch a Pokémon:** tap its card, then tap "Mark as caught" in the sheet. Tap again to undo.
- **Find one:** type in the search box. Names match anywhere in the name.
- **See what's left:** set the toggle to "Not caught".
- **See evolutions:** open a card. Tapping an evolution in the sheet opens that Pokémon's sheet.
- **Check your log:** History in the header.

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

Each key under `caught` is a Pokémon's slug: its lowercase name with hyphens, such as `mr-mime`, `nidoran-f` or `type-null`. The value is the time you caught it in milliseconds since 1970, or `true` if the time is unknown. Entries with `true` have no date, so they don't appear in History. Delete a line to uncatch a Pokémon. To mark a whole section as caught, add every slug from that section.

**Import replaces everything.** The confirmation names the games in the file, but the import replaces all saved progress with the file's contents, including games that are not in the file. Always import a full export, never a file trimmed down to one game. See [Known limitations](#known-limitations).

## Where your data lives

Everything is stored in the browser's `localStorage` under the key `pokemon-tracker-v2`:

```json
{
  "schemaVersion": 2,
  "currentGame": "sword-shield",
  "games": { "<gameId>": { "caught": { "<slug>": 1790000000000 } } },
  "enabledGames": ["sword-shield", "pokemon-go"]
}
```

- `enabledGames` is the quick-switch list from Manage games. If it is missing, every game is shown. The current game is always shown.
- An older single-game key, `pokedex-sword-shield-v1`, is migrated automatically the first time the new version loads.
- Nothing is ever sent anywhere. There are no analytics and no accounts.

**What this means in practice**

- Progress is per browser and per device. To move it, export on one and import on the other.
- The Home Screen app and the same site in Safari do not share storage on iOS. They are separate copies.
- **On iOS, deleting the Home Screen icon deletes its saved progress.** Export a backup first.
- Clearing site data, private browsing and some browser cleanup tools erase it too. Back up now and then.

## Running and publishing

**Run it locally.** Open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server 8000
# then visit http://localhost:8000
```

A file opened directly and the same page served over HTTP have separate saved data, because browsers key storage by origin. A fresh local copy starts empty, so you can try changes without touching your real progress. Sprites need an internet connection.

**Publish.** The repo is served by GitHub Pages from the `main` branch, so pushing to `main` updates the site. Pages usually redeploys within a minute or two.

**Updating an installed copy.** There is no service worker, so the page is not cached by the app itself. Browsers and GitHub Pages cache it for a few minutes. On iOS, force-quit the Home Screen app from the app switcher and reopen it, and repeat once if the old version still shows. Do not delete and re-add the icon as a shortcut, because that erases saved progress.

## How the file is organised

`index.html` contains, in order:

1. `<head>`: viewport, iOS web-app tags, the theme colour (`#1a1d24`), the favicon and apple-touch-icon as embedded images, and the web app manifest as an embedded data link.
2. `<style>`: all CSS. Colours are CSS variables, with a dark theme through `prefers-color-scheme`.
3. The markup: header and game menu, legend, search and filter controls, `<main>`, the floating search button, and the detail, history and manage-games sheets. The footer holds the reset, export and import buttons.
4. `<script>`: one line, `const GAMES = {...};`, holding all the data, immediately followed by `const STORAGE_KEY = ...;` and then the application code.

The big `GAMES` line is machine-generated. When editing by hand, leave it alone and change the code below it. The application code is organised into storage and migration, progress and section rendering, the detail sheet, filters and search, the game switcher and manage-games sheet, history, and export/import.

**Checking an edit.** From the repo folder, run a syntax check on the script:

```sh
node -e "const s=require('fs').readFileSync('index.html','utf8');const m=[...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].pop()[1];new Function(m);console.log('syntax ok')"
```

## Data model

Each game is an object in `GAMES`, keyed by its game id (`sword-shield`, `pokemon-go`, `fire-leaf`, `brilliant-shining`, `legends-za`, `sword-shield-gmax`):

```js
{
  label: "Pokémon Sword & Shield",       // title shown in the header
  shortLabel: "Sword & Shield",           // used in menus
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

How the pieces behave:

- **The slug is the identity.** It is the key in `species`, the value in `sections[].slugs`, and the key in the caught map. A Pokémon listed in several sections is a single shared check.
- **Dex number on a card** is `num` if set, otherwise its position (starting at 1) within its section. So a regional dex section is numbered by its own order. The GO sections set `num` to the national number, and the Brilliant Diamond / Shining Pearl National section lists every entry in national order starting at 1, so both show national numbers.
- **Progress** counts unique slugs across all sections, so overlapping dexes aren't double counted.
- **Evolution lines** come from `chains`. A species points at its chain with `c`. The detail sheet shows only members that exist in that game.
- **Badges** show when a species has `v` and the game defines that key in `versionBadges`. The legend under the header is built from the same list.
- **Sprites** are image URLs loaded at runtime. A failed image is simply hidden, never an error.

## Adding a game

1. Get the dex list for the game, in order, with each Pokémon's name. Pokémon DB has per-game dex pages (`pokemondb.net/pokedex/game/<game>`).
2. Turn each name into a slug (lowercase, hyphens, no accents or punctuation: `Farfetch'd` → `farfetchd`, `Mr. Mime` → `mr-mime`, `Flabébé` → `flabebe`). The GO game already has an entry for all 1025 species, so an easy approach is to copy species objects from there by slug.
3. Fill in `species`, `sections`, `chains` and, if wanted, `versionBadges`. Reuse the GO species for names, types and chain ids. Chains are best built once from PokeAPI and filtered to the species in the new game.
4. Add the game object to `GAMES` under a new id. It appears in the game menu automatically. If a user has a saved quick-switch list, the new game stays hidden until they turn it on in Manage games.
5. Check the script parses (see above), open the game, and confirm the section counts and a couple of linked entries.

Use a different sprite folder when a game has its own art. Brilliant Diamond / Shining Pearl, for example, uses its own sprites for the Sinnoh Dex, and the rest use Pokémon HOME sprites (`img.pokemondb.net/sprites/home/normal/2x/<slug>.jpg`), which exist for every species.

## Where the data comes from

- **Dex lists and sprites:** [Pokémon DB](https://pokemondb.net/). Per-game dex pages give the entries and their order; its image server hosts the sprites.
- **Names, types and evolution chains:** the [PokeAPI](https://github.com/PokeAPI/pokeapi) CSV data (species, types and `evolves_from_species_id` / `evolution_chain_id`), precomputed into the `chains` objects.
- **Generation boundaries for GO:** National Dex ranges (1–151, 152–251, 252–386, 387–493, 494–649, 650–721, 722–809, 810–905, 906–1025).
- **Legends: Z-A and Gigantamax checks:** Nintendo Life and Bulbapedia, cross-checked against Pokémon DB.
- **Links on the detail sheet:** [Serebii](https://www.serebii.net/).

The data was assembled with one-off scripts that are not kept in this repo. If you regenerate or extend it, verify the lists against the sources above before shipping, since dex membership and version exclusives are easy to get subtly wrong.

Pokémon and its characters are trademarks of Nintendo, Game Freak and The Pokémon Company. This is a personal, non-commercial tool and is not affiliated with or endorsed by them.

## Known limitations

- **Import replaces all progress**, not only the games named in the file. A file containing one game wipes the others. Import a full export. (Fixing this to merge per game is a small change.)
- **Local storage only.** No sync between devices. Use export and import to move progress.
- **No offline mode.** There is no service worker, and the sprites load from the web, so cards show without images offline.
- **History only knows catches that have a date.** Entries set to `true` by hand, or imported that way, are caught but undated.
- **Mixed sprite styles** where a game has its own art for some entries and Pokémon HOME art for the rest.
- **Version-exclusive badges** are only present for the games listed above. Brilliant Diamond / Shining Pearl badges cover the Sinnoh entries but not the added National Dex entries.
- **Sprite URLs** point at a third-party server. If it moves or blocks hotlinking, images disappear (the app still works).

## Status and roadmap

- **In progress: regional forms.** The `regional-forms-test` branch adds regional forms (Alolan, Galarian, Hisuian) as their own entries, with the same dex number as the base form but their own sprite and check. It also adds a three-way Dex / Forms / Hidden setting per game in Manage games, and two completion charts, "Dex entries" and "Total forms". The branch uses a copy of the Z-A dex as a test game, so the real Z-A list is unchanged. It has not been merged.
- **Ideas:** a per-game import that merges instead of replaces, version-exclusive badges for the Brilliant Diamond / Shining Pearl National Dex, and rolling forms out to other games once the trial is settled.

## Working on this repo

- Keep changes small and scoped, and commit in natural steps so any one step can be rolled back with a revert.
- Take a copy of `index.html` or work on a branch before a risky change.
- Don't commit your personal backup files.
