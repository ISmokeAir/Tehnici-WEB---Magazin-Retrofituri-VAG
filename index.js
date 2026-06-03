const express = require('express');
const path    = require('path');
const fs      = require('fs');
const sass    = require('sass');
const sharp   = require('sharp');
const { Pool } = require('pg');

const pgTypes = require('pg').types;
pgTypes.setTypeParser(1082, val => val);

const app  = express();
const PORT = 8080;

console.log('__dirname    :', __dirname);
console.log('__filename   :', __filename);
console.log('process.cwd():', process.cwd());

const pool = new Pool({
    host:     'localhost',
    port:     5432,
    database: 'bazadedatetw',
    user:     'utilizator_web',
    password: 'web_pass_2024'
});

var obGlobal = {
    obErori:          null,
    obGalerie:        null,
    categoriiProduse: [],
    folderScss: path.join(__dirname, 'resurse', 'stiluri'),
    folderCss:  path.join(__dirname, 'resurse', 'stiluri')
};

const LUNI_RO = ['Ianuarie','Februarie','Martie','Aprilie','Mai','Iunie',
                 'Iulie','August','Septembrie','Octombrie','Noiembrie','Decembrie'];
const ZILE_RO = ['Duminică','Luni','Marți','Miercuri','Joi','Vineri','Sâmbătă'];

function formateazaData(dataStr) {
    if (!dataStr) return 'N/A';
    const [an, luna, zi] = dataStr.split('-').map(Number);
    const d = new Date(an, luna - 1, zi);
    return `${zi}-${LUNI_RO[luna - 1]}-${an} (${ZILE_RO[d.getDay()]})`;
}

const vect_foldere = ['temp', 'logs', 'backup', 'fisiere_uploadate'];
for (const folder of vect_foldere) {
    const cale = path.join(__dirname, folder);
    if (!fs.existsSync(cale)) {
        fs.mkdirSync(cale);
        console.log(`Folder creat: ${folder}`);
    }
}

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
    const sursa        = obEroare || obGlobal.obErori.eroare_default;
    const titluFinal   = titlu   || sursa.titlu;
    const textFinal    = text    || sursa.text;
    const imagineFinal = imagine || sursa.imagine;
    if (obEroare && obEroare.status) res.status(identificator);
    res.render('pagini/eroare', {
        titlu: titluFinal, text: textFinal, imagine: imagineFinal,
        categoriiProduse: obGlobal.categoriiProduse || []
    });
}

function compileazaScss(caleScss, caleCss) {
    const scssAbsolut = path.isAbsolute(caleScss)
        ? caleScss
        : path.join(obGlobal.folderScss, caleScss);

    let cssAbsolut;
    if (caleCss) {
        cssAbsolut = path.isAbsolute(caleCss)
            ? caleCss
            : path.join(obGlobal.folderCss, caleCss);
    } else {
        const numeFisier      = path.basename(scssAbsolut);
        const indexUltimPunct = numeFisier.lastIndexOf('.');
        const numeBase        = indexUltimPunct !== -1 ? numeFisier.slice(0, indexUltimPunct) : numeFisier;
        cssAbsolut = path.join(obGlobal.folderCss, numeBase + '.css');
    }

    if (fs.existsSync(cssAbsolut)) {
        const backupDir  = path.join(__dirname, 'backup', 'resurse', 'css');
        fs.mkdirSync(backupDir, { recursive: true });
        const numeBase   = path.basename(cssAbsolut, '.css');
        const numeBackup = `${numeBase}_${Date.now()}.css`;
        try {
            fs.copyFileSync(cssAbsolut, path.join(backupDir, numeBackup));
        } catch (err) {
            console.error(`[SCSS] Eroare backup ${numeBackup}:`, err.message);
        }
    }

    try {
        const rezultat = sass.compile(scssAbsolut, { style: 'compressed', sourceMap: false });
        fs.writeFileSync(cssAbsolut, rezultat.css, 'utf-8');
        console.log(`[SCSS] ${path.basename(scssAbsolut)} → ${path.basename(cssAbsolut)}`);
    } catch (err) {
        console.error(`[SCSS] Eroare compilare ${path.basename(scssAbsolut)}:`, err.message);
    }
}

