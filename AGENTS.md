<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## UI: shadcn/ui only

Build UI from the shadcn components in `src/components/ui`. Never use raw `<button>`, `<input>`, `<select>`, `<textarea>`, `<label>`, `<table>`, `<dialog>` or `<hr>` outside that folder (ESLint enforces this), and don't hand-build cards, alerts, badges, avatars, breadcrumbs, skeletons or empty states from `<div>`s. If a component is missing, add it with `npx shadcn add <name>`. Links styled as buttons use `<Link className={buttonVariants(...)}>`.

Sizes live in the components and in the type scale in `src/app/globals.css`. Change them there, not with per-page overrides. Text is never smaller than 14px, and tap targets are at least 44px.
