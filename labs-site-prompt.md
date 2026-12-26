# Build prompt: "Mission Control", my private cybersecurity project tracker

## 1. Who I am and what this is

I'm Harshil Modi, a recent M.S. Cybersecurity Management grad targeting SOC, GRC and cybersecurity analyst roles. I'm working through a roadmap of hands-on security projects (home labs, cloud, AI security, GRC).

Build me a **private website just for me**. It tracks every project on my roadmap, holds all the details for each one, shows a diagram for each project, and has a separate section for projects I've finished and published on GitHub.

It's not a portfolio and nobody else will see it. Its real job is to **make me want to open it and build the next thing**. Every design decision should serve that.

- Domain: `labs.harshilmodi.com` (my DNS is on Cloudflare)
- My public portfolio is a separate site at `cyber.harshilmodi.com`. Don't touch it or link into its code.
- Hosting: Cloudflare Pages, deployed from a **private** GitHub repo
- Access: Cloudflare Access (Zero Trust) so only my email can open it

Work in phases (section 12). After each phase, stop, tell me what you built and how to run it, and wait for me before continuing.

---

## 2. Tech stack

- **Astro** (latest stable) with **TypeScript** in strict mode
- **Astro Content Collections** with a Zod schema. Every project is one Markdown/MDX file, so I add or edit a project without touching code.
- **Styling:** plain CSS with custom properties (design tokens), CSS modules or scoped Astro styles. No Tailwind, because I want the design to look custom.
- **Icons:** Lucide via `astro-icon` (or inline SVG), plus a custom SVG logo mark
- **Diagrams:** Mermaid, **rendered to SVG at build time** (for example `rehype-mermaid` with Playwright, or an equivalent). No Mermaid runtime in the browser. Themed to match the site (section 6).
- **Animation:** CSS first, then the Astro View Transitions API (`<ClientRouter />`) for page changes. Small vanilla TS for scroll reveals (IntersectionObserver). Only add a JS animation library if CSS really can't do the job, and tell me why.
- **Search and filters:** a small client-side island over a JSON index generated at build time. No external search service.
- **Zero tracking:** no analytics, no third-party fonts loaded at runtime (self-host fonts with `@fontsource`), no external CDNs.

Keep client JS small. Islands only where interaction needs them.

---

## 3. Design direction: "Mission Control"

The feel is a **calm, precise operations console**, like a mission control room at night. It shouldn't look like a generic neon hacker theme. It should be dark, quiet and well spaced, with a few bright signal colors marking progress. When I open it, it should feel like walking into my own SOC.

### Color tokens

```css
--bg:            #070A0F;  /* near-black, slightly blue */
--bg-grid:       #0D131B;  /* faint grid lines on background */
--surface-1:     #0E141C;  /* cards */
--surface-2:     #141C27;  /* raised / hover */
--border:        #1F2A38;
--text:          #E6EDF5;
--text-muted:    #8A98AB;
--signal:        #5EF2C2;  /* phosphor mint: done, primary accent */
--signal-dim:    #5EF2C233;
--amber:         #FFB547;  /* in progress */
--sky:           #6CB8FF;  /* planned */
--rose:          #FF6B8A;  /* blocked */
--violet:        #A78BFA;  /* AI security tag only */
```

- Use one accent at a time per component. Mint is reserved for "done" and the main call to action, so finishing something feels like earning that color.
- Background: very faint 32px grid plus a soft radial glow near the top of the page. Keep it subtle.
- Check contrast: body text must reach WCAG AA on every surface.

### Typography

- UI and headings: **Space Grotesk** (600 for headings, 400/500 for body)
- Data, IDs, tool names, commands, status codes: **JetBrains Mono**
- Scale: 14 / 16 / 20 / 28 / 40 / 56 px, with tight letter spacing on large headings
- Project IDs show in mono like `LAB-06` or `CAP-01`

### Shape and depth

- Radius 14px on cards, 10px on buttons, 999px on chips
- Borders over shadows. On hover, a card lifts 2px and its border picks up the card's status color.
- A thin top "status strip" on each card in its status color