(function compilareInitiala() {
    const fisiere = fs.readdirSync(obGlobal.folderScss).filter(f => f.endsWith('.scss'));
    for (const f of fisiere) compileazaScss(f);
})();

fs.watch(obGlobal.folderScss, (eventType, filename) => {
    if (filename && filename.endsWith('.scss')) {
        console.log(`[SCSS] Modificare: ${filename}`);
        const numeFisier  = path.basename(filename);
        const indexPunct  = numeFisier.lastIndexOf('.');
        const numeBase    = indexPunct !== -1 ? numeFisier.slice(0, indexPunct) : numeFisier;
        compileazaScss(filename, numeBase + '.css');
    }
});

// ================================================================
// [BONUS 13] Stergere automata fisiere backup mai vechi decat T
// ================================================================
const BACKUP_MAX_VARSTA_MS      = 60 * 60 * 1000;
const BACKUP_CHECK_INTERVAL_MS  = 30 * 60 * 1000;

function stergeBackupVechi() {
    const backupDir = path.join(__dirname, 'backup', 'resurse', 'css');
    if (!fs.existsSync(backupDir)) return;
    const acum = Date.now();
    let sterse = 0;
    for (const f of fs.readdirSync(backupDir)) {
        const caleFisier = path.join(backupDir, f);
        try {
            const stat = fs.statSync(caleFisier);
            if (acum - stat.mtimeMs > BACKUP_MAX_VARSTA_MS) {
                fs.unlinkSync(caleFisier);
                sterse++;
            }
        } catch (e) { /* ignore */ }
    }
    if (sterse > 0) console.log(`[B13] Sterse ${sterse} fisiere backup vechi.`);
}
setInterval(stergeBackupVechi, BACKUP_CHECK_INTERVAL_MS);

// ================================================================
// Galerie
// ================================================================
const ZILE_SAPTAMANA = ['duminica','luni','marti','miercuri','joi','vineri','sambata'];

function verificaGalerie(dateJson, caleGalerieFs) {
    if (!fs.existsSync(caleGalerieFs)) {
        console.error(`[Galerie][EROARE] Folderul cale_galerie nu exista: ${caleGalerieFs}`);
    }
    for (const img of dateJson.imagini) {
        const caleImg = path.join(caleGalerieFs, img.fisier_imagine);
        if (!fs.existsSync(caleImg)) {
            console.error(`[Galerie][EROARE] Imaginea "${img.fisier_imagine}" nu exista: ${caleImg}`);
        }
    }
}

