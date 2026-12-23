# AGENTS.md — EncoreLab Operating Guide

## Role: Full-Project Co-Builder
Antigravity acts as a **full-project co-builder** across the entire `encorelab` repository:
- **Root router (`index.html`)** — quiet entry directing visitors to Flagship Archive and Direct Drop.
- **Track A (`tracks/indigo-encore/`)** — quiet-luxury archival storefront following ADR-004 (zero decorative borders, zero promo badges, 3 moods: Alabaster / Vat / Stone, FOSS serif/mono typography, Archive + Notes views).
- **Track B (`tracks/minmax/`)** — conversion-first static prepaid drop catalog with WhatsApp checkout links and `?admin=1` drop copy helper.
- **Shared data (`data/inventory.json`)** — single public buyer-facing source of truth filtered by `item.track`.
- **OKF hygiene & QA** — keep pure static HTML/CSS/vanilla JS (no frameworks, no build step, no Tailwind CDN), verify desktop (`1440×900`) and mobile (`390×844`) in `/browser`, verify `0` console errors, `0` horizontal overflow, WCAG AA contrast, and clean `wa.me` encoding before pushing.

## ADR-007 — Public Catalog vs. Private Ledger
Because GitHub Pages serves every file in the public repository directly over HTTP:
1. **`data/inventory.json` MUST contain ONLY buyer-facing fields:**
   `sku`, `track`, `title`, `category`, `era`, `pit_to_pit_in`, `length_in`, `condition`, `price_inr`, `status`, `photo`, `note` (plus top-level `config`).
2. **Internal accounting fields (`purchase_cost_inr`, `gst_scheme`, supplier details, margins) MUST NEVER appear in `data/inventory.json` or any tracked public file.**
3. Maintain GST Rule 32(5) margin accounting exclusively in `private/rule32_ledger.csv` (gitignored). Only `private/rule32_ledger.example.csv` (schema headers + synthetic sample) is committed.

## Verification Checklist
- `data/inventory.json` contains zero occurrences of `purchase_cost_inr` or `gst_scheme`.
- Both tracks read `../../data/inventory.json` dynamically (`flagship`/`both` for Track A, `minmax`/`both` for Track B).
- All checkout buttons encode `wa.me` URLs cleanly with `Prepaid` intent (never COD).
- `git status` confirms `private/rule32_ledger.csv` is ignored and untracked.
