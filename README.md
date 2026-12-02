# Recall Quiz
 
An [Obsidian](https://obsidian.md) plugin for active-recall practice. Write question cards as ordinary notes, quiz yourself, and keep everything as plain files in your vault.
 
> **Status:** early development. The card format and styling are the first milestone; the features below are the planned scope, not what works today.
 
## Goals
 
- **Cards are notes.** Each card is a markdown file with frontmatter, stored in a `questions/` folder.
- **Offline and free.** No account, no telemetry, no paid API. The only network use planned is a one-time, opt-in model download.
- **Plain files.** Uninstalling the plugin leaves readable notes. Answer history is kept separately as append-only JSONL, one file per card, so it is safe with Obsidian Sync, iCloud, Syncthing and git.
## Planned features
 
- Multiple-choice and open-ended cards
- Collections and quizzes, with shuffle
- Local scoring of open-ended answers (embedding similarity, no AI provider)
- Voice answers, transcribed locally (desktop)
- Struggle quiz for your weakest cards
- Answer history on each card
- Calendar view and flexible scheduling (off, fixed schedule, later Leitner and FSRS)
## Card format (draft)
 
```markdown
---
id: 3f9c2a1e
type: multiple-choice
created: 2026-12-02
creator: Eduard
topics: [complexity, binary-search]
question: What is the time complexity of binary search?
options:
  a: O(n)
  b: O(log n)
  c: O(n log n)
correct: b
explanation: Each comparison halves the remaining search range.
cssclasses: [recall-card]
---
```
 
The `cssclasses` entry lets the card style itself in reading view. All plugin CSS lives in `styles.css`, uses Obsidian's theme variables so it works in light and dark themes, and prefixes classes with `rq-`.
 
## Installation
 
Not yet in the community plugin list.
 
**Manual:** download `main.js`, `manifest.json` and `styles.css` from the latest [release](../../releases) and put them in `<your vault>/.obsidian/plugins/recall-quiz/`. Then enable the plugin under **Settings → Community plugins**.
 
**BRAT:** install the [BRAT](https://github.com/TfTHacker/obsidian42-brat) plugin and add this repository.
 
## Development
 
Requirements: Node.js 20 or newer.
 
```bash
# Clone into a TEST vault's plugin folder, not your real vault
cd <test vault>/.obsidian/plugins
git clone https://github.com/eduardalexandrut/obsidian-recall-quiz.git recall-quiz
cd recall-quiz
 
npm install
npm run dev      # watch mode, rebuilds main.js on change
npm run build    # type check and production build
```
 
Enable the plugin in the test vault. The [Hot Reload](https://github.com/pjeby/hot-reload) plugin reloads it after each rebuild.
 
### Project layout
 
```
src/
  core/    card types, frontmatter parse/serialize, validation (no Obsidian imports)
  vault/   reads and writes the questions/ folder
  ui/      card modal and card view
styles.css
tests/     unit tests that run without Obsidian
```
 
Keeping `core/` free of `obsidian` imports lets scoring, scheduling and history logic be tested on their own.
 
## CI and releases
 
| Workflow | Trigger | What it does |
| --- | --- | --- |
| `ci.yml` | push to `main`, any pull request | install, lint, test, type check, build |
| `release.yml` | push of a version tag like `0.1.0` | verifies the tag matches `manifest.json`, builds, publishes a GitHub release with `main.js`, `manifest.json`, `styles.css` |
 
To cut a release:
 
```bash
npm version patch        # or minor / major: bumps package.json, manifest.json, versions.json
git push --follow-tags
```
 
The tag must have no `v` prefix. The template's `.npmrc` sets `tag-version-prefix=""` for this; keep it.
 
## License
 
Choose a license before publishing (the template defaults to 0BSD).
 