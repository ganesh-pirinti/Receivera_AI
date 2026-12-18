# Receivra AI — Website & Interactive Concept Prototype

> **Get paid for the work you've already done.**  
> *Turn payment friction into payment readiness.*

Receivra AI is a concept-stage FinTech startup participating in the **IIT Madras Startup Series (E-Cell IIT Madras · 2026–27)**. This repository contains the startup landing website and an interactive concept prototype dashboard demonstrating pre-dispute 3-way invoice reconciliation for micro and small businesses.

## Key Features

- **Editorial FinTech Landing Website**:
  - Cinematic charcoal (`#101318`), deep graphite (`#191D23`), warm ivory (`#F5F2E9`), and metallic gold (`#D4AF37` / `#C5A572`) design system.
  - Problem statement backed by cited MSME Samadhaan & Udyam statistics (PIB June 2026 PRID 2278107; PIB May 2026 Note 158608).
  - Pre-dispute positioning matrix, 3-pillar solution (`Verify · Resolve · Preserve`), 4-stage workflow (`Capture → Reconcile → Resolve → Evidence`), Target Market, Proposed Subscription Pricing (`₹999/mo` Starter, `₹2,499/mo` Business — subject to validation), and Founding Team.
- **Interactive Concept Prototype Dashboard** (no login required):
  - **Overview**: Sample portfolio metrics and active transaction selector.
  - **Upload Documents**: Local drag-and-drop for `.csv` and `.pdf` files, CSV field parser, manual PDF field-entry form, and `Load Sample Documents`.
  - **Invoice Verification**: Rule-based 3-way comparison (Purchase Order vs Delivery Note vs Invoice) with editable fields and real-time discrepancy calculation.
  - **Discrepancies**: Inline invoice correction, delivery acceptance confirmation, source-grounded clarification draft generation, local human approval, and gated resolution (prevents resolving if underlying mismatches remain).
  - **Evidence Records**: Downloadable **PDF** and **CSV** audit evidence reports generated client-side.
  - **Settings**: Workspace theme preference, demo preferences, and local storage reset.

## Tech Stack

- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS v4**
- **Framer Motion**
- **Lucide React**
- **jsPDF** (client-side PDF evidence report export)

## Local Setup

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

## Production Build

```bash
npm run build
npm run preview
```

## Deploying to Vercel

This project includes `vercel.json` for single-page application routing.

1. Push this repository to GitHub/GitLab/Bitbucket, or install the Vercel CLI (`npm i -g vercel`).
2. Run `vercel` in the project root (or import the repository in the Vercel Dashboard).
3. Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`.

## Transparency Notice

Receivra AI is currently at the **concept stage**. The dashboard is an **Interactive Concept Prototype** using sample data and deterministic rule-based comparison logic in the browser. Proposed AI document extraction and accounting integrations are planned for pilot validation.
