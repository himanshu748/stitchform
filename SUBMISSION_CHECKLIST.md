# Stitchform submission checklist

## Final public status

Checked December 4, 2026: Stitchform is publicly submitted to Kiroween 2026 in Frankenstein. The [Devpost entry](https://devpost.com/software/stitchform), [public repository](https://github.com/himanshu748/stitchform), [browser demo](https://himanshu748.github.io/stitchform/), [1:07 YouTube demo](https://youtu.be/LgJKqV3cvzQ), and [Kiroween build article](https://dev.to/himanshu_748/stitchform-stitching-a-paper-form-back-together-in-the-browser-16g2) are public. The repository is public, MIT-licensed, and keeps `.kiro` at its root.

Remaining honesty limits are final form-qa execution in Kiro, IDE Correctness, real camera and microphone checks, physical-photo OCR, optional hosted providers, student-bonus details, and Social Blitz evidence. The preparation checklist below is historical; those unchecked depth items are not missing basic submission requirements.

## Historical preparation record

The sections below preserve the pre-submission checklist. Where they conflict with the final public status above, the final status is current. Rules reference: [Kiroween 2026 official rules](https://kiroween.devpost.com/rules), read in the earlier in-app-browser session on 2026-11-15; the saved text was re-read for this checklist on 2026-11-17. Recheck the current page before submitting in case it has changed.

Deadline: **4 Dec 2026, 2:00 PM Pacific Time**, equivalent to **5 Dec 2026, 3:30 AM Asia/Kolkata**. Keep the test app free and accessible through **29 Jan 2027, 1:00 PM PT**, the recorded end of judging.

## Category and evidence

- [x] Project direction: **Frankenstein**. OCR → editable field model → English/Hindi answers → checks → PDF → encrypted QR.
- [x] Eleven specs with EARS requirements, designs and tasks in /.kiro/specs.
- [x] Product, tech, structure and form-privacy steering files.
- [x] Three requested hooks plus smoke hook and guard tests are committed. Distinguish observed triggers from configuration/replay in KIRO_USAGE.md.
- [x] form-qa custom agent definition and Context7 MCP configuration.
- [x] Real Kiro hook/MCP smoke evidence and property tests P1-P5.
- [ ] Final form-qa execution in Kiro and unobserved test-on-save/doc-sync trigger evidence. The 17 November attempt with CLI 3.4.0 fired SessionStart but failed with `MONTHLY_REQUEST_COUNT` before review; do not claim Codex execution as Kiro execution.
- [ ] Kiro IDE foundation steering generation and Correctness feature, if used; record only actual execution.
- [x] MIT LICENSE at the repository root; /.kiro tracked and not ignored.
- [x] Pre-existing work and privacy/LLM limits documented in README.
- [x] Local sample → typed answers → PDF → QR → reload/refill journey exercised.
- [x] Keyboard-only sample-to-PDF path, delayed export/cancel paths, wrong-passphrase rejection, voice consent/cancellation with a fake recogniser, and OCR preparation failure exercised in Chromium. These do not establish physical device behaviour.
- [ ] Real camera and microphone checks in English/Hindi; physical-photo OCR, screen reader and low-end-phone check. Do not claim these in the video until verified.
- [ ] Optional Modal live health, auth/CORS and hosted-browser request, only after explicit deployment approval. Not required for the no-LLM judge journey.

## Public deliverables requiring owner approval

- [ ] Owner confirms age/residency and other eligibility requirements in current official rules; team has at most three eligible participants.
- [x] Public GitHub repository is live at [himanshu748/stitchform](https://github.com/himanshu748/stitchform), and GitHub reports the MIT license.
- [x] Public source and assets are available on `main`; `.kiro` is visible at the repository root.
- [x] Static app is public through [GitHub Pages](https://himanshu748.github.io/stitchform/) without an account or API key. Vercel is not required for the submitted judge path.
- [x] Public host and referenced assets returned HTTP 200 in the December 4, 2026 signed-out check. Keep access free and unrestricted until judging ends.
- [x] Public functioning footage is available as the [1:07 YouTube demo](https://youtu.be/LgJKqV3cvzQ), and the Devpost page embeds it.
- [x] Public Devpost copy is live and synchronized to the published no-LLM judge path. Private form-field review cannot be independently verified from the public page.
- [x] Final Devpost submission is public at [devpost.com/software/stitchform](https://devpost.com/software/stitchform).

## Bonuses

- [ ] **Best Student Project (Frankenstein)**: owner confirms every team member currently attends a recognised academic institution. Supply for each: LinkedIn URL **TODO**, student email **TODO**, year/degree **TODO**, school **TODO**. Be ready to provide current-enrolment proof if requested.
- [ ] **Social Blitz**: edit SOCIAL_POST.md with the owner's own favourite Kiro feature and how it changed their approach. Keep #KiroweenHackathon26 at the very beginning. Post during the submission period only after approval, then supply its URL.
- [x] **Bonus Blog**: [published on DEV](https://dev.to/himanshu_748/stitchform-stitching-a-paper-form-back-together-in-the-browser-16g2) with the explicit Kiroween 2026 disclosure; the Devpost bonus selection and article URL were saved.
- [x] **Best Demo**: automatic consideration as described in the recorded rules; no separate bonus submission claimed.
- [x] **Best Ghost of Kiroween Past**: not applicable; owner said they did not register for Kiroween 2025.
- [x] **Best Startup**: not pursued; no founder/startup eligibility asserted.
- [x] **Best Kiro Crew App**: not pursued; no Kiro Crew app was built.

Optional credit request: owner may request the rules' 4,000 Kiro credits by **1 Dec 2026, 12:00 PM PT** and redeem by **4 Dec 2026**. This task did not request credits or alter billing.

## Commands for a later, explicitly approved release

Do not run these merely because they are listed. CLI help was checked for gh repo create and modal deploy. Provider setup links below are the source of truth; first review auth state and costs. Existing origin points to the unrelated local kiro repository, so inspect remotes and use a new name for the public target.

```sh
# Only if GitHub authentication is needed:
gh auth login
# After explicit repository/publication approval; replace YOUR_ACCOUNT:
gh repo create YOUR_ACCOUNT/stitchform --public --source=. --remote=github
# Inspect the target before pushing:
git remote -v
git push -u github stitchform-plan
```

Vercel commands after approval, from the [Vercel CLI docs](https://vercel.com/docs/cli): `npx vercel login`, `npx vercel` for a preview and `npx vercel --prod` for production. Preview deployment is still external publication and needs approval. This task ran none of them.

For optional Modal, the owner first confirms remaining credits and an enforced spend limit, then uses the README's exact-origin configuration and `modal deploy modal/stitchform_llm.py`. If authentication is needed, `modal token new` is the setup command from [Modal getting started](https://modal.com/docs/guide). No token, billing change or deployment was performed here.
