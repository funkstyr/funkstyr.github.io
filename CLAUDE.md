# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is an Astro-based personal resume/blog website. It features a resume page, blog with markdown/MDX support, tag-based filtering, RSS feeds, and sitemap generation. The site uses Tailwind CSS for styling and Biome for linting.

## Development Commands

```bash
# Development
bun run dev              # Start dev server at localhost:4321
bun run build            # Build production site to ./dist/
bun run preview          # Preview production build locally

# Code Quality
bun run lint             # Run Biome linter
bun run lint:fix         # Auto-fix linting issues
bun run type-check       # Run TypeScript type checking (tsc --noEmit)
bun run check:astro      # astro check — type-checks .astro files (tsc and Biome skip them)
bun run knip             # Dead code: unused files, exports, dependencies
bun run check            # All of the above + lint; CI runs this on PRs and before deploy

# Maintenance
bun run up-deps          # Update minor dependencies
bun run up-deps:major    # Update major dependencies
bun run clean            # Clean node_modules
```

## Architecture

### Content Management

- **Content Layer API**: Blog posts use Astro's Content Layer API with `glob()` loader in `src/content.config.ts`
- Posts are stored in `src/content/post/` and support both `.md` and `.mdx` formats
- Draft posts are filtered out in production via `getAllPosts()` in `src/utils/post.ts`
- Required frontmatter: `title` (max 60 chars), `description` (10-160 chars), `publishDate`
- Optional frontmatter: `updatedDate`, `coverImage`, `tags`, `ogImage`, `draft`, `order`, `subtitle`, `series`
- `order` field (number, default 0): Controls display order for posts on the same day - higher values appear first. For posts in a series this doubles as the 1-indexed part number.
- **Post identifier**: Use `post.id` (not `post.slug`) to reference post identifiers
- **Series**: A second collection, `series` (`src/content/series/*.md`), holds named multi-part series (`title`, `heading`, `description`). Posts join via `series: <series-id>` (a typed `reference("series")`) and are sequenced by their `order` field. Helpers live in `src/utils/post.ts`: `getSeriesPosts`, `getSeriesContext` (part number + within-series prev/next, used by `BlogPost.astro` → `SeriesNav`), and `getRelatedPosts` (shared-tag ranking, used by `RelatedPosts.astro`). Don't reintroduce the old stringly-typed `subtitle: "… · Part N"` convention for series — derive the label from the series reference.
- **Rendering content**: Use `render(entry)` from `astro:content`, not `entry.render()`:

```typescript
import { render } from "astro:content";
const { Content, headings, remarkPluginFrontmatter } = await render(entry);
```

### Key Configuration Files

- `src/content.config.ts`: Content Layer API configuration with `glob()` loader and Zod schema (`post` + `series` collections)
- `src/site.config.ts`: Central configuration for site metadata and Expressive Code theme settings (header nav links live in `Header.astro`)
- `astro.config.mjs`: Astro configuration including integrations (MDX, sitemap, expressive-code, icon)
- The site URL is loaded from `.env` via `SITE_URL` environment variable (see `.env.sample`)

### Custom Remark Plugin

- `src/utils/remarkReadingTime.ts`: Automatically calculates reading time for blog posts and injects `minutesRead` into frontmatter

### Path Aliases

- `@/*` maps to `./src/*` (configured in tsconfig.json)

### Styling

- Uses Tailwind CSS v4 via Vite plugin. There is no `tailwind.config.*` — v4 ignores it. Plugins load in CSS: `@plugin "@tailwindcss/typography";` in `global.css` provides the `prose` classes used by `BlogPost.astro`
- Biome is configured to sort Tailwind classes using `useSortedClasses` rule
- Utility function `cn()` in `src/utils/tailwind.ts` for conditional class merging

### Code Quality

- Biome excludes `.astro` files from linting (configured in biome.json line 22)
- TypeScript uses strict mode with strict null checks
- Biome enforces: unused imports/variables/params as errors, import type usage, sorted classes

### Layout Structure

- `BaseLayout.astro`: Main layout wrapper with header/footer
- `BlogPost.astro`: Specialized layout for individual blog posts with TOC support
- Components are organized in `src/components/` with blog-specific components in `src/components/blog/`

### Routing

