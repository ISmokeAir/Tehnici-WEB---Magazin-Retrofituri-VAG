const express = require('express');
const path    = require('path');
const fs      = require('fs');
const sass    = require('sass');
const sharp   = require('sharp');

const app  = express();
const PORT = 8080;

console.log('__dirname    :', __dirname);
console.log('__filename   :', __filename);
console.log('process.cwd():', process.cwd());
/*
 * __dirname este intotdeauna folderul fisierului curent (index.js),
 * indiferent de unde este rulat procesul. process.cwd() este directorul
 * din care a fost pornita comanda "node" — pot fi diferite daca rulezi
 * procesul dintr-un alt director decat radacina proiectului.
 */

var obGlobal = {
    obErori:    null,
    obGalerie:  null,
    folderScss: path.join(__dirname, 'resurse', 'stiluri'),
    folderCss:  path.join(__dirname, 'resurse', 'stiluri')
};

// ---------- Creare foldere necesare ----------
const vect_foldere = ['temp', 'logs', 'backup', 'fisiere_uploadate'];
for (const folder of vect_foldere) {
    const cale = path.join(__dirname, folder);
    if (!fs.existsSync(cale)) {
        fs.mkdirSync(cale);
        console.log(`Folder creat: ${folder}`);
    }
}

// ---------- Erori ----------
function initErori() {
    const caleJson = path.join(__dirname, 'erori.json');
    const dateJson = JSON.parse(fs.readFileSync(caleJson, 'utf-8'));

    dateJson.eroare_default.imagine = dateJson.cale_baza + '/' + dateJson.eroare_default.imagine;
    for (const eroare of dateJson.info_erori) {
        eroare.imagine = dateJson.cale_baza + '/' + eroare.imagine;
    }
    obGlobal.obErori = dateJson;
}
initErori();

function afisareEroare(res, identificator, titlu, text, imagine) {
    let obEroare = null;
    if (identificator !== undefined && identificator !== null) {
        obEroare = obGlobal.obErori.info_erori.find(e => e.identificator === identificator);
    }
    const sursa       = obEroare || obGlobal.obErori.eroare_default;
    const titluFinal  = titlu   || sursa.titlu;
    const textFinal   = text    || sursa.text;
    const imagineFinal = imagine || sursa.imagine;

    if (obEroare && obEroare.status) res.status(identificator);
    res.render('pagini/eroare', { titlu: titluFinal, text: textFinal, imagine: imagineFinal });
}

// ---------- Compilare SCSS ----------
/**
 * Compileaza un fisier SCSS intr-un fisier CSS.
 * Salveaza o copie de backup (cu timestamp in nume) a CSS-ului vechi inainte de suprascriere.
 * Gestioneaza corect si fisierele cu puncte in nume (ex: stil.frumos.scss → stil.frumos.css).
 * @param {string} caleScss - Calea catre fisierul SCSS (absoluta sau relativa la folderScss).
 * @param {string|undefined} caleCss - Calea catre fisierul CSS de iesire (absoluta sau relativa
 *   la folderCss). Daca lipseste, se foloseste acelasi nume cu extensia .css in folderCss.
 */
function compileazaScss(caleScss, caleCss) {
    const scssAbsolut = path.isAbsolute(caleScss)
        ? caleScss
        : path.join(obGlobal.folderScss, caleScss);

    // Determina calea CSS de iesire
    // Folosim lastIndexOf pentru a gestiona corect fisiere cu puncte in nume (Bonus 4)
    let cssAbsolut;
    if (caleCss) {
        cssAbsolut = path.isAbsolute(caleCss)
            ? caleCss
            : path.join(obGlobal.folderCss, caleCss);
    } else {
        const numeFisier     = path.basename(scssAbsolut);
        const indexUltimPunct = numeFisier.lastIndexOf('.');
        const numeBase       = indexUltimPunct !== -1 ? numeFisier.slice(0, indexUltimPunct) : numeFisier;
        cssAbsolut = path.join(obGlobal.folderCss, numeBase + '.css');
    }

    // Backup CSS vechi cu timestamp in nume (Bonus 3)
    if (fs.existsSync(cssAbsolut)) {
        const backupDir = path.join(__dirname, 'backup', 'resurse', 'css');
        fs.mkdirSync(backupDir, { recursive: true });
        const numeBase    = path.basename(cssAbsolut, '.css');
        const timestamp   = Date.now();
        const numeBackup  = `${numeBase}_${timestamp}.css`;
        try {
            fs.copyFileSync(cssAbsolut, path.join(backupDir, numeBackup));
        } catch (err) {
            console.error(`[SCSS] Eroare la copierea backupului pentru ${numeBackup}:`, err.message);
        }
    }

    // Compilare
    try {
        const rezultat = sass.compile(scssAbsolut, { style: 'compressed', sourceMap: false });
        fs.writeFileSync(cssAbsolut, rezultat.css, 'utf-8');
        console.log(`[SCSS] ${path.basename(scssAbsolut)} → ${path.basename(cssAbsolut)}`);
    } catch (err) {
        console.error(`[SCSS] Eroare la compilarea ${path.basename(scssAbsolut)}:`, err.message);
    }
}

