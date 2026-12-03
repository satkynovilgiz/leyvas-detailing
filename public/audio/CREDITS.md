# Audio credits

Every sound on this site is **original and synthesized in code** with the Web Audio API
(`src/audio/synth/`). No recordings, samples or downloaded assets are used, so there is
nothing to license or attribute.

The `.webm` (Opus) and `.mp3` files in this folder are offline renders of that same code.
Phones play the `.mp3` files (no live synth there); desktops generate everything live and
only fall back to the files when a browser has no Web Audio support.

To regenerate them after changing a sound: run `npm run dev`, open
`http://localhost:5173/sound-test`, click **Enable audio**, then **Export all**.