### Logo and icon

- Make a custom SVG logo mark: a hexagon outline holding a small terminal caret `>_`, drawn as single strokes in `--signal`. Wordmark next to it: `HM // LABS` in JetBrains Mono.
- Generate a favicon set from the mark (SVG favicon, 32px PNG, 180px apple-touch icon) and a web manifest.
- Use one Lucide icon per tool or category so I can scan quickly, for example `shield`, `radar`, `network`, `cloud`, `bug`, `key-round`, `scan-search`, `file-check`, `brain-circuit`, `flame` for the honeypot. Keep the mapping in one file.

---

## 4. Motivation features (the most important part)

These turn the site from a list into something that pulls me back. Build all of them.

1. **Current mission card** (top of the home page): the one project I'm working on now, with its very next unchecked step in large type and a "Mark step done" interaction. If nothing is in progress, it suggests the next planned project in roadmap order.
2. **Overall progress ring:** an animated ring showing projects done out of total, with a counter that counts up when the page loads. Below it, small per-tier bars for Beginner, Intermediate, Advanced, AI and Capstones.
3. **Skill tree map:** an interactive SVG map of every project as a node, laid out by tier from left to right, with lines showing which project builds on which (use the `buildsOn` field). Done nodes glow mint, the in-progress node pulses softly in amber, and planned nodes are dim outlines. Clicking a node opens that project. On mobile it becomes a vertical tree.
4. **Activity log:** each project has dated log entries. The home page shows the most recent entries plus a small 12-week activity heatmap, built from those log dates.
5. **Shipped celebration:** when a project's status is `done` and it has a `githubUrl`, its card and page get a mint "SHIPPED" badge. The first time I visit after shipping, play a short, tasteful burst (CSS particles or an expanding mint ring, under one second). Track "already celebrated" in `localStorage`, wrapped in try/catch.
6. **"Why this matters" line** on every card: one sentence tying the project to the jobs I want, for example "SOC teams hire for this: SIEM tuning and detection rules."
7. **Effort and payoff:** each project shows estimated hours and a "job impact" level (1 to 3), so I can pick quick wins on low-energy days.

Step checkboxes and the "Mark step done" interaction store progress in `localStorage` as a convenience. The Markdown files stay the source of truth. Add an "Export progress" button that copies JSON I can paste back into the files.

---

## 5. Pages and navigation

### Header (sticky, blurred translucent background)

- Left: logo mark and wordmark, linking home
- Middle: Dashboard, Projects, Roadmap
- Right: **"Shipped" button**, a mint outlined button with a rocket icon and a live count badge (for example `Shipped · 2`), linking to `/shipped`
- Mobile: header shrinks to logo plus Shipped button. Main links move to a bottom tab bar with icons.

### `/` Dashboard

Current mission card, progress ring and tier bars, skill tree map, recently updated projects (3 cards), activity log and heatmap.

### `/projects` All projects

- A grid of project cards: ID, title, tier, status chip, tool icons, why-it-matters line, progress bar of steps done, hours estimate
- Filters: tier, status, tag (SOC, GRC, Cloud, AI, Offensive, Network). Plus a search box over title, tools and tags.
- Sorting: roadmap order (default), status, recently updated
- Filter and search state reflected in the URL query string

### `/projects/[slug]` Project detail (the core page)

Sections in this order, each with an icon and a sticky in-page table of contents on desktop:

1. **Hero:** ID, title, tier, status, hours, job impact, tags, and a large progress bar. If shipped, a "View on GitHub" button and the SHIPPED badge.
2. **Mission brief:** objective in 2 or 3 sentences, and why it matters for my target roles
3. **Architecture diagram:** the project's Mermaid diagram rendered to SVG and themed. Its lines draw themselves in when scrolled into view (stroke-dashoffset). Clicking enlarges it in a modal.
4. **Tools and stack:** tool chips with icons, linking to official docs
5. **Prerequisites and hardware:** RAM and disk needs, accounts needed, cost notes
6. **Build steps:** a numbered checklist with progress saved
7. **Deliverables (proof for GitHub):** what goes into the repo
8. **Keep out of the repo:** secrets and sensitive files for this project, shown in a rose-tinted box
9. **Framework mapping:** MITRE ATT&CK technique IDs, NIST CSF 2.0 functions, or NIST AI RMF functions, as chips
10. **Resources:** links
11. **Notes and log:** dated entries, newest first
12. **Prev and next project** in roadmap order

