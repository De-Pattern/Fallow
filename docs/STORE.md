# Listing Fallow (a kit)

What is here to put Fallow on a storefront as a free product, and on a site beside other things. The product itself has to be made from the storefront's own account.

## The file to give away

`release/Fallow-win64.zip` (about 233 MB; made by `npm run build && npm run pack`, which writes the folder and the zip, not kept in the repository). Unzipped it is a folder with `Fallow.exe` in it: nothing to install, no network needed, the recorder as its icon, F11 for full screen. Kept games stay on that machine. Windows 10 or 11, 64-bit; a real graphics card is best.

It is not signed, so Windows will show "Windows protected your PC" the first time: More info, then Run anyway. Signing needs a certificate bought from an issuer.

## Product text

**Name:** Fallow

**Price:** 0 (or "pay what you want" from 0)

**One line:** A field recording game for sound designers.

**Description:**

> Fallow is a field recording game. A wet, grey country, years after people left, that is almost the one you know. You walk it with a handheld recorder and a small dog, make everything in it sound, record what you make, and work it into music.
>
> Nothing in it is a sample. Every sound is made as you go, from what a thing is made of, how big it is and what you do to it: where you hit it, how hard, what with, whether your hand stays on it.
>
> - A recorder you hold, aim and set down, that is always listening
> - A camp of machines: a cassette four-track, a sampler with a step sequencer and recorded knob movements, a reel-to-reel whose tape you pull by hand and set alight into grains, an old radio receiver
> - Things out of doors that keep time by themselves: a stream whose stones are notes, lines in the dirt, spider webs, cairns that loop, patch cables driven by wind and fire
> - Water to drum on, and a forest of old trees that is a modular synthesizer
> - Save your takes, tape and patterns as WAV files
>
> Windows, 64-bit. Best heard on headphones. Free. It also runs in a browser at https://de-pattern.github.io/Fallow/

**Cover:** `docs/Fallow.png` (1672 by 941). **Thumbnail:** `public/icon-512.png`.

## On a site, beside the other things

The recorder in the rain is a page of its own, published with the game:

`https://de-pattern.github.io/Fallow/card.html`

Put it in a frame wherever the other models sit:

```html
<iframe src="https://de-pattern.github.io/Fallow/card.html" title="Fallow: the recorder in the rain"
        style="width:100%;aspect-ratio:3/2;border:0;background:transparent" loading="lazy"></iframe>
```

In its address: `?bg=0b0d0e` gives it a background colour (without it, it is see-through and takes the page's own); `?rain=0` to `2` is how hard it rains; `?spin=0` holds it still; `?rec=0` puts the lamp out. The recorder by itself as a model is `public/card/recorder.glb` (made from the game's own recorder by `npm run icons`), if a site would sooner draw it in its own way.

## Not made

An Android package. The game runs in a phone's browser and can be added to the home screen from there (it has an icon and a manifest now); a real package would be that same page in a wrapper, and is for later.

## Where it is listed

- The product: https://depatterning.gumroad.com/l/fallow (free, pay what you want from zero). Its download is `release/Fallow-win64.zip`; upload a new zip there when the program is rebuilt.
- The store's home page lists it first, with the recorder in the rain drawn in the page's own line style. That page is custom HTML kept by Gumroad: `gumroad pages pull profile`, edit, `gumroad pages preview <file>`, `gumroad pages push profile <file>`. Copies of the page before and after Fallow was added, and the script that added it, are in `release/landing/` (not in the repository).
- `docs/store-thumb.png` is the product's square thumbnail (the recorder icon at 1024 px).