// Compilare initiala a tuturor fisierelor SCSS la pornirea serverului
(function compilareInitiala() {
    const fisiere = fs.readdirSync(obGlobal.folderScss).filter(f => f.endsWith('.scss'));
    for (const f of fisiere) {
        compileazaScss(f);
    }
})();

// Supraveghere automata: recompileaza la modificare/creare
fs.watch(obGlobal.folderScss, (eventType, filename) => {
    if (filename && filename.endsWith('.scss')) {
        console.log(`[SCSS] Modificare detectata: ${filename}`);
        const numeFisier  = path.basename(filename);
        const indexPunct  = numeFisier.lastIndexOf('.');
        const numeBase    = indexPunct !== -1 ? numeFisier.slice(0, indexPunct) : numeFisier;
        compileazaScss(filename, numeBase + '.css');
    }
});

// ---------- Galerie ----------
const ZILE_SAPTAMANA = ['duminica', 'luni', 'marti', 'miercuri', 'joi', 'vineri', 'sambata'];

/**
 * Verifica integritatea datelor din galerie.json (Bonus 5).
 * Afiseaza mesaje de eroare clare pentru probleme gasite.
 * @param {object} dateJson - Obiectul parsat din galerie.json.
 * @param {string} caleGalerieFs - Calea absoluta catre folderul cu imaginile galeriei.
 */
function verificaGalerie(dateJson, caleGalerieFs) {
    let eroriGasite = false;

    // Bonus 5a: verificam daca folderul cale_galerie exista in sistemul de fisiere
    if (!fs.existsSync(caleGalerieFs)) {
        console.error(`[Galerie][EROARE] Folderul specificat in "cale_galerie" nu exista: ${caleGalerieFs}`);
        eroriGasite = true;
    }

    // Bonus 5b: verificam daca fiecare fisier imagine exista in sistemul de fisiere
    for (const img of dateJson.imagini) {
        const caleImg = path.join(caleGalerieFs, img.fisier_imagine);
        if (!fs.existsSync(caleImg)) {
            console.error(
                `[Galerie][EROARE] Imaginea "${img.fisier_imagine}" (${img.nume_poza}) nu exista in sistemul de fisiere! ` +
                `Cale asteptata: ${caleImg}`
            );
            eroriGasite = true;
        }
    }

    if (!eroriGasite) {
        console.log('[Galerie] Verificare galerie.json: OK');
    }
}

/**
 * Incarca datele din galerie.json, le verifica si genereaza versiunile mici/medii cu sharp.
 */
async function initGalerie() {
    const caleJson = path.join(__dirname, 'galerie.json');
    const dateJson = JSON.parse(fs.readFileSync(caleJson, 'utf-8'));
    obGlobal.obGalerie = dateJson;

    const caleGalerieFs = path.join(__dirname, 'resurse', 'imagini', 'galerie');

    // Rulam verificarile (Bonus 5)
    verificaGalerie(dateJson, caleGalerieFs);

    const caleMedie = path.join(caleGalerieFs, 'medium');
    const caleMica  = path.join(caleGalerieFs, 'small');
    fs.mkdirSync(caleMedie, { recursive: true });
    fs.mkdirSync(caleMica,  { recursive: true });

    for (const img of dateJson.imagini) {
        const sursa = path.join(caleGalerieFs, img.fisier_imagine);
        const medie = path.join(caleMedie, img.fisier_imagine);
        const mica  = path.join(caleMica,  img.fisier_imagine);

        if (!fs.existsSync(sursa)) continue;
        if (!fs.existsSync(medie)) await sharp(sursa).resize(450).toFile(medie);
        if (!fs.existsSync(mica))  await sharp(sursa).resize(250).toFile(mica);
    }
    console.log('[Galerie] Imagini initializate.');
}