### `/shipped` Shipped projects

The page behind the header button. It lists only projects with `status: done` and a `githubUrl`. The layout is different from `/projects`, so it feels like a trophy wall: larger cards, a screenshot or diagram preview, the ship date, repo link, and a one-line "what I learned". If the list is empty, show an encouraging empty state that points to the current mission.

### `/shipped/[slug]` Shipped project page

A separate page for each shipped project:

- Big header with repo link, ship date, stack, and "time it took"
- Highlights: 3 to 5 bullets of what it does
- Screenshots gallery (from `/public/shipped/<slug>/`)
- The diagram
- What I learned, what I'd do differently, and what broke and how I fixed it (interview prep material)
- Link back to the full project page

### `/roadmap`

The recommended build order as a drawn vertical timeline. Each stop shows its status, and the current one is highlighted.

### `404`

On theme: "Signal lost", with a link home.

---

## 6. Diagrams

- Every project file includes a `diagram` field holding Mermaid source. Use `flowchart LR` for labs and architectures, and `flowchart TD` for process-style projects.
- Theme Mermaid with `themeVariables` matching the tokens: dark surfaces, `--border` lines, `--text` labels, and `--signal` for the key component in each diagram.
- Render at build time to inline SVG so it's crisp, searchable and works with no JS.
- Write a first diagram for every seeded project, based on the descriptions in section 9. Keep each one to 5 to 12 nodes.
- Animation: on scroll into view, edges draw in over about 900ms, then nodes fade in. Skip this when `prefers-reduced-motion` is set.

---

## 7. Animation rules

Animation should feel smooth and purposeful, never busy.

- Page changes: View Transitions with a short crossfade. Project cards morph into the detail page hero using a shared `transition:name`.
- Scroll reveals: content fades in and rises 12px, staggered 40ms per item, once only
- Hover: card lift and border color over 160ms. Buttons get a subtle mint glow.
- Progress ring and counters: animate on first view over about 1.2s with ease-out
- Skill tree: the in-progress node pulses on a 2.4s loop at low intensity
- Timing: 120 to 200ms for UI feedback, 400 to 900ms for reveals. Use one shared easing token: `cubic-bezier(0.2, 0.8, 0.2, 1)`.
- Animate only `transform` and `opacity` (plus SVG stroke for diagrams) to keep 60fps
- `prefers-reduced-motion: reduce` turns off all motion except instant state changes

---

## 8. Content model (Zod schema)

`src/content/projects/*.md`

```ts
{
  id: string,                 // "LAB-06", "CAP-01", "AI-01", "SHP-01"
  title: string,
  slug: string,
  tier: "beginner" | "intermediate" | "advanced" | "ai" | "capstone" | "shipped-earlier",
  order: number,              // roadmap order
  status: "planned" | "in-progress" | "blocked" | "done" | "postponed",
  tags: string[],             // SOC, GRC, Cloud, AI, Offensive, Network, Forensics
  tools: { name: string, icon: string, docs?: string }[],
  objective: string,
  whyItMatters: string,
  hoursEstimate: number,
  jobImpact: 1 | 2 | 3,
  hardware?: string,
  cost?: string,
  buildsOn?: string[],        // ids of earlier projects
  steps: { text: string, done: boolean }[],
  deliverables: string[],
  keepOut: string[],
  mappings?: { attack?: string[], nistCsf?: string[], aiRmf?: string[] },
  resources?: { label: string, url: string }[],
  diagram: string,            // Mermaid source
  githubUrl?: string,         // required when status is "done"
  shippedAt?: string,         // ISO date, required when status is "done"
  learned?: string[],
  differently?: string[],
  brokeAndFixed?: string[],
  log?: { date: string, note: string }[],
  updatedAt: string
}
```

