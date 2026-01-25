# Marketing Plan — Notenschluss

Kurzüberblick
- Ziel: Mehr Nutzer (Lehrkräfte) auf die Demo/Downloadseite leiten, GitHub‑Stars und Contributor gewinnen.
- Kernbotschaften: 100% lokal, DSGVO‑freundlich, kein Login, sofort nutzbar, ideal für Lehrer.

Ziele & KPIs
- Traffic auf https://notenschluss.de (Unique visits)
- GitHub Stars & Forks
- Issues/PRs (Community‑Engagement)
- Demo‑Conversion (Klick auf Demo → Nutzung/Export)

Strategie (Toolkit aus `marketingskills`)
- ORB‑Framework: Owned (Website + GitHub README), Rented (Reddit, Facebook‑Gruppen), Borrowed (Indie Hackers, HN, Lehrer‑Foren).
- Quick wins: SEO‑optimierung der `index.html` (meta description, OG), bilingual README (EN + DE), fertige Social‑Posts für Reddit & Facebook.

SEO & On‑page
- Verbesserte Meta‑Description (DE + EN keywords), `og:image` korrigiert, `link rel="alternate" hreflang="de"` und Hinweis für EN Version.
- JSON‑LD ist vorhanden; stelle sicher, dass `og:image` erreichbar ist (add `/preview.png`).

Social Posts (Deutsch) — Ready to post

Reddit (z. B. r/Lehrer, r/de, r/Germany)
Title: "Open‑Source Notenmanager — 100% lokal & DSGVO‑freundlich — Feedback erwünscht"
Body:
"Hallo zusammen — ich habe `Notenschluss` veröffentlicht: ein kostenloser Notenmanager, der vollständig lokal im Browser läuft (kein Login, keine Cloud). Perfekt für Lehrer, die Datenschutz wollen und schnell Noten verwalten müssen. Demo: https://notenschluss.de
Repo & Quellcode: https://github.com/phismith91/notenschluss?utm_source=reddit&utm_medium=social&utm_campaign=notenschluss_launch
Ich freue mich über Feedback, Wünsche oder Beispiele aus der Praxis!"

Facebook‑Gruppen (z. B. Lehrergruppen, Bildungstechnologie)
Post:
"Neu: Notenschluss — ein kostenloser, datenschutzfreundlicher Notenmanager für Lehrkräfte. Läuft komplett lokal im Browser (kein Login). Probier die Demo: https://notenschluss.de
Repo: https://github.com/phismith91/notenschluss?utm_source=facebook&utm_medium=social&utm_campaign=notenschluss_launch
Was fehlt euch in so einem Tool?"

Assets & Specs
- Hero image: 1200×630 px (Bild + kurze Value line: "Notenschluss — lokal, DSGVO‑freundlich, kostenlos")
- GIF: 5–8s quick demo (open class → enter grade → export)

Launch Checklist
1. Add English README (`README.md` → EN), keep German as `README.de.md` (done).
2. Update `index.html` SEO (meta description, og:image) (done).
3. Push marketing docs and social post templates to `docs/MARKETING.md` (this file).
4. Post in Reddit & Facebook groups in staggered schedule (Mon/Tue/Wed morning local time).
5. Monitor UTM traffic & revise copy.

PR Proposal
- PR title: `docs: add English README, README.de.md and marketing plan`
- PR body: short summary, list of files added/changed, ask for review and feedback.

Metriken & Reporting
- Weekly check: visits (by utm_source), GitHub stars, new issues/PRs.
- Adjust messaging based on feedback (e.g., emphasize privacy, export, or PWA roadmap).

Next steps
- Create OG preview image and optional demo GIF (I can prepare the assets if you want).
- Post drafts to the chosen subreddits/groups (I can prepare the final posts and schedule times).