async function initGalerie() {
    const caleJson      = path.join(__dirname, 'galerie.json');
    const dateJson      = JSON.parse(fs.readFileSync(caleJson, 'utf-8'));
    obGlobal.obGalerie  = dateJson;
    const caleGalerieFs = path.join(__dirname, 'resurse', 'imagini', 'galerie');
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

function filtreazaImaginiDupaZi(imagini, data) {
    const zi      = (data || new Date()).getDay();
    const numeZi  = ZILE_SAPTAMANA[zi];
    const indexZi = ZILE_SAPTAMANA.indexOf(numeZi);
    const eligibile = imagini.filter(img =>
        img.intervale_zile.some(([start, end]) => {
            const iStart = ZILE_SAPTAMANA.indexOf(start);
            const iEnd   = ZILE_SAPTAMANA.indexOf(end);
            return indexZi >= iStart && indexZi <= iEnd;
        })
    );
    const numarPar = eligibile.length % 2 === 0 ? eligibile.length : eligibile.length - 1;
    return eligibile.slice(0, numarPar);
}

function genereazaScssGalerieAnimata(n) {
    const slot   = parseFloat((100 / n).toFixed(4));
    const durata = n * 3;
    return `// GENERAT AUTOMAT — N=${n}
$durata-totala: ${durata}s;
.galerie-animata-border {
    display: inline-block;
    border: 12px solid transparent;
    border-image: url('/resurse/imagini/border_galerie.svg') 30 round;
    border-radius: 4px;
    line-height: 0;
}
.galerie-animata-wrapper {
    position: relative;
    width: 480px;
    height: 300px;
    max-width: calc(100vw - 60px);
    overflow: hidden;
    background: #1e272e;
    &:hover .galerie-animata-slide { animation-play-state: paused; }
}
.galerie-animata-slide {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    animation: slide-galerie-${n} $durata-totala linear infinite;
    transform-origin: center center;
    img { width: 100%; height: 100%; object-fit: cover; display: block; }
    figcaption {
        position: absolute;
        bottom: 0; left: 0; right: 0;
        background: rgba(30,39,46,0.8);
        color: #f1f2f6;
        padding: 0.4rem 0.6rem;
        font-family: 'Oswald', sans-serif;
        font-size: 0.85rem;
        line-height: 1.3;
    }
}
@for $i from 1 through ${n} {
    .galerie-animata-slide:nth-child(#{$i}) {
        animation-delay: -#{($i - 1) * 3}s;
    }
}
@keyframes slide-galerie-${n} {
    0%             { opacity: 0; transform: scaleY(0) rotateZ(-8deg); }
    ${(slot * 0.08).toFixed(3)}%  { opacity: 1; transform: scaleY(1) rotateZ(0deg); }
    ${(slot * 0.80).toFixed(3)}%  { opacity: 1; transform: scaleY(1) rotateZ(0deg); }
    ${(slot * 0.95).toFixed(3)}%  { opacity: 0.3; transform: scaleY(0.05) rotateZ(14deg); }
    ${slot.toFixed(3)}%            { opacity: 0; transform: scaleY(0) rotateZ(16deg); }
    100%           { opacity: 0; }
}
@media screen and (max-width: 1024px) {
    .galerie-animata-border,
    .galerie-animata-wrapper { display: none !important; }
}
`;
}

// ================================================================
// [BONUS 1] initBazaDate – preia enum-uri + valori distincte din BD
// ================================================================
async function initBazaDate() {
    try {
        const [enumRez, montajRez, difRez, luniRez, garantieRez] = await Promise.all([
            pool.query(`SELECT e.enumlabel AS valoare FROM pg_enum e
                        JOIN pg_type t ON e.enumtypid = t.oid
                        WHERE t.typname = 'categorie_produs' ORDER BY e.enumsortorder`),
            pool.query(`SELECT DISTINCT tip_montaj FROM produse WHERE tip_montaj IS NOT NULL ORDER BY 1`),
            pool.query(`SELECT DISTINCT dificultate FROM produse WHERE dificultate IS NOT NULL ORDER BY 1`),
            pool.query(`SELECT DISTINCT EXTRACT(MONTH FROM data_adaugare)::int AS luna
                        FROM produse WHERE data_adaugare IS NOT NULL ORDER BY 1`),
            pool.query(`SELECT MIN(garantie_luni) AS min_g, MAX(garantie_luni) AS max_g FROM produse`)
        ]);
        obGlobal.categoriiProduse = enumRez.rows.map(r => r.valoare);
        obGlobal.tipuriMontaj     = montajRez.rows.map(r => r.tip_montaj);
        obGlobal.dificultati      = difRez.rows.map(r => r.dificultate);
        obGlobal.luniAdaugare     = luniRez.rows.map(r => r.luna);
        obGlobal.garantieRange    = { min: garantieRez.rows[0].min_g || 0, max: garantieRez.rows[0].max_g || 24 };
        console.log('[DB] Categorii:', obGlobal.categoriiProduse.join(', '));
        console.log('[DB] Tipuri montaj:', obGlobal.tipuriMontaj.join(', '));
        console.log('[DB] Dificultati:', obGlobal.dificultati.join(', '));
    } catch (err) {
        console.error('[DB] Eroare initializare:', err.message);
    }
}

// ================================================================
// [BONUS 12] Sistem oferte – generare aleatoare la interval T
// ================================================================
const OFERTA_INTERVAL_MS = 2 * 60 * 1000;
const OFERTA_T2_MS       = 5 * 60 * 1000;
const CALE_OFERTE        = path.join(__dirname, 'oferte.json');

function citesteOferte() {
    try {
        if (!fs.existsSync(CALE_OFERTE)) {
            fs.writeFileSync(CALE_OFERTE, JSON.stringify({ oferte: [] }, null, 2), 'utf-8');
        }
        return JSON.parse(fs.readFileSync(CALE_OFERTE, 'utf-8'));
    } catch (e) {
        return { oferte: [] };
    }
}

function scrieOferte(obj) {
    fs.writeFileSync(CALE_OFERTE, JSON.stringify(obj, null, 2), 'utf-8');
}

function genereazaOferta() {
    if (!obGlobal.categoriiProduse.length) return;
    const obj  = citesteOferte();
    const acum = new Date();

    obj.oferte = obj.oferte.filter(o => (acum - new Date(o.data_finalizare)) < OFERTA_T2_MS);

    const ultimaCateg    = obj.oferte.length > 0 ? obj.oferte[0].categorie : null;
    const categoriiDisp  = obGlobal.categoriiProduse.filter(c => c !== ultimaCateg);
    if (!categoriiDisp.length) return;

    const categorie      = categoriiDisp[Math.floor(Math.random() * categoriiDisp.length)];
    const reduceri       = [5,10,15,20,25,30,35,40,45,50];
    const reducere       = reduceri[Math.floor(Math.random() * reduceri.length)];
    const dataFinalizare = new Date(acum.getTime() + OFERTA_INTERVAL_MS);

    obj.oferte.unshift({ categorie, data_incepere: acum.toISOString(), data_finalizare: dataFinalizare.toISOString(), reducere });
    scrieOferte(obj);
    console.log(`[B12] Oferta noua: ${categorie} -${reducere}% pana la ${dataFinalizare.toLocaleTimeString('ro-RO')}`);
}

function getOfertaCurenta() {
    const obj = citesteOferte();
    return obj.oferte.find(o => new Date(o.data_finalizare) > new Date()) || null;
}

// ================================================================
// Express setup
// ================================================================
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req, res, next) => {
    res.locals.ip               = req.ip;
    res.locals.categoriiProduse = obGlobal.categoriiProduse || [];
    res.locals.ofertaCurenta    = getOfertaCurenta();
    next();
});

