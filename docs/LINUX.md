# Fallow on Linux

One download for ordinary 64-bit machines, the Steam Deck among them: `Fallow-linux.tar.gz`.

1. Unpack it: `tar -xzf Fallow-linux.tar.gz`, or with the file manager.
2. Open the folder `Fallow-linux-x64` and run **Fallow**. Nothing is installed.

If a double click only shows it as text, right click it, choose Properties, and allow it to run as a program.

On a Steam Deck: switch to the desktop, unpack it, and in Steam choose Games, Add a Non-Steam Game, and pick `Fallow`. The game plays by gamepad.

Kept games are in `~/.config/Fallow`. The game can also be played in a browser with nothing to download: https://de-pattern.github.io/Fallow/

`Fallow` is a few lines that start `fallow-bin`. Where the system refuses a program that was not installed the means to wall itself off (Ubuntu since 24.04 does), they start it with `--no-sandbox`: it would not start otherwise. The game shows only its own files and opens links in your own browser.

It is made and started once on Linux at GitHub (`.github/workflows/linux.yml`, `tools/pack.mjs --linux`), without a graphics card. Nobody has played it on a real Linux machine or a Steam Deck yet.
