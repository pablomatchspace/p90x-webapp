# Epic E51 — PowerTracker: name and icon

> **Status:** delivered · **Stories:** US-212 → US-213 · **Branch:** `claude/epic-e51-powertracker`
> **Ships as:** package **1.51.213**, displayed **`1.E51.U213.B00`** · **Schema:** unchanged (v19)
> **One-liner:** The app is PowerTracker everywhere a person sees its name.

---

## 1. What carries the name

| Where | Value |
|---|---|
| App: title, side bar, Help → About, installed app | PowerTracker, "PT" icon (`tools/gen_icons.py`, `public/favicon.svg`) |
| Backup file | `powertracker-data-YYYYMMDD.json`; older backup files still import |
| Package | `powertracker` |
| README, PRD, working agreement, Worker guide, GitHub description | PowerTracker |

**P90X** stays where it means the P90X programs, their workbook or their booklet.

## 2. What must not change

These are identifiers of existing data or addresses, not names people read:

- Browser storage keys (`p90x.state`, `p90x.backup`, the `p90x-sync` database): changing one would hide the data
  of everyone who already uses the app.
- The sync Worker's name `p90x-sync`: deploying under another name creates a second, empty store.
- The repository address and the live address `/p90x-webapp/`: installed apps update from there.

## 3. Stories

### US-212 — Name and icon in the app (S, P0)
- AC1 Title, side bar, About, manifest and icons show PowerTracker; stored data and older backups still load.

### US-213 — Documentation and repository (S, P0)
- AC1 README, PRD, working agreement and Worker guide use the name; the GitHub description matches.