The Zod schema must fail the build if a project is `done` without `githubUrl` and `shippedAt`.

---

## 9. Seed content

Create one file for each project below with real, specific content: objective, why it matters, 6 to 12 concrete steps, deliverables, keep-out list, mappings where relevant, resources (official docs only) and a diagram. All steps start unchecked unless noted. All attack work happens in an isolated host-only lab I own, so say that in each offensive project's brief.

### Beginner

- **LAB-01 Attacker lab:** Kali plus Metasploitable 2 and OWASP Juice Shop on a VirtualBox host-only network. Note that Metasploitable 3 can be added later for Windows targets. Diagram: host machine, then a host-only switch, then Kali, Metasploitable 2 and Juice Shop, with no route to the home LAN.
- **LAB-02 Nmap scan and remediation report:** scan the targets, rank services by risk, write fixes. Diagram: scan, results, risk ranking, remediation report.
- **LAB-03 Wireshark traffic analysis:** capture my own scans and attacks, flag suspicious flows, and record the display filters I used. Keep out: pcaps with home IPs.
- **LAB-04 Password cracking:** Hashcat or John against hashes I generate myself, comparing weak and strong policies, tied to NIST SP 800-63B guidance.
- **LAB-05 Cowrie honeypot:** SSH/Telnet honeypot on a cheap cloud VM, never my home network, with logs shipped to Wazuh. Diagram: internet, cloud VM running Cowrie, then log shipping to Wazuh.

### Intermediate

- **LAB-06 Wazuh SIEM:** status `in-progress`. Agents on the lab VMs, Sysmon on Windows, custom rules and Sigma versions.
- **LAB-07 Suricata IDS:** sensor between Kali and the targets, with EVE JSON sent to Wazuh. Record caught vs missed attacks.
- **LAB-08 Phishing simulation:** Gophish, internal lab inboxes only, test accounts I own. Note that Gophish development has largely stalled. Never target real people.
- **LAB-09 Vulnerability assessment:** Greenbone Community Edition (OpenVAS) via Docker, authenticated scans, an engineer report plus a one-page manager summary, and a rescan after fixes.
- **LAB-10 Firewall rules:** pfSense or OPNsense between lab segments, default deny, a reason for each rule.

### Advanced

- **LAB-11 Purple team lab:** Atomic Red Team on Windows with Sysmon, detected in Wazuh, plus an ATT&CK Navigator layer of caught, partial and missed techniques. Builds on LAB-06 and LAB-07.
- **LAB-12 Active Directory attacks:** GOAD (Light or Mini if RAM is short; full GOAD needs about 24 GB RAM and 115 GB disk), Kerberoasting and AS-REP roasting, each paired with the Windows event IDs that detect it.
- **LAB-13 Malware analysis sandbox:** status `postponed`. REMnux plus CAPEv2 (Cuckoo 2.x is unmaintained). Reports with hashes, behavior and IOCs only, and never upload samples.
- **LAB-14 AWS cloud audit:** new AWS account (credit-based Free plan with $100 to $200 in credits, lasting 6 months), deliberate misconfigurations, Prowler scan, fixes, rescan, Terraform plus Checkov before and after. A budget alert set up on day one is step 1.

### AI security

- **AI-01 LLM red-teaming with garak:** scan a local model running in Ollama and report results by OWASP LLM Top 10 category.
- **AI-02 AI governance package:** NIST AI RMF assessment plus a MITRE ATLAS threat model for my AI triage agent. Builds on AI-01.
- **AI-03 RAG prompt-injection testing:** status `postponed` until a RAG app exists.

### Capstones (GitHub-ready repos)

