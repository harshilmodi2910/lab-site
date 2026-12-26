# Deploying to labs.harshilmodi.com

The site is hosted on Cloudflare Pages, built from a private GitHub repo, and
locked with Cloudflare Access so only your email can open it.

Do the steps in order. A Pages site is public until Access covers it, so do
steps 2 to 4 in one sitting. Menu names were checked against Cloudflare's docs
on 2026-12-24 and may move later.

## Before you start

1. Run `npm ci`, then `npm run build`. It must finish without errors.
2. Search for `TODO` in `src/content/projects`. The two shipped projects still
   have placeholder repo links and ship dates.
3. Check that no real IP addresses, hostnames, passwords or keys are in the
   project files. A private repo isn't a safe place for secrets.

## 1. Push to a private GitHub repo

Create an empty repo at <https://github.com/new>. Choose **Private**, and don't
add a README, license or .gitignore. Then, in this folder:

```sh
git init -b main
git add .
git status
git commit -m "Mission Control"
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main
```

Read the `git status` list before you commit. It should not contain
`node_modules`, `dist`, `.env` or any key file.

## 2. Create the Cloudflare Pages project

1. In the Cloudflare dashboard, open **Workers & Pages** and select
   **Create application**.
2. Follow the link near the bottom to continue to **Pages**. The main buttons
   create a Worker, which is a different product.
3. Select **Import an existing Git repository**, then **GitHub**. Give
   Cloudflare access to this one repo only.
4. Pick the repo and select **Begin setup**, then enter:

   | Setting | Value |
   |---|---|
   | Production branch | `main` |
   | Framework preset | Astro |
   | Build command | `npm run build` |
   | Build output directory | `dist` |

5. Select **Save and Deploy**.

No environment variables are needed. The `.node-version` file sets the Node
version, and the diagrams are already saved in the repo as SVG files.

When it finishes, note the address: `<project>.pages.dev`. It's public for now.

## 3. Lock the pages.dev addresses

This covers both the main `<project>.pages.dev` address and the preview address
that every deployment gets.

1. Open the Pages project, then **Settings** > **General**, and select
   **Enable access policy**. This protects previews only.
2. Select **Manage** on that policy. It opens the application in Zero Trust.
   If this is your first time there, Cloudflare asks you to set up Zero Trust.
3. Select **Configure**. Under **Public hostname**, delete the `*` from the
   **Subdomain** field and save. If you see a name error, change the
   application name. This application now covers the main address.
4. Go back to the Pages project's **Settings** > **General** and select
   **Enable access policy** again, which protects previews once more.
5. In Zero Trust, open **Access controls** > **Applications**. There should be
   two: one for `<project>.pages.dev` and one for `*.<project>.pages.dev`.
6. Open the policy on each one and make sure it allows **only your email**.
   Remove any rule that lets in a wider group.

## 4. Add the domain, then lock it

Add the domain first. Cloudflare can't attach a custom domain to Pages if an
Access application already covers it.

**Add it**

1. In the Pages project, open **Custom domains** and select
   **Set up a custom domain**.
2. Enter `labs.harshilmodi.com`, select **Continue** and confirm the DNS record.
   Cloudflare creates it for you. Don't add it by hand first, because that
   causes a 522 error.

**Turn on the one-time PIN login** (once per account)

1. In Zero Trust, open **Integrations** > **Identity providers**.
2. Select **Add new identity provider**, then **One-time PIN**.

Google works too, but needs a Google Cloud OAuth client. The PIN needs no setup.

**Lock it**

1. In Zero Trust, open **Access controls** > **Policies** and select
   **Add a policy**. Set the action to **Allow** and add one include rule that
   matches your email address. Save it.
2. Open **Access controls** > **Applications**, select
   **Create new application**, then **Self-hosted and private**.
3. Select **Add public hostname** and choose `labs.harshilmodi.com`.
4. Add the policy from step 1, choose **One-time PIN** as the login method, set
   a session length, and select **Create**.

Access blocks everyone who doesn't match an Allow policy.

## 5. Test it

Open a private browser window and try each address:

- [ ] `https://labs.harshilmodi.com` asks for a login
- [ ] `https://labs.harshilmodi.com/projects/` asks for a login
- [ ] `https://<project>.pages.dev` asks for a login
- [ ] A preview address from the **Deployments** tab asks for a login
- [ ] Your email receives a code, and the code lets you in
- [ ] A different email address never receives a code

The login page always says a code was sent, even to a blocked address. What
matters is that no email arrives.

If any address opens without a login, go back to step 3 or 4 before using it.

## Updating the site

Push to `main` and Cloudflare rebuilds the site. If a build fails, the last good
version stays up. Run `npm run build` first to catch problems early.

## If something goes wrong

| Problem | Fix |
|---|---|
| "The diagram for LAB-xx is out of date" | Run `npm run diagrams` and commit `src/diagrams` |
| "LAB-xx is done, so it needs githubUrl" | Add `githubUrl` and `shippedAt` to that project file |
| The build uses the wrong Node version | Check that `.node-version` was committed |
| The domain shows a 522 error | Remove the DNS record you made by hand, then add the domain from Pages |
| The login page is broken on your domain | The domain needs its own Access application (step 4) |
