# Fallow on Android

The whole game as an app. It works without a connection, asks for no permissions and shows no adverts. It is not on Google Play, so you install it from the file yourself. That takes about a minute.

**You need** Android 8 or later, about 500 MB free while installing, and headphones if you have them. A recent phone with at least 6 GB of memory is best; on an older one it may be slow, or too much.

## Installing it

1. On the phone, download **Fallow-android.apk**. If the browser says this kind of file can be harmful, choose **Download anyway**: it says so about every app that does not come from the Play Store.
2. Open the file: tap the finished download, or find it in **Files**, under Downloads.
3. The phone says it is not allowed to install unknown apps from there. Tap **Settings**, turn on **Allow from this source**, and go back.
4. Tap **Install**. If Google Play Protect steps in, choose **Install without scanning**, or **More details** and then **Install anyway**.
5. Tap **Open**. The first start takes the longest. Wait for "walk in" to appear.

When it is installed you can turn **Allow from this source** off again, and delete the downloaded file.

**On a Samsung phone** where step 4 is refused outright: Settings, Security and privacy, **Auto Blocker**, off. Turn it back on afterwards.

**With a computer instead:** copy the file to the phone over USB, then begin at step 2.

## Playing

The left thumb walks, the right thumb looks, a tap strikes, a held finger scrapes. What you can do to the thing you look at comes up as buttons; the round button has the rest. The phone's back key steps back, and opens the menu.

Pictures, takes, songs and saved games go to **Downloads/Fallow** (on Android 8 and 9, to the app's own folder).

## A newer version

Install it over the old one. Your game stays. Removing the app removes the games kept in it, so first use the menu's **write the game to a file**.

The app and the browser keep their games apart. To bring one over, write it to a file in the browser, then use **read a game from a file** in the app.

## If something is wrong

- **It closes, or says it ran out of memory:** close other apps and start it again.
- **It is slow:** in the menu, settings, set the picture to low.
- **The picture is wrong or nothing loads:** update **Android System WebView** and **Chrome** in the Play Store. The app draws with them.
- **"App not installed":** there is too little space, or an older copy from somewhere else is in the way. Remove that one first.

No Android phone? It also plays in a browser, on a computer or a phone: https://de-pattern.github.io/Fallow/

## Building it

`npm run build`, then `bash android/build.sh` (needs Google's Android tools). `tools/android-sign.mjs` signs it. `.github/workflows/android.yml` says how the two halves meet.