- **CAP-01 Detection lab:** combines LAB-01, 03, 06, 07 and 11
- **CAP-02 AWS cloud security:** from LAB-14
- **CAP-03 AI alert triage agent:** a Python agent that drafts triage notes on CAP-01 alerts, with an honest accuracy evaluation and guardrails
- **CAP-04 AI governance package:** AI-01 plus AI-02
- **CAP-05 NIST CSF 2.0 assessment:** a fictional small Reston contractor, Current and Target Profiles, gap analysis, risk register, POA&M, executive summary, plus mappings to NIST 800-53 and CMMC. Builds on LAB-02, LAB-09, CAP-01 and CAP-02.
- **CAP-06 Zero Trust upgrade:** identity-aware access, MFA, segmentation, before and after evidence, and a roadmap scored against CISA's Zero Trust Maturity Model. Note that this site itself, behind Cloudflare Access, counts as evidence.

### Already shipped (tier `shipped-earlier`, status `done`)

- **SHP-01 LogSentry:** Python log analysis tool
- **SHP-02 reconpy:** Python TCP port scanner

For these two, set `githubUrl` to `https://github.com/harshilmodi2910/<repo-name>` and leave a clear `TODO: confirm repo URL and shippedAt` comment for me. Fill `learned` with placeholders I'll replace. Don't invent details or numbers about these projects.

Roadmap `order` follows this sequence: LAB-01 to LAB-04, LAB-06, LAB-07, LAB-11, CAP-01, LAB-09, LAB-14, CAP-02, CAP-05, LAB-10, CAP-06, AI-01, AI-02, CAP-03, CAP-04, then LAB-05, LAB-08, LAB-12, LAB-13, AI-03.

---

## 10. Responsive and accessibility

- Mobile first. Breakpoints at 640, 900 and 1200px. Test at 375px width.
- Card grid: 1 column on mobile, 2 on tablet, 3 on desktop
- The detail page table of contents becomes a collapsible "Jump to" menu on mobile
- Diagrams scroll horizontally inside their frame on small screens and never overflow the page
- Visible focus rings in `--signal`, full keyboard navigation, semantic landmarks, alt text, `aria-live` on progress updates
- Lighthouse targets: 95+ on Performance, Accessibility and Best Practices

---

## 11. Privacy and deployment

- Add `<meta name="robots" content="noindex, nofollow">` on every page and a `robots.txt` that disallows everything
- No secrets anywhere in the repo or content. Add a `.gitignore` covering `.env`, `*.pem` and key files.
- Write a `DEPLOY.md` with exact steps:
  1. Push to a private GitHub repo
  2. Create a Cloudflare Pages project from that repo (framework preset Astro, build command `npm run build`, output `dist`)
  3. Add the custom domain `labs.harshilmodi.com`
  4. In Cloudflare Zero Trust, create a self-hosted Access application for `labs.harshilmodi.com` that also covers the `*.pages.dev` preview URL, with a policy that allows only my email, using a one-time PIN or Google login
  5. Test from a private browser window that the site asks for login
- Write a `CONTENT.md` explaining how to add a project, mark steps done, ship a project (set `status: done`, `githubUrl`, `shippedAt`), and add screenshots

---

## 12. Build phases

Stop after each phase and wait for me.

1. **Foundation:** Astro setup, design tokens, fonts, logo and favicons, header with the Shipped button, bottom tab bar, layout, 404. Show me the empty shell on desktop and mobile.
2. **Content model and seed data:** Zod schema plus all seeded projects with diagrams. Build must pass.
3. **Projects list and detail pages:** cards, filters, search, the full detail page with diagrams.
4. **Shipped section:** `/shipped` and `/shipped/[slug]`.
5. **Dashboard and motivation features:** current mission, progress ring, skill tree, activity heatmap, celebration.
6. **Roadmap page, animation polish, accessibility and Lighthouse pass**
7. **Deployment docs and a final check**

## 13. Quality bar

- Don't use generic template looks: no default Bootstrap feel, no purple-to-pink gradients, no stock hero images.
- Every component should look like it belongs to the same console.
- Before finishing each phase, review it as a demanding designer would. Fix spacing, alignment and inconsistent colors before showing me.
- Keep the code readable, with short comments where something isn't obvious. Write comments in plain language.
