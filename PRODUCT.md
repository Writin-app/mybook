# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Privacy-minded writers, students, and knowledge workers who want rich documents, spreadsheets, and canvas workspaces without SaaS lock-in.

## Product Purpose
Writin is a local-first browser workspace for creating, organizing, and backing up documents, spreadsheets, and canvas files. It enables users to write, calculate, and organize knowledge directly in the browser with immediate local persistence and portable file ownership, without requiring an account or proprietary cloud subscription.

## Positioning
An account-free, local-first browser workspace—using a selected device folder or private browser vault (OPFS/IndexedDB)—with optional user-owned Google Drive backup and synchronization, avoiding proprietary cloud lock-in.

## Operating Context
- **Environments:** Desktop, laptop, tablet, mobile, and installable PWA (offline-capable).
- **Storage & Sync:** Local-first editing with immediate IndexedDB/local autosave and background Google Drive synchronization when connected (`Local` -> `dev.writin.app` -> `staging.writin.app` -> `writin.app`).
- **Workflows:** Account-free local vault onboarding, nested folder library management (favorites, search, filters, Trash/restore), rich-text document editing (Tiptap with advanced blocks, slash commands, and responsive desktop/mobile toolbars), spreadsheet editing (Univer Sheets), canvas editing (Konva, in development on `feature/canvas`), and import/export (Markdown, DOCX, XLSX, JSON/ZIP backups).

## Capabilities and Constraints
- **Account-Free Local-First Editing:** The UI must reflect local editing actions immediately and never wait on Google Drive. Google Drive is a sync/backup layer, not the editing source.
- **Data Preservation:** Never silently overwrite or delete stored user content; prioritize safe read-transform-validate-write flows and backward compatibility.
- **Legacy Compatibility:** Existing `MyBook` Drive folders rename to `Writin` in place (preserving folder ID and contents) and `.mybook.md` files remain supported on import.
- **Open Formats & Known Limitations:** Documents use Tiptap JSON internally and serialize to `.md` (with Writin-specific syntax for advanced blocks). Spreadsheets use Univer Sheets with dedicated XLSX import/export; local-folder/ZIP `.xlsx` writes and combined local-folder + Drive sync remain partial/incomplete per [README.md](README.md).
- **Explicitly Unimplemented:** AI summaries, user mentions, and a references/citations workflow are not implemented features.

## Brand Commitments
- **Name:** Writin (title, install name, icon, and npm package `writin`).
- **Brand Assets:** `public/writin-logo-light.svg`, `public/writin-logo-dark.svg`, `public/pwa-192.svg`, `public/pwa-512.svg`, `public/apple-touch-icon.png`.

## Evidence on Hand
- Product overview and setup: `README.md`
- Feature and module specifications: `docs/README.md` and `docs/*.md`
- Engineering & product guardrails: `AGENTS.md`
- Live application routes and components: `src/pages/`, `src/components/`, `src/services/`
- No marketing testimonials, benchmarks, or customer case studies are on hand; do not fabricate them.

## Product Principles
1. **Local-First, Never Cloud-Blocked:** Every editing action saves locally first; network or Drive state never blocks writing.
2. **User-Owned, Account-Free by Default:** Users can start immediately without an account and keep files in their own device folder or browser vault.
3. **Data Safety & Backward Compatibility:** User content and legacy `MyBook` data are preserved across updates and migrations.
4. **Portable Open Formats:** Support standard Markdown, DOCX, XLSX, and full JSON/ZIP backups so users are never trapped.
5. **Cross-Device & Offline Reliability:** Support desktop, mobile, and PWA workflows with consistent keyboard, touch, and offline behavior.

## Accessibility & Inclusion
Preserve and improve keyboard navigation, focus visibility, logical tab order, accessible names/ARIA labels, Escape/Enter/Space activation, and mobile touch target sizes across editor and navigation surfaces.
