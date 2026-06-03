-- ================================================================
-- SETUP_DB.SQL – rulat conectat la baza de date: bazadedatetw
-- In pgAdmin: deschide Query Tool cu bazadedatetw selectat, apoi F5
-- ================================================================

-- Pasul 1: Drepturi pe schema publica pentru utilizator_web
GRANT USAGE ON SCHEMA public TO utilizator_web;
GRANT CREATE ON SCHEMA public TO utilizator_web;

-- Pasul 2: Creeaza enumeratia pentru categoria principala
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'categorie_produs') THEN
        CREATE TYPE categorie_produs AS ENUM (
            'navigatie', 'camera', 'conectivitate', 'interior', 'iluminare'
        );
    END IF;
END
$$;

-- Pasul 3: Creeaza tabelul de produse
CREATE TABLE IF NOT EXISTS produse (
    id                 SERIAL PRIMARY KEY,
    nume               VARCHAR(200) NOT NULL,
    descriere          TEXT,
    imagine            VARCHAR(500),
    categorie          categorie_produs NOT NULL,
    tip_montaj         VARCHAR(100),
    pret               DECIMAL(10,2) NOT NULL,
    garantie_luni      INTEGER,
    data_adaugare      DATE,
    dificultate        VARCHAR(50),
    modele_compatibile TEXT,
    necesita_codare    BOOLEAN DEFAULT false
);

-- Pasul 4: Acorda drepturi pe tabel
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE produse TO utilizator_web;
GRANT USAGE, SELECT ON SEQUENCE produse_id_seq TO utilizator_web;

