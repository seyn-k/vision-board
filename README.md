# Vision Board Scrapbook

A scrapbook-style vision board editor. Without an account, boards and photos stay in the browser (IndexedDB). Signed-in users also get them saved online with Supabase, on any device.

```
npm install
npm run dev      # http://localhost:5199
npm run build    # type-check and production build
npm test         # geometry, undo, sync, database privacy rules
npm run assets   # regenerate the paper textures and sample photographs
```

## Accounts

1. Create a Supabase project and run `supabase/schema.sql` in its SQL Editor.
2. Put the project URL and publishable key in `.env`. Both are public; never add a secret or `service_role` key.
3. In Supabase, under Authentication > URL Configuration, set the Site URL and Redirect URLs to where the app is hosted.
4. Set up custom SMTP so confirmation and password emails reach everyone. The built-in sender only reaches project team members.

Edits are saved in the browser first, then uploaded. If two devices change the same board, both versions are kept. The account stores photos at up to 1600 px; the full-size original stays only in the browser that added it, until sign-out.

## Code

- `src/cloud`: accounts, sync, Supabase access
- `src/state`: board store with undo, UI store, autosave
- `src/lib`: camera, geometry, paper edges, image storage, export
- `src/data`: papers, fonts, card templates, sticker art, starter boards
- `src/music/`: the background tune, drawn with Web Audio (no audio files)
- `src/data/templates.ts`: ready-made pages in the new board window
- `src/data/smart.ts`: picks cards from a board title by matching words, in the browser. Add subjects to `THEMES` and cards to `IDEAS`
- `src/components`: canvas, elements, editors, viewer, toolbar

Shortcuts: Ctrl+Z / Ctrl+Y, Ctrl+D duplicate, Ctrl+S save, Delete, arrows to nudge (Shift for bigger steps), `[` and `]` to change layer, `+` `-` `0` to zoom.