/**
 * Filtreaza imaginile galeriei dupa ziua curenta din saptamana.
 * @param {Array} imagini - Lista de obiecte imagine din galerie.json.
 * @param {Date}  data    - Data pentru care se face filtrarea (default: acum).
 * @returns {Array} Imaginile eligibile, trunchiate la cel mai mic numar par.
 */
function filtreazaImaginiDupaZi(imagini, data) {
    const zi     = (data || new Date()).getDay();
    const numeZi = ZILE_SAPTAMANA[zi];
    const indexZi = ZILE_SAPTAMANA.indexOf(numeZi);

    const eligibile = imagini.filter(img =>
        img.intervale_zile.some(([start, end]) => {
            const iStart = ZILE_SAPTAMANA.indexOf(start);
            const iEnd   = ZILE_SAPTAMANA.indexOf(end);
            return indexZi >= iStart && indexZi <= iEnd;
        })
    );

    // Trunchiem la cel mai mic numar par pentru a pastra forma de zig-zag
    const numarPar = eligibile.length % 2 === 0 ? eligibile.length : eligibile.length - 1;
    return eligibile.slice(0, numarPar);
}

// ---------- Galerie Animata (Bonus 1) ----------
/**
 * Genereaza continutul SCSS pentru galeria animata, adaptat pentru N imagini.
 * Foloseste SASS: nesting, @for, interpolare.
 * @param {number} n - Numarul de imagini din galeria animata.
 * @returns {string} Continutul fisierului SCSS generat.
 */
function genereazaScssGalerieAnimata(n) {
    const slot   = parseFloat((100 / n).toFixed(4)); // procentul unui slot (ex: 12.5 pentru n=8)
    const durata = n * 3;                            // durata totala in secunde

    return `// GENERAT AUTOMAT de server — N imagini: ${n}, durata: ${durata}s
// Nu editati manual — va fi suprascris la urmatoarea cerere catre /galerie-animata

$durata-totala: ${durata}s;

// Containerul exterior cu border-image
.galerie-animata-border {
    display: inline-block;
    border: 12px solid transparent;
    border-image: url('/resurse/imagini/border_galerie.svg') 30 round;
    border-radius: 4px;
    line-height: 0;
}

// Containerul interior cu overflow hidden (nu afecteaza border-image)
.galerie-animata-wrapper {
    position: relative;
    width: 480px;
    height: 300px;
    max-width: calc(100vw - 60px);
    overflow: hidden;
    background: #1e272e;

    &:hover .galerie-animata-slide {
        animation-play-state: paused;
    }
}

.galerie-animata-slide {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    animation: slide-galerie-${n} $durata-totala linear infinite;
    transform-origin: center center;

    img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
    }

    figcaption {
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        background: rgba(30, 39, 46, 0.8);
        color: #f1f2f6;
        padding: 0.4rem 0.6rem;
        font-family: 'Oswald', sans-serif;
        font-size: 0.85rem;
        line-height: 1.3;
    }
}

// Delay-uri individuale per slide, generate cu @for (Bonus 1 - SASS)
@for $i from 1 through ${n} {
    .galerie-animata-slide:nth-child(#{$i}) {
        animation-delay: -#{($i - 1) * 3}s;
    }
}

// Keyframes: turtire pe verticala + rotire la iesire (Bonus 1)
@keyframes slide-galerie-${n} {
    0%             { opacity: 0; transform: scaleY(0) rotateZ(-8deg); }
    ${(slot * 0.08).toFixed(3)}%  { opacity: 1; transform: scaleY(1) rotateZ(0deg); }
    ${(slot * 0.80).toFixed(3)}%  { opacity: 1; transform: scaleY(1) rotateZ(0deg); }
    ${(slot * 0.95).toFixed(3)}%  { opacity: 0.3; transform: scaleY(0.05) rotateZ(14deg); }
    ${slot.toFixed(3)}%            { opacity: 0; transform: scaleY(0) rotateZ(16deg); }
    100%           { opacity: 0; }
}

// Nu se afiseaza pe ecran mediu si mic
@media screen and (max-width: 1024px) {
    .galerie-animata-border,
    .galerie-animata-wrapper {
        display: none !important;
    }
}
`;
}