-- Pasul 5: Insereaza 17 produse de test
INSERT INTO produse (nume, descriere, imagine, categorie, tip_montaj, pret, garantie_luni, data_adaugare, dificultate, modele_compatibile, necesita_codare)
VALUES
(
    'Modul Activare CarPlay/Android Auto OEM',
    'Activare nativa CarPlay si Android Auto prin ODIS Engineering, fara modificari hardware. Compatibil cu sistemul de navigatie existent. Include verificare completa de compatibilitate, configurare si testare finala. Nu necesita cablaje suplimentare.',
    '/resurse/imagini/galerie/carplay_activat.png',
    'conectivitate', 'Plug & Play', 350.00, 6, '2023-03-15', 'Usor',
    'Golf 7,Golf 7.5', false
),
(
    'Camera Mers Inapoi OEM Golf 7',
    'Camera originala VW cu ghidaje de parcare dinamice afisate pe ecranul MMI. Imagine HD color cu unghi larg de 170 de grade. Include mufa OEM, suport de montaj si toate garniturile necesare pentru o instalare perfecta.',
    '/resurse/imagini/galerie/camera_instalata.png',
    'camera', 'Cu codare', 480.00, 12, '2023-05-20', 'Mediu',
    'Golf 7,Golf 7.5,Passat B8', true
),
(
    'Kit Upgrade Navigatie MIB2',
    'Upgrade complet de la sistemul MIB1 la MIB2 cu ecran tactil de 8 inch, harti actualizate si suport pentru aplicatii. Include unitatea centrala, toate cablajele OEM necesare si codul de activare ODIS. Compatibil cu sistemul audio existent.',
    '/resurse/imagini/galerie/navigatie_mib2.png',
    'navigatie', 'Modificare cablaj', 1200.00, 6, '2022-11-10', 'Dificil',
    'Golf 7,Passat B8,Tiguan', true
),
(
    'Volan Sport GTI Multifunctional',
    'Volan sport din piele si alcantara cu butoane multifunctionale pentru controlul audio, telefon si cruise control. Include padele schimbator din aluminiu mat. Compatibil cu airbag-ul original si sistemul de claxon. Include adaptorul de centrare si toate garniturile.',
    '/resurse/imagini/galerie/volan_sport.png',
    'interior', 'Complex', 890.00, 12, '2023-01-05', 'Dificil',
    'Golf 6,Golf 7', true
),
(
    'Kit Iluminare Ambianta 30 Zone',
    'Sistem complet de iluminat ambiant pe 30 de zone independente cu control prin MMI/ecran tactil. Culori RGB programabile din milioane de optiuni. Include toate benzile LED de inalta calitate, modulul de control central si toate cablajele necesare.',
    '/resurse/imagini/galerie/rezultat_retrofit.png',
    'iluminare', 'Cu codare', 750.00, 6, '2023-07-18', 'Mediu',
    'Golf 7.5,Golf 8,Tiguan', true
),
(
    'Modul OBD Connect Pro',
    'Modul de conectivitate OBD2 wireless Bluetooth/WiFi pentru diagnosticare si activare functii ascunse. Compatibil cu aplicatii iOS si Android: OBDeleven, VCDS, Carista. Plug & Play direct in portul OBD2, fara modificari.',
    '/resurse/imagini/galerie/odis_diagnoza.png',
    'conectivitate', 'Plug & Play', 199.00, 3, '2022-08-30', 'Usor',
    'Golf 5,Golf 6,Golf 7,Passat,Tiguan,Skoda Octavia', false
),
(
    'Camera 360 Panoramica Surround View',
    'Sistem de camere surround view pentru vizualizare panoramica 360 de grade in timp real pe ecranul MMI. Include 4 camere HD cu unghiuri de 185 grade, unitatea de procesare video si toate cablajele OEM. Ghidaje de parcare dinamice pe toate camerele.',
    '/resurse/imagini/galerie/camera_highline.png',
    'camera', 'Complex', 1800.00, 12, '2023-09-01', 'Dificil',
    'Golf 7.5,Tiguan,Passat B8', true
),
(
    'Set Difuzoare Premium Focal 165mm',
    'Set de difuzoare coaxiale Focal Performance PS 165F3E cu putere 80W RMS si sensibilitate de 89dB. Instalare directa in locasurile originale, fara modificari ale caroseriei. Include adaptorii si grile de protectie. Calitate audio de inalta fidelitate.',
    '/resurse/imagini/galerie/interior_vag.png',
    'interior', 'Plug & Play', 560.00, 24, '2023-02-14', 'Usor',
    'Golf 5,Golf 6,Golf 7,Passat', false
),
(
    'Modul MirrorLink si Android Auto Full',
    'Activare completa MirrorLink, Android Auto wireless si proiectie ecran smartphone pe afisajul MMI. Configurare completa prin ODIS Engineering, include toate optiunile video. Testare completa cu telefon Android si iPhone.',
    '/resurse/imagini/galerie/carplay_activat.png',
    'conectivitate', 'Cu codare', 420.00, 6, '2023-04-22', 'Mediu',
    'Golf 7,Golf 7.5,Passat B8', true
),
(
    'Kit LED Interior Complet Premium',
    'Set complet de becuri LED CANBUS de ultima generatie pentru iluminatul interior. Include: 2 plafoniere centrale, 4 lumini portiere, lumina portbagaj, placuta numar si iluminat picior pasager. Plug & Play, fara erori pe bord.',
    '/resurse/imagini/galerie/rezultat_retrofit.png',
    'iluminare', 'Plug & Play', 280.00, 6, '2023-06-10', 'Usor',
    'Golf 6,Golf 7,Passat,Tiguan,Skoda Octavia', false
),
(
    'Navigatie Discover Pro 9.2 inch',
    'Unitate de navigatie Discover Pro cu ecran tactil de 9.2 inch Full HD, Apple CarPlay wireless, Android Auto wireless, WiFi integrat, Bluetooth 5.0 si harti de inalta rezolutie. Include toate cablajele OEM si codul de activare pentru functionalitatile premium.',
    '/resurse/imagini/galerie/navigatie_mib2.png',
    'navigatie', 'Complex', 2500.00, 24, '2022-12-05', 'Dificil',
    'Golf 7,Golf 7.5', true
),
(
    'Senzori Parcare Fata OEM cu Display',
    'Senzori de parcare fata originali VW, 4 bucati, cu afisaj vizual si sonor pe ecranul MMI. Instalare in bara fata originala cu gauri, include toate garniturile si cablajele necesare. Compatibil cu sistemele de parcare existente.',
    '/resurse/imagini/galerie/camera_instalata.png',
    'camera', 'Modificare cablaj', 650.00, 12, '2023-08-15', 'Mediu',
    'Golf 7,Polo,Skoda Rapid', true
),
(
    'Modul Climatronic si Virtual Cockpit',
    'Upgrade dual: instalare Climatronic cu control independent zona sofer/pasager si Virtual Cockpit digital cu ecran de 12.3 inch. Afisaj digital complet al instrumentelor de bord cu multiple vizualizari. Include interfata OEM completa si codare ODIS.',
    '/resurse/imagini/galerie/interior_vag.png',
    'interior', 'Complex', 3200.00, 12, '2023-10-20', 'Dificil',
    'Golf 7', true
),
(
    'Adaptor CarPlay Wireless USB-C',
    'Adaptor compact care converteste CarPlay cu cablu in CarPlay wireless. Conectare automata la pornirea masinii, fara a atinge telefonul. Latenta de sub 150ms, compatibil cu toate modelele iPhone incepand cu iOS 10+.',
    '/resurse/imagini/galerie/carplay_activat.png',
    'conectivitate', 'Plug & Play', 320.00, 3, '2023-11-08', 'Usor',
    'Golf 7,Golf 7.5,Golf 8,Passat B8,Tiguan,Skoda Octavia', false
),
(
    'Faruri Full LED Matrix IQ.Light',
    'Faruri full LED cu tehnologie Matrix IQ.Light de ultima generatie. Adaptare automata si continua a fascicolului la traficul inconjurator, eliminand orbirea soferilor din sens opus. Include modulele de codare PDLS+, adaptare si calibrare profesionala.',
    '/resurse/imagini/galerie/rezultat_retrofit.png',
    'iluminare', 'Modificare cablaj', 4200.00, 24, '2023-12-01', 'Dificil',
    'Golf 8', true
),
(
    'Camera Frontala Lane Assist si ACC',
    'Camera frontala monoculara pentru Lane Assist cu avertizare la deviere si Adaptive Cruise Control cu frenare automata de urgenta. Include radarul de proximitate frontal, modulul de calibrare si codarea ODIS necesara pentru functionare.',
    '/resurse/imagini/galerie/camera_highline.png',
    'camera', 'Complex', 1350.00, 12, '2023-07-25', 'Dificil',
    'Golf 7.5,Golf 8,Tiguan', true
),
(
    'Padele Schimbator DSG OEM',
    'Padele schimbator viteze din aluminiu mat periat cu finisaj premium, montate direct pe coloana volanului. Design identic cu cel OEM al liniei R-Line. Instalare simpla clip-on fara modificari. Compatibil cu cutia automata DSG/S-tronic.',
    '/resurse/imagini/galerie/volan_sport.png',
    'interior', 'Plug & Play', 180.00, 6, '2022-09-14', 'Usor',
    'Golf 7,Passat B8,Tiguan', false
);

