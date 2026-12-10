# BriefReady · Round 2 frontend

This is a ready-to-apply React + Vite frontend overlay for the BriefReady project. It replaces the starter app files and keeps the existing dependencies.

## Apply to the Vite project

Copy `src/App.jsx`, `src/App.css`, `src/index.css`, `index.html`, and `public/briefready.svg` into the matching locations in the existing project. Allow Windows to replace `src/App.jsx`, `src/App.css`, `src/index.css`, and `index.html` when prompted. Create `public` if it is missing.

Then start or refresh the local app with `npm run dev` and open the local address Vite prints.

## Included

- Responsive intake dashboard and navigation for Overview, Requests, and Briefs.
- Editable original client request, sample request, deterministic starter analysis, source quotes, and confirmed / needs clarification / still missing groupings.
- Editable project brief, dynamic deliverables checklist, prioritized client questions, copy brief, copy questions, and text download.
- Browser-local draft saving with `localStorage`; no server or API is used.
- Keyboard focus styles, mobile layout, working status messages, and custom favicon.

## Prototype note

The analyzer uses simple phrase matching in the browser. Treat its classifications as a first pass and review the source request before sharing the brief. Drafts stay in the current browser profile.