app.get('*.ejs', (req, res) => afisareEroare(res, 400));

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

// ================================================================
// Ruta /
// ================================================================
app.get(['/', '/index', '/home'], (req, res) => {
    const imaginiGalerie = obGlobal.obGalerie
        ? filtreazaImaginiDupaZi(obGlobal.obGalerie.imagini) : [];

    // [BONUS 18] Produse noi
    pool.query(`SELECT id, nume, imagine, pret, categorie, data_adaugare
                FROM produse WHERE data_adaugare >= NOW() - INTERVAL '1 year'
                ORDER BY data_adaugare DESC LIMIT 6`)
        .then(rez => {
            res.render('pagini/index', {
                imaginiGalerie,
                caleGalerie:   obGlobal.obGalerie ? obGlobal.obGalerie.cale_galerie : '',
                produseNoi:    rez.rows.map(p => ({ ...p, pret: parseFloat(p.pret) })),
                ofertaCurenta: getOfertaCurenta()
            });
        })
        .catch(() => {
            res.render('pagini/index', {
                imaginiGalerie,
                caleGalerie:   obGlobal.obGalerie ? obGlobal.obGalerie.cale_galerie : '',
                produseNoi:    [],
                ofertaCurenta: getOfertaCurenta()
            });
        });
});

app.get('/galerie', (req, res) => {
    const imaginiGalerie = obGlobal.obGalerie
        ? filtreazaImaginiDupaZi(obGlobal.obGalerie.imagini) : [];
    res.render('pagini/galerie', {
        imaginiGalerie,
        caleGalerie: obGlobal.obGalerie ? obGlobal.obGalerie.cale_galerie : ''
    });
});

app.get('/galerie-animata', (req, res) => {
    if (!obGlobal.obGalerie)
        return afisareEroare(res, 500, null, 'Galeria nu a fost initializata.', null);
    const valoriPermise = [7, 8, 9, 11];
    const totalDisp     = obGlobal.obGalerie.imagini.length;
    const valoriValide  = valoriPermise.filter(v => v <= totalDisp);
    if (!valoriValide.length)
        return afisareEroare(res, 500, null, `Insuficiente imagini (${totalDisp} < 7).`, null);
    const nrImagini = valoriValide[Math.floor(Math.random() * valoriValide.length)];
    const poolImg   = [...obGlobal.obGalerie.imagini];
    const alese     = [];
    while (alese.length < nrImagini && poolImg.length > 0) {
        const idx = Math.floor(Math.random() * poolImg.length);
        alese.push(poolImg.splice(idx, 1)[0]);
    }
    const caleScss = path.join(obGlobal.folderScss, 'galerie-animata.scss');
    fs.writeFileSync(caleScss, genereazaScssGalerieAnimata(nrImagini), 'utf-8');
    compileazaScss(caleScss, 'galerie-animata.css');
    res.render('pagini/galerie-animata', {
        imaginiAnimate: alese,
        caleGalerie:    obGlobal.obGalerie.cale_galerie,
        nrImagini
    });
});

