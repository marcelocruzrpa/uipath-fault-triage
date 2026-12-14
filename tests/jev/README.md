# Jev's thresholds

33 written faults and 20 pairs of faults, each asked twice to `jev-1.14.0`. The results set the thresholds in the flow. All faults are made up.

```bash
python cases.py      # writes cases.json
node bodies.mjs      # the flow's own questions for each case, in bodies.json
python ask.py 1 2    # asks Jev and writes answers1.json and answers2.json; costs Jev calls
node rules.mjs       # the rules of 1.0.5 ("old") and 1.0.6 ("new") on those answers
python show.py       # all answers in one table
```

- `ask.py` needs `UIP_CLI` (the path of `@uipath/cli/dist/index.js`) and `JEV_CONNECTION` (the id of the TypeSafe connection). The other steps use the saved answers.
- `first-pairs1.txt` and `first-pairs2.txt` hold the scores of an earlier set of 14 pairs. `rules.mjs` counts them too.
