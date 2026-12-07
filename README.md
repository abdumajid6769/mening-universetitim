# Uzbekistan — Presidential Profile & Water Reforms

An independent, three-language information panel about the presidency of Uzbekistan and water policy. The application includes a profile landing page, collection routes, and primary-source references.

## Local development

Use Node.js 24.12 or later with npm.

```sh
npm install
npm run db:init
npm run dev
```

Open [http://localhost:3000/uz](http://localhost:3000/uz). The root URL redirects to Uzbek. Russian and English are available at `/ru` and `/en`. Each section uses the same slug across languages, and the language switcher preserves the route and query string.

```sh
npm run typecheck
npm run lint
npm run build
```

Set `NEXT_PUBLIC_SITE_URL` from `.env.example` to generate absolute canonical and alternate URLs on a deployed site.

## Project structure

| Location | Purpose |
| --- | --- |
| `src/app/[locale]` | Localized pages, layout, and page metadata entry points |
| `src/components/layout` | Header, footer, navigation, and locale selector |
| `src/components/profile` | Profile, source references, collection rendering, and charts |
| `src/components/ui` | Shared shadcn/ui components |
| `src/i18n` and `src/messages` | Locale routing, typed translation keys, and message catalogs |
| `src/data` and `src/types` | Sourced biography, reform, statistics, and document records |
| `src/lib` | Collection access, shared utilities, and metadata |
| `public/images` | Local image assets |

The Uzbek [Presidency and Water Reforms section](http://localhost:3000/uz/water-reforms) reads from the public API under `/api/president-water`.

| GET route | Filters and purpose |
| --- | --- |
| `profile`, `overview` | Biography and editorial dates, with catalogs included in `overview` |
| `catalog`, `years` | Filter options, document counts, and the verified event count for each year |
| `reforms`, `reforms/{id}` | `q`, `year`, `topic`, `region` for the list, and full details by ID |
| `documents`, `document?id=…` | `q`, `year`, `kind`, `status` for the list, and the document associated with an event ID |
| `metrics`, `metric-comparison` | `kind`, `classification`, `year`, `region`, `period` for the list, and comparable annual series |
| `sources`, `source-links?url=…` | `q`, `organization`, `year`, `type` for the list, and linked events and documents |

List queries accept `page` (starting at 1) and `pageSize` (1–50, default 10). Paginated responses include `items`, `total`, `page`, and `pageSize`. Reforms also return `hasYear`. Documents, metrics, and sources still return arrays when requested without query parameters. The timeline uses date and ID for a stable order. Link to an event with `/uz/water-reforms?event={id}#xronologiya`.

Legal status `unmarked` means the registry does not flag the document as repealed. Use `active` only when the current legal status has been checked against an adequate source. Comparisons are available only for published annual results with the same series, indicator, region, unit, and documented method. Each year must occur once in the series.

`npm run db:init` applies the SQLite migrations in `database/president-water` and inserts missing seed entries from `src/data/president-water.ts`. Existing rows are preserved. The database is `.data/president-water.sqlite` by default. Set `PRESIDENT_DB_PATH` to the same database path when running the init command and the Next.js server. On a hosted Node.js server, back up the database before applying migrations and initialize it on a persistent writable volume outside the public directory. The storage path is supplied at runtime.

## Content editor

The [editor](http://localhost:3000/uz/water-reforms/editor) uses a single server-configured editor account. With no credentials configured, the public site stays readable and editor operations are disabled. To enable the editor for a local PowerShell session, set a user name and derive a password hash from hidden input. The password must have at least 14 characters.

```powershell
$env:PRESIDENT_EDITOR_NAME = 'muharrir'
$password = Read-Host 'Muharrir paroli' -AsSecureString
$originalEncoding = $OutputEncoding
try {
  $OutputEncoding = [System.Text.UTF8Encoding]::new($false)
  $env:PRESIDENT_EDITOR_PASSWORD_HASH = [System.Net.NetworkCredential]::new('', $password).Password | node scripts/hash-president-password.mjs
} finally {
  $OutputEncoding = $originalEncoding
  Remove-Variable password, originalEncoding
}
npm.cmd run db:init
npm.cmd run dev
```

For production, configure `PRESIDENT_EDITOR_ORIGIN` as the exact HTTPS origin, with no trailing slash. A loopback origin can be used to test `next start` locally. If using `.env.local`, escape each `$` in the hash as `\$` for Next.js dotenv expansion. Keep these settings server-side. Credentials can be rotated by changing the hash, which invalidates earlier sessions.

The workflow is to save a draft, confirm verification against the cited source, and publish. New sources must have an announcement date. Publication checks the date cutoff and active source links. A document uses its related reform's ID, date, and historical source. An indicator may link to a reform or stand on its own. Archiving a reform hides its related document and indicator from the public catalog. An in-use source can be archived after its active references are changed. Drafts do not alter the published copy.

In the editor, use the record search and status filters, and select reform relationships by title, date, or document number. For metrics, choose a standard unit and a period matching the result or plan. Enter both dates for a partial period and the observation date for a coverage snapshot. Matching observations must be edited in place. Source URLs retain their paths, queries, and fragments. The source form offers to open an existing URL and shows published relationships before archiving.

Saved drafts and reviewed records can be archived directly. Archived content remains in SQLite. If a record also has a published copy, archiving hides that copy from the public page.

For the local 2016–2026 content expansion, first back up SQLite and run `npm run db:init`, then run `npm run db:stage-water-content`. The importer stages missing records from `src/data/president-water-expansion.mjs` and preserves existing drafts and published records. Review the sources first, then the events and their related documents and metrics. An event can reference several sources. A source linked to a published event must stay active until the relationship is edited and republished.

The editor page checks the session server-side. After moving from an earlier API-only session cookie, sign in again to open the editor page. Existing account configuration is used.

The Next.js configuration maps the `next-intl` request alias directly for Turbopack and Webpack. Message catalogs and locale routing still use `next-intl`.

The portrait is served from Wikimedia Commons and credited on the Sources page. Its original author is the Press Service of the President of the Republic of Uzbekistan. The display crop uses the terms of the [CC BY-SA 4.0 license](https://creativecommons.org/licenses/by-sa/4.0/). [Original image and attribution](https://commons.wikimedia.org/wiki/File:Shavkat_Mirziyoyev_official_portrait.jpg).