-- ================================================================
-- [BONUS 9] Imagini multiple per produs
-- ================================================================
CREATE TABLE IF NOT EXISTS imagini_produs (
    id         SERIAL PRIMARY KEY,
    id_produs  INTEGER REFERENCES produse(id) ON DELETE CASCADE,
    cale_imagine VARCHAR(500) NOT NULL,
    ord        INTEGER DEFAULT 0
);
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE imagini_produs TO utilizator_web;
GRANT USAGE, SELECT ON SEQUENCE imagini_produs_id_seq TO utilizator_web;

INSERT INTO imagini_produs (id_produs, cale_imagine, ord) VALUES
(1, '/resurse/imagini/galerie/carplay_activat.png',  0),
(1, '/resurse/imagini/galerie/navigatie_mib2.png',   1),
(1, '/resurse/imagini/galerie/odis_diagnoza.png',    2),
(2, '/resurse/imagini/galerie/camera_instalata.png', 0),
(2, '/resurse/imagini/galerie/camera_highline.png',  1),
(2, '/resurse/imagini/galerie/odis_diagnoza.png',    2),
(3, '/resurse/imagini/galerie/navigatie_mib2.png',   0),
(3, '/resurse/imagini/galerie/interior_vag.png',     1),
(3, '/resurse/imagini/galerie/odis_diagnoza.png',    2),
(4, '/resurse/imagini/galerie/volan_sport.png',      0),
(4, '/resurse/imagini/galerie/interior_vag.png',     1),
(5, '/resurse/imagini/galerie/rezultat_retrofit.png',0),
(5, '/resurse/imagini/galerie/interior_vag.png',     1),
(6, '/resurse/imagini/galerie/odis_diagnoza.png',    0),
(6, '/resurse/imagini/galerie/carplay_activat.png',  1),
(7, '/resurse/imagini/galerie/camera_highline.png',  0),
(7, '/resurse/imagini/galerie/camera_instalata.png', 1),
(7, '/resurse/imagini/galerie/rezultat_retrofit.png',2),
(8, '/resurse/imagini/galerie/interior_vag.png',     0),
(8, '/resurse/imagini/galerie/volan_sport.png',      1),
(9, '/resurse/imagini/galerie/carplay_activat.png',  0),
(9, '/resurse/imagini/galerie/navigatie_mib2.png',   1),
(10,'/resurse/imagini/galerie/rezultat_retrofit.png',0),
(10,'/resurse/imagini/galerie/interior_vag.png',     1),
(11,'/resurse/imagini/galerie/navigatie_mib2.png',   0),
(11,'/resurse/imagini/galerie/carplay_activat.png',  1),
(11,'/resurse/imagini/galerie/odis_diagnoza.png',    2),
(12,'/resurse/imagini/galerie/camera_instalata.png', 0),
(12,'/resurse/imagini/galerie/camera_highline.png',  1),
(13,'/resurse/imagini/galerie/interior_vag.png',     0),
(13,'/resurse/imagini/galerie/volan_sport.png',      1),
(14,'/resurse/imagini/galerie/carplay_activat.png',  0),
(14,'/resurse/imagini/galerie/navigatie_mib2.png',   1),
(15,'/resurse/imagini/galerie/rezultat_retrofit.png',0),
(15,'/resurse/imagini/galerie/interior_vag.png',     1),
(16,'/resurse/imagini/galerie/camera_highline.png',  0),
(16,'/resurse/imagini/galerie/odis_diagnoza.png',    1),
(17,'/resurse/imagini/galerie/volan_sport.png',      0),
(17,'/resurse/imagini/galerie/interior_vag.png',     1);