- File-based routing in `src/pages/`
- Blog posts: `/blog/[slug]` with pagination at `/blog/[...page]`
- Tags: `/tags/` index and `/tags/[tag]/[...page]` for filtered views
- RSS feed: `/rss.xml`
- Resume: `/resume` (web version) and `/resume/print` (PDF-optimized version)

### Resume System

The resume uses a centralized data architecture with a single source of truth:

**Data File:** `src/data/resume.ts`

- Contains all resume content: contact info, experience, education, projects, skills, and summary
- Both `/resume` and `/resume/print` pages import from this file
- Update content once, changes reflect on both pages automatically

**Data Types:**

- `ContactInfo` - name, email, LinkedIn, location, current company
- `Experience[]` - job positions with company, title, dates, achievements, skills
- `Education[]` - degrees and institutions with optional logo
- `Project[]` - personal projects with optional image
- `SkillCategory[]` - skills grouped by category (Languages, Frontend, Backend, DevOps)
- `ResumeSummary` - short version (web About section) and detailed version (print Professional Summary)

**Helper Functions:**

- `getResumeView(target)` - returns a `ResumeView` with `contact` and ordered, filtered `sections` for `"web"` or `"print"`. Both resume pages iterate `view.sections` and switch on `section.kind`. Per-target inclusion / order / filtering rules live in this one function.
- `getSocialLink(platform)` / `getSocialUrls()` / `getAllSkills()` - helpers used by `ProfileHeader`, `Footer`, and the schema components

**Print/PDF Version (`/resume/print`):**

- ATS-friendly format: single-column, no graphics, standard fonts (Arial)
- Excludes: About section, Projects section, experiences marked `excludeFromPrint` — encoded in `getResumeView("print")`
- Uses `<style is:global>` to ensure styles apply to html/body elements
- Optimized for single-page output with 36px padding

**To exclude an experience from PDF:** Add `excludeFromPrint: true` to the experience object in `src/data/resume.ts`

**To add a new experience:**

```typescript
// In src/data/resume.ts, add to the experience array:
{
  company: "Company Name",
  position: "Job Title",
  startDate: "Month Year",
  endDate: "Current", // or "Month Year"
  location: "City, State",
  website: "https://company.com/",
  achievements: [
    "Achievement 1 with quantified impact",
    "Achievement 2 with metrics",
  ],
  skills: ["Skill1", "Skill2", "Skill3"],
  excludeFromPrint: false, // optional, defaults to showing in print
}
```

### Markdown Processing

- External links automatically open in new tab with `nofollow, noopener, noreferrer` (rehype-external-links)
- Code blocks styled with Expressive Code using dracula (dark) and github-light (light) themes
- Theme switching controlled via `[data-theme]` attribute

### Component Patterns

**Polymorphic Components:** Several components use Astro's `Polymorphic` type to allow dynamic HTML tag selection:

```astro
// Button.astro, ProjectCard.astro
const { as: Tag = "div", ...props } = Astro.props;
<Tag {...props}>...</Tag>
```

Usage: `<ProjectCard as='a' href={...} />` renders as anchor, `<ProjectCard as='div' />` renders as div.

**Card links:** `Card.astro` is always a `div`. Given an `href`, it links its heading and stretches that link over the card with an `after:absolute after:inset-0` pseudo-element, so the whole card is clickable but the link's accessible name is only the heading, not the card's full text.

**Spread Props Pattern:** Components extract known props and spread the rest for HTML attributes:

```astro
const { class: className, title, ...rest } = Astro.props;
<Tag class={className} {...rest}>
```

**Named Slots:** Components support optional icon slots (`icon`, `icon-before`, `icon-after`) for flexible composition.

**Recursive Components:** Use `<Astro.self>` for recursive rendering (see `TOCHeading.astro` for hierarchical headings):

```astro
{subheadings.map((subheading) => <Astro.self heading={subheading} />)}
```

### Image Handling

**Dynamic Image Imports:** Card and ProjectCard components use `import.meta.glob` for runtime image validation:

```typescript
const images = import.meta.glob<{ default: ImageMetadata }>(
  "/src/assets/*.{jpeg,jpg,png,gif}",
);
```

- Throws build-time error if image path doesn't exist
- Used for company logos, project images, education logos

