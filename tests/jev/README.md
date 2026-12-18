# Jev's thresholds

33 written faults and 20 pairs of faults, each asked twice to `jev-1.14.0`. The results set the thresholds for Jev in the flow (the `cfg` variables, see [Change it](../../README.md#change-it)). All faults are made up.

Run the commands in this folder, with Python 3 and Node 22.18 or newer:

```bash
python cases.py      # writes cases.json
node bodies.mjs      # the flow's own questions for each case, in bodies.json
python ask.py 1 2    # asks Jev and writes answers1.json and answers2.json; costs Jev calls
node rules.mjs       # the old and the new rules on those answers
python show.py       # all answers in one table
```

- "new" are the rules in the flow now, "old" those before this measurement. `rules.mjs` runs them as when there is no screenshot, so the thresholds for asking Gemini Decision 1 and for its answers were not measured.
- `ask.py` needs `UIP_CLI` (the path of `@uipath/cli/dist/index.js`) and `JEV_CONNECTION` (the id of the TypeSafe connection). The other steps use the saved answers.
- `first-pairs1.txt` and `first-pairs2.txt` hold the scores of an earlier set of 14 pairs. `rules.mjs` counts them too.
