# Lesson template

Start from `index.html` in this folder. It already has the working pattern:

- `<body data-lesson="NN-slug">` — progress key for the Library
- `<link rel="stylesheet" href="../../tools/cite.css">`
- `<script type="application/json" id="citeData">` — quote cards as **strict JSON**
  so `tools/verify_lessons.py` can parse and check them
- `<script src="../../tools/cite.js"></script>` — mounts every
  `<div class="citation" data-cite="source-id"></div>`
- step-through worked problem (`#revealBtn` + `.step` nodes)
- `<span class="check" data-expr="...">shown value</span>` for verified numbers
- quiz buttons with `data-ok` and `.fb` feedback
- fixed bottom nav with a scroll progress bar

Delete the lesson-specific widgets and keep the skeleton. Rename `data-lesson`,
copy its `manifest.json`, fill in `citations` with the source ids you actually used,
then run:

    python3 tools/verify_lessons.py --lesson NN-slug -v
    node tools/smoke_test.mjs