-- ================================================================
-- [BONUS 17] Seturi de produse
-- ================================================================
CREATE TABLE IF NOT EXISTS seturi (
    id       SERIAL PRIMARY KEY,
    nume     VARCHAR(200) NOT NULL,
    descriere TEXT
);
CREATE TABLE IF NOT EXISTS asociere_set (
    id        SERIAL PRIMARY KEY,
    id_set    INTEGER REFERENCES seturi(id) ON DELETE CASCADE,
    id_produs INTEGER REFERENCES produse(id) ON DELETE CASCADE
);
GRANT SELECT, INSERT, UPDATE, DELETE ON seturi TO utilizator_web;
GRANT USAGE, SELECT ON SEQUENCE seturi_id_seq TO utilizator_web;
GRANT SELECT, INSERT, UPDATE, DELETE ON asociere_set TO utilizator_web;
GRANT USAGE, SELECT ON SEQUENCE asociere_set_id_seq TO utilizator_web;

INSERT INTO seturi (nume, descriere) VALUES
('Kit CarPlay Wireless Complet',
 'Tot ce ai nevoie pentru CarPlay wireless: modul activare OEM, adaptor wireless si camera mers inapoi.'),
('Kit Navigatie Premium',
 'Upgrade complet al sistemului de navigatie cu Discover Pro, MirrorLink si interfete video.'),
('Kit Interior Sport',
 'Transforma interiorul cu volan sport GTI, iluminat ambiant 30 zone si Virtual Cockpit.'),
('Kit Camere Complet',
 'Sistem complet de camere: mers inapoi OEM, 360 panoramic si camera frontala Lane Assist.'),
('Kit Iluminare Totala',
 'Pachet complet de iluminat: 30 zone ambiante RGB si kit LED interior premium Plug & Play.');

INSERT INTO asociere_set (id_set, id_produs) VALUES
(1, 1), (1, 14), (1, 2),
(2, 3), (2, 11), (2, 9),
(3, 4), (3, 5),  (3, 13),
(4, 2), (4, 7),  (4, 16),
(5, 5), (5, 10);

-- Extensia unaccent (necesara pentru B10 filtrare server-side)
CREATE EXTENSION IF NOT EXISTS unaccent;
