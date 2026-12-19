# Global Era RP beta countdown

A countdown page with a welcome screen, floating gold bubbles and a password-protected admin panel.
Everyone who visits sees the same date. The admin changes it from the page, and the password is checked on the server.

## What is in this folder

- `public/index.html`, `public/logo.png`, `public/poster.jpg`: the website.
- `api/config.js`: the small server function. It reads and saves the date, and checks the admin password.
- `vercel.json`, `package.json`: Vercel settings. No installs or build step are needed.

## Deploy on Vercel

1. **Put the folder online.** The easiest way is a GitHub repository:
   create a new repository, upload everything in this folder, then in Vercel choose
   Add New, Project, and import that repository. Leave the build settings as they are.
   (With the Vercel command line you can instead run `vercel` inside this folder.)
2. **Connect storage for the date.** In your Vercel project open the Storage tab and add an
   Upstash Redis database (listed in the Marketplace), then connect it to this project.
   This adds the settings the function needs (`KV_REST_API_URL` and `KV_REST_API_TOKEN`,
   or the `UPSTASH_REDIS_REST_...` equivalents, which the function also accepts).
3. **Set the admin password.** In the project Settings, open Environment Variables and add
   `ADMIN_PASSWORD` with the password you want, for example `globalera`. Use a longer one if you can.
4. **Redeploy.** Changes to environment variables only apply to a new deployment, so redeploy once.
5. **Test.** Open your site, press Admin, enter the password, change the date and save.
   Open the site in another browser or on your phone. It should show the new date,
   and pages that are already open update within a minute.

Until step 2 is done, the site shows the default date (28 December 2026, 5:00 PM GMT)
and saving a new date will say the storage is not connected.

## Good to know

- The date is stored in GMT. Visitors in other time zones also see the time in their own zone.
- The invite link in the admin panel is optional. When it is set, a "Join the community" button appears.
- To change the password later, edit `ADMIN_PASSWORD` in Vercel and redeploy.
