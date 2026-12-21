<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="brand/lockup-horizontal-white.svg">
    <img src="brand/lockup-horizontal-black.svg" alt="BoothSync" width="300">
  </picture>
</p>

<p align="center"><b>Multicam DJ sets, cut on every drop.</b></p>

BoothSync is a Mac app for editing DJ sets filmed on several cameras. It syncs every camera to the mixer recording, finds the drops in the music, and builds the multicam edit, cut on the beat with zooms into every drop, plus vertical clips for socials. Premiere Pro opens it finished. Everything runs on your Mac; your footage never leaves it.

<p align="center"><img src="docs/shots/cameras.jpg" alt="BoothSync on a real set: both cameras side by side, the song map with every drop and the cut on one timeline." width="880"></p>

**[See how it works](https://aaron-wickham.github.io/boothsync-releases/)**

## Download

**[Download BoothSync](https://aaron-wickham.github.io/boothsync-releases/)**, or from the [latest release](https://github.com/Aaron-Wickham/boothsync-releases/releases/latest): under **Assets**, the `BoothSync-…-arm64.dmg`.

1. Open the `.dmg` and drag **BoothSync** to **Applications**.
2. Open BoothSync. The first time, if macOS says it can't check the app: **System Settings › Privacy & Security › Open Anyway**.

BoothSync checks for a newer version when it starts, and from **Help › Check for Updates…**. To update, download the new `.dmg` and drag it to Applications over the old one. Your projects stay as they are. BoothSync was called MultiCut: if you have MultiCut, BoothSync brings its projects and settings along the first time it opens, and you can then delete MultiCut.

## What you need

- A Mac with Apple silicon (M1 or newer), macOS 13 or later
- The recording from your mixer, and your camera files
- Premiere Pro, to finish the edit

## About this repository

This repository holds BoothSync's installers and its download page (`docs/`, on GitHub Pages) only; the app's source is private. A new version is published here automatically each time a change lands, numbered `0.1.<build>`.