// ---------- Express setup ----------
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use((req, res, next) => {
    res.locals.ip = req.ip;
    next();
});

app.get('*.ejs', (req, res) => {
    afisareEroare(res, 400);
});

app.use('/resurse', (req, res, next) => {
    const urlPath = req.path;
    if (urlPath.endsWith('/') || !path.extname(urlPath)) {
        afisareEroare(res, 403);
        return;
    }
    next();
});

app.use('/resurse', express.static(path.join(__dirname, 'resurse')));

app.get('/favicon.ico', (req, res) => {
    res.sendFile(path.join(__dirname, 'resurse', 'ico', 'favicon.ico'));
});

app.get(['/', '/index', '/home'], (req, res) => {
    const imaginiGalerie = obGlobal.obGalerie
        ? filtreazaImaginiDupaZi(obGlobal.obGalerie.imagini)
        : [];
    res.render('pagini/index', {
        imaginiGalerie,
        caleGalerie: obGlobal.obGalerie ? obGlobal.obGalerie.cale_galerie : ''
    });
});

app.get('/galerie', (req, res) => {
    const imaginiGalerie = obGlobal.obGalerie
        ? filtreazaImaginiDupaZi(obGlobal.obGalerie.imagini)
        : [];
    res.render('pagini/galerie', {
        imaginiGalerie,
        caleGalerie: obGlobal.obGalerie ? obGlobal.obGalerie.cale_galerie : ''
    });
});

// Galerie animata (Bonus 1)
app.get('/galerie-animata', (req, res) => {
    if (!obGlobal.obGalerie) {
        return afisareEroare(res, 500, null, 'Galeria nu a fost initializata.', null);
    }

    // Numar aleator de imagini intre 7 si 11, diferit de 10
    const valoriPermise = [7, 8, 9, 11];
    const totalDisponibile = obGlobal.obGalerie.imagini.length;

    // Ne asiguram ca N nu depaseste numarul de imagini disponibile
    const valoriValide = valoriPermise.filter(v => v <= totalDisponibile);
    if (valoriValide.length === 0) {
        return afisareEroare(res, 500, null,
            `Insuficiente imagini in galerie (${totalDisponibile} < 7).`, null);
    }
    const nrImagini = valoriValide[Math.floor(Math.random() * valoriValide.length)];

    // Selectare aleatoare de imagini distincte
    const pool   = [...obGlobal.obGalerie.imagini];
    const alese  = [];
    while (alese.length < nrImagini && pool.length > 0) {
        const idx = Math.floor(Math.random() * pool.length);
        alese.push(pool.splice(idx, 1)[0]);
    }

    // Generam SCSS-ul si il compilam (Bonus 1 - CSS generat prin node din SASS)
    const scssContiut = genereazaScssGalerieAnimata(nrImagini);
    const caleScss    = path.join(obGlobal.folderScss, 'galerie-animata.scss');
    fs.writeFileSync(caleScss, scssContiut, 'utf-8');
    compileazaScss(caleScss, 'galerie-animata.css');

    res.render('pagini/galerie-animata', {
        imaginiAnimate: alese,
        caleGalerie:    obGlobal.obGalerie.cale_galerie,
        nrImagini
    });
});

// Trebuie sa fie ultima
app.get('/*', (req, res) => {
    const pagina = req.params[0];
    res.render(`pagini/${pagina}`, {}, function(eroare, rezultatRandare) {
        if (eroare) {
            if (eroare.message.startsWith('Failed to lookup view')) {
                afisareEroare(res, 404);
            } else {
                afisareEroare(res, 500, null, eroare.message, null);
            }
        } else {
            res.send(rezultatRandare);
        }
    });
});

// ---------- Pornire server ----------
initGalerie().then(() => {
    app.listen(PORT, () => {
        console.log(`Server pornit pe http://localhost:${PORT}`);
    });
}).catch(err => {
    console.error('Eroare la initializarea galeriei:', err.message);
    app.listen(PORT, () => {
        console.log(`Server pornit pe http://localhost:${PORT}`);
    });
});
