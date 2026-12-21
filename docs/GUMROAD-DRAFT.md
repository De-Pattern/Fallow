# Gumroad: the page with the iPhone file (21 December 2026)

**Published on 21 December 2026 on the owner's word**, as written below: the iPhone file added, the description's last paragraphs replaced, the iPhone section added to the download page. The six flagged points at the end were shown to him first and stand as notes.

## What is on Gumroad now (noted before anything changes, and before 2.0)

Product `Fallow`, free, https://depatterning.gumroad.com/l/fallow. The download page shows two files, both version 0.20:

| File | Bytes | Shown |
|---|---|---|
| `Fallow-win64.zip` (0.20) | 261,357,212 | yes |
| `Fallow-android.apk` (0.20) | 126,805,066 | yes |
| `Fallow-win64.zip` (0.19) | 261,353,062 | attached, hidden |
| `Fallow-android.apk` (0.19) | 126,803,290 | attached, hidden |
| `Fallow-win64.zip` (0.18) | 261,346,252 | attached, hidden |
| `Fallow-android.apk` (0.18) | 126,800,358 | attached, hidden |

The same 0.20 files are on GitHub under the tag `v0.20` and in `release/` on this computer. The code as it stood before any island work is the branch `pre-island` (and the tag `v0.20`).

## The file list as proposed

| File | Bytes | Note |
|---|---|---|
| `Fallow-win64.zip` | 261,357,212 | unchanged |
| `Fallow-android.apk` | 126,805,066 | unchanged |
| `Fallow-iphone.ipa` | 103,798,546 | new: `release/Fallow-0.20-ios-unsigned.ipa` |

## The description as proposed (the product page)

> Fallow is a field recording game for sound designers. A wet, grey country, years after people left, that is almost the one you know. You walk it with a handheld recorder and a small dog, make everything in it sound, record what you make, and work it into music.
>
> Nothing in it is a sample. Every sound is made as you go, from what a thing is made of, how big it is and what you do to it: where you hit it, how hard, what with, whether your hand stays on it.
>
> A recorder you hold, aim and set down, that is always listening. A camp of machines: a cassette four-track, a sampler with a step sequencer and recorded knob movements, a reel-to-reel whose tape you pull by hand and set alight into grains, an old radio receiver. Things out of doors that keep time by themselves: a stream whose stones are notes, spider webs, cairns that loop, patch cables driven by wind and fire. Water to drum on, and a forest of old trees that is a modular synthesizer. Save your takes, tape and patterns as WAV files.
>
> **Ways to play, all free:**
>
> - **In a browser**, on a computer or a phone, nothing to install: https://de-pattern.github.io/Fallow/
> - **Windows**, 64-bit: download, unzip, run Fallow.exe.
> - **Android** 8 or later: an APK file you install yourself. It is not on Google Play.
> - **iPhone**: an IPA file you install yourself from a computer (sideloading). It is not on the App Store.
>
> Install steps for each are on the download page. The Android and iPhone files are new and have been tried on few phones; if one gives trouble, the browser version is the same game.

## The download page as proposed

**Windows** (unchanged)
64-bit. Unzip it and run Fallow.exe. Windows asks once, because it is not signed: More info, then Run anyway.
[Fallow-win64.zip]

**Android** (unchanged)
Android 8 or later, about 500 MB free while installing. It works without a connection and asks for no permissions. It is not on Google Play, so you install the file yourself:
[Fallow-android.apk]
1. On the phone, download Fallow-android.apk from this page. If the browser warns about this kind of file, choose Download anyway.
2. Open the finished download, or find it in Files, under Downloads.
3. If the phone says it may not install unknown apps, tap Settings, turn on Allow from this source, and go back.
4. Tap Install. If Play Protect steps in, choose Install without scanning, or More details and then Install anyway.
5. Tap Open. The first start takes the longest.

On a Samsung phone that refuses step 4: Settings, Security and privacy, Auto Blocker, off. Turn it back on afterwards.
To update, install the newer file over the old one and your game stays. Removing the app removes the games kept in it.
More help: https://github.com/De-Pattern/Fallow/blob/main/docs/ANDROID.md

**iPhone** (new)
This file is not on the App Store and has not been reviewed by Apple. It is unsigned: you sign and install it yourself, from a computer, with your own Apple ID. That is called sideloading. If you would rather not, the browser version at https://de-pattern.github.io/Fallow/ is the same game; in Safari, Share and then Add to Home Screen keeps it as an icon.
[Fallow-iphone.ipa]
You need: a Windows PC or a Mac, a cable, your Apple ID, and a sideloading tool. Sideloadly is one that is free; it is made by a third party, not by Apple and not by me, and it asks for your Apple ID in order to sign the app, so read its own notes and decide for yourself.
1. On the computer, download Fallow-iphone.ipa from this page, and install the sideloading tool.
2. Connect the iPhone by cable and, on the phone, choose Trust.
3. In the tool, choose the IPA file, enter your Apple ID, and start. It signs the app and puts it on the phone.
4. On the phone: Settings, General, VPN and Device Management, tap your Apple ID, then Trust.
5. On iOS 16 or later, if the app will not open: Settings, Privacy and Security, Developer Mode, on. The phone restarts.
6. Open Fallow. The first start takes the longest.

With a free Apple ID the app stops opening after about 7 days. Connect the phone and install the same file again to sign it afresh; your kept games stay as long as you install over the app and do not delete it. A free Apple ID can have only a few sideloaded apps at once. A paid Apple developer account signs for a year.
It starts on the low picture setting, which is the right one for a phone.
More help: https://github.com/De-Pattern/Fallow/blob/main/docs/IOS.md

## Flagged for the owner: wording I am not sure is safe

1. **Apple's terms on free signing.** Signing with a free Apple ID is a feature Apple provides for people to put apps they are developing on their own devices. Whether a player using it to install someone else's app is within Apple's terms is not something I can tell you; I have not read the current agreement and I am not a lawyer. The draft therefore only states facts (not on the App Store, not reviewed by Apple, you sign it yourself) and does not say Apple permits it. If you want to be careful, the safest listing is the browser version as the iPhone route, with the IPA kept on GitHub only.
2. **Naming a third-party tool.** Sideloadly takes the player's Apple ID and password. Recommending it puts your name beside it. The draft says who makes it and tells the player to decide. You could instead name no tool ("a sideloading tool of your choice").
3. **Gumroad's rules.** I have not read Gumroad's current list of what may be sold or given away. I know of nothing there against a free unsigned app file, but that is from memory, not from their page.
4. **Words left out on purpose:** "iOS app", "App Store" as anything but "not on the App Store", any Apple logo or badge, "approved", "official", "compatible with" claims, and "jailbreak" (this needs none).
5. **How well it is tested.** The iPhone app has been run on one real iPhone (version 0.19) and on a simulator (0.20). Version 0.20 has not been on a real phone. The draft says "tried on few phones"; say if you want it put more strongly.
6. **`docs/IOS.md` says** the iPhone file is not on the store. If this is published, that file and `CLAUDE.md` need the line changed.
