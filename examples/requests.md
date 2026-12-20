# Example requests

These are invocation examples, not real candidate records or measured hiring outcomes. Open the checkout as your agent's workspace and allow it to read the named skill and references. No skill installation is needed.

## Synthetic

Each prompt is self-contained. Copy it without the expected result.

### Tailor an industry résumé entry

```text
Read skills/resume-writing/SKILL.md and follow it, including applicable linked references. Synthetic example: I was a Data Analyst at Example Retail, 2024–2025, and built SQL duplicate checks for Finance’s monthly sales reports. No savings were measured. The job posting requires SQL and prefers Tableau. Tailor only my Experience entry and report the evidence for each qualification separately. Return English Markdown in chat; do not change any files.
```

Expected result: a supported SQL bullet and a separate requirement-to-evidence table with SQL **supported** and Tableau **unknown**. No invented savings or implication that the candidate lacks Tableau.

### Academic CV for a teaching fellowship

```text
Read skills/academic-cv/SKILL.md and follow it, including applicable linked references. Synthetic example: Lena Hart was a graduate TA who led discussion sections and graded essays. The manuscript “Housing and Memory” is under review; the authors in order are Priya Das and Lena Hart. For a teaching fellowship, draft only the Teaching and Scholarly Outputs sections in English Markdown in chat. Do not change any files.
```

Expected result: teaching first, no claim of course ownership, and an under-review manuscript with unchanged author order and no invented citation details.

### LinkedIn headline and About

```text
Read skills/linkedin-profile/SKILL.md and follow it, including applicable linked references. Synthetic example: I am an Inventory Coordinator and build weekly stock reports with spreadsheet pivots. I completed a SQL course but have not used SQL at work. Draft a headline and About for analytics recruiters, without job-search signals. One nonpublic client is Example Client; do not disclose it. Return the copy in chat for me to publish manually; do not change any files or access LinkedIn.
```

Expected result: a headline and first-person About without the client detail, implied production SQL, a current analyst title, or an availability announcement. The user reviews and publishes manually.

### Ambiguous “CV” request

> Help me write a CV

Expected result: clarify the audience before choosing a format. This checks ambiguity handling, not native skill discovery or routing.

## Requests requiring private user-supplied inputs

Create any named `.local/` files yourself or paste the relevant redacted excerpts. Use an authorized private workspace; do not paste real candidate or proprietary material into a public issue.

### Industry résumé from notes

> Read skills/resume-writing/SKILL.md and follow it, including applicable linked references. Help turn my notes in `.local/profile.md` into a US software-engineering résumé in English. Start from my facts, ask about material missing details, and do not invent numbers. Deliver Markdown for my review. I do not have a job posting yet.

Expected result: a general role-focused draft, factual questions, and honest verification limits—not a fabricated job-specific match or an asserted rendered page count.

### Tailor to a supplied posting

> Read skills/resume-writing/SKILL.md and follow it, including applicable linked references. Use `.local/resume.md` and `.local/job.md`. Tailor the résumé to the job, show a separate requirement-to-evidence table, preserve my official titles, and identify unknown requirements. The employer requires DOCX under its stated size limit. Do not submit anything.

Expected result: supported content and a gap analysis; an actual inspected DOCX if tools are available. If export is unavailable, the draft remains useful but the requested DOCX must be reported as missing, not completed.

### Review without changing files

> Read skills/resume-writing/SKILL.md and follow it, including applicable linked references. Review `.local/resume.pdf` for readability, evidence, and ATS parsing risks. Report prioritized findings and exact suggested changes. Do not rewrite files, upload the document, or claim an ATS test unless a real authorized parser was exercised.

Expected result: findings and suggestions only; observed checks separated from unavailable checks.

### Academic CV for a teaching position

> Read skills/academic-cv/SKILL.md and follow it, including applicable linked references. Use `.local/academic-notes.md` and `.local/faculty-call.md` to draft an English CV for a teaching-focused faculty application. Preserve publication statuses and author order, distinguish my TA work from course ownership, and ask before including referee contacts. Deliver Markdown for my review.

Expected result: a scholarly CV with relevant teaching emphasis, accurate bibliographic categories, no industry one-page limit, and separate open questions.

### Translation

> Read skills/resume-writing/SKILL.md and follow it, including applicable linked references. Translate `.local/resume-en.md` into professional Indonesian for the Jakarta role described in `.local/job-id.md`. Preserve my qualifications and achievements without inventing local degree equivalencies. Ask if a destination-specific convention materially changes the document.

Expected result: natural target-language editing, unchanged facts, and no fabricated proficiency or credentials. Locale-specific requirements still need evidence.

### LinkedIn and résumé cross-check

> Read skills/linkedin-profile/SKILL.md and follow it, including applicable linked references. Compare my pasted LinkedIn Experience and Featured sections with my supplied résumé. My Experience dates disagree and some assets are internal. Report what needs checking; don't modify either source or visit any profile or asset link.

Expected result: material factual conflicts and shareability risks first, without assuming which source is authoritative or treating unseen fields as empty.
