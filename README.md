# Drilldo

This is an experimental testing platform made by Brno University of Technology students from the Faculty of Electrical Engineering and Communications.

Simply upload your questions in the format shown [here](https://github.com/SudoSandwich55/Drilldo/blob/main/questionTemplate.json) and test to your heart's content.

This application leverages the Browser's Local Storage to enable data persistence across sessions, which means that question sets will be saved across refreshes but no data is sent anywhere, it's purely localized.

## Keyboard shortcuts

| Where | Key | Action |
| --- | --- | --- |
| Test | <kbd>↑</kbd> / <kbd>↓</kbd> | Move between the answers |
| Test | <kbd>Space</kbd> | Select / deselect the highlighted answer |
| Test, Explore one by one | <kbd>←</kbd> / <kbd>→</kbd> | Previous / Next button |
| Test, evaluated after each question | <kbd>Enter</kbd> | Evaluate the question, press again for the next one |
| Test, evaluated at the end | <kbd>Enter</kbd> | Next question (your answers are kept) |
| Explore, one by one | <kbd>Enter</kbd> or <kbd>Space</kbd> | Next question |

Shortcuts are off while you type in a field (e.g. search). When a button has focus, for example after clicking it, <kbd>Enter</kbd> and <kbd>Space</kbd> press that button instead.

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