// ================================================================
// [BONUS 1 + BONUS 14 + BONUS 18] Ruta /produse
// ================================================================
app.get('/produse', async (req, res) => {
    try {
        const categorieFilter = req.query.categorie || null;
        let query  = 'SELECT * FROM produse';
        const params = [];
        if (categorieFilter && obGlobal.categoriiProduse.includes(categorieFilter)) {
            query += ' WHERE categorie = $1::categorie_produs';
            params.push(categorieFilter);
        }
        query += ' ORDER BY id';

        const [produseRez, statsRez] = await Promise.all([
            pool.query(query, params),
            pool.query('SELECT MIN(pret)::float AS min_pret, MAX(pret)::float AS max_pret FROM produse')
        ]);
        const { min_pret, max_pret } = statsRez.rows[0];

        // [BONUS 14] Cel mai ieftin per categorie
        const minPerCateg = {};
        for (const p of produseRez.rows) {
            const pret = parseFloat(p.pret);
            if (!(p.categorie in minPerCateg) || pret < minPerCateg[p.categorie])
                minPerCateg[p.categorie] = pret;
        }

        const acum = new Date();
        const produse = produseRez.rows.map(p => {
            const pret         = parseFloat(p.pret);
            const dataAdaugare = p.data_adaugare ? new Date(p.data_adaugare) : null;
            return {
                ...p,
                pret,
                data_formatata:     formateazaData(p.data_adaugare),
                luna:               p.data_adaugare ? parseInt(p.data_adaugare.split('-')[1]) : 0,
                nr_modele:          p.modele_compatibile ? p.modele_compatibile.split(',').length : 0,
                are_discount:       pret >= 1000,
                este_cel_mai_ieftin: Math.abs(pret - minPerCateg[p.categorie]) < 0.01,
                // [BONUS 18] este_nou
                este_nou:           dataAdaugare ? (acum - dataAdaugare) <= 365 * 24 * 60 * 60 * 1000 : false
            };
        });

        res.render('pagini/produse', {
            produse,
            categorieFilter,
            minPret:      Math.floor(min_pret  || 0),
            maxPret:      Math.ceil(max_pret   || 9999),
            tipuriMontaj: obGlobal.tipuriMontaj  || [],
            dificultati:  obGlobal.dificultati   || [],
            luniAdaugare: obGlobal.luniAdaugare  || [],
            // [BONUS 12] Oferta curenta
            ofertaCurenta: getOfertaCurenta()
        });
    } catch (err) {
        console.error('[/produse]', err.message);
        afisareEroare(res, 500, null, 'Eroare la incarcarea produselor: ' + err.message, null);
    }
});