**Image Loading Priority:**

- `loading='eager'` + `fetchpriority='high'` for above-fold images (avatar, blog hero)
- Default lazy loading for below-fold content

**Responsive Images:** `astro.config.mjs` sets a global `image.layout: "constrained"`, so every `<Image>`/`<Picture>` emits a `srcset` + `sizes` by default. Add an explicit `sizes` to content-width images (blog hero, ProjectCard) for accurate selection. Small fixed-size assets (avatar 224px, Card logos 48px) opt out with `layout="fixed"` so they don't generate pointless wide variants.

### Search

**Pagefind:** Static full-text search over blog posts. The index is generated _after_ `astro build` — the `build` script is `astro build && pagefind --site dist`, writing to `dist/pagefind/`. `BlogPost.astro`'s `<article>` carries `data-pagefind-body`, which scopes the index to post content only (Pagefind ignores pages without that attribute); the in-post `SeriesNav` is marked `data-pagefind-ignore`. The search box (`components/blog/Search.astro`) loads Pagefind's Default UI from a processed (non-inline) script, once per page load. Search only returns results in the built/preview site, **not** in `astro dev` (no index yet).

### Icon Usage

**Astro Icon Component:** Uses `@iconify-json/tabler` icons:

```astro
import { Icon } from "astro-icon/components";
<Icon size='24' name='tabler:brand-linkedin' aria-hidden='true' />
```

- Always pair decorative icons with `aria-hidden='true'`
- Use `sr-only` span for screen reader text on icon-only buttons

**Inline SVGs:** Used for custom icons, support `currentColor` for theme-aware coloring.

### Theme / Dark Mode

**Implementation:** `src/utils/theme.ts` is the deep module — its only export is `toggleTheme()`; `getCurrentTheme`, `applyTheme`, `setTheme` and the `theme` storage key / `theme-change` event constants are internal. Callers:

