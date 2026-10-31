import { useMemo, useState } from 'react'
import { Minus, Plus, Pencil, Trash2, Search, Snowflake, Archive } from 'lucide-react'
import type { VoorraadItem, VoorraadLocatie } from '../types'
import { useVoorraad, VOORRAAD_EENHEDEN, voorraadStap, formatVoorraad } from '../store/voorraad'
import { useRecepten } from '../store/aangepaste-recepten'
import { CATEGORIE_NAMEN, categoriseer } from '../lib/categorieen'
import PageHeader from '../components/PageHeader'
import Bevestiging from '../components/Bevestiging'

const LOCATIES: { id: VoorraadLocatie; label: string; icon: typeof Archive }[] = [
  { id: 'kast', label: 'Voorraadkast', icon: Archive },
  { id: 'diepvries', label: 'Diepvries', icon: Snowflake },
]

const LOCATIE_KEY = 'voorraad-locatie'
const veld = 'px-3 py-2 rounded-2xl border border-olive-700/12 bg-white text-base sm:text-sm text-olive-700 placeholder:text-olive-700/45 focus:outline-none focus:ring-2 focus:ring-terracotta-600/25'

function leesLocatie(): VoorraadLocatie {
  try { return localStorage.getItem(LOCATIE_KEY) === 'diepvries' ? 'diepvries' : 'kast' } catch { return 'kast' }
}

