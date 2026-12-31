# Contributing

Thanks for helping. There are three ways.

## 1. Report a problem

[Open an issue](https://github.com/rjcuff/nodkin/issues/new). Say what you did, what happened, and which browser and device you used. A picture or a short video helps a lot.

## 2. Add a character

A new character for a pack that is already there is a few lines, because the pack knows how to move it.

1. Open `cast.ts` of the pack, like `src/cats/cast.ts`, and copy one that is close to yours.
2. Give it a short name that no other character has, its own colors, and its own face.
3. Look at it in the Library, in all seven states.

**What gets in:**

- Friendly, and easy to tell apart from the others
- Easy to read at 24 pixels
- Your own drawing

For a whole new pack, open an issue with a sketch first. A pack needs its own way to act out every state, not the moves of another pack.

## 3. Change the code

For anything bigger than a fix, open an issue first, so you don't build something that can't go in. You need Node 22 or newer.

```sh
git clone https://github.com/rjcuff/nodkin.git
cd nodkin
npm install
npm run dev     # the site, on localhost:4410
```

| Folder | What is in it |
| --- | --- |
| `src/cats/`, `src/clouds/`, `src/ghosts/`, `src/marbles/` | The packs: `cast.ts` is who they are, `rig.ts` is how they look and move |
| `src/engine.ts` | The springs that move everything |
| `src/react/`, `src/server/`, `src/vanilla.ts` | What people import |
| `site/` | The website |
| `test/` | The tests |

A pose only says where everything wants to be. Springs take it there, so a state can change at any moment and nothing jumps.

**Before you open a pull request:**

- `npm test` and `npm run build:site` pass
- You looked at it on a phone size, with the keyboard, and with reduced motion turned on
- The package still needs nothing but React
- One change per pull request, with a picture or a short video if you can see it

## License

What you send in becomes part of Nodkin, under the [MIT license](LICENSE).
