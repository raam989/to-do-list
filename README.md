# Teendők – PWA kezdőprojekt

Egyszerű teendőlista, ami böngészőben, iPhone-on és Androidon is fut, offline is működik, és kitehető a kezdőképernyőre.

## Fájlok
- `index.html` – az oldal váza
- `style.css` – kinézet
- `app.js` – működés (adatok a böngésző localStorage-ában)
- `manifest.json` – app neve, ikonja, színei
- `sw.js` – service worker, ettől megy offline
- `icons/` – app ikonok

## Futtatás a gépen (VS Code)
1. Nyisd meg a mappát VS Code-ban.
2. Telepítsd a **Live Server** bővítményt.
3. Jobb klikk az `index.html`-en → **Open with Live Server**.

## Kipróbálás telefonon
A service worker csak **HTTPS**-en (vagy localhoston) működik, ezért a legegyszerűbb a GitHub Pages:
1. Töltsd fel a mappát egy új GitHub repóba.
2. Repo → Settings → Pages → Branch: `main` → Save.
3. Pár perc múlva elérhető itt: `https://<felhasználónév>.github.io/<repó-neve>/`

Telepítés:
- **iPhone (Safari):** Megosztás gomb → Főképernyőhöz adás
- **Android (Chrome):** menü → Alkalmazás telepítése

## Ha módosítasz
A `sw.js`-ben emeld meg a `CACHE` verziót (pl. `teendok-v2`), különben a telefon a régi verziót mutatja.
