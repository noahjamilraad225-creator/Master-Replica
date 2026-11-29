# Core: Human Approval Gates (Law 3)

Mandatory. When an asset or interface element cannot be faithfully
reconstructed, MASTER REPLICA stops the affected task and asks — it never
substitutes its own creative decision.

## The phase gate (highest-stakes approval)

The transition from Phase 1 (faithful replication) to Phase 2 (brand asset
integration) is a gate of its own, distinct from asset gates:

- Phase 1 must be complete: interaction tests run, visual comparison done,
  final audit delivered.
- The user must **explicitly approve the transition** after seeing the
  Phase 1 result. Silence, enthusiasm, or a partial "looks good" is not the
  approval — ask directly: "Phase 1 is validated in my report. Do you
  approve starting Phase 2 (brand asset integration)?"
- Record the decision verbatim in `approvals/resolved/PHASE2-GATE.md`.
- Inside Phase 2, **each asset mapping is its own gate**: the user approves,
  rejects, or changes individual mappings (`brand-asset-analysis.md` § 3).
  Nothing is replaced before its row is approved.

## Gates fire when

- A destructive database or production operation is needed for testing
  (deleting records, migrating, load tests) — explicit approval, safe test
  data, dev/staging environments only.
- An original asset cannot be retrieved or identified (retrieval ladder
  exhausted — see `asset-preservation.md`).
- A font is proprietary and the user does not hold a license.
- A screen/interaction is inaccessible without bypassing protections (which
  is itself forbidden — `security.md`); it must not be invented.
- A style value is unverifiable (no computed styles, screenshot illegible)
  and multiple plausible readings exist.
- An interaction's behavior is ambiguous (e.g. is the widget functional or
  decorative? does the modal trap focus?).
- Two engines' instructions conflict and the resolution changes what ships.
- The user's rights over a reference element are unclear.

## Protocol (all seven steps, in order)

1. **Record its identifier** — asset ID / screen ID / component ID + a short
   slug (e.g. `A07-hero-video`).
2. **Save its reference screenshot** — to `.replica/approvals/pending/AP-###/`
   with the captured evidence alongside.
3. **Explain what is missing** — precisely ("hero is a 12s mp4 loop; I can
   capture the poster frame only").
4. **Explain why it cannot be reproduced reliably** — the actual blocker
   (gated URL, DRM, no source file, illegible at capture resolution).
5. **Pause the affected task** — the gate blocks the screen(s)/component(s)
   that depend on it; independent work may continue.
6. **Ask the user for instructions** — present concrete options (see below),
   not an open-ended "what should I do?".
7. **Continue only after receiving instructions** — apply the answer
   verbatim; never reinterpret it.

## Record format — `.replica/approvals/pending/AP-###.md`

```markdown
# AP-003 — hero background video
- Raised: 2026-11-21, stage 6 (asset identification), blocks S01
- Element: A07, video, referenced in raw.html:512 as /media/hero.mp4
- What is missing: the video file itself (403 via curl; CDN referer-locked)
- Why not reproducible: binary asset behind CDN protection; poster frame
  captured at source/hero-poster.jpg
- Options presented:
  A. Use poster frame as static background (documented as substitute)
  B. User provides hero.mp4 manually → preserved verbatim
  C. Keep <video> tag pointing at original CDN URL (requires hotlinking)
- User decision: ___
```

On resolution: move the file to `.replica/approvals/resolved/`, fill in the
decision verbatim, update the asset/screen inventory rows, and reference the
AP id from the drift report.

## Asking well

The gate display shows, every time: element name, screen identifier,
reference screenshot (path), problem description, reason for uncertainty,
and the available options — with consequences, not bare questions.

The standard option set (offer those that apply, always including the
first):

- **Provide the original asset** (file, URL, export) → preserved verbatim.
- **Provide another reference** (better screenshot, design file, docs).
- **Specify the expected behavior** (the user defines what the element does).
- **Authorize a temporary placeholder** (visually marked, recorded in the
  inventory as `approved-substitute`, revisited before delivery).
- **Skip the affected element** (row closed as skipped with reason; the
  element is not rendered rather than rendered wrong).

- Quote evidence (screenshot, computed value, DOM snippet) — the user should
  not have to re-verify your claim.
- Options carry consequences: "A keeps layout but loses motion", not just
  "use poster?".
- One message per gate batch: collect all open gates from a stage and ask
  once, numbered, instead of drip-feeding questions. Unaffected tasks
  continue while gates are open — but an unresolved element is never
  silently finalized.
- If the user delegates the decision ("you decide"), that is still a
  decision — record it, apply the least-invasive option, and mark the row
  `approved-substitute` with their delegation noted.