- `BaseLayout.astro` runs an inline no-flash script in `<head>` to apply the theme before paint, and registers its sha256 with `Astro.csp.insertScriptHash` (the CSP doesn't hash `is:inline` scripts). The script cannot import modules; it must stay in sync with `ThemeProvider.astro` and `applyTheme`.
- `ThemeProvider.astro` (end of body) follows system pref changes when the user hasn't picked. Every navigation is a full page load (no `<ClientRouter />`), so there's no swap to re-apply after.
- `Header.astro` toggle button calls `toggleTheme()` directly.
- `applyTheme` writes BOTH the `.dark` class (for Tailwind) AND the `data-theme` attribute (for Expressive Code's per-theme CSS).
- A `theme-change` `CustomEvent` is dispatched on user toggle for any external listeners.

**CSS Variables:** Defined in `global.css` using HSL format:

- Light mode in `:root`, dark mode overrides in `.dark`
- Variables: `--background`, `--foreground`, `--primary`, `--muted`, `--border`, etc.

**Expressive Code:** Uses `[data-theme='dark']` selector (not class) for code block theming.

### SEO Patterns

**BaseHead.astro** handles all meta tags:

- Canonical URL from `Astro.url.pathname` + `Astro.site`
- OpenGraph image: an explicit `ogImage` prop wins; otherwise BaseHead maps the
  pathname to a build-time card via `ogSlugForPathname()` (see Dynamic OG Images)
- Conditional article metadata when `articleDate` prop exists
- Title format: `Page Title • Site Title`

**Dynamic OG Images:** `src/pages/og/[...slug].png.ts` prerenders 1200×630
social cards at build via `renderOgImage()` in `src/utils/og.ts` (satori →
SVG → `sharp` → PNG), branded with the bundled Satoshi font in
`src/assets/fonts/`. It emits one card per blog post (`/og/post/<id>.png`) plus
named page cards (`/og/default.png`, `/og/resume.png`).
`BlogPost.astro` points each post at its `/og/post/<id>.png`; `BaseHead`
resolves non-post pages through `ogSlugForPathname()`. To add a named card:
add an entry to `getStaticPaths` in the endpoint AND a pathname branch in
`ogSlugForPathname()` so the two stay in sync.

**JSON-LD Schemas:**

- `JsonLd.astro` - Person schema with skills, job title, social profiles
- `BlogPostSchema.astro` - BlogPosting schema with keywords from tags
- `ResumeSchema.astro` - Person schema with experience as OrganizationRole, education as alumniOf
- `BreadcrumbSchema.astro` - Generic breadcrumb builder (takes array of `{name, url}`)

All schemas use `set:html` with `JSON.stringify()`. Multiple schema scripts can exist on the same page.

### Utility Functions

**`src/utils/tailwind.ts`** - Class merging:

```typescript
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

**`src/utils/date.ts`** - Date formatting using `Intl.DateTimeFormat` with config from `site.config.ts`.

**`src/utils/theme.ts`** - The deep theme module. See "Theme / Dark Mode" section above.

**`src/utils/generateToc.ts`** - Generates hierarchical table of contents from markdown headings. Uses `<Astro.self>` for recursive rendering in `TOCHeading.astro`.

**`src/utils/pagination.ts`** - `buildPaginationLinks(page, itemNoun)` builds prev/next props for `Paginator.astro` from an Astro `Page`. Used by `blog/[...page].astro` and `tags/[tag]/[...page].astro`.

**`src/utils/post.ts`** - Post collection management:

- `getAllPosts()` - Fetches posts, filters drafts in production
- `sortMDByDate()` - Sorts by date (uses `updatedDate` if available), then by `order` field for same-day posts
- `getUniqueTags()` / `getUniqueTagsWithCount()` - Tag extraction utilities
- `getPostNavigation()` - Gets prev/next posts for navigation

### Accessibility Patterns

**Skip Links:** Present in Header and Resume pages:

```astro
<a href='#content' class='sr-only focus:not-sr-only focus:block focus:static focus:z-50 focus:p-4'>
  Skip to content
</a>
```

**Screen Reader Text:** Use `<span class='sr-only'>(opens in new tab)</span>` for external links.

**ARIA:** `aria-label` on interactive elements, `aria-hidden='true'` on decorative elements.

### Analytics

Pageview / referrer / country analytics are handled server-side by Cloudflare Web Analytics (auto-injected by the Cloudflare proxy). No client-side analytics SDK ships with the site — keep it that way unless a deliberate decision is made to add one, since each SDK costs LCP/TBT budget. The CSP allows `https://static.cloudflareinsights.com` for the beacon script.

### Content Security Policy

The CSP lives in code, in `security.csp` in `astro.config.mjs`, so it doesn't depend on the host. GitHub Pages can't set headers. Astro emits it as a `<meta>` on every page with a sha256 for each script and `<style>` it renders, so `script-src` has no `'unsafe-inline'`. Rules that follow:

- **No `<ClientRouter />`.** Astro's CSP doesn't support it. Page transitions are native cross-document view transitions (`@view-transition` in `global.css`, plus `view-transition-name` style attributes), and every navigation is a full page load, so don't listen for `astro:page-load` or `astro:after-swap`.
- **No `is:inline` scripts** unless you register their hash (see `BaseLayout.astro`'s no-flash script). Use processed `<script>` tags. No inline event handlers (`onclick=`).
- **Inline `style=""` attributes are allowed** (`style-src-attr 'unsafe-inline'`), for Expressive Code and view transitions. `<style>` elements must come from Astro; Expressive Code emits an external `ec.css` for that reason.
- **New third-party scripts, frames or connections** go in the directives in `astro.config.mjs`.
- **Test with `bun run build && bun run preview`:** `astro dev` applies no CSP. Watch the console for "violates the following Content Security Policy directive".

**Giscus Comments:** GitHub Discussions-based comments in `Comments.astro`, repo: `funkstyr/funkstyr.github.io`.

## Claude Code Setup

This project uses Claude Code with skills, hooks, and an LSP layer wired in `.claude/`.

### Skills

Skills activate automatically based on conversation context. The project ships these in `.claude/skills/`:

| Skill                                                     | Activates When                                                                                                   |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `house-style`                                             | Writing or refactoring code in this repo — Astro components, polymorphic patterns, Tailwind, content collections |
| `diagnose`                                                | Bugs, perf regressions, "debug this", "something is broken/throwing/failing"                                     |
| `pr-review`                                               | Reviewing the current branch before push ("review my branch", "code review this")                                |
| `pr-review-pr`                                            | Reviewing an open GitHub PR via `gh pr diff`                                                                     |
| `pr-ready`                                                | Pre-PR merge-ready gate (lint + types + clean rebase)                                                            |
| `prototype`                                               | Throwaway design/state exploration before committing to an approach                                              |
| `grill-me` / `grill-with-docs`                            | Stress-test a plan; the `-with-docs` variant updates `CONTEXT.md` / ADRs inline                                  |
| `improve-codebase-architecture`                           | Find refactoring/deepening opportunities                                                                         |
| `triage` / `to-issues` / `to-prd`                         | Issue workflow (GitHub via `gh`)                                                                                 |
| `caveman`                                                 | Ultra-compressed reply mode                                                                                      |
| `zoom-out` / `write-a-skill` / `setup-matt-pocock-skills` | Meta / authoring                                                                                                 |

Built-in Claude Code skills (`run`, `verify`, `simplify`, `loop`, `schedule`, `update-config`, etc.) are also available.

### Automation

`.claude/hooks/stop-fix-and-check.sh` runs **automatically** at turn end:

1. `bun run lint:fix` — Biome auto-fixes.
2. `bun run type-check` — `tsc --noEmit`.

If either fails, the hook exits 2 and Claude must address it before stopping. Run `bun run check` and `bun run build` before declaring a task done — content schema validation only fires at build.

A committed git pre-commit hook (`.githooks/pre-commit`, enabled by the `prepare` script via `core.hooksPath`) runs lint + type-check for human commits too.

### LSP

`.claude/cclsp.json` wires:

- `typescript-language-server` for `.ts` / `.tsx` / `.js` / `.jsx`.
- `@astrojs/language-server` for `.astro`.

### Adding New Blog Posts

1. Create file in `src/content/post/` with naming: `YYYY_MM_DD_post-slug.mdx`
2. Include required frontmatter:

```yaml
---
title: "Post Title"
description: "Brief description for SEO"
publishDate: "2026-05-20"
tags: ["tag1", "tag2"]
---
```

3. Run `bun run build` to verify content schema validation.

Don't add `<br />` spacer lines — `prose` handles paragraph/heading spacing. When a code example contains its own fenced block, wrap the outer block in four backticks (````) and close the inner one with three.

### Pagination Patterns

**Blog Archive** (`src/pages/blog/[...page].astro`):

```typescript
export const getStaticPaths = (async ({ paginate }) => {
  const allPosts = await getAllPosts();
  const allPostsByDate = sortMDByDate(allPosts);
  return paginate(allPostsByDate, { pageSize: 10, props: { uniqueTags } });
}) satisfies GetStaticPaths;
```

**Tag Pagination** (`src/pages/tags/[tag]/[...page].astro`):

- Creates paginated routes for each unique tag
- Uses `flatMap` to generate all tag + page combinations

**PaginationLink Type:**

```typescript
type PaginationLink = {
  url: string;
  text?: string; // Display text
  srLabel?: string; // Screen reader label
};
```

## Naming Conventions

| Type             | Convention            | Example                  |
| ---------------- | --------------------- | ------------------------ |
| Components       | PascalCase            | `PostPreview.astro`      |
| Utilities        | camelCase             | `getFormattedDate()`     |
| CSS classes      | kebab-case            | `sr-only`, `data-theme`  |
| Analytics events | snake_case            | `blog_scroll_depth`      |
| Data attributes  | kebab-case            | `data-astro-prefetch`    |
| Blog post files  | `YYYY_MM_DD_slug.mdx` | `2025_01_15_my-post.mdx` |

## Important Notes

- When adding new blog posts, create them in `src/content/post/` with proper frontmatter
- Tags are automatically lowercased and deduplicated via the schema transform
- The `getAllPosts()` function must be used to properly filter drafts in production
- Use `post.id` (not `post.slug`) when referencing post identifiers in URLs and navigation
- Content config is at `src/content.config.ts` (not in `src/content/` directory)
- Use `render(entry)` from `astro:content` to render content entries
- Use `data-astro-prefetch` attribute on navigation links for prefetching
- Print/PDF pages must use `<style is:global>` to style html/body elements
- Use `cn()` for all dynamic class composition to handle Tailwind conflicts
- Always check `typeof window !== "undefined"` before using browser APIs in scripts
