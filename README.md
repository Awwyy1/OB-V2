# OB Solutions website

Astro, static pages. Two small Vercel functions: one sends the contact form, one signs you in to the editor.
Node 22.23 or newer.

```bash
npm install
npm run dev
```

- `npm run build:preview` builds with samples and drafts, and asks search engines to stay away.
- `npm run build` is the public build. It fails while any entry is marked as a sample, a stock photo stands in for our own work, or the contact form is not connected.
- `npm run check` checks the types.
- `node scripts/preview-files.mjs dist-preview` turns a preview build into plain files with relative links.

## The editor

Open `/admin` on the site, on a phone or a computer. It edits projects, team, services, blog posts, the before and after pair, and contact details.
Saving writes to this repository, and Vercel builds the site again.

- **Draft** on a blog post keeps it off the public site.
- **This is a sample** must be off on every entry before the public build works.
- A section with nothing in it leaves the menu and the home page by itself.

## Settings in Vercel

Project, Settings, Environment Variables. Never put these in the repository.

| Name | Value |
| --- | --- |
| `RESEND_API_KEY` | A Resend key with sending access only |
| `CONTACT_TO` | The address that receives enquiries |
| `CONTACT_FROM` | An address on the domain verified in Resend |
| `SITE_URL` | `https://` and the domain, with no slash at the end |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | From a GitHub App for the editor sign-in |
| `SITE_STAGE` | `preview` until launch. Delete it to go public |

The GitHub App needs the callback URL `https://<domain>/api/auth`, the permission Contents: read and write, and access to this repository only.
Without it, the editor still accepts a personal access token with the same permission.

## Launch

1. Import the repository in Vercel and set `SITE_STAGE` to `preview`.
2. Connect the domain, then set the other values above.
3. Replace or delete every sample in the editor, and fill in the contact details.
4. Read the service texts, the privacy notice and the blog drafts. Turn off **Draft** on the ones you approve.
5. Delete `SITE_STAGE` and deploy again. If something is missing, the build stops and lists it, and the previous version stays online.
6. Send yourself a message with a photo through the form.

## Where things are

- `src/content`: projects, services, team, blog, the before and after pair, and `site.json` for contact details.
- `src/assets/stock`: atmosphere only. `src/assets/projects`, `team`, `compare` and `blog` are filled by the editor.
- `public/film`: the opening film, one file for wide screens and one for phones.
- `public/admin/config.js`: what the editor can change.
- `api/contact.ts`, `api/auth.ts`: the two functions.
- `src/lib/launch-guard.mjs`: what stops a public build.
- `src/lib/graded-images.ts`: the single colour grade for every photo.
- `src/styles/transitions.css` and `src/scripts/transitions.ts`: the movement between pages.

Media slots and sizes: [MEDIA.md](MEDIA.md). Typefaces: Gloock and Hanken Grotesk, both under the SIL Open Font License.
