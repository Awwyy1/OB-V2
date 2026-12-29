# OB Solutions website

Astro, static output. Node 22.23 or newer.

```bash
npm install
npm run dev
```

- `npm run build:preview` builds with sample content and asks search engines to stay away.
- `npm run build` is the public build. It fails while any entry has `"sample": true` or the contact form is not connected.
- `node scripts/preview-files.mjs dist-preview` turns a preview build into plain files with relative links.

## Where things are

- `src/content`: projects, services, team, blog, and `site.json` for phone, email and areas.
- `src/assets/stock`: atmosphere only. `src/assets/sample`: stand-ins, to be deleted when the owner's photos arrive.
- `public/film`: the opening film, one file for wide screens and one for phones.
- `src/lib/graded-images.ts`: the single colour grade for every photo.
- `src/styles/transitions.css` and `src/scripts/transitions.ts`: the movement between pages.

Media slots and sizes: [MEDIA.md](MEDIA.md). Typefaces: Gloock and Hanken Grotesk, both under the SIL Open Font License.
