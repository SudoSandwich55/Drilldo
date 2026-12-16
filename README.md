# Drilldo+

This is an experimental testing platform made by Brno University of Technology students from the Faculty of Electrical Engineering and Communications.

Simply upload your questions in the format shown [here](https://github.com/SudoSandwich55/Drilldo/blob/main/questionTemplate.json) and test to your heart's content.

This application leverages the Browser's Local Storage to enable data persistence across sessions, which means that question sets will be saved across refreshes but no data is sent anywhere, it's purely localized.

## Question format

A question set is a JSON file with a list. Each item is either a question, or a category holding its own list of questions. [questionTemplate.json](questionTemplate.json) shows every option below.

```json
[
  { "category": "Elektro", "questions": [ { "number": 1, … }, { "number": 5, … } ] },
  { "category": "Typografie", "questions": [ { "number": 2, … } ] },
  { "number": 4, "question": "Drilldo", … }
]
```

A question has these fields:

| Field | Required | Meaning |
| --- | --- | --- |
| `number` | yes | Number of the question, unique within the set |
| `question` | yes | Question text. TeX works between `\\(` and `\\)` (backslashes are doubled in JSON) |
| `answers` | yes | List of answers: `{ "text": "…", "correct": true }`. For `input`: the accepted answers `{ "label": "U =", "text": "8000 V", "tolerance": 10 }`, see below |
| `type` | no | `multi` (default), `single`, `order`, `input` or `flashcard` |
| `grading` | no | How an `order` question is scored, default `absolute` (see below) |
| `explanation` | no | Explanation shown together with the correct answers |
| `image` | no | Image as a data URL, the editor fills it in |
| `explanationImage` | no | Image shown with the explanation (after evaluation), a data URL or a link |

### Categories

Put questions inside `{ "category": "Name", "questions": [ … ] }` to group them. Explore can then show all questions or one category, and the test setup lets you pick the categories to test from (all of them by default). Questions listed directly in the file, outside a category, are shown as "Uncategorized" in a set that uses categories. A plain list of questions, as in older files, works as before: no categories and no category choice. Question numbers stay unique across the whole file.

### Question types

| `type` | In a test | Points |
| --- | --- | --- |
| `multi` | Select any number of answers | Like Moodle: each selected correct answer +1/k, each selected wrong one −1/k (k = number of correct answers), between 0 and 1 |
| `single` | Selecting an answer clears the previous one | 1 for the correct answer, otherwise 0 |
| `order` | Put the items in order with ▲▼ or <kbd>Alt</kbd>+<kbd>↑</kbd>/<kbd>↓</kbd> | By `grading` |
| `input` | Type the answer into a field, or into several labelled fields | Each field is right when it matches one of its answers; the point is split evenly between the fields |
| `flashcard` | Show the answer (button, <kbd>Enter</kbd> or <kbd>Space</kbd>), then grade yourself (<kbd>1</kbd>–<kbd>3</kbd>) | Didn't know 0, partly 0.5, knew it 1 |

For `order`, list the answers **in the correct order** and leave out `correct`. The test shuffles them and never shows them already in the correct order. The "maximum number of answers" setting doesn't apply to `order`, every step is kept.

### Typed answers (`input`)

Every answer in the list is accepted, `correct` doesn't apply. Like Moodle's Numerical and Short answer questions:

- **A number with a unit**, e.g. `"8000 V"`: the number may be written in any notation (`8000`, `8 000`, `8e3`, `8E+3`, `8*10^3`, `8·10^3`, decimal point or comma) and the unit with any SI prefix, so `8 kV` and `0,008 MV` are right too. The unit has to match and is case sensitive, because the prefixes are (`mV` is not `MV`). A number written without a unit only accepts no unit.
- **`tolerance`** (optional) is the allowed absolute error in the answer's units: `{ "text": "2,55 mA", "tolerance": 0.01 }` accepts 2,54 to 2,56 mA, also written as 0,00255 A.
- **Text**, e.g. `"kuželka"`: compared regardless of case and of spaces at the ends.
- **`label`** (optional) asks for several values in one question, e.g. a current and a voltage. Answers with the same label are variants of one field, each label makes its own field with the label in front of it, in the order the labels first appear. Each field is worth the same share of the point, so one of two right fields gives 0.5. Answers without a label make one field without a label. TeX works in the label too.

```json
{
  "number": 9,
  "question": "Find the current and the voltage across R2",
  "type": "input",
  "answers": [
    { "label": "\\(I\\) =", "text": "40 mA" },
    { "label": "\\(U_2\\) =", "text": "8 V" }
  ]
}
```

Write one variant per notation only when the variants differ in something else, e.g. two acceptable results. In the editor the field before each answer is the label and the ± field after it is the tolerance.

### Flashcards (`flashcard`)

For questions with no single right wording, like Anki: the answers are the model solution (each one a paragraph, `correct` doesn't apply), hidden until you ask for it. Then you grade yourself: *Didn't know*, *Partly* or *Knew it*. In practice with FSRS the grade schedules the question (Again, Hard, Good) and is checked right away. Evaluating without a grade counts as *Didn't know*.

```json
{
  "number": 10,
  "question": "Explain what a transistor is used for",
  "type": "flashcard",
  "answers": [{ "text": "As a switch or an amplifier: a small base current controls a large collector current." }]
}
```

### Grading of `order` questions

The same grading types as Moodle's Ordering question. n = number of items.

| `grading` | Moodle name | Score |
| --- | --- | --- |
| `absolute` (default) | Absolute position | items in the correct position / n |
| `allOrNothing` | All or nothing | 1 only for the completely correct order |
| `relativeToCorrect` | Relative to correct position | each item scores (n − 1) − its distance from the correct position, total / n·(n − 1) |
| `nextExcludeLast` | Relative to the next item (excluding last) | items directly followed by their correct next item / (n − 1) |
| `nextIncludeLast` | Relative to the next item (including last) | as above, and the last item scores when it is last / n |
| `previousAndNext` | Relative to both the previous and next items | correct direct neighbours on both sides (first and last item: correct when at the edge) / 2n |
| `allPreviousAndNext` | Relative to ALL the previous and next items | items correctly before and after each item / n·(n − 1) |
| `longestOrdered` | Longest ordered subset | length of the longest subsequence in the correct order, not necessarily adjacent, at least 2 items / n |
| `longestContiguous` | Longest contiguous subset | the same, but the items must be adjacent / n |

Example: the order 2, 1, 3, 4 (first two swapped) scores 0.5 with `absolute`, 0 with `allOrNothing` and 0.75 with `longestOrdered`.

### Mistakes in the file

Sets are usually written by hand, so loading is forgiving. An unknown `type` or `grading`, a missing `number` or `answers`, a category name that isn't text, or `"correct": "true"` written as text is replaced by the default value, and the app lists every replacement after loading. A file that is not a list of questions is not loaded at all and the current set stays.

## Test settings

A test always shuffles its questions and their answers. To go through the set in order, use [Practice](#practice) without FSRS.

| Setting | Meaning |
| --- | --- |
| Categories in the test | Shown for a set with categories, all of them by default |
| Number of questions | How many questions the test has, all of them by default |
| Max answers shown per question | Answers are trimmed to this number, at least one correct is kept. `0` = all. Doesn't apply to `order` and `input` |
| Prefer questions where I make mistakes | Questions never tested come first, then those with the most mistakes |
| Evaluation | At the end of the test, or after each question with immediate feedback |

After the test, the results let you review the answers, try the same questions again or practise only the ones you got wrong. Statistics (how often each question was answered correctly) are kept in the browser and can be downloaded, then loaded again on the home page. *Reset statistics* in the ⋯ menu zeroes them for the loaded set.

## Practice

Explore has three views: **List** and **One by one** show the questions with their correct answers, **Practice** hides them like a test where nothing is at stake. You answer, press *Evaluate*, see whether it was right together with the explanation, and go on. Answers are shuffled and each question starts clean every time it comes up. Search and the category filter apply to practice too. The answers count in the statistics, just like in a test, and the statistics decide which new questions FSRS asks first.

| Spaced repetition (FSRS) | Which question comes next |
| --- | --- |
| On (default) | [FSRS](https://github.com/open-spaced-repetition/ts-fsrs) schedules every question by your answers: a wrong answer comes back in minutes, a partly right one a little later, a right one after hours and then days. Due questions come first, the most overdue first, then new ones, those with the most mistakes in the statistics first. With nothing due you keep practising ahead. Above the question you see how many are due and how many are new, after evaluating when the question comes back |
| Off | The questions go in order of their number, round and round, from where browsing one by one stopped |

The schedule is kept in the browser for each set, by question number. *Reset FSRS schedule* in the ⋯ menu starts the set's schedule over, for example before an exam or after the questions were renumbered. The statistics stay.

## Keyboard shortcuts

| Where | Key | Action |
| --- | --- | --- |
| Test, practice | <kbd>↑</kbd> / <kbd>↓</kbd> | Move between the answers |
| Test, practice | <kbd>Space</kbd> | Select / deselect the highlighted answer |
| Test, practice, Explore one by one | <kbd>←</kbd> / <kbd>→</kbd> | Previous / Next button |
| Test, ordering question | <kbd>Alt</kbd>+<kbd>↑</kbd> / <kbd>Alt</kbd>+<kbd>↓</kbd> | Move the highlighted item up / down |
| Test, question with several answer fields | <kbd>Enter</kbd> | Next field; in the last one Enter works as below |
| Test evaluated after each question, practice | <kbd>Enter</kbd> | Evaluate the question, press again for the next one |
| Test, evaluated at the end | <kbd>Enter</kbd> | Next question (your answers are kept) |
| Explore, one by one | <kbd>Enter</kbd> or <kbd>Space</kbd> | Next question |

Shortcuts are off while you type in a field (e.g. search), except <kbd>Enter</kbd> in the answer field of an `input` question. When a button has focus, for example after clicking it, <kbd>Enter</kbd> and <kbd>Space</kbd> press that button instead.

## Project structure

```sh
.
├── data # Included question sets
├── docs # Build output, used for GitHub Pages
└── drilldo # Vue 3 project
    ├── public # Static files
    │   └── data -> ../../data # Do not touch, symlink to data
    └── src # Source code
        ├── assets # Static assets
        ├── components # Vue components
        ├── router # Vue Router
        ├── stores # Pinia stores
        └── views # Vue views
```