export default function Voorraad() {
  const { items, laden, fout, setFout, voegToe, werkBij, verwijder } = useVoorraad()
  const { alleRecepten } = useRecepten()
  const [locatie, setLocatie] = useState<VoorraadLocatie>(leesLocatie)
  const [zoek, setZoek] = useState('')
  const [naam, setNaam] = useState('')
  const [hoeveelheid, setHoeveelheid] = useState('1')
  const [eenheid, setEenheid] = useState('stuk')
  const [notitie, setNotitie] = useState('')
  const [bezig, setBezig] = useState(false)
  const [bewerkId, setBewerkId] = useState<number | null>(null)
  const [teVerwijderen, setTeVerwijderen] = useState<VoorraadItem | null>(null)

  function kiesLocatie(l: VoorraadLocatie) {
    setLocatie(l)
    setBewerkId(null)
    try { localStorage.setItem(LOCATIE_KEY, l) } catch { /* privémodus */ }
  }

  // Suggesties uit de ingrediënten van alle recepten
  const suggesties = useMemo(() => {
    const set = new Set<string>()
    alleRecepten.forEach(r => r.ingredienten.forEach(i => { if (i.naam.length < 40) set.add(i.naam.toLowerCase()) }))
    items.forEach(i => set.add(i.naam.toLowerCase()))
    return [...set].sort((a, b) => a.localeCompare(b, 'nl'))
  }, [alleRecepten, items])

  const telling = useMemo(() => ({
    kast: items.filter(i => i.locatie === 'kast').length,
    diepvries: items.filter(i => i.locatie === 'diepvries').length,
  }), [items])

  const groepen = useMemo(() => {
    const z = zoek.trim().toLowerCase()
    const zichtbaar = items
      .filter(i => i.locatie === locatie)
      .filter(i => !z || i.naam.toLowerCase().includes(z) || i.notitie.toLowerCase().includes(z))
    const perCategorie = new Map<string, VoorraadItem[]>()
    zichtbaar.forEach(i => {
      const c = categoriseer(i.naam)
      perCategorie.set(c, [...(perCategorie.get(c) ?? []), i])
    })
    return [...perCategorie.entries()]
      .sort((a, b) => CATEGORIE_NAMEN.indexOf(a[0]) - CATEGORIE_NAMEN.indexOf(b[0]))
      .map(([categorie, lijst]) => ({ categorie, lijst: lijst.sort((a, b) => a.naam.localeCompare(b.naam, 'nl')) }))
  }, [items, locatie, zoek])

  async function toevoegen(e: React.FormEvent) {
    e.preventDefault()
    if (!naam.trim() || bezig) return
    setBezig(true)
    try {
      const h = hoeveelheid.trim() === '' ? null : parseFloat(hoeveelheid.replace(',', '.'))
      await voegToe({ naam: naam.trim(), hoeveelheid: Number.isFinite(h as number) ? h : null, eenheid, locatie, notitie: notitie.trim() })
      setNaam(''); setHoeveelheid('1'); setNotitie('')
    } catch (err) {
      setFout(err instanceof Error ? err.message : 'Toevoegen mislukt')
    } finally {
      setBezig(false)
    }
  }

  function pasAan(item: VoorraadItem, richting: 1 | -1) {
    const stap = voorraadStap(item.eenheid)
    const nieuw = Math.max(0, Math.round(((item.hoeveelheid ?? 0) + richting * stap) * 100) / 100)
    werkBij(item.id, { hoeveelheid: nieuw }).catch(err => setFout(err instanceof Error ? err.message : 'Bijwerken mislukt'))
  }

  const actief = LOCATIES.find(l => l.id === locatie)!

  return (
    <div className="max-w-2xl mx-auto">
      <PageHeader titel="Voorraad" ondertitel="Wat ligt er nog in de kast en de diepvries?" />

      {/* Locatie-keuze */}
      <div className="grid grid-cols-2 gap-2 mb-4" role="tablist">
        {LOCATIES.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            role="tab"
            aria-selected={locatie === id}
            onClick={() => kiesLocatie(id)}
            className={`flex items-center justify-center gap-2 py-3 rounded-2xl border text-sm font-semibold transition-colors ${
              locatie === id ? 'bg-olive-700 text-cream border-olive-700' : 'bg-white text-olive-700 border-olive-700/10 hover:border-olive-700/25'
            }`}
          >
            <Icon size={16} aria-hidden="true" /> {label}
            <span className={`text-xs tabular-nums ${locatie === id ? 'text-cream/70' : 'text-olive-700/45'}`}>{telling[id]}</span>
          </button>
        ))}
      </div>

      {/* Toevoegen */}
      <form onSubmit={toevoegen} className="rounded-3xl bg-white border border-olive-700/8 shadow-card p-4 sm:p-5 mb-4 space-y-2">
        <p className="text-[11px] font-bold text-olive-700/55 uppercase tracking-widest">Toevoegen aan {actief.label.toLowerCase()}</p>
        <input
          value={naam}
          onChange={e => setNaam(e.target.value)}
          list="voorraad-suggesties"
          placeholder={locatie === 'diepvries' ? 'Bv. butterscotch in blokjes' : 'Bv. tomatenblokjes'}
          aria-label="Naam"
          className={`${veld} w-full`}
        />
        <datalist id="voorraad-suggesties">
          {suggesties.slice(0, 400).map(s => <option key={s} value={s} />)}
        </datalist>
        <div className="flex flex-wrap gap-2">
          <input
            value={hoeveelheid}
            onChange={e => setHoeveelheid(e.target.value)}
            inputMode="decimal"
            aria-label="Hoeveelheid"
            className={`${veld} w-20 text-right tabular-nums`}
          />
          <select value={eenheid} onChange={e => setEenheid(e.target.value)} aria-label="Eenheid" className={`${veld} w-24`}>
            {VOORRAAD_EENHEDEN.map(e => <option key={e} value={e}>{e}</option>)}
          </select>
          <input
            value={notitie}
            onChange={e => setNotitie(e.target.value)}
            placeholder={locatie === 'diepvries' ? 'Notitie (bv. ingevroren 12/10)' : 'Notitie (optioneel)'}
            aria-label="Notitie"
            className={`${veld} flex-1 min-w-[10rem]`}
          />
          <button type="submit" disabled={!naam.trim() || bezig} className="btn btn-primary btn-md disabled:opacity-50">
            <Plus size={16} aria-hidden="true" /> Toevoegen
          </button>
        </div>
      </form>

      {fout && (
        <div className="mb-4 px-4 py-3 bg-terracotta-50 border border-terracotta-200 rounded-2xl text-sm text-terracotta-700">{fout}</div>
      )}

      {telling[locatie] > 8 && (
        <div className="relative mb-3">
          <Search size={14} aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-olive-700/40" />
          <input value={zoek} onChange={e => setZoek(e.target.value)} type="search" placeholder="Zoek in de voorraad…" aria-label="Zoek in de voorraad"
            className={`${veld} w-full pl-9`} />
        </div>
      )}

      {/* Lijst */}
      <div className="rounded-3xl bg-white border border-olive-700/8 shadow-card p-4 sm:p-5">
        {laden ? (
          <p className="text-sm text-olive-700/50 py-4 text-center">Laden…</p>
        ) : groepen.length === 0 ? (
          <p className="text-sm text-olive-700/55 py-6 text-center">
            {zoek ? 'Niets gevonden.' : locatie === 'diepvries' ? 'De diepvries is nog leeg.' : 'De voorraadkast is nog leeg.'}
          </p>
        ) : groepen.map(({ categorie, lijst }) => (
          <div key={categorie} className="mb-4 last:mb-0">
            <p className="text-[11px] font-bold text-olive-700/55 uppercase tracking-widest mb-1">{categorie}</p>
            <ul className="divide-y divide-olive-700/6">
              {lijst.map(item => bewerkId === item.id ? (
                <BewerkRij
                  key={item.id}
                  item={item}
                  onAnnuleer={() => setBewerkId(null)}
                  onOpslaan={velden => {
                    setBewerkId(null)
                    werkBij(item.id, velden).catch(err => setFout(err instanceof Error ? err.message : 'Opslaan mislukt'))
                  }}
                />
              ) : (
                <li key={item.id} className={`flex items-center gap-2 py-2 ${item.hoeveelheid === 0 ? 'opacity-50' : ''}`}>
                  <button type="button" onClick={() => setBewerkId(item.id)} lang="nl"
                    className="flex-1 min-w-0 text-left py-1 hyphens-auto [overflow-wrap:anywhere]" title="Bewerken">
                    <span className="block text-[15px] sm:text-sm text-olive-700 leading-snug">
                      {item.naam}
                      {item.hoeveelheid === 0 && <span className="ml-1.5 text-xs font-semibold text-terracotta-600">op</span>}
                    </span>
                    {item.notitie && <span className="block text-xs text-olive-700/55 truncate">{item.notitie}</span>}
                  </button>
                  {item.hoeveelheid !== null ? (
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button onClick={() => pasAan(item, -1)} disabled={item.hoeveelheid <= 0} aria-label={`Minder ${item.naam}`}
                        className="w-8 h-8 rounded-full bg-cream border border-olive-700/12 flex items-center justify-center text-olive-700 disabled:opacity-30">
                        <Minus size={14} aria-hidden="true" />
                      </button>
                      <span className="min-w-[3.75rem] text-center text-sm font-medium text-olive-700 tabular-nums leading-tight">{formatVoorraad(item)}</span>
                      <button onClick={() => pasAan(item, 1)} aria-label={`Meer ${item.naam}`}
                        className="w-8 h-8 rounded-full bg-cream border border-olive-700/12 flex items-center justify-center text-olive-700">
                        <Plus size={14} aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-olive-700/45 flex-shrink-0">aanwezig</span>
                  )}
                  <button onClick={() => setBewerkId(item.id)} aria-label={`Bewerk ${item.naam}`}
                    className="hidden sm:flex w-8 h-8 rounded-full items-center justify-center text-olive-700/45 hover:text-olive-700 flex-shrink-0">
                    <Pencil size={14} aria-hidden="true" />
                  </button>
                  <button onClick={() => setTeVerwijderen(item)} aria-label={`Verwijder ${item.naam}`}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-olive-700/45 hover:text-terracotta-600 flex-shrink-0">
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <Bevestiging
        open={!!teVerwijderen}
        titel="Uit de voorraad halen?"
        melding={teVerwijderen ? `"${teVerwijderen.naam}" verdwijnt uit de ${teVerwijderen.locatie === 'diepvries' ? 'diepvries' : 'voorraadkast'}.` : ''}
        bevestigLabel="Verwijderen"
        gevaarlijk
        onAnnuleer={() => setTeVerwijderen(null)}
        onBevestig={() => {
          const item = teVerwijderen
          setTeVerwijderen(null)
          if (item) verwijder(item.id).catch(err => setFout(err instanceof Error ? err.message : 'Verwijderen mislukt'))
        }}
      />
    </div>
  )
}

function BewerkRij({ item, onOpslaan, onAnnuleer }: {
  item: VoorraadItem
  onOpslaan: (velden: Partial<Omit<VoorraadItem, 'id'>>) => void
  onAnnuleer: () => void
}) {
  const [naam, setNaam] = useState(item.naam)
  const [hoeveelheid, setHoeveelheid] = useState(item.hoeveelheid === null ? '' : String(item.hoeveelheid).replace('.', ','))
  const [eenheid, setEenheid] = useState(item.eenheid)
  const [locatie, setLocatie] = useState<VoorraadLocatie>(item.locatie)
  const [notitie, setNotitie] = useState(item.notitie)

  function opslaan(e: React.FormEvent) {
    e.preventDefault()
    if (!naam.trim()) return
    const h = hoeveelheid.trim() === '' ? null : parseFloat(hoeveelheid.replace(',', '.'))
    onOpslaan({ naam: naam.trim(), hoeveelheid: Number.isFinite(h as number) ? h : null, eenheid, locatie, notitie: notitie.trim() })
  }

  return (
    <li className="py-3">
      <form onSubmit={opslaan} className="space-y-2 rounded-2xl bg-cream/60 p-3">
        <input value={naam} onChange={e => setNaam(e.target.value)} aria-label="Naam" className={`${veld} w-full`} autoFocus />
        <div className="flex flex-wrap gap-2">
          <input value={hoeveelheid} onChange={e => setHoeveelheid(e.target.value)} inputMode="decimal" placeholder="—" aria-label="Hoeveelheid"
            className={`${veld} w-20 text-right tabular-nums`} />
          <select value={eenheid} onChange={e => setEenheid(e.target.value)} aria-label="Eenheid" className={`${veld} w-24`}>
            {VOORRAAD_EENHEDEN.map(e => <option key={e} value={e}>{e}</option>)}
          </select>
          <select value={locatie} onChange={e => setLocatie(e.target.value as VoorraadLocatie)} aria-label="Locatie" className={`${veld} w-36`}>
            <option value="kast">Voorraadkast</option>
            <option value="diepvries">Diepvries</option>
          </select>
        </div>
        <input value={notitie} onChange={e => setNotitie(e.target.value)} placeholder="Notitie" aria-label="Notitie" className={`${veld} w-full`} />
        <div className="flex gap-2 justify-end">
          <button type="button" onClick={onAnnuleer} className="btn btn-ghost btn-sm">Annuleer</button>
          <button type="submit" className="btn btn-secondary btn-sm">Opslaan</button>
        </div>
      </form>
    </li>
  )
}
