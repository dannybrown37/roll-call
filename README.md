# Roll Call

Take attendance from a stack of index cards without sorting them.

Live: <https://dannybrown37.github.io/roll-call/>

1. Add a class once: paste the roster, one name per line.
2. In class, flip through the cards. For each one, type a few letters of the name and press Enter.
3. Press **Done**. The page lists who is absent, sorted by last name. Mark those students in Qwickly.

Names stay in this browser (localStorage). There is no server, no network call, and no AI.

## Keys

| Key    | Action             |
| ------ | ------------------ |
| Enter  | Mark the top match |
| 1–9    | Mark that match    |
| Esc    | Clear the box      |
| Ctrl+Z | Undo the last card |

Tapping a match or a name in the roster also works, so a tablet without a keyboard is fine.

## Develop

```sh
npm install
npm run dev     # local server
npm test        # unit tests (matcher, session)
npm run smoke   # build + browser run-through, screenshots in screenshots/
npm run lint
```
