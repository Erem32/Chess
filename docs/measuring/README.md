# Mouse tracking data

`lc-advanced1.txt` is the original recorded session. The following five files are synthetic examples generated from its movement fragments and timing patterns. They are not recordings of participants.

- `lc-beginner1.txt`
- `mi-beginner1.txt`
- `mat-beginner1.txt`
- `mi-advanced1.txt`
- `mat-advanced1.txt`

Each file uses the original JSON array format with `timeMs`, `x` and `y` fields. The generated examples reorder and vary movement fragments and timings, with coordinates between zero and the maximum values observed in the original file. Each contains at least as many samples and covers at least as much elapsed time as the original. The labels match the requested filenames and do not establish how beginners or experienced players actually behave.

The recording contains mouse-movement samples only. It does not identify clicks, visited pages, screen dimensions or task outcomes. Do not treat the synthetic files as usability-test evidence.
