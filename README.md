# Note count

A demo plugin for organik, a mobile app for Org mode and Denote notes. It
shows how long the open note is, and it is a small, complete example to copy
when you write your own plugin.

> Organik's plugin system is still being built, and its API may change.

## What it does

When the plugin starts, a message shows the length of the open note:

> Garden plan: 4,078 words

Under **Settings** on the plugin's page you can count characters instead, or add
the reading time. The message shows again after each change.

It asks for one permission, **Read the open note**. It changes no notes and
doesn't use the internet.

## Try it

You can't browse plugins in organik yet, so copy it over from a computer:

1. Build it (below).
2. Make the folder `.organik/plugins/note-count/` in your notes folder, and copy
   `main.js` and `manifest.json` into it.
3. In organik, open a note, then **Settings → Community plugins**. Turn
   community plugins on, then **Note count**.

## Build it

You need Node.js 22 or newer.

```bash
npm ci
npm test
```

This checks the types, makes `main.js`, and runs the tests.

## What's here

| File | For |
| --- | --- |
| `src/main.ts` | The plugin |
| `src/organik-plugin-api.d.ts` | Types for the parts of the API it uses |
| `manifest.json` | Its id, version, permissions and age rating |
| `versions.json` | The oldest organik version each plugin version works with |
| `.github/workflows/release.yml` | Builds and publishes a release |

## Release a version

1. Set the new `version` in `manifest.json` and `package.json`, and add it to
   `versions.json`.
2. Commit, then push a tag that is exactly the version, with no `v`:
   `git tag 1.0.1 && git push origin 1.0.1`

The workflow attaches `main.js` and `manifest.json` to a GitHub release, which
is where organik gets plugins from.

## License

[MIT](LICENSE)
