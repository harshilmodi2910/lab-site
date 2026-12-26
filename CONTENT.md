# Editing the content

Each project is one file in `src/content/projects`. Change a file and every page
updates. You never need to touch the code.

To preview while you edit, run `npm run dev` and open <http://localhost:4321>.
Run `npm run build` before you push. If a file has a mistake, the build stops and
names the field.

## Mark steps done

**On the site:** tick a step on the project page, or use **Mark step done** on
the dashboard. Ticks are saved in that browser only, so your phone and laptop
don't share them.

**In the file, which is the master copy:** change `done: false` to `done: true`.

To move ticks from the browser into the files:

1. On the dashboard, select **Export progress**.
2. Find the project's ID in the copied text and copy its `steps` list, from `[`
   to `]`.
3. In the project file, replace everything under `steps:` with that list, so it
   reads `steps: [ ... ]`. Indent every line of the list by at least two spaces.
4. Update `updatedAt`.

If you reword a step, its saved tick is lost, because ticks are matched by text.

## Change a project's status

Set `status` to `planned`, `in-progress`, `blocked`, `postponed` or `done`. The
dashboard's current mission is the project that's `in-progress`.

## Add a log entry

```yaml
log:
  - date: "2026-12-24"
    note: Installed the Wazuh server
```

These fill the dashboard's activity list and heatmap. Ticking steps doesn't.

## Ship a project

1. Publish the repo on GitHub, and check it against the project's `keepOut` list.
2. In the project file, set:

   ```yaml
   status: done
   githubUrl: https://github.com/<your-username>/<repo-name>
   shippedAt: "2026-12-24"
   ```

3. Add the write-up. All of these are optional:

   ```yaml
   hoursSpent: 18
   highlights: # up to 5
     - Detects encoded PowerShell with a custom rule
   learned:
     - What I learned
   differently:
     - What I'd do differently
   brokeAndFixed:
     - What broke, and how I fixed it
   ```

The build fails if a `done` project has no `githubUrl` or `shippedAt`. Entries
that start with `TODO` are left off the shipped page.

## Add screenshots

Put images in `public/shipped/<slug>/`, using the project's `slug`:

```
public/shipped/wazuh-siem/01-alert-dashboard.png
```

They appear in file name order. The name becomes the caption, so this one reads
"Alert dashboard". PNG, JPG, WebP, AVIF and GIF all work. Blur real hostnames,
usernames and IP addresses first.

## Add a project

1. Copy a similar file in `src/content/projects` and rename it. A file whose name
   starts with `_` is ignored, which is handy for drafts.
2. Give it a new `id`, `slug` and `order`, and set the other fields:

   | Field | What to write |
   |---|---|
   | `id` | `LAB-17`, `AI-04`, `CAP-07` or `SHP-03` style |
   | `slug` | The web address: lowercase words joined by hyphens |
   | `tier` | `beginner`, `intermediate`, `advanced`, `ai`, `capstone` or `shipped-earlier` |
   | `order` | Its place on the roadmap |
   | `tags` | Any of `SOC`, `GRC`, `Cloud`, `AI`, `Offensive`, `Network`, `Forensics` |
   | `tools` | A name, an icon from `src/lib/icons.ts`, and an optional `docs` link. The first tool's icon is the project's emblem |
   | `hoursEstimate` | A number. `0` means not recorded |
   | `jobImpact` | `1`, `2` or `3` |
   | `buildsOn` | IDs of earlier projects, such as `[LAB-01]` |
   | `updatedAt` | Today's date, such as `"2026-12-24"` |

3. Write the `diagram`, then run `npm run diagrams`.

The full list of fields and rules is in `src/lib/project-schema.ts`.

## Add or update a certification

Each cert is one file in `src/content/certs`. Copy an existing one, change the `id`
and fill in the rest. The allowed values are in `src/lib/cert-schema.ts`.

- **When you pass one**, set `plan: held` and add `earnedDate`. Add `expiresDate` if it
  expires, and `verifyUrl` for the Verify button. Your next visit celebrates it.
- **Write `TODO`** for `earnedDate`, `expiresDate` or `verifyUrl` if you don't have it yet.
  The page then says it's still to add.
- **Only use `demandCount`** with a real CyberSeek number.
- **A new issuer** needs one line in `src/components/IssuerBadge.astro`.
- **The order under "My path"** is at the top of `src/lib/certs.ts`.

## Change the roadmap phases

The roadmap page groups projects into phases. Their names, descriptions and the
project each one ends on are at the top of `src/lib/roadmap.ts`. New projects join
a phase by their `order`.

## Change a diagram

Edit the Mermaid text under `diagram`. It must start with `flowchart LR` or
`flowchart TD`. Add `:::key` to the most important box to outline it in mint.

Then run `npm run diagrams`, which needs Chrome or Edge on your computer, and
commit the changed files in `src/diagrams`. The build fails if you forget.
