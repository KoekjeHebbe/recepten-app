<?php
/**
 * Virtuele voorraad: wat er in de voorraadkast en de diepvries ligt.
 * Gedeeld per huishouden (superadmins delen één voorraad, zoals het weekmenu).
 *
 *   GET    /api/voorraad          → { items: [...] }
 *   POST   /api/voorraad          { naam, hoeveelheid?, eenheid?, locatie, notitie? } → item
 *   PUT    /api/voorraad/{id}     (zelfde velden, deels) → item
 *   DELETE /api/voorraad/{id}
 */
require_once __DIR__ . '/config.php';
cors();
$gebruiker = vereisLogin();

const VOORRAAD_LOCATIES = ['kast', 'diepvries'];
const VOORRAAD_EENHEDEN = ['stuk', 'blik', 'pot', 'pak', 'zak', 'fles', 'doos', 'portie', 'g', 'kg', 'ml', 'l'];

db()->exec('CREATE TABLE IF NOT EXISTS voorraad_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    eigenaar_id INT NOT NULL,
    naam VARCHAR(190) NOT NULL,
    hoeveelheid DECIMAL(10,2) NULL,
    eenheid VARCHAR(20) NOT NULL DEFAULT \'stuk\',
    locatie VARCHAR(20) NOT NULL DEFAULT \'kast\',
    notitie VARCHAR(255) NOT NULL DEFAULT \'\',
    aangemaakt_op TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    bijgewerkt_op TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX (eigenaar_id)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');

function voorraadEigenaar(array $g): int {
    $sub = (int)$g['sub'];
    if (defined('SUPERADMIN_IDS') && in_array($sub, SUPERADMIN_IDS, true)) return min(SUPERADMIN_IDS);
    return $sub;
}

function voorraadRij(array $r): array {
    return [
        'id'            => (int)$r['id'],
        'naam'          => $r['naam'],
        'hoeveelheid'   => $r['hoeveelheid'] === null ? null : (float)$r['hoeveelheid'],
        'eenheid'       => $r['eenheid'],
        'locatie'       => $r['locatie'],
        'notitie'       => $r['notitie'],
        'bijgewerkt_op' => $r['bijgewerkt_op'],
    ];
}

/** Valideer de velden uit de body; $volledig = alle verplichte velden nodig (POST). */
function voorraadVelden(array $d, bool $volledig): array {
    $uit = [];
    if ($volledig || array_key_exists('naam', $d)) {
        $naam = mb_substr(trim((string)($d['naam'] ?? '')), 0, 190);
        if ($naam === '') error('Geef een naam op.');
        $uit['naam'] = $naam;
    }
    if ($volledig || array_key_exists('hoeveelheid', $d)) {
        $h = $d['hoeveelheid'] ?? null;
        if ($h === '' || $h === null) $uit['hoeveelheid'] = null;
        elseif (!is_numeric($h) || $h < 0 || $h > 100000) error('Ongeldige hoeveelheid.');
        else $uit['hoeveelheid'] = round((float)$h, 2);
    }
    if ($volledig || array_key_exists('eenheid', $d)) {
        $e = (string)($d['eenheid'] ?? 'stuk');
        $uit['eenheid'] = in_array($e, VOORRAAD_EENHEDEN, true) ? $e : 'stuk';
    }
    if ($volledig || array_key_exists('locatie', $d)) {
        $l = (string)($d['locatie'] ?? 'kast');
        if (!in_array($l, VOORRAAD_LOCATIES, true)) error('Ongeldige locatie.');
        $uit['locatie'] = $l;
    }
    if ($volledig || array_key_exists('notitie', $d)) {
        $uit['notitie'] = mb_substr(trim((string)($d['notitie'] ?? '')), 0, 255);
    }
    return $uit;
}

$eigenaar = voorraadEigenaar($gebruiker);
$methode  = $_SERVER['REQUEST_METHOD'];
$id       = (int)trim($_SERVER['PATH_INFO'] ?? '', '/');

function haalItem(int $id, int $eigenaar): array {
    $st = db()->prepare('SELECT * FROM voorraad_items WHERE id = ? AND eigenaar_id = ?');
    $st->execute([$id, $eigenaar]);
    $r = $st->fetch(PDO::FETCH_ASSOC);
    if (!$r) error('Niet gevonden', 404);
    return $r;
}

if ($methode === 'GET' && !$id) {
    $st = db()->prepare('SELECT * FROM voorraad_items WHERE eigenaar_id = ? ORDER BY locatie, naam');
    $st->execute([$eigenaar]);
    json(['items' => array_map('voorraadRij', $st->fetchAll(PDO::FETCH_ASSOC))]);
}

if ($methode === 'POST' && !$id) {
    $v = voorraadVelden(body(), true);
    $aantal = db()->prepare('SELECT COUNT(*) FROM voorraad_items WHERE eigenaar_id = ?');
    $aantal->execute([$eigenaar]);
    if ((int)$aantal->fetchColumn() >= 1000) error('Voorraad is vol (max. 1000 items).', 413);
    db()->prepare('INSERT INTO voorraad_items (eigenaar_id, naam, hoeveelheid, eenheid, locatie, notitie) VALUES (?, ?, ?, ?, ?, ?)')
        ->execute([$eigenaar, $v['naam'], $v['hoeveelheid'], $v['eenheid'], $v['locatie'], $v['notitie']]);
    json(voorraadRij(haalItem((int)db()->lastInsertId(), $eigenaar)), 201);
}

if ($methode === 'PUT' && $id) {
    haalItem($id, $eigenaar);
    $v = voorraadVelden(body(), false);
    if ($v) {
        $set = implode(', ', array_map(fn($k) => "$k = ?", array_keys($v)));
        db()->prepare("UPDATE voorraad_items SET $set WHERE id = ? AND eigenaar_id = ?")
            ->execute([...array_values($v), $id, $eigenaar]);
    }
    json(voorraadRij(haalItem($id, $eigenaar)));
}

if ($methode === 'DELETE' && $id) {
    haalItem($id, $eigenaar);
    db()->prepare('DELETE FROM voorraad_items WHERE id = ? AND eigenaar_id = ?')->execute([$id, $eigenaar]);
    json(['ok' => true]);
}

error('Methode niet toegestaan', 405);