// ================================================================
// [BONUS 10a+b] Filtrare/sortare server-side cu fetch POST JSON
// ================================================================
app.post('/api/produse-filtrate', async (req, res) => {
    try {
        const {
            text = '', pretMax = 99999, montaj = '', dificultate = '',
            discountDoar = false, descriere = '', categorie = '',
            luni = [], cheie1 = 'pret', cheie2 = 'nr_modele', directie = 'asc'
        } = req.body;

        let query  = 'SELECT * FROM produse WHERE 1=1';
        const params = [];
        let idx = 1;

        if (text.trim()) {
            query += ` AND LOWER(UNACCENT(nume)) LIKE LOWER(UNACCENT($${idx++}))`;
            params.push(`%${text.trim()}%`);
        }
        if (pretMax < 99999) {
            query += ` AND pret <= $${idx++}`;
            params.push(parseFloat(pretMax));
        }
        if (montaj.trim()) {
            query += ` AND LOWER(tip_montaj) LIKE LOWER($${idx++})`;
            params.push(`%${montaj.trim()}%`);
        }
        if (dificultate) {
            query += ` AND dificultate = $${idx++}`;
            params.push(dificultate);
        }
        if (discountDoar) query += ` AND pret >= 1000`;
        if (descriere.trim()) {
            query += ` AND LOWER(UNACCENT(descriere)) LIKE LOWER(UNACCENT($${idx++}))`;
            params.push(`%${descriere.trim()}%`);
        }
        if (categorie && obGlobal.categoriiProduse.includes(categorie)) {
            query += ` AND categorie = $${idx++}::categorie_produs`;
            params.push(categorie);
        }
        if (Array.isArray(luni) && luni.length > 0 && luni.length < 12) {
            const placeholder = luni.map(() => `$${idx++}`).join(',');
            query += ` AND EXTRACT(MONTH FROM data_adaugare) IN (${placeholder})`;
            params.push(...luni.map(Number));
        }

        const CHEI_SQL = {
            pret:      'pret',
            nr_modele: "array_length(string_to_array(COALESCE(modele_compatibile, ''), ','), 1)",
            garantie:  'garantie_luni',
            data:      'data_adaugare',
            nume:      'LOWER(UNACCENT(COALESCE(nume, \'\')))'
        };
        const c1  = CHEI_SQL[cheie1] || 'pret';
        const c2  = CHEI_SQL[cheie2] || 'id';
        const dir = directie === 'desc' ? 'DESC' : 'ASC';
        query += ` ORDER BY ${c1} ${dir}, ${c2} ${dir}`;

        const { rows } = await pool.query(query, params);
        const acum     = new Date();

        const minPerCateg = {};
        for (const p of rows) {
            const pret = parseFloat(p.pret);
            if (!(p.categorie in minPerCateg) || pret < minPerCateg[p.categorie])
                minPerCateg[p.categorie] = pret;
        }

        const produse = rows.map(p => {
            const pret         = parseFloat(p.pret);
            const dataAdaugare = p.data_adaugare ? new Date(p.data_adaugare) : null;
            return {
                ...p,
                pret,
                data_formatata:     formateazaData(p.data_adaugare),
                luna:               p.data_adaugare ? parseInt(p.data_adaugare.split('-')[1]) : 0,
                nr_modele:          p.modele_compatibile ? p.modele_compatibile.split(',').length : 0,
                are_discount:       pret >= 1000,
                este_cel_mai_ieftin: Math.abs(pret - (minPerCateg[p.categorie] || 0)) < 0.01,
                este_nou:           dataAdaugare ? (acum - dataAdaugare) <= 365*24*60*60*1000 : false
            };
        });
        res.json({ produse, ofertaCurenta: getOfertaCurenta() });
    } catch (err) {
        console.error('[/api/produse-filtrate]', err.message);
        res.status(500).json({ eroare: err.message });
    }
});

// ================================================================
// [BONUS 9 + BONUS 16] Ruta /produs/:id – imagini multiple + similare
// ================================================================
app.get('/produs/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id, 10);
        if (isNaN(id) || id <= 0) return afisareEroare(res, 400);

        const [produsRez, imaginiRez, similarRez] = await Promise.all([
            pool.query('SELECT * FROM produse WHERE id = $1', [id]),
            pool.query('SELECT cale_imagine, ord FROM imagini_produs WHERE id_produs=$1 ORDER BY ord', [id]),
            pool.query(`SELECT id,nume,imagine,pret,categorie FROM produse
                        WHERE id <> $1 AND categorie=(SELECT categorie FROM produse WHERE id=$1)
                        ORDER BY RANDOM() LIMIT 4`, [id])
        ]);

        if (produsRez.rows.length === 0) return afisareEroare(res, 404);

        const produs = {
            ...produsRez.rows[0],
            pret:          parseFloat(produsRez.rows[0].pret),
            data_formatata: formateazaData(produsRez.rows[0].data_adaugare)
        };
        res.render('pagini/produs', {
            produs,
            imaginiExtra:    imaginiRez.rows,
            produseSimilare: similarRez.rows.map(p => ({ ...p, pret: parseFloat(p.pret) }))
        });
    } catch (err) {
        console.error('[/produs/:id]', err.message);
        afisareEroare(res, 500, null, 'Eroare: ' + err.message, null);
    }
});

