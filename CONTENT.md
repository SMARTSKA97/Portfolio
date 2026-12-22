# Updating the portfolio
Run `npm ci` once and `npm run dev` to preview. Run `npm run build` and deploy dist after edits.

Edit src/profile.json for the introduction, work history, links and contact information. Add a public-safe PDF at public/resume.pdf to enable the résumé link.

## Projects
Copy src/content/projects/financial-planner.md to a new lowercase hyphenated filename in the same folder. Change the fields and Markdown body. Lower order values appear first. Remove site or repo if unavailable. Optional image field example `image: /projects/dashboard.webp` uses public/projects/dashboard.webp. Use `draft: true` to hide an entry.

## Certifications
Education and Certifications are always visible in navigation. Edit src/education.json in display order. For a credential without a preview, omit file and use YYYY or YYYY-MM for issued. Add file when available. The existing NPTEL entry is in src/content/certifications/nptel-2018.json.

Put a public copy in public/certificates using a simple filename without spaces. Create src/content/certifications/my-course.json with these fields.

```json
{
  "title": "Course name",
  "issuer": "Training provider",
  "issued": "2026-12",
  "file": "/certificates/my-course.pdf",
  "verify": "https://example.org/credential"
}
```

Remove the verify field and preceding comma if unavailable. PDF, PNG, JPG, JPEG and WebP are supported. Entries sort newest first. Optional "draft" set to true hides the listing. Everything under public is still publicly accessible, including files for drafts. Redact private details before adding files.

Each project filename becomes its own /projects/slug URL. Use a flat folder and lowercase filenames. Add featured: true to a project to include it on the homepage. The homepage shows up to three featured entries by order. All non-draft entries remain in the project gallery. Add Markdown headings for integrations, lessons and planned work. Mark future features explicitly as planned.

Edit the narrative pages in src/pages (about.astro, experience.astro, homelab.astro, writing.astro, beyond-code.astro and contact.astro). Layout.astro contains shared navigation and footer. Run npm run dev to visit the Astro site. The original root index.html is the legacy CV.
Tool names in text and tags get local SVGs automatically. Extend src/tools.ts for new technologies. Edit src/profile.json and src/education.json newest first.

## Project gallery
Optional fields include category, status, role, image, and repos (a YAML mapping of labels to public URLs). See financial-planner.md for an example. Keep private evidence and notes outside this repository. The public résumé at /resume is generated from the same content.

## Testing and hosting
Run npm run build and npm run preview -- --port 4527. In a second terminal, run node check.mjs with Microsoft Edge installed. The checks use a local instance and synthetic navigation timings.

See DEPLOY.md for Cloudflare Workers and visitor counts. See PICTURES.md for the complete visual inventory.

Edit src/professional.json for the five NIC projects. Entries appear in Projects, Experience, search and the skill explorer. Use stable, unique IDs for links. Edit src/lab.json for network routes, layers and selected containers. Update src/profile.json for languages, current work and influences.

src/activities.json stores asOf and activities. Each sport has all-time, snapshot year and previous year totals. Each record holds count, distance (km), moving time, elevation (m), longest distance (km), milestones, indoor count, indoor distance and indoor time. Null means no recorded activities. The page derives date labels from asOf.

A preview at public/previews/<credential-slug>.jpg takes priority over the PDF for browsing. When replacing a certificate, replace its preview too or remove the JPG to use the PDF directly. Only attach issuer documents or clearly labelled redacted copies.

## Certificate skills

Add one bullet per skill below the comment in the matching file under src/credential-skills, for example in sql-advanced.md.

- Window functions
- Query optimisation

Match the Markdown filename to the credential JSON filename. Entries supplement existing skills on cards, previews, search and the tools page.

## Work and training

See [SPORTS.md](SPORTS.md) for the local Intervals.icu import command and optional Strava integration.

Set level to 1 or 2 in src/professional.json to associate a project with its NIC role. Update training totals and the snapshot date together.

Edit resume.tex alongside the online résumé. Run npm run resume with pdfLaTeX installed and commit public/resume.pdf. Cloudflare serves the compiled file directly.

## Portfolio status

Edit src/updates.json. Clear an individual sections value to an empty string to retire its badge and popup entry. Set evolving to false to hide all progress indicators. The changelog stays available.

Add a changes entry with a YYYY-MM-DD date, title and items array for each update. The footer uses the later of the newest entry and the latest Git commit affecting src, public or resume.tex, dated in Kolkata. Builds without Git history use the changelog.

## Network diagram and engineering notes

Edit src/network.json to change a device label, Lucide icon, description, upstream parent or device row. Keep IDs stable and connect branches to the internet root. Example devices use personal, guest and iot as parents. Assign a distinct row starting at 7 within each group. Destination rules in src/network.js illustrate the diagram and do not configure a real firewall.

Each personal project Markdown file accepts an optional highlight array of three strings. The first names a feature on the card. The next two explain the user benefit and implementation on the detail page. All three are searchable.

## Catalogue and publication updates

Edit src/lab.json services as [category, display name, Lucide icon name, short description]. The catalogue derives its categories and count from the list. The deployed container count is separate. Omit private domains, port numbers and addresses. Network scenario buttons in src/Network.astro reference device IDs from src/network.json.

For a case study screenshot, add a public 1440 × 900 WebP under public/projects and set screenshot and screenshotAlt in the Markdown front matter. Illustrations stay in the gallery. Never publish private screenshots without permission.

Run npm run writing to refresh article titles, dates and links from both RSS feeds. GitHub Actions checks at 07:47 IST daily, keeps the previous snapshot on feed failure and commits only changed links. Article URLs are rebuilt on each publication’s public domain. The homepage displays one per publication and Writing displays up to three.
