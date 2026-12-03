# To-do

**(HUN below / HUN lentebb)**

A simple, fast to-do list web app for phones, tablets and desktop browsers. It is built to be used as an installed app (PWA). Everything stays on your device: there is no server, no account and no tracking.

**Open the app:** https://raam989.github.io/to-do-list/

<p>
  <img src="screenshots/list-dark.png" width="200" alt="Task list, dark mode">
  <img src="screenshots/card-open.png" width="200" alt="Open task with a note and photos">
  <img src="screenshots/list-light.png" width="200" alt="Task list, light mode">
  <img src="screenshots/settings.png" width="200" alt="Settings">
</p>

## Features

- **Quick adding.** The input field sits at the bottom of the screen, within easy reach of your thumb.
- **Grouped by day.** Tasks are grouped into Today, Yesterday and Earlier, newest first. Each group shows how many tasks are done.
- **Done vs. deleted.**
  - Tap a task's name to mark it done. It stays in the list, crossed out, with a green check.
  - Deleted tasks go to **History**, where you can restore them or delete them for good.
- **Swipe gestures on phones.** Swipe right to mark a task done, swipe left to delete it. Every delete can be undone for 8 seconds.
- **Notes and photos.** Open a task card to rename it, add a note or attach photos.
  - Links in notes become tappable.
  - Photos come from the camera or the gallery and are shrunk automatically to save space.
  - Tap a photo to view it full screen, with zoom.
- **Search** across task names and notes.
- **Hide or clear done tasks** with one tap.
- **Themes.** Five color themes (Indigo, Default, Orange, Red, Purple), each with light and dark mode. The app can also follow your system setting.
- **Languages:** English, Hungarian and German. The app picks your system language by default.
- **Backup.** Export everything (tasks, notes and photos) into one file, and import it on another device. The app gently reminds you if you have not made a backup for a while.
- **Works offline.** Once opened, the app works without an internet connection.

## Install it as an app (recommended)

The app works in any modern browser, but it is best used installed on your home screen:

- It opens full screen, like a native app, and works offline.
- **On iPhone/iPad, the data of an installed app is better protected.** Safari may clear the storage of websites that are not used for a while; installed apps are much safer.

How to install:

- **iPhone / iPad (Safari):** tap the Share button, then **Add to Home Screen**.
- **Android (Chrome):** open the menu (⋮) and tap **Install app** (or **Add to Home screen**).
- **Desktop (Chrome, Edge):** click the install icon in the address bar.

## Your data

- All tasks and photos are stored only in your browser on this device (IndexedDB). Nothing is uploaded anywhere.
- There is no sync between devices. Use **Export** and **Import** in Settings to move your list.
- Browsers can delete stored data in rare cases (for example when the device is low on space), so make an export from time to time. The export file is your backup.

## Tech

Plain HTML, CSS and JavaScript (ES modules), with no frameworks, no build step and no dependencies. It uses a service worker and a web app manifest for offline use and installation.

To run it locally, serve the folder with any static web server, for example:

```sh
python3 -m http.server 8080
```

Then open http://localhost:8080.

## Support

If you like the app, you can support it on [Ko-fi](https://ko-fi.com/twosix989). ♥

---

# To-do (magyar)

Egyszerű, gyors to-do lista webapp telefonra, tabletre és asztali böngészőbe. Telepített appként (PWA) a legkényelmesebb. Minden adat a te eszközödön marad: nincs szerver, nincs fiók és nincs követés.

**Az app megnyitása:** https://raam989.github.io/to-do-list/

## Funkciók

- **Gyors hozzáadás.** A beviteli mező a képernyő alján van, kényelmesen elérhető a hüvelykujjaddal.
- **Napok szerinti csoportok.** A feladatok Ma, Tegnap és Korábbi csoportokba kerülnek, a legfrissebb legelöl. Minden csoport mutatja, hány feladat kész.
- **Kész és törölt feladatok.**
  - A feladat nevére koppintva késznek jelölöd. A listában marad, áthúzva és zöld pipával.
  - A törölt feladatok az **Előzmények** közé kerülnek, ahol visszaállíthatod vagy véglegesen törölheted őket.
- **Húzás telefonon.** Jobbra húzva kész lesz a feladat, balra húzva törlöd. Minden törlés 8 másodpercig visszavonható.
- **Jegyzetek és fotók.** A feladat kártyáját kinyitva átnevezheted, jegyzetet írhatsz hozzá vagy fotót csatolhatsz.
  - A jegyzetben lévő linkek kattinthatók.
  - A fotó jöhet kamerából vagy galériából, és az app automatikusan kisebbre méretezi, hogy kevesebb helyet foglaljon.
  - A fotóra koppintva teljes képernyőn, nagyítva is megnézheted.
- **Keresés** a feladatok nevében és jegyzeteiben.
- **A kész feladatok elrejtése vagy törlése** egy koppintással.
- **Témák.** Öt színtéma (Indigó, Alap, Narancs, Piros, Lila), mindegyik világos és sötét módban. Az app követheti a rendszer beállítását is.
- **Nyelvek:** magyar, angol és német. Alapból a rendszer nyelvét használja.
- **Biztonsági mentés.** Mindent (feladatok, jegyzetek, fotók) egyetlen fájlba exportálhatsz, és egy másik eszközön importálhatod. Ha rég mentettél, az app finoman emlékeztet.
- **Internet nélkül is működik.** Egyszeri megnyitás után offline is használható.

## Telepítsd appként (ajánlott)

Az app bármelyik modern böngészőben működik, de a legjobb a kezdőképernyőre telepítve használni:

- Teljes képernyőn nyílik meg, mint egy rendes app, és offline is működik.
- **iPhone-on és iPaden a telepített app adatai jobban védettek.** A Safari törölheti azoknak a weboldalaknak a tárolt adatait, amelyeket egy ideig nem használsz; a telepített appoknál ez sokkal kevésbé fordul elő.

Telepítés:

- **iPhone / iPad (Safari):** koppints a Megosztás gombra, majd a **Főképernyőhöz adás** pontra.
- **Android (Chrome):** nyisd meg a menüt (⋮), és koppints az **Alkalmazás telepítése** (vagy **Hozzáadás a kezdőképernyőhöz**) pontra.
- **Asztali gép (Chrome, Edge):** kattints a címsorban lévő telepítés ikonra.

## Az adataid

- Minden feladat és fotó csak ezen az eszközön, a böngésződben tárolódik (IndexedDB). Semmi nem kerül fel az internetre.
- Nincs szinkron az eszközök között. A lista átviteléhez használd a Beállításokban az **Exportálás** és **Importálás** gombot.
- A böngésző ritkán törölheti a tárolt adatokat (például ha kevés a hely az eszközön), ezért időnként exportálj. Az exportált fájl a biztonsági mentésed.

## Technika

Sima HTML, CSS és JavaScript (ES modulok), keretrendszer, build lépés és külső függőség nélkül. Az offline működéshez és a telepítéshez service workert és web app manifestet használ.

Helyi futtatáshoz indíts egy egyszerű webszervert a mappában, például:

```sh
python3 -m http.server 8080
```

Utána nyisd meg a http://localhost:8080 címet.

## Támogatás

Ha tetszik az app, a [Ko-fi](https://ko-fi.com/twosix989) oldalon támogathatod. ♥
