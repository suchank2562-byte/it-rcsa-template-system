# IT RCSA Template System — Project Instructions

- Whenever modifying `it_rcsa_template_system`, apply the exact same change to both `it_rcsa_template_system.html` and `public/index.html`.
- Do not introduce `localhost` or local dev server URLs in production files.
- Keep `DEFAULT_IT_RISK_OWNER_CATALOG` containing all 10 required agencies (including `ฝ่ายบริหารระบบธนาคาร (SIBS)`, `ฝ่ายพัฒนาระบบสารสนเทศ (None-SIBS)`, and `ฝ่ายพัฒนาธุรกิจดิจิทัล (Mobile)`).
- After verifying every change, commit and push to the connected GitHub repository (or deploy via the connected Vercel/Netlify plugin) so the existing Public URL updates automatically.
- Never claim a commit, push, or deploy succeeded unless the command/tool actually returned success.
