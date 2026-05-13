<div align="center">

# Packagr

An Adobe After Effects CEP extension for organizing and packaging imported assets into a self-contained project folder.

</div>

## What It Does

`Packagr` is a dockable After Effects panel with a compact dark UI modeled after the local `rdztools` project. It includes:

- Package Project flow that defaults the package name to the active `.aep` filename
- Package folder creation with `Assets/Video`, `Assets/Audio`, `Assets/Images`, `Assets/Sequences`, `Assets/Other`, and `Renders`
- `.aep` saving into the created project root
- External FootageItem scanning
- Asset copying, sequence copying, duplicate source reuse, relinking, and package `.aep` saving
- Modular frontend, CEP bridge, and ExtendScript backend organization

## Project Structure

```text
src/
  CSXS/manifest.xml
  client/
    index.html
    css/styles.css
    js/
      app.js
      services/cepBridge.js
      state/actions.js
      ui/views.js
      utils/dom.js
  host/
    packagr.jsx
    lib/
      fileUtils.jsx
      json.jsx
      projectPackager.jsx
scripts/
  build.mjs
  dev.mjs
  install-cep.mjs
  package.mjs
  zxp.mjs
```

## Build And Install

Build the CEP extension folder:

```sh
npm run build
```

Install into the local Adobe CEP extensions folder:

```sh
npm run install:cep
```

For iterative development:

```sh
npm run dev -- --watch
```

The dev command rebuilds and syncs `dist/Packagr` to `~/Library/Application Support/Adobe/CEP/extensions/Packagr`. Reload or reopen the panel in After Effects after a sync.

## Manual CEP Setup

If running unsigned during development, enable CEP debug mode:

```sh
defaults write com.adobe.CSXS.11 PlayerDebugMode 1
defaults write com.adobe.CSXS.12 PlayerDebugMode 1
```

Restart After Effects and open `Window > Extensions > Packagr`.

## Packaging

Create a distributable zip:

```sh
npm run package
```

Create a signed ZXP:

```sh
ZXP_PASSWORD="your-certificate-password" npm run zxp
```

The signing script uses `/Users/ryder/Desktop/zxp-sign/ZXPSignCmd` and `certs/Packagr.p12` by default. Override with `ZXP_SIGN_CMD` and `ZXP_CERT`.

## Implementation Notes

The ExtendScript backend handles standard imported file footage, image sequences with numbered filenames, duplicate source reuse, missing-source reporting, copy/relink, and package project saving. Before public release, proxy handling, collected font/report generation, and richer post-copy validation would be useful additions.
