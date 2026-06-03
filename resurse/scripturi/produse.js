(function () {
    'use strict';

    const inputText      = document.getElementById('filtru-text');
    const inputPret      = document.getElementById('filtru-pret');
    const inputMontaj    = document.getElementById('filtru-montaj');
    const inputDiscount  = document.getElementById('filtru-discount');
    const inputDescriere = document.getElementById('filtru-descriere');
    const selectCateg    = document.getElementById('filtru-categorie');
    const selectLuni     = document.getElementById('filtru-luni');
    const valPretEl      = document.getElementById('val-pret');
    const nrAfisateEl    = document.getElementById('nr-afisate');
    const listaProduse   = document.getElementById('lista-produse');
    const mesajGol       = document.getElementById('mesaj-filtru-gol');

    const btnFiltrare       = document.getElementById('btn-filtrare');
    const btnSortAsc        = document.getElementById('btn-sort-asc');
    const btnSortDesc       = document.getElementById('btn-sort-desc');
    const btnCalcul         = document.getElementById('btn-calcul');
    const btnResetare       = document.getElementById('btn-resetare');
    const btnFiltrareServer = document.getElementById('btn-filtrare-server');
    const cheieSort1        = document.getElementById('cheie-sort1');
    const cheieSort2        = document.getElementById('cheie-sort2');

    // ── [BONUS 7] Normalizare diacritice ─────────────────────────
    function normalizeaza(str) {
        return (str || '').toLowerCase()
            .replace(/[ăâ]/g, 'a')
            .replace(/î/g,    'i')
            .replace(/[șş]/g, 's')
            .replace(/[țţ]/g, 't');
    }

    if (inputPret && valPretEl) {
        inputPret.addEventListener('input', function () {
            valPretEl.textContent = this.value;
        });
    }

    function validateInputuri() {
        let valid = true;
        const textVal = inputText ? inputText.value : '';
        if (textVal.trim() !== '' && /^\d+$/.test(textVal.trim())) {
            if (inputText) inputText.classList.add('is-invalid');
            valid = false;
        } else if (inputText) {
            inputText.classList.remove('is-invalid');
        }
        const descrVal = inputDescriere ? inputDescriere.value : '';
        if (descrVal.length > 0 && descrVal.trim() === '') {
            if (inputDescriere) inputDescriere.classList.add('is-invalid');
            valid = false;
        } else if (inputDescriere) {
            inputDescriere.classList.remove('is-invalid');
        }
        return valid;
    }

    function getProduse() {
        return listaProduse ? Array.from(listaProduse.querySelectorAll('.produs')) : [];
    }

    // [BONUS 5] Produse care trec filtrul (data-filtrat != 'false') – independent de paginare
    function getProdusActive() {
        return getProduse().filter(p => p.dataset.filtrat !== 'false');
    }

    function getProdusAfisate() {
        return getProduse().filter(p => p.style.display !== 'none');
    }

    // ── [BONUS 3] Contor + mesaj gol ─────────────────────────────
    function actualizeazaContor() {
        const n = getProdusActive().length;
        if (nrAfisateEl) nrAfisateEl.textContent = n;
        if (mesajGol)    mesajGol.style.display   = n === 0 ? '' : 'none';
        genereazaPaginare();
    }

    // ── [BONUS 14] Cel mai ieftin per categorie ───────────────────
    function marcheazaCelMaiIeftin() {
        const active = getProdusActive();
        getProduse().forEach(p => {
            const badge = p.querySelector('.badge-cel-mai-ieftin');
            if (badge) badge.style.display = 'none';
        });
        const minPerCat = {};
        active.forEach(p => {
            const cat  = p.dataset.categorie || '';
            const pret = parseFloat(p.dataset.pret) || 0;
            if (!(cat in minPerCat) || pret < minPerCat[cat]) minPerCat[cat] = pret;
        });
        active.forEach(p => {
            const cat   = p.dataset.categorie || '';
            const pret  = parseFloat(p.dataset.pret) || 0;
            const badge = p.querySelector('.badge-cel-mai-ieftin');
            if (badge && Math.abs(pret - (minPerCat[cat] || 0)) < 0.01) badge.style.display = '';
        });
    }

    // ── [BONUS 5] Paginare client-side ───────────────────────────
    const K = 6;
    let paginaCurenta = 1;

    function genereazaPaginare() {
        const active   = getProdusActive();
        const nrPagini = Math.ceil(active.length / K);
        ['paginare-sus', 'paginare-jos'].forEach(id => {
            const el = document.getElementById(id);
            if (!el) return;
            el.innerHTML = '';
            if (nrPagini <= 1) return;
            if (paginaCurenta > nrPagini) paginaCurenta = nrPagini;
            for (let p = 1; p <= nrPagini; p++) {
                const btn = document.createElement('button');
                btn.textContent = p;
                if (p === paginaCurenta) btn.classList.add('activa');
                btn.addEventListener('click', () => { paginaCurenta = p; aplicaPaginare(); });
                el.appendChild(btn);
            }
        });
        aplicaPaginare();
    }

    // [BONUS 5] Aplica paginarea pe lista de produse active (filtrate)
    function aplicaPaginare() {
        // Intai ascunde tot ce e filtrat
        getProduse().forEach(p => {
            if (p.dataset.filtrat === 'false') p.style.display = 'none';
        });
        // Apoi aplica fereastra de pagina pe produsele active
        const active = getProdusActive();
        const start  = (paginaCurenta - 1) * K;
        const end    = paginaCurenta * K;
        active.forEach((p, i) => {
            p.style.display = (i >= start && i < end) ? '' : 'none';
        });
        ['paginare-sus', 'paginare-jos'].forEach(id => {
            const el = document.getElementById(id);
            if (!el) return;
            el.querySelectorAll('button').forEach((btn, idx) => {
                btn.classList.toggle('activa', idx + 1 === paginaCurenta);
            });
        });
    }

    // [BONUS 6] Resetare produse ascunse temporar inainte de orice filtrare/sortare
    function resetTempOcultat() {
        const sesiuneAscunse = JSON.parse(sessionStorage.getItem('produse-ascunse') || '[]');
        getProduse().forEach(p => {
            if (p.classList.contains('temp-ocultat')) {
                p.classList.remove('temp-ocultat');
                const id = parseInt(p.dataset.id) || 0;
                if (!sesiuneAscunse.includes(id)) {
                    p.dataset.filtrat = 'true';
                }
            }
        });
    }

    // ── [BONUS 4 + BONUS 3 + BONUS 7] Filtrare ───────────────────
    function filtreaza() {
        if (!validateInputuri()) return;
        resetTempOcultat();

        const text        = normalizeaza(inputText      ? inputText.value.trim()       : '');
        const pretMax     = inputPret      ? parseFloat(inputPret.value)               : Infinity;
        const montaj      = normalizeaza(inputMontaj    ? inputMontaj.value.trim()     : '');
        const dificultate = (() => {
            const r = document.querySelector('input[name="dificultate"]:checked');
            return r ? r.value : '';
        })();
        const discountOn    = inputDiscount  ? inputDiscount.checked                   : false;
        const descriere     = normalizeaza(inputDescriere ? inputDescriere.value.trim() : '');
        const categorie     = selectCateg    ? selectCateg.value                       : '';
        const luniSelectate = selectLuni
            ? Array.from(selectLuni.selectedOptions).map(o => parseInt(o.value))
            : [];

        const sesiuneAscunse = JSON.parse(sessionStorage.getItem('produse-ascunse') || '[]');

        getProduse().forEach(produs => {
            const idP    = parseInt(produs.dataset.id) || 0;
            const pinned = produs.classList.contains('pinned');

            if (sesiuneAscunse.includes(idP)) {
                produs.dataset.filtrat = 'false';
                produs.style.display   = 'none';
                return;
            }
            if (pinned) {
                produs.dataset.filtrat = 'true';
                produs.style.display   = '';
                return;
            }

            const numeText   = normalizeaza(produs.querySelector('h3')?.textContent || '');
            const pretProdus = parseFloat(produs.dataset.pret) || 0;
            const difProdus  = produs.dataset.dificultate || '';
            const catProdus  = produs.dataset.categorie   || '';
            const lunaProdus = parseInt(produs.dataset.luna) || 0;
            const discountP  = produs.dataset.discount === 'true';
            const montajText = normalizeaza(produs.querySelector('.produs-montaj')?.textContent || '');
            const descrText  = normalizeaza(produs.querySelector('.produs-descriere')?.textContent || '');

            let viz = true;
            if (text        && !numeText.includes(text))                         viz = false;
            if (pretProdus > pretMax)                                             viz = false;
            if (montaj      && !montajText.includes(montaj))                     viz = false;
            if (dificultate && difProdus !== dificultate)                         viz = false;
            if (discountOn  && !discountP)                                        viz = false;
            if (descriere   && !descrText.includes(descriere))                   viz = false;
            if (categorie   && catProdus !== categorie)                           viz = false;
            if (luniSelectate.length > 0 && !luniSelectate.includes(lunaProdus)) viz = false;

            produs.dataset.filtrat = viz ? 'true' : 'false';
            produs.style.display   = viz ? '' : 'none';
        });

        paginaCurenta = 1;
        actualizeazaContor();
        marcheazaCelMaiIeftin();
    }

    // ── [BONUS 8] Sortare cu chei selectabile ────────────────────
    function sorteaza(directie) {
        if (!validateInputuri()) return;
        resetTempOcultat();
        const c1 = cheieSort1 ? cheieSort1.value : 'pret';
        const c2 = cheieSort2 ? cheieSort2.value : 'nr_modele';

        function valCheie(produs, cheie) {
            switch (cheie) {
                case 'pret':     return parseFloat(produs.dataset.pret)    || 0;
                case 'nr_modele':return parseInt(produs.dataset.nrModele)  || 0;
                case 'garantie': return parseInt(produs.dataset.garantie)  || 0;
                case 'data':     return produs.dataset.data ? new Date(produs.dataset.data).getTime() : 0;
                case 'nume':     return normalizeaza(produs.dataset.nume   || '');
                default:         return 0;
            }
        }

        const produse = getProduse();
        produse.sort((a, b) => {
            const v1a = valCheie(a, c1), v1b = valCheie(b, c1);
            const v2a = valCheie(a, c2), v2b = valCheie(b, c2);
            let cmp = typeof v1a === 'string' ? v1a.localeCompare(v1b) : v1a - v1b;
            if (cmp !== 0) return directie === 'asc' ? cmp : -cmp;
            cmp = typeof v2a === 'string' ? v2a.localeCompare(v2b) : v2a - v2b;
            return directie === 'asc' ? cmp : -cmp;
        });
        produse.forEach(p => listaProduse.appendChild(p));
        paginaCurenta = 1;
        actualizeazaContor();
        marcheazaCelMaiIeftin();
    }

    function calculeaza() {
        if (!validateInputuri()) return;
        const viz = getProdusAfisate();
        if (viz.length === 0) { afiseazaMesaj('Nu există produse afișate.', 'warning'); return; }
        const preturi = viz.map(p => parseFloat(p.dataset.pret) || 0);
        const medie   = preturi.reduce((s, v) => s + v, 0) / preturi.length;
        afiseazaMesaj(`Prețul mediu al celor ${viz.length} produse: ${medie.toFixed(2)} lei`, 'success');
    }

    function afiseazaMesaj(mesaj, tip) {
        const vechi = document.getElementById('div-calcul-temporal');
        if (vechi) vechi.remove();
        const culori = { success: '#27ae60', warning: '#eccc68', info: '#0fbcf9' };
        const div    = document.createElement('div');
        div.id = 'div-calcul-temporal';
        Object.assign(div.style, {
            position: 'fixed', bottom: '24px', right: '24px',
            background: culori[tip] || culori.info,
            color: tip === 'warning' ? '#1e272e' : '#fff',
            padding: '0.9rem 1.4rem', borderRadius: '12px',
            fontSize: '1rem', fontWeight: '600', zIndex: '9999',
            boxShadow: '0 4px 16px rgba(0,0,0,0.25)', maxWidth: '360px'
        });
        div.textContent = mesaj;
        document.body.appendChild(div);
        setTimeout(() => {
            div.style.transition = 'opacity 0.4s';
            div.style.opacity    = '0';
            setTimeout(() => div.remove(), 400);
        }, 1800);
    }

    function reseteaza() {
        if (!confirm('Ești sigur că vrei să resetezi toate filtrele?')) return;
        resetTempOcultat();
        if (inputText)      { inputText.value = '';       inputText.classList.remove('is-invalid'); }
        if (inputPret)      { inputPret.value = PRET_MAX; if (valPretEl) valPretEl.textContent = PRET_MAX; }
        if (inputMontaj)    inputMontaj.value = '';
        if (inputDiscount)  inputDiscount.checked = false;
        if (inputDescriere) { inputDescriere.value = ''; inputDescriere.classList.remove('is-invalid'); }
        if (selectCateg)    selectCateg.value = '';
        if (selectLuni)     Array.from(selectLuni.options).forEach(o => o.selected = true);
        const rTot = document.getElementById('dif-toate');
        if (rTot) rTot.checked = true;

        // [BONUS 6] Produsele ascunse pe sesiune raman ascunse si dupa reset
        const sesiuneAscunse = JSON.parse(sessionStorage.getItem('produse-ascunse') || '[]');
        getProduse().forEach(p => {
            const id = parseInt(p.dataset.id) || 0;
            const esteAscunsS = sesiuneAscunse.includes(id);
            p.dataset.filtrat = esteAscunsS ? 'false' : 'true';
            p.style.display   = esteAscunsS ? 'none'  : '';
        });
        const prod = getProduse();
        prod.sort((a, b) => parseInt(a.dataset.id) - parseInt(b.dataset.id));
        prod.forEach(p => listaProduse.appendChild(p));
        paginaCurenta = 1;
        actualizeazaContor();
        marcheazaCelMaiIeftin();
    }

    // ── [BONUS 6] 3 butoane per produs ───────────────────────────
    function initButoaneProdusPer() {
        const sesiuneAscunse = JSON.parse(sessionStorage.getItem('produse-ascunse') || '[]');
        getProduse().forEach(produs => {
            const id = parseInt(produs.dataset.id) || 0;
            if (sesiuneAscunse.includes(id)) {
                produs.style.display   = 'none';
                produs.dataset.filtrat = 'false';
            }
        });

        document.querySelectorAll('.btn-pin').forEach(btn => {
            btn.addEventListener('click', function(e) {
                e.stopPropagation();
                const produs = document.getElementById(`produs_${this.dataset.id}`);
                if (!produs) return;
                produs.classList.toggle('pinned');
                this.classList.toggle('activ');
            });
        });

        document.querySelectorAll('.btn-ascunde-temp').forEach(btn => {
            btn.addEventListener('click', function(e) {
                e.stopPropagation();
                const produs = document.getElementById(`produs_${this.dataset.id}`);
                if (!produs) return;
                produs.classList.add('temp-ocultat');
                produs.dataset.filtrat = 'false';
                produs.style.display   = 'none';
                actualizeazaContor();
                marcheazaCelMaiIeftin();
            });
        });

        document.querySelectorAll('.btn-sterge-sesiune').forEach(btn => {
            btn.addEventListener('click', function(e) {
                e.stopPropagation();
                const id     = parseInt(this.dataset.id);
                const produs = document.getElementById(`produs_${id}`);
                if (produs) produs.style.display = 'none';
                let ascunse = JSON.parse(sessionStorage.getItem('produse-ascunse') || '[]');
                if (!ascunse.includes(id)) ascunse.push(id);
                sessionStorage.setItem('produse-ascunse', JSON.stringify(ascunse));
                actualizeazaContor();
                marcheazaCelMaiIeftin();
            });
        });

        actualizeazaContor();
    }

    // ── [BONUS 11] Modal box ──────────────────────────────────────
    function initModal() {
        const overlay  = document.getElementById('modal-produs');
        const closeBtn = document.getElementById('modal-close');
        const continut = document.getElementById('modal-continut');
        if (!overlay) return;

        function inchideModal() {
            overlay.classList.remove('activ');
            overlay.setAttribute('aria-hidden', 'true');
        }

        closeBtn && closeBtn.addEventListener('click', inchideModal);
        overlay.addEventListener('click', e => { if (e.target === overlay) inchideModal(); });
        document.addEventListener('keydown', e => { if (e.key === 'Escape') inchideModal(); });

        getProduse().forEach(produs => {
            produs.addEventListener('click', function(e) {
                if (e.target.closest('button') || e.target.closest('a')) return;
                const id      = this.dataset.id;
                const nume    = this.querySelector('h3')?.textContent || '';
                const imagine = this.querySelector('.produs-img')?.src || '';
                const pret    = parseFloat(this.dataset.pret) || 0;
                const categ   = this.dataset.categorie || '';
                const desc    = this.querySelector('.produs-descriere')?.textContent || '';
                const specs   = this.querySelector('.specs-list')?.innerHTML || '';
                continut.innerHTML = `
                    <h3 style="color:var(--color-highlight);margin-bottom:0.75rem">${nume}</h3>
                    <img src="${imagine}" alt="${nume}" class="modal-produs-img">
                    <p><strong>Preț:</strong> ${pret.toFixed(2)} lei</p>
                    <p><strong>Categorie:</strong> ${categ.charAt(0).toUpperCase()+categ.slice(1)}</p>
                    <p>${desc}</p>
                    <ul class="specs-list">${specs}</ul>
                    <a href="/produs/${id}" class="btn btn-primary btn-sm mt-2">
                        <i class="fa-solid fa-eye"></i> Pagina completă
                    </a>`;
                overlay.classList.add('activ');
                overlay.setAttribute('aria-hidden', 'false');
            });
        });
    }

    // ── [BONUS 12] Countdown timer oferta ────────────────────────
    function initOfertaTimer() {
        const banner  = document.getElementById('oferta-banner');
        const timerEl = document.getElementById('oferta-timer');
        if (!banner || !timerEl) return;
        const expira = new Date(banner.dataset.expira);
        function tick() {
            const diff = expira - new Date();
            if (diff <= 0) {
                banner.style.display = 'none';
                setTimeout(() => fetch('/api/oferta-curenta').then(r => r.json()).then(o => { if (o) location.reload(); }).catch(() => {}), 3000);
                return;
            }
            const ore = Math.floor(diff / 3600000);
            const min = Math.floor((diff % 3600000) / 60000);
            const sec = Math.floor((diff % 60000) / 1000);
            timerEl.textContent = `${String(ore).padStart(2,'0')}:${String(min).padStart(2,'0')}:${String(sec).padStart(2,'0')}`;
            timerEl.classList.toggle('urgent', diff < 10000);
        }
        tick();
        setInterval(tick, 1000);
    }

    // ── [BONUS 10b] Filtrare server-side cu fetch ─────────────────
    function filtreazaServer() {
        if (!validateInputuri()) return;
        const luniSel = selectLuni
            ? Array.from(selectLuni.selectedOptions).map(o => parseInt(o.value))
            : [];
        const dif = (() => {
            const r = document.querySelector('input[name="dificultate"]:checked');
            return r ? r.value : '';
        })();
        const body = {
            text:        inputText      ? inputText.value.trim()      : '',
            pretMax:     inputPret      ? parseFloat(inputPret.value) : 99999,
            montaj:      inputMontaj    ? inputMontaj.value.trim()    : '',
            dificultate: dif,
            discountDoar: inputDiscount ? inputDiscount.checked       : false,
            descriere:   inputDescriere ? inputDescriere.value.trim() : '',
            categorie:   selectCateg    ? selectCateg.value           : '',
            luni:        luniSel,
            cheie1:      cheieSort1 ? cheieSort1.value : 'pret',
            cheie2:      cheieSort2 ? cheieSort2.value : 'nr_modele',
            directie:    'asc'
        };
        fetch('/api/produse-filtrate', {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify(body)
        })
        .then(r => r.json())
        .then(data => {
            if (data.eroare) { afiseazaMesaj('Eroare server: ' + data.eroare, 'warning'); return; }
            afiseazaMesaj(`Server: ${data.produse.length} produse găsite`, 'info');
        })
        .catch(e => afiseazaMesaj('Eroare: ' + e.message, 'warning'));
    }

    // ── [BONUS 20] Sistem comparare produse ──────────────────────
    var comparareList = JSON.parse(sessionStorage.getItem('comparare') || '[]');
    var ultimaAct     = sessionStorage.getItem('comparare-timp') ? parseInt(sessionStorage.getItem('comparare-timp')) : null;
    if (ultimaAct && (Date.now() - ultimaAct) > 24 * 60 * 60 * 1000) {
        comparareList = [];
        sessionStorage.removeItem('comparare');
        sessionStorage.removeItem('comparare-timp');
    }

    function salveazaComparare() {
        sessionStorage.setItem('comparare', JSON.stringify(comparareList));
        sessionStorage.setItem('comparare-timp', Date.now().toString());
        actualizeazaUIComparare();
    }

    function actualizeazaUIComparare() {
        const container = document.getElementById('container-comparare');
        const lista     = document.getElementById('comparare-lista');
        const btnAf     = document.getElementById('btn-afiseaza-comparare');
        if (!container) return;

        container.classList.toggle('activ', comparareList.length > 0);

        if (lista) {
            lista.innerHTML = comparareList.map(item => `
                <div class="comparare-produs-item">
                    <span>${item.nume}</span>
                    <button class="btn-sterge-comparare" data-id="${item.id}" title="Șterge din comparare">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>`).join('');
            lista.querySelectorAll('.btn-sterge-comparare').forEach(btn => {
                btn.addEventListener('click', function() {
                    comparareList = comparareList.filter(x => x.id !== parseInt(this.dataset.id));
                    salveazaComparare();
                    document.querySelectorAll('.btn-compara').forEach(b => {
                        b.disabled = false;
                        b.setAttribute('title', 'Adaugă la comparare');
                        b.classList.toggle('in-comparare', comparareList.some(x => x.id === parseInt(b.dataset.id)));
                    });
                });
            });
        }

        if (btnAf) btnAf.style.display = comparareList.length === 2 ? '' : 'none';

        const dezactivat = comparareList.length >= 2;
        document.querySelectorAll('.btn-compara').forEach(btn => {
            const inList = comparareList.some(x => x.id === parseInt(btn.dataset.id));
            btn.disabled = dezactivat && !inList;
            if (dezactivat && !inList) btn.setAttribute('title', 'Ștergeți un produs din lista de comparare');
            btn.classList.toggle('in-comparare', inList);
        });
    }

    function initComparare() {
        actualizeazaUIComparare();
        document.querySelectorAll('.btn-compara').forEach(btn => {
            btn.addEventListener('click', function(e) {
                e.stopPropagation();
                if (this.disabled) return;
                const id   = parseInt(this.dataset.id);
                const nume = this.dataset.nume || `Produs ${id}`;
                if (comparareList.some(x => x.id === id) || comparareList.length >= 2) return;
                comparareList.push({ id, nume });
                sessionStorage.setItem('comparare-timp', Date.now().toString());
                salveazaComparare();
            });
        });
        const btnAf = document.getElementById('btn-afiseaza-comparare');
        if (btnAf) {
            btnAf.addEventListener('click', function() {
                if (comparareList.length < 2) return;
                window.open(`/comparare?id1=${comparareList[0].id}&id2=${comparareList[1].id}`, '_blank', 'width=900,height=650,scrollbars=yes');
            });
        }
    }

    // ── [BONUS 4] onchange pe toate cele 8 inputuri ──────────────
    function initOnchange() {
        [inputText, inputPret, inputMontaj, inputDescriere].forEach(el => {
            if (el) el.addEventListener('input', filtreaza);
        });
        if (inputDiscount) inputDiscount.addEventListener('change', filtreaza);
        if (selectCateg)   selectCateg.addEventListener('change', filtreaza);
        if (selectLuni)    selectLuni.addEventListener('change', filtreaza);
        document.querySelectorAll('input[name="dificultate"]').forEach(r => {
            r.addEventListener('change', filtreaza);
        });
    }

    if (btnFiltrare)       btnFiltrare.addEventListener('click', filtreaza);
    if (btnSortAsc)        btnSortAsc.addEventListener('click',  () => sorteaza('asc'));
    if (btnSortDesc)       btnSortDesc.addEventListener('click', () => sorteaza('desc'));
    if (btnCalcul)         btnCalcul.addEventListener('click',   calculeaza);
    if (btnResetare)       btnResetare.addEventListener('click', reseteaza);
    if (btnFiltrareServer) btnFiltrareServer.addEventListener('click', filtreazaServer);

    initButoaneProdusPer();
    initModal();
    initOfertaTimer();
    initOnchange();
    initComparare();
    marcheazaCelMaiIeftin();
    genereazaPaginare();

    (function aplicaTema() {
        const tema = localStorage.getItem('tema') || 'light';
        document.documentElement.setAttribute('data-tema', tema);
        const sel = document.getElementById('tema-select');
        if (sel) sel.value = tema;
    })();

})();
