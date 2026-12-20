# Fallow on an iPhone or iPad

There is an iPhone app, but Apple does not let an app be installed unless it is signed for the phone it goes on. So the file here is **unsigned**, and the program that installs it signs it with your own Apple ID as it goes. It is for your own phone: it is not in the App Store.

It needs iOS 15 or later. It asks for no permission and uses no network. It is about 120 MB.

## What you need

- A Windows PC or a Mac, and the cable for the phone.
- An Apple ID. A free one works.
- [Sideloadly](https://sideloadly.io/) on the computer. On Windows it also wants Apple's own iTunes and iCloud (the ones from Apple's site, not the Microsoft Store); its page says which.

## Installing

1. Download `Fallow-ios-unsigned.ipa` from the [iPhone build](https://github.com/De-Pattern/Fallow/releases/tag/ios-build) page.
2. Plug the phone in. If it asks whether to trust the computer, say yes.
3. Open Sideloadly, drag the `.ipa` onto it, choose the phone, type your Apple ID, and press **Start**. It asks for the Apple ID's password, and for the code Apple sends if you use two steps.
4. On the phone: **Settings › General › VPN & Device Management**, tap your Apple ID under *Developer App*, then **Trust**.
5. On iOS 16 or later, turn on **Settings › Privacy & Security › Developer Mode** (the phone restarts once). The switch only appears after an app like this has been installed.
6. Open Fallow.

## What to expect

- **With a free Apple ID the app stops opening after seven days.** Plug the phone in and press Start in Sideloadly again: it is put back over itself and your kept game stays. Sideloadly can also do this by itself over Wi-Fi if you let it. With a paid developer account it lasts a year.
- A free Apple ID can have three such apps on a phone at a time.
- Play with the phone on its side. The left thumb walks, the right thumb looks, a tap strikes; the red R beside the round button records and stops; the round button in the corner has everything else.
- Sound comes out whatever the mute switch says.
- Pictures (F9 in the menu), takes and songs are put with the app's documents and the phone offers to send each on. They are also in the **Files** app under *On My iPhone › Fallow*.
- The game keeps itself every twenty seconds. If the phone runs short of memory and puts the page out, the app begins it again where it was last kept.

## If it goes wrong

- **"Unable to install" or it closes at once:** check step 4 and step 5.
- **A black screen that stays:** close the app (swipe it away) and open it again. If it stays black, the phone may be short of memory: close other apps.
- **Very slow:** Esc (top left), then settings, and set the picture to low. It starts on low on a phone already.
- **Medium or high never finishes loading:** from 0.20 the next start goes back to low by itself and says so on the title page. (In 0.19 it began again for ever; the cure there was to delete the app and install it again.)
- The app writes what went wrong to `fallow-log.txt` in *Files › On My iPhone › Fallow*.

## What has and has not been tried

The app is built on one of GitHub's Macs and started there on a **simulated** iPhone, which shows that it opens, that the game loads from inside the app and begins, and that a file from the game reaches the app's documents. **It has not been run on a real iPhone by its maker**: how fast a phone draws it, how it sounds, and whether an older phone has the memory for it are not known.

## How it is made

`ios/Main.swift` is the whole app: a web view that answers every file from the app's own bundle. `ios/build.sh` compiles it with Apple's compiler (no Xcode project) and zips it as an `.ipa`; `ios/sim.sh` starts it on a simulator. `.github/workflows/ios.yml` runs both when a tag `ios-v<number>` or the branch `ios-try` is pushed, and leaves the file on the pre-release `ios-build`. The icon is `ios/icon-1024.png`, made by `tools/ios-icon.mjs` from the same recorder as the Windows icon.
