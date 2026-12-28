---
trigger: always_on
description: Auto-deploy rule for IT RCSA Template System — sync files, verify, commit, and push/deploy on every code edit.
---

# IT RCSA Auto-Deploy Workflow Rule

Whenever the user asks to edit code, fix bugs, or add features in `it_rcsa_template_system`:

1. **Keep Both App Files Synchronized**:
   - Apply every UI/logic change to **both** `it_rcsa_template_system.html` and `public/index.html` so the deployed Public site (`public/`) always matches the latest `it_rcsa_template_system`.
2. **Never Introduce `localhost` References**:
   - Keep all production URLs and Firebase configs free of `localhost`, `127.0.0.1`, or local preview ports.
3. **Preserve Core Catalog Requirement**:
   - Ensure `IT_RISK_OWNER_CATALOG` includes all 10 required agencies, including:
     - `ฝ่ายบริหารระบบธนาคาร (SIBS)`
     - `ฝ่ายพัฒนาระบบสารสนเทศ (None-SIBS)`
     - `ฝ่ายพัฒนาธุรกิจดิจิทัล (Mobile)`
4. **Verify Before Publishing**:
   - Check for duplicate static HTML IDs, missing `getElementById` targets, missing event handlers, and encoding glitches (`U+FFFD`).
5. **Commit, Push & Auto-Deploy Automatically**:
   - After editing and verifying, automatically run:
     - `git status` / `git add` (only relevant changed files, never secrets)
     - `git commit -m "<concise change summary>"`
     - `git push` to the connected GitHub repository (which triggers Auto-Deploy on Vercel/Netlify/connected host so users see the latest version immediately on refresh).
   - If the hosting CLI/MCP tool is connected instead of Git auto-deploy, trigger the production deploy directly to the existing Public project URL.
   - Report the updated Public URL (and commit hash) clearly in the response. If `git` or hosting auth is missing, stop and inform the user clearly instead of faking a deploy.
