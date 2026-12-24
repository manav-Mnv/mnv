# mnv

Personal site of Manav Sinh (mnv). Swiss poster system: paper, ink, Swiss red, one colour per project.

- `/` Home: kinetic name, hairline graph, selected work with cursor-following posters.
- `/work/` Index of every public project (list and grid), plus case studies for Hound, LUME, Fragments and The Room.
- `/about.html`, `/contact.html`.
- `/model/` mnv.model, the Lab: a small language model trained on Manav. Next-token prediction with temperature,
  a branch graph of every sentence it can write, the projects in 3D embedding space, the path as a loss curve,
  a model card, and streamed answers.

Static HTML with no framework. Pages are generated from the project data in `_src/build.py`:

    python3 _src/build.py

`assets/site.css` and `assets/site.js` are shared by every page; `assets/lab.js` loads only on the Lab.
Lenis (smooth scroll) is bundled in `vendor/`.