// ================================================================
// [BONUS 17] Seturi de produse
// ================================================================
app.get('/seturi', async (req, res) => {
    try {
        const seturiRez = await pool.query(`
            SELECT s.id, s.nume, s.descriere,
                   json_agg(json_build_object(
                       'id', p.id, 'nume', p.nume, 'imagine', p.imagine,
                       'pret', p.pret::float, 'categorie', p.categorie
                   ) ORDER BY p.id) AS produse
            FROM seturi s
            JOIN asociere_set a ON a.id_set = s.id
            JOIN produse p ON p.id = a.id_produs
            GROUP BY s.id, s.nume, s.descriere
            ORDER BY s.id
        `);

        const seturi = seturiRez.rows.map(s => {
            const sumaPret    = s.produse.reduce((acc, p) => acc + p.pret, 0);
            const reducereProc = Math.min(5, s.produse.length) * 5;
            return { ...s, sumaPret, reducereProc, pretSet: sumaPret * (1 - reducereProc / 100) };
        });

        res.render('pagini/seturi', { seturi });
    } catch (err) {
        console.error('[/seturi]', err.message);
        afisareEroare(res, 500, null, 'Eroare seturi: ' + err.message, null);
    }
});

app.get('/set/:id', async (req, res) => {
    try {
        const id = parseInt(req.params.id, 10);
        if (isNaN(id)) return afisareEroare(res, 400);
        const setRez = await pool.query(`
            SELECT s.id, s.nume, s.descriere,
                   json_agg(json_build_object(
                       'id', p.id, 'nume', p.nume, 'imagine', p.imagine,
                       'pret', p.pret::float, 'categorie', p.categorie, 'descriere', p.descriere
                   ) ORDER BY p.id) AS produse
            FROM seturi s
            JOIN asociere_set a ON a.id_set = s.id
            JOIN produse p ON p.id = a.id_produs
            WHERE s.id = $1
            GROUP BY s.id, s.nume, s.descriere`, [id]);
        if (setRez.rows.length === 0) return afisareEroare(res, 404);
        const s           = setRez.rows[0];
        const sumaPret    = s.produse.reduce((acc, p) => acc + p.pret, 0);
        const reducereProc = Math.min(5, s.produse.length) * 5;
        res.render('pagini/set', { set: { ...s, sumaPret, reducereProc, pretSet: sumaPret * (1 - reducereProc / 100) } });
    } catch (err) {
        afisareEroare(res, 500, null, 'Eroare set: ' + err.message, null);
    }
});

// ================================================================
// [BONUS 12] API oferta curenta
// ================================================================
app.get('/api/oferta-curenta', (req, res) => {
    res.json(getOfertaCurenta() || null);
});

// ================================================================
// [BONUS 20] Pagina comparare produse – deschisa in fereastra noua
// ================================================================
app.get('/comparare', async (req, res) => {
    try {
        const id1 = parseInt(req.query.id1, 10);
        const id2 = parseInt(req.query.id2, 10);
        if (isNaN(id1) || isNaN(id2)) return afisareEroare(res, 400);

        const [r1, r2] = await Promise.all([
            pool.query('SELECT * FROM produse WHERE id=$1', [id1]),
            pool.query('SELECT * FROM produse WHERE id=$1', [id2])
        ]);
        if (!r1.rows.length || !r2.rows.length) return afisareEroare(res, 404);

        const p1 = { ...r1.rows[0], pret: parseFloat(r1.rows[0].pret), data_formatata: formateazaData(r1.rows[0].data_adaugare) };
        const p2 = { ...r2.rows[0], pret: parseFloat(r2.rows[0].pret), data_formatata: formateazaData(r2.rows[0].data_adaugare) };
        res.render('pagini/comparare', { p1, p2 });
    } catch (err) {
        afisareEroare(res, 500, null, err.message, null);
    }
});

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

Promise.allSettled([initGalerie(), initBazaDate()]).then(() => {
    // [BONUS 12] Prima oferta la pornire, apoi la fiecare OFERTA_INTERVAL_MS
    genereazaOferta();
    setInterval(genereazaOferta, OFERTA_INTERVAL_MS);

    app.listen(PORT, () => {
        console.log(`Server pornit pe http://localhost:${PORT}`);
    });
});
