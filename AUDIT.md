# Book and reader audit

Edition: December 18, 2026. Reviewer: the same AI assistant that built this edition; this is not an independent human review.

## Scope and findings

- 50 numbered reading pages, 50 distinct generated illustrations, 50 comprehension questions and 50 discussion responses. Pages 1–45 tell the story; pages 46–50 extend it through reflection and application. The website cover is unnumbered.
- 2,638 words in the passages. Designed for grades 3–5, with inference, motivation, evidence, cause/effect, perspective, theme and practical transfer. No certified Lexile or other reading-level score is claimed.
- Black boy and girl leads, Black adults and classmates. Nia contributes expertise, speaks for herself and can decline repair work. The boy’s dishonest choices are separated from his identity or worth.
- The message includes the cost of maintaining lies, unfair suspicion, delayed help, damaged trust, complete correction, specific apology, proportionate repair, love and patient follow-through. Forgiveness is not presented as an obligation to restore trust immediately.
- Bible principles checked against Ephesians 4:25 and Proverbs 12:22. Wording is paraphrase, not a quotation. Source: https://www.biblegateway.com/passage/?search=Proverbs+12%3A22%2CEphesians+4%3A25&version=NIV

## Corrections made

1. Replaced the brief prototype manuscript with a developed narrative and questions requiring explanation.
2. Removed placeholder art and generated an image for every numbered page.
3. Replaced scenes showing unrelated broken projects or the wrong setting; corrected the accident scene so it does not resemble deliberate pouring.
4. Kept Nia absent during the accident and brought her back with the poster afterward.
5. Corrected Friday-night references to “yesterday” and “tomorrow”; corrected paper described as still wet after a weekend.
6. Added descriptive alternative text instead of image-generation instructions.
7. Added response storage error feedback, input/dialog keyboard guards, swipe direction checks, reduced-motion support and phone-safe one-page behavior.
8. Provided a separately validated PDF download for reliable printing.
9. The first live deployment exposed stale cached prototype scripts/styles. Versioned all three reader assets so new markup loads its matching implementation.

## Automated evidence

Run `node tests/reader.test.cjs` from the repository directory.

82 assertions passed, 0 failed. These are Node VM tests with lightweight DOM stubs, not a browser rendering engine. They check desktop progression and limits; every phone page; reverse navigation; saved progress; invalid saved indices; disabled storage; valid/invalid deep links; swipe direction; vertical-scroll rejection; keyboard controls; input/dialog guards; answer persistence; HTML escaping; glossary; 50-item contents; PDF link; unavailable-speech fallback; and 50 print records.

Additional file validation passed: sequential page IDs 1–50; required fields present; every image path exists; all 50 artwork hashes differ; JavaScript syntax valid. The artwork totals approximately 12.4 MB; only the current spread is rendered in the reader.

PDF validation: exactly 50 letter-size pages. Text extraction confirmed all 50 passages and all 50 questions match the final manuscript. Layout was visually inspected on representative beginning, middle and ending pages. Layout checks also confirmed the text and question blocks fit within the page bounds. The PDF is approximately 10 MB.

## Visual review and limits

All 50 illustrations were reviewed in numbered contact sheets, with individual scene checks during generation. Recurring faces, hair, clothing and classroom palette support recognition. Small details of the miniature garden vary between illustrations; these are interpretive pictures rather than a frame-perfect model simulation.

The published browser checks are recorded below after deployment. Actual iPhone/Safari touch and audio playback need device testing; synthetic swipe checks do not prove real-device behavior. Read-aloud uses installed browser/device voices, so voice quality and availability vary. No screen-reader certification, formal WCAG conformance audit, classroom pilot, human copyedit, print-press proof or commercial sales prediction is claimed. The PDF is not tagged; the HTML reader supplies semantic text and image alternatives.

Private written responses stay in the reader’s browser storage when available. There is no account, analytics service or response submission. Shared-browser users share those locally stored answers. The story and generated art are public in the authorized GitHub Pages repository.

## Published browser results

Verified the completed edition on GitHub Pages in cloud Chrome: cover opens; desktop two-page layout; one-page layout; images load at 1672 pixels wide; next/previous navigation; 50-entry directory; jump to page 50; disabled final Next control; answer entry, save feedback and restoration after leaving/returning; discussion guidance; ten-word glossary; adult guide and correct PDF link. Test answer was cleared afterward.

The cloud browser could not produce a reading voice. Added an explicit speech-error message rather than leaving a silent return to the Read aloud button. Audible narration is not verified on a physical device. Added a skip-link handler so it opens the book from the cover.

No blocking defect remains in the checked reading flows. Limits above remain: this is an assistant-performed content/functional review, not independent educational or accessibility certification.
