<div align="center">

# Packagr

[![After Effects](https://img.shields.io/badge/After%20Effects-Plugin-9999FF?style=for-the-badge&logo=adobeaftereffects&logoColor=white)](https://www.adobe.com/products/aftereffects.html)
[![Version](https://img.shields.io/badge/Version-0.1.0-111827?style=for-the-badge)](https://github.com/ryduzz1/Packagr)

An After Effects CEP extension for automatically organizing, consolidating, and relinking project assets into a clean self-contained folder structure.

Created by `ryduzz`.

</div>

## What It Does

`Packagr` is a project packaging utility for After Effects focused on keeping every `.aep` and its imported media in one predictable place.

It creates a Packagr project folder beside the current After Effects project, moves the `.aep` into that folder, builds an organized asset structure, copies imported footage into the right folders, relinks the project, and keeps new imports consolidated while Packagr is running.

## Features

### Project Packaging

- Create a Packagr folder from the active saved `.aep`
- Move and reopen the project from inside the new Packagr folder
- Build a standard project structure with `Assets` and `Renders`
- Automatically save the relinked project after packaging
- Detect when a project is already Packagr-ready

### Asset Consolidation

- Copy imported footage into `Assets/Video`, `Assets/Audio`, `Assets/Images`, `Assets/Sequences`, or `Assets/Other`
- Relink After Effects FootageItems to the copied Packagr assets
- Reuse copied files when multiple items reference the same source
- Copy numbered image sequences into sequence folders
- Scan for missing footage references

### Automation

- Auto-move newly imported external assets into the Packagr structure while the panel is open
- Optional After Effects startup watcher for saved projects
- Optional setting to convert saved non-Packagr projects into Packagr projects automatically
- Shared settings between the panel and startup watcher

## Build And Package

Build the CEP extension folder:

```sh
npm run build
```

Build and install the extension into the local Adobe CEP extensions folder for testing:

```sh
npm run install:cep
```

Create a distributable zip from a fresh build:

```sh
npm run package
```

Create a signed ZXP from a fresh build:

```sh
ZXP_PASSWORD="your-certificate-password" npm run zxp
```

If `npm` is not available but Node is installed, run the package script directly:

```sh
node scripts/package.mjs
```

The local install command copies `dist/Packagr` to `~/Library/Application Support/Adobe/CEP/extensions/Packagr`. The zip package is written to `release/Packagr-<version>.zip`. The signed ZXP is written to `release/Packagr-<version>.zxp`. Generated `dist/` and `release/` output is intentionally ignored by git.

The ZXP script uses `/Users/ryder/Desktop/zxp-sign/ZXPSignCmd` and `certs/Packagr.p12` by default. Override those paths with `ZXP_SIGN_CMD` or `ZXP_CERT` if needed. To timestamp the signature, pass `ZXP_TSA_URL`.

## Manual CEP Install

For local testing on macOS, run `npm run install:cep`.

To install a zip manually, unzip the release package and place the `Packagr` folder in the Adobe CEP extensions directory for your platform.

Common extension directories:

- macOS: `~/Library/Application Support/Adobe/CEP/extensions/`
- Windows: `%APPDATA%\Adobe\CEP\extensions\`

After copying the folder, restart After Effects and open `Window > Extensions > Packagr`.

## Unsigned Extension Setup

If installing from the zip instead of a signed ZXP, enable unsigned CEP extensions before After Effects will load the panel.

On macOS, enable CEP debug mode for the relevant CSXS versions:

```sh
defaults write com.adobe.CSXS.11 PlayerDebugMode 1
defaults write com.adobe.CSXS.12 PlayerDebugMode 1
```

Restart After Effects after changing CEP settings.

## Distribution

The package can be distributed as the generated zip with unsigned-install instructions, or as the signed ZXP for a smoother public install path.
