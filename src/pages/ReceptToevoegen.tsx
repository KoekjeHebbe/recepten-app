import { useState, useEffect, useRef, useLayoutEffect } from 'react'
import type React from 'react'
import type { ReactNode } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { Link2, Loader2, Camera, X, GripVertical, ChevronDown, ClipboardPaste, Upload } from 'lucide-react'
import {
  DndContext,
  closestCenter,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Recept, Ingredient, Onderdeel } from '../types'
import { useRecepten, maakId } from '../store/aangepaste-recepten'
import { useAuth } from '../store/auth'
import { api } from '../api/client'
import { CATEGORIE_NAMEN, categorieVan, categoriseer } from '../lib/categorieen'
import { EENHEID_GROEPEN, parseerOudeHoeveelheid } from '../lib/eenheden'
import { comprimeerAfbeelding } from '../lib/afbeelding'
import type { Eenheid } from '../lib/eenheden'
import ReceptKiezer from '../components/ReceptKiezer'
import PageHeader from '../components/PageHeader'
import Afbeelding from '../components/Afbeelding'
import ReceptBladwijzer from '../components/ReceptBladwijzer'
import { useTags } from '../store/tags'

// Maaltijdtypes en tags komen uit de gedeelde woordenlijst (beheerbaar via Extras).

// Een rij in de ingrediënteneditor is óf een ingrediënt, óf een sectie-kop
// (bijv. "Burgers", "Slaw"). Sectiekoppen worden niet als ingrediënt opgeslagen;
// ze bepalen de `groep` van de ingrediënten eronder.
type IngredientRij = Ingredient & { _key: number; _manuelleCategorie?: boolean; _sectie?: boolean }
type StapRij = { _key: number; tekst: string }

let _keyTeller = 0
function nieuweKey(): number {
  return Date.now() + (_keyTeller++) + Math.random()
}

function leegIngredient(): IngredientRij {
  return { naam: '', hoeveelheid: null, eenheid: 'g', voorraadkast: false, _key: nieuweKey() }
}

function leegSectie(naam = ''): IngredientRij {
  return { naam, hoeveelheid: null, eenheid: 'g', voorraadkast: false, _key: nieuweKey(), _sectie: true }
}

// Zet opgeslagen ingrediënten om naar editor-rijen: voegt een sectie-kop in
// telkens de `groep` verandert, zodat de groepen weer zichtbaar/bewerkbaar zijn.
function bouwIngredientRijen(ingredienten: Ingredient[]): IngredientRij[] {
  const rijen: IngredientRij[] = []
  let huidigeGroep = ''
  for (const ing of ingredienten) {
    const groep = (ing.groep ?? '').trim()
    if (groep !== huidigeGroep) {
      if (groep !== '') rijen.push(leegSectie(groep))
      huidigeGroep = groep
    }
    rijen.push({
      ...ing,
      _key: nieuweKey(),
      categorie: categorieVan(ing.naam, ing.categorie),
      _manuelleCategorie: !!ing.categorie,
    })
  }
  return rijen
}

function leegStap(tekst = ''): StapRij {
  return { _key: nieuweKey(), tekst }
}

// Drag-handle props, afgeleid van de useSortable-return zodat de types kloppen.
type SortableReturn = ReturnType<typeof useSortable>
type HandleProps = { attributes: SortableReturn['attributes']; listeners: SortableReturn['listeners'] }

// Versleepbare rij — levert de drag-handle props aan via render-prop.
function Sorteerbaar({ id, children }: {
  id: UniqueIdentifier
  children: (handle: HandleProps) => ReactNode
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 10 : undefined,
    position: 'relative' as const,
  }
  return (
    <div ref={setNodeRef} style={style}>
      {children({ attributes, listeners })}
    </div>
  )
}

function DragHandle({ attributes, listeners }: HandleProps) {
  return (
    <button
      type="button"
      {...attributes}
      {...listeners}
      tabIndex={-1}
      title="Versleep om te herordenen"
      aria-label="Versleep om te herordenen"
      className="self-center w-7 h-9 flex items-center justify-center text-olive-700/35 hover:text-olive-700/60 cursor-grab active:cursor-grabbing touch-none flex-shrink-0"
    >
      <GripVertical size={16} aria-hidden="true" />
    </button>
  )
}

// Tekstvak dat meegroeit met de inhoud, zodat een lange stap op gsm volledig zichtbaar is.
function GroeiendTekstvak(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight + 2}px`
  }, [props.value])
  return <textarea ref={ref} {...props} />
}

function arrowStap(waarde: number | null): number {
  const w = waarde ?? 0
  if (w >= 20) return 5
  if (w >= 10) return 1
  return 0.5
}

export default function ReceptToevoegen() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isBewerkModus = !!id
  const { voegReceptToe, updateRecept, alleRecepten, laden: receptenLaden } = useRecepten()
  const { isIngelogd } = useAuth()
  const { maaltijden, tags: tagOpties, laden: tagsLaden } = useTags()
  const MAALTIJD_TYPES = maaltijden.map(m => m.naam)
  const BESCHIKBARE_TAGS = tagOpties.map(t => t.naam)

  const bestaandRecept = isBewerkModus ? alleRecepten.find(r => r.id === id) : undefined

  const [titel, setTitel] = useState('')
  const [personen, setPersonen] = useState(4)
  const [bronUrl, setBronUrl] = useState('')
  const [afbeeldingUrl, setAfbeeldingUrl] = useState('')
  const [geselecteerdeMaaltijd, setGeselecteerdeMaaltijd] = useState<string[]>([])
  const [geselecteerdeTags, setGeselecteerdeTags] = useState<string[]>([])
  const [nieuwTag, setNieuwTag] = useState('')
  const [ingredienten, setIngredienten] = useState<IngredientRij[]>([leegIngredient()])
  const [onderdelen, setOnderdelen] = useState<Onderdeel[]>([])
  const [bereiding, setBereiding] = useState<StapRij[]>([leegStap()])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } })
  )

  function handleIngredientDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    setIngredienten(prev => {
      const oud = prev.findIndex(i => i._key === active.id)
      const nieuw = prev.findIndex(i => i._key === over.id)
      return oud === -1 || nieuw === -1 ? prev : arrayMove(prev, oud, nieuw)
    })
  }

  function handleStapDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    setBereiding(prev => {
      const oud = prev.findIndex(s => s._key === active.id)
      const nieuw = prev.findIndex(s => s._key === over.id)
      return oud === -1 || nieuw === -1 ? prev : arrayMove(prev, oud, nieuw)
    })
  }
  const [calorieen, setCalorieen] = useState('')
  const [koolhydraten, setKoolhydraten] = useState('')
  const [eiwitten, setEiwitten] = useState('')
  const [vetten, setVetten] = useState('')
  const [schatting, setSchatting] = useState(true)
  const [fout, setFout] = useState('')
  const [laden, setLaden] = useState(false)
  const [toonImport, setToonImport] = useState(false)
  const [importUrl, setImportUrl] = useState('')
  const [importLaden, setImportLaden] = useState(false)
  const [importFout, setImportFout] = useState('')
  const [tiktokModus, setTiktokModus] = useState(false)
  const [tiktokBeschrijving, setTiktokBeschrijving] = useState('')
  const [fotoPreview, setFotoPreview] = useState<string | null>(null)
  const [fotoMediaType, setFotoMediaType] = useState<string>('image/jpeg')
  const [fotoLaden, setFotoLaden] = useState(false)
  const [fotoFout, setFotoFout] = useState('')
  const [plakTekst, setPlakTekst] = useState('')
  const [tekstLaden, setTekstLaden] = useState(false)
  const [tekstFout, setTekstFout] = useState('')
  const [uploadLaden, setUploadLaden] = useState(false)
  const [uploadFout, setUploadFout] = useState('')

  // Vul formulier in bij bewerkingsmodus. Wacht tot de woordenlijst geladen is,
  // anders belandt een zelf toegevoegd maaltijdtype bij de gewone tags.
  useEffect(() => {
    if (!bestaandRecept || tagsLaden) return
    setTitel(bestaandRecept.titel)
    setPersonen(bestaandRecept.personen)
    setBronUrl(bestaandRecept.bron_url ?? '')
    setAfbeeldingUrl(bestaandRecept.afbeelding_url ?? '')
    const tagsZonderRecept = bestaandRecept.tags.filter(t => t !== 'recept')
    setGeselecteerdeMaaltijd(tagsZonderRecept.filter(t => MAALTIJD_TYPES.includes(t)))
    setGeselecteerdeTags(tagsZonderRecept.filter(t => !MAALTIJD_TYPES.includes(t)))
    setIngredienten(bouwIngredientRijen(bestaandRecept.ingredienten))
    setOnderdelen(bestaandRecept.onderdelen ?? [])
    setBereiding(bestaandRecept.bereiding.map(t => leegStap(t)))
    setCalorieen(String(bestaandRecept.voedingswaarden.per_portie.calorieen || ''))
    setKoolhydraten(String(bestaandRecept.voedingswaarden.per_portie.koolhydraten || ''))
    setEiwitten(String(bestaandRecept.voedingswaarden.per_portie.eiwitten || ''))
    setVetten(String(bestaandRecept.voedingswaarden.per_portie.vetten || ''))
    setSchatting(bestaandRecept.voedingswaarden.schatting)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bestaandRecept, tagsLaden])

  // Plakken (Ctrl+V) van een screenshot — bijv. uit het Knipprogramma — terwijl het
  // importpaneel open staat: behandel als foto-import. Er verschijnt eerst een
  // preview, dus er gebeurt niets zonder bevestiging. Pastes in het afbeelding-veld
  // stoppen de bubbel en worden daar als upload afgehandeld.
  useEffect(() => {
    if (isBewerkModus || !toonImport) return
    function onPaste(e: ClipboardEvent) {
      const item = Array.from(e.clipboardData?.items ?? []).find(i => i.type.startsWith('image/'))
      const file = item?.getAsFile()
      if (!file) return
      e.preventDefault()
      verwerkFoto(file)
    }
    document.addEventListener('paste', onPaste)
    return () => document.removeEventListener('paste', onPaste)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBewerkModus, toonImport])

  // Recept dat via de bladwijzer "TNP → Recept" binnenkwam (zie App.tsx): importeer meteen.
  useEffect(() => {
    if (isBewerkModus || !isIngelogd) return
    let ruw: string | null = null
    try { ruw = sessionStorage.getItem('tnp-import'); sessionStorage.removeItem('tnp-import') } catch { /* privémodus */ }
    if (!ruw) return
    try {
      const data = JSON.parse(ruw) as { url?: string; recept?: unknown }
      if (!data.url || !data.recept) return
      setToonImport(true)
      setImportUrl(data.url)
      importeerViaUrl(undefined, { url: data.url, jsonld: JSON.stringify(data.recept) })
    } catch {
      setToonImport(true)
      setImportFout('De gegevens van de bladwijzer waren onleesbaar. Probeer opnieuw of plak de tekst.')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isIngelogd, isBewerkModus])

  if (!isIngelogd) {
    return (
      <div className="text-center py-20 text-olive-700/40">
        <p className="text-4xl mb-4">🔒</p>
        <p className="mb-4 text-sm">Je moet ingelogd zijn om recepten toe te voegen.</p>
        <Link to="/login" className="text-terracotta-600 underline underline-offset-2 text-sm font-medium">
          Inloggen
        </Link>
      </div>
    )
  }

  // In bewerkmodus: wacht tot de recepten geladen zijn voor we "niet gevonden" tonen
  if (isBewerkModus && !bestaandRecept) {
    if (receptenLaden) {
      return (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 rounded-full border-2 border-olive-700/15 border-t-terracotta-600 animate-spin" />
        </div>
      )
    }
    return (
      <div className="text-center py-20 text-olive-700/40">
        <p className="text-4xl mb-4">🔍</p>
        <p className="mb-4 text-sm">Dit recept bestaat niet (meer).</p>
        <Link to="/" className="text-terracotta-600 underline underline-offset-2 text-sm font-medium">Naar overzicht</Link>
      </div>
    )
  }

  async function verwerkFoto(file: File) {
    if (!file.type.startsWith('image/')) { setFotoFout('Kies een afbeeldingsbestand.'); return }
    setFotoFout('')
    try {
      // Comprimeer vóór verzending: grote telefoonfoto's passen dan altijd,
      // en de upload naar Gemini is een stuk sneller.
      const { base64, mediaType } = await comprimeerAfbeelding(file)
      setFotoMediaType(mediaType)
      setFotoPreview(`data:${mediaType};base64,${base64}`)
    } catch (err) {
      setFotoFout(err instanceof Error ? err.message : 'Kon de afbeelding niet verwerken.')
    }
  }

  /** Pak een afbeelding uit een plak-event; null als er geen in zit. */
  function afbeeldingUitPaste(e: React.ClipboardEvent): File | null {
    const item = Array.from(e.clipboardData?.items ?? []).find(i => i.type.startsWith('image/'))
    return item?.getAsFile() ?? null
  }

  /** Upload een receptfoto (gecomprimeerd) en zet de URL in het afbeelding-veld. */
  async function uploadAfbeelding(file: File) {
    if (!file.type.startsWith('image/')) { setUploadFout('Kies een afbeeldingsbestand.'); return }
    setUploadFout('')
    setUploadLaden(true)
    try {
      const { base64, mediaType } = await comprimeerAfbeelding(file)
      const res = await api.post<{ url: string }>('/afbeeldingen', { afbeelding: base64, media_type: mediaType })
      setAfbeeldingUrl(res.url)
    } catch (err) {
      setUploadFout(err instanceof Error ? err.message : 'Uploaden mislukt')
    } finally {
      setUploadLaden(false)
    }
  }

  /** Vul het formulier met het resultaat van een import (URL, foto of tekst). */
  function pasImportToe(res: Recept, opties: { bronUrl?: string } = {}) {
    setTitel(res.titel || '')
    setPersonen(res.personen || 4)
    setBronUrl(opties.bronUrl ?? '')
    setAfbeeldingUrl(res.afbeelding_url ?? '')
    const importTags = (res.tags ?? []).filter((t: string) => t !== 'recept')
    setGeselecteerdeMaaltijd(importTags.filter((t: string) => MAALTIJD_TYPES.includes(t)))
    setGeselecteerdeTags(importTags.filter((t: string) => !MAALTIJD_TYPES.includes(t)))
    if (res.ingredienten?.length) {
      setIngredienten(bouwIngredientRijen(res.ingredienten.map((i: Ingredient) => {
        const parsed = typeof i.hoeveelheid === 'string' ? parseerOudeHoeveelheid(i.hoeveelheid) : null
        // Let op: || i.p.v. ?? — een lege eenheid uit de API mag de geparste niet overschrijven
        return { ...i, hoeveelheid: parsed?.hoeveelheid ?? (typeof i.hoeveelheid === 'number' ? i.hoeveelheid : null), eenheid: i.eenheid || parsed?.eenheid || '' }
      })))
    }
    if (res.bereiding?.length) setBereiding(res.bereiding.map((t: string) => leegStap(t)))
    const vw = res.voedingswaarden?.per_portie
    if (vw) {
      setCalorieen(String(vw.calorieen || ''))
      setKoolhydraten(String(vw.koolhydraten || ''))
      setEiwitten(String(vw.eiwitten || ''))
      setVetten(String(vw.vetten || ''))
      setSchatting(res.voedingswaarden?.schatting ?? true)
    }
  }

  async function importeerViaFoto() {
    if (!fotoPreview) return
    setFotoFout('')
    setFotoLaden(true)
    try {
      // Strip "data:image/jpeg;base64," prefix
      const base64 = fotoPreview.split(',')[1]
      const res = await api.post<Recept>('/foto', { afbeelding: base64, media_type: fotoMediaType })
      pasImportToe(res)
      setFotoPreview(null)
    } catch (err) {
      setFotoFout(err instanceof Error ? err.message : 'Importeren mislukt')
    } finally {
      setFotoLaden(false)
    }
  }

  async function importeerViaTekst() {
    if (!plakTekst.trim()) return
    setTekstFout('')
    setTekstLaden(true)
    try {
      const res = await api.post<Recept>('/tekst', { tekst: plakTekst.trim() })
      pasImportToe(res)
      setPlakTekst('')
    } catch (err) {
      setTekstFout(err instanceof Error ? err.message : 'Importeren mislukt')
    } finally {
      setTekstLaden(false)
    }
  }

  async function importeerViaUrl(beschrijving?: string, vanBladwijzer?: { url: string; jsonld: string }) {
    const url = vanBladwijzer?.url ?? importUrl.trim()
    if (!url) return
    setImportFout('')
    setImportLaden(true)
    try {
      const body: Record<string, string> = { url }
      if (beschrijving) body.beschrijving = beschrijving
      if (vanBladwijzer) body.jsonld = vanBladwijzer.jsonld

      const res = await api.post<Recept & { voedingswaarden: Recept['voedingswaarden']; tiktok?: boolean; waarschuwing?: string | null }>('/importeer', body)

      // TikTok stap 1: backend vraagt om beschrijving
      if (res.tiktok) {
        setTiktokModus(true)
        setImportLaden(false)
        return
      }

      pasImportToe(res, { bronUrl: res.bron_url ?? url })
      setImportUrl('')
      setTiktokModus(false)
      setTiktokBeschrijving('')
      if (res.waarschuwing) setImportFout(res.waarschuwing)
    } catch (err) {
      setImportFout(err instanceof Error ? err.message : 'Importeren mislukt')
    } finally {
      setImportLaden(false)
    }
  }

  function toggleMaaltijd(tag: string) {
    setGeselecteerdeMaaltijd(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    )
  }

  function toggleTag(tag: string) {
    setGeselecteerdeTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    )
  }

  function voegCustomTagToe() {
    const tag = nieuwTag.trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '')
    if (!tag || geselecteerdeTags.includes(tag) || BESCHIKBARE_TAGS.includes(tag)) { setNieuwTag(''); return }
    setGeselecteerdeTags(prev => [...prev, tag])
    setNieuwTag('')
  }

  function updateIngredient(idx: number, veld: keyof Ingredient, waarde: string | number | boolean | null) {
    setIngredienten(prev => prev.map((ing, i) => {
      if (i !== idx) return ing
      const updated = { ...ing, [veld]: waarde }
      // Sectiekoppen: enkel de naam bijwerken, geen categorie-logica
      if (ing._sectie) return updated
      // Auto-detect categorie bij naam-wijziging, tenzij al handmatig ingesteld
      if (veld === 'naam' && typeof waarde === 'string' && !ing._manuelleCategorie) {
        const gesuggereerd = categoriseer(waarde)
        updated.categorie = gesuggereerd !== 'Overig' ? gesuggereerd : ing.categorie
      }
      return updated
    }))
  }

  function updateEenheid(idx: number, nieuweEenheid: Eenheid) {
    setIngredienten(prev => prev.map((ing, i) => {
      if (i !== idx) return ing
      return { ...ing, eenheid: nieuweEenheid }
    }))
  }

  function setIngredientCategorie(idx: number, categorie: string) {
    setIngredienten(prev => prev.map((ing, i) =>
      i === idx ? { ...ing, categorie, _manuelleCategorie: true } : ing
    ))
  }

  async function opslaan() {
    if (!titel.trim()) { setFout('Vul een titel in.'); return }
    if (ingredienten.filter(i => !i._sectie).every(i => !i.naam.trim())) { setFout('Voeg minstens één ingrediënt toe.'); return }
    if (bereiding.every(s => !s.tekst.trim())) { setFout('Voeg minstens één bereidingsstap toe.'); return }
    setFout('')
    setLaden(true)

    const parseMacro = (s: string) => parseFloat(s.replace(',', '.')) || 0
    const cal = parseMacro(calorieen)
    const kh = parseMacro(koolhydraten)
    const eiw = parseMacro(eiwitten)
    const vet = parseMacro(vetten)

    const recept: Recept = {
      id: isBewerkModus ? id! : maakId(titel),
      titel: titel.trim(),
      datum: bestaandRecept?.datum ?? new Date().toISOString().slice(0, 10),
      personen,
      bron_url: bronUrl.trim() || null,
      afbeelding_url: afbeeldingUrl.trim() || null,
      tags: ['recept', ...geselecteerdeMaaltijd, ...geselecteerdeTags],
      ingredienten: (() => {
        const uit: Ingredient[] = []
        let huidigeGroep = ''
        for (const rij of ingredienten) {
          if (rij._sectie) { huidigeGroep = rij.naam.trim(); continue }
          if (!rij.naam.trim()) continue
          uit.push({
            naam: rij.naam.trim(),
            hoeveelheid: rij.hoeveelheid !== null && rij.hoeveelheid !== undefined ? Number(rij.hoeveelheid) : null,
            eenheid: rij.eenheid ?? 'g',
            voorraadkast: rij.voorraadkast,
            // Alleen een zelf gekozen categorie bewaren; de automatische wordt
            // live berekend zodat verbeteringen aan categoriseer() doorwerken.
            ...(rij._manuelleCategorie && rij.categorie ? { categorie: rij.categorie } : {}),
            ...(huidigeGroep ? { groep: huidigeGroep } : {}),
          })
        }
        return uit
      })(),
      onderdelen: onderdelen.filter(od => od.recept_id && od.porties > 0),
      bereiding: bereiding.map(s => s.tekst.trim()).filter(Boolean),
      voedingswaarden: {
        per_portie: { calorieen: cal, koolhydraten: kh, eiwitten: eiw, vetten: vet },
        totaal: { calorieen: cal * personen, koolhydraten: kh * personen, eiwitten: eiw * personen, vetten: vet * personen },
        schatting,
      },
    }

    try {
      if (isBewerkModus) {
        await updateRecept(recept)
        navigate(`/recept/${recept.id}`)
      } else {
        const nieuw = await voegReceptToe(recept)
        navigate(`/recept/${nieuw.id}`)
      }
    } catch (err) {
      setFout(err instanceof Error ? err.message : 'Opslaan mislukt')
    } finally {
      setLaden(false)
    }
  }

  const inputCls = "w-full px-4 py-2.5 rounded-2xl border border-olive-700/10 bg-white text-sm text-olive-700 placeholder:text-olive-700/50 focus:outline-none focus:ring-2 focus:ring-terracotta-600/25 transition-all"
  const sectionCls = "rounded-4xl bg-white border border-olive-700/8 shadow-card p-5 sm:p-7 mb-4"
  const labelCls = "block text-[11px] font-bold text-olive-700/55 uppercase tracking-widest mb-1.5"

  return (
    <div className="max-w-2xl mx-auto">
      <PageHeader terug titel={isBewerkModus ? 'Recept bewerken' : 'Recept toevoegen'} />

      {/* Importeer — alleen bij nieuw recept, ingeklapt zodat handmatig invoeren vooropstaat */}
      {!isBewerkModus && (
        <div className="rounded-4xl bg-white border border-olive-700/8 shadow-card mb-4 overflow-hidden">
          <button
            type="button"
            onClick={() => setToonImport(p => !p)}
            aria-expanded={toonImport}
            className="w-full flex items-center justify-between gap-2 p-6 text-left hover:bg-cream/40 transition-colors"
          >
            <span className="font-semibold text-olive-700 text-sm uppercase tracking-widest">Automatisch importeren</span>
            <span className="text-xs text-olive-700/50 flex items-center gap-1.5">
              van link, tekst of foto
              <ChevronDown size={14} aria-hidden="true" className={`transition-transform duration-200 ${toonImport ? '' : '-rotate-90'}`} />
            </span>
          </button>
          {toonImport && (
          <div className="px-6 pb-6 space-y-5">

          {/* URL import */}
          <div>
            <p className="text-xs text-olive-700/40 mb-2.5 flex items-center gap-1.5"><Link2 size={12} /> Via URL</p>
            <div className="flex gap-2">
              <input
                type="url"
                value={importUrl}
                onChange={e => setImportUrl(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') importeerViaUrl() }}
                placeholder="Recept-URL of TikTok-link plakken…"
                className="flex-1 px-4 py-2.5 rounded-2xl border border-olive-700/10 bg-white text-sm text-olive-700 placeholder:text-olive-700/50 focus:outline-none focus:ring-2 focus:ring-terracotta-600/25 transition-all"
              />
              <button
                type="button"
                onClick={() => importeerViaUrl()}
                disabled={importLaden || !importUrl.trim()}
                className="px-4 py-2.5 rounded-2xl bg-olive-700 text-cream text-sm font-semibold btn-magnetic transition-all disabled:opacity-40 flex items-center gap-1.5 whitespace-nowrap"
              >
                {importLaden && <Loader2 size={14} className="animate-spin" />}
                {importLaden ? 'Bezig…' : 'Importeer'}
              </button>
            </div>
            {importFout && <p className="mt-2 text-xs text-terracotta-600">{importFout}</p>}
            <ReceptBladwijzer />

            {/* TikTok: beschrijving plakken */}
            {tiktokModus && (
              <div className="mt-3 space-y-2">
                <p className="text-xs text-olive-700/60">Plak de beschrijving van de TikTok-video hieronder (kopieer de caption met ingrediënten):</p>
                <textarea
                  value={tiktokBeschrijving}
                  onChange={e => setTiktokBeschrijving(e.target.value)}
                  placeholder="Bijv: Pasta met kip en pesto&#10;&#10;Ingrediënten:&#10;300g pasta&#10;2 kipfilets&#10;..."
                  rows={5}
                  className="w-full px-4 py-2.5 rounded-2xl border border-olive-700/10 bg-white text-sm text-olive-700 placeholder:text-olive-700/50 focus:outline-none focus:ring-2 focus:ring-terracotta-600/25 transition-all resize-y"
                />
                <button
                  type="button"
                  onClick={() => importeerViaUrl(tiktokBeschrijving)}
                  disabled={importLaden || !tiktokBeschrijving.trim()}
                  className="px-4 py-2.5 rounded-2xl bg-olive-700 text-cream text-sm font-semibold btn-magnetic transition-all disabled:opacity-40 flex items-center gap-1.5"
                >
                  {importLaden && <Loader2 size={14} className="animate-spin" />}
                  {importLaden ? 'Bezig…' : 'Importeer TikTok-recept'}
                </button>
              </div>
            )}
          </div>

          {/* Tekst import — plakken is nauwkeuriger dan een screenshot (geen OCR) */}
          <div>
            <p className="text-xs text-olive-700/40 mb-2.5 flex items-center gap-1.5"><ClipboardPaste size={12} aria-hidden="true" /> Via tekst plakken</p>
            <textarea
              value={plakTekst}
              onChange={e => setPlakTekst(e.target.value)}
              placeholder={'Plak hier de receptekst (ingrediënten én bereiding)…'}
              rows={5}
              className="w-full px-4 py-2.5 rounded-2xl border border-olive-700/10 bg-white text-base sm:text-sm text-olive-700 placeholder:text-olive-700/50 focus:outline-none focus:ring-2 focus:ring-terracotta-600/25 transition-all resize-y"
            />
            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={importeerViaTekst}
                disabled={tekstLaden || !plakTekst.trim()}
                className="btn btn-secondary btn-md"
              >
                {tekstLaden && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
                {tekstLaden ? 'Bezig…' : 'Importeer tekst'}
              </button>
              {plakTekst.trim() && !tekstLaden && (
                <span className="text-[11px] text-olive-700/40">{plakTekst.trim().length} tekens</span>
              )}
            </div>
            {tekstFout && <p className="mt-2 text-xs text-terracotta-600">{tekstFout}</p>}
          </div>

          {/* Foto import */}
          <div>
            <p className="text-xs text-olive-700/40 mb-2.5 flex items-center gap-1.5"><Camera size={12} /> Via foto van kookboek</p>
            {!fotoPreview ? (
              <label className="flex flex-col items-center justify-center gap-2 w-full py-8 rounded-2xl border-2 border-dashed border-olive-700/15 hover:border-olive-700/30 hover:bg-olive-50/50 cursor-pointer transition-all">
                <Camera size={24} className="text-olive-700/25" />
                <span className="text-sm text-olive-700/40">Klik om een foto te kiezen — of plak een screenshot (Ctrl+V)</span>
                <span className="text-xs text-olive-700/25">JPG, PNG, WEBP — wordt automatisch verkleind</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={e => e.target.files?.[0] && verwerkFoto(e.target.files[0])}
                />
              </label>
            ) : (
              <div className="relative rounded-2xl overflow-hidden border border-olive-700/10">
                <img src={fotoPreview} alt="Preview" className="w-full max-h-64 object-contain bg-olive-50" />
                <button
                  type="button"
                  onClick={() => { setFotoPreview(null); setFotoFout('') }}
                  className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 border border-olive-700/10 flex items-center justify-center hover:bg-cream transition-all"
                >
                  <X size={14} className="text-olive-700/60" />
                </button>
                <div className="p-3 flex gap-2 justify-end bg-white">
                  <button
                    type="button"
                    onClick={importeerViaFoto}
                    disabled={fotoLaden}
                    className="px-4 py-2 rounded-xl bg-olive-700 text-cream text-sm font-semibold btn-magnetic transition-all disabled:opacity-40 flex items-center gap-1.5"
                  >
                    {fotoLaden && <Loader2 size={14} className="animate-spin" />}
                    {fotoLaden ? 'Bezig met analyseren…' : 'Analyseer foto'}
                  </button>
                </div>
              </div>
            )}
            {fotoFout && <p className="mt-2 text-xs text-terracotta-600">{fotoFout}</p>}
          </div>
          </div>
          )}
        </div>
      )}

      {fout && (
        <div className="mb-5 px-5 py-3.5 bg-terracotta-50 border border-terracotta-200 rounded-3xl text-sm text-terracotta-700 font-medium">
          {fout}
        </div>
      )}

      <div className={sectionCls + ' space-y-4'}>
        <h2 className="font-semibold text-olive-700 text-sm uppercase tracking-widest">Basis</h2>
        <div>
          <label className={labelCls}>Titel *</label>
          <input type="text" value={titel} onChange={e => setTitel(e.target.value)}
            placeholder="Naam van het gerecht" className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Personen</label>
          <input type="number" min={1} value={personen}
            onChange={e => setPersonen(parseInt(e.target.value) || 1)}
            className="w-24 px-4 py-2.5 rounded-2xl border border-olive-700/10 bg-white text-sm text-olive-700 focus:outline-none focus:ring-2 focus:ring-terracotta-600/25" />
        </div>
        <div>
          <label className={labelCls}>Bron URL (optioneel)</label>
          <input type="url" value={bronUrl} onChange={e => setBronUrl(e.target.value)}
            placeholder="https://..." className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Afbeelding (optioneel)</label>
          <div className="flex gap-2">
            <input type="url" value={afbeeldingUrl} onChange={e => setAfbeeldingUrl(e.target.value)}
              onPaste={e => {
                const file = afbeeldingUitPaste(e)
                if (file) { e.preventDefault(); e.stopPropagation(); uploadAfbeelding(file) }
              }}
              placeholder="Link, upload of plak (Ctrl+V)" className={inputCls + ' flex-1 min-w-0'} />
            <label className={`btn btn-outline btn-md cursor-pointer flex-shrink-0 ${uploadLaden ? 'opacity-50 pointer-events-none' : ''}`}>
              {uploadLaden
                ? <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                : <Upload size={14} aria-hidden="true" />}
              {uploadLaden ? 'Bezig…' : 'Upload'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) uploadAfbeelding(f); e.target.value = '' }}
              />
            </label>
          </div>
          {uploadFout && <p className="mt-2 text-xs text-terracotta-600">{uploadFout}</p>}
          {afbeeldingUrl.trim() && (
            <div className="mt-3 relative inline-block">
              <Afbeelding src={afbeeldingUrl} alt="Voorbeeld" className="h-28 w-44 rounded-2xl border border-olive-700/10" imgClassName="object-cover" fallbackClassName="text-2xl" />
              <button type="button" onClick={() => setAfbeeldingUrl('')}
                aria-label="Verwijder afbeelding"
                className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-white border border-olive-700/15 text-olive-700/60 hover:text-terracotta-600 flex items-center justify-center shadow-card">
                <X size={12} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>

      <div className={sectionCls + ' space-y-4'}>
        <h2 className="font-semibold text-olive-700 text-sm uppercase tracking-widest">Categorisering</h2>
        {/* Maaltijdtype */}
        <div>
          <label className={labelCls}>Maaltijdtype</label>
          <div className="flex flex-wrap gap-2">
            {MAALTIJD_TYPES.map(tag => (
              <button key={tag} type="button" onClick={() => toggleMaaltijd(tag)}
                aria-pressed={geselecteerdeMaaltijd.includes(tag)}
                className={`text-[11px] px-3 py-1 rounded-full border font-semibold tracking-wide transition-all btn-magnetic ${
                  geselecteerdeMaaltijd.includes(tag)
                    ? 'bg-terracotta-600 text-white border-terracotta-600'
                    : 'bg-cream border-olive-700/10 text-olive-700/50 hover:border-olive-700/20'
                }`}>
                {tag}
              </button>
            ))}
          </div>
        </div>

        {/* Tags */}
        <div>
          <label className={labelCls}>Tags</label>
          <div className="flex flex-wrap gap-2 mb-2">
            {BESCHIKBARE_TAGS.map(tag => (
              <button key={tag} type="button" onClick={() => toggleTag(tag)}
                aria-pressed={geselecteerdeTags.includes(tag)}
                className={`text-[11px] px-3 py-1 rounded-full border font-semibold tracking-wide transition-all btn-magnetic ${
                  geselecteerdeTags.includes(tag)
                    ? 'bg-olive-700 text-cream border-olive-700'
                    : 'bg-cream border-olive-700/10 text-olive-700/50 hover:border-olive-700/20'
                }`}>
                {tag.replace(/_/g, ' ')}
              </button>
            ))}
            {/* Custom tags (toegevoegd door gebruiker) */}
            {geselecteerdeTags.filter(t => !BESCHIKBARE_TAGS.includes(t)).map(tag => (
              <button key={tag} type="button" onClick={() => toggleTag(tag)}
                className="text-[11px] px-3 py-1 rounded-full border font-semibold tracking-wide transition-all btn-magnetic bg-olive-700 text-cream border-olive-700 flex items-center gap-1">
                {tag.replace(/_/g, ' ')}
                <X size={12} />
              </button>
            ))}
          </div>
          {/* Eigen tag toevoegen */}
          <div className="flex gap-2 mt-1">
            <input
              type="text"
              value={nieuwTag}
              onChange={e => setNieuwTag(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), voegCustomTagToe())}
              placeholder="Eigen tag toevoegen…"
              className="flex-1 min-w-0 px-3 py-2 rounded-2xl border border-olive-700/10 bg-white text-sm text-olive-700 placeholder:text-olive-700/50 focus:outline-none focus:ring-2 focus:ring-terracotta-600/25"
            />
            <button type="button" onClick={voegCustomTagToe}
              disabled={!nieuwTag.trim()}
              className="px-4 py-2 rounded-2xl border border-olive-700/15 bg-olive-50 text-sm font-semibold text-olive-700 hover:border-olive-700/30 transition-all disabled:opacity-50 disabled:bg-white">
              Toevoegen
            </button>
          </div>
        </div>
      </div>

      <div className={sectionCls}>
        <h2 className="font-semibold text-olive-700 text-sm uppercase tracking-widest mb-4">Ingrediënten</h2>
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleIngredientDragEnd}>
          <SortableContext items={ingredienten.map(i => i._key)} strategy={verticalListSortingStrategy}>
            <div className="space-y-2">
              {ingredienten.map((ing, idx) => (
                <Sorteerbaar key={ing._key} id={ing._key}>
                  {handle => ing._sectie ? (
                    /* Sectie-kop (bijv. "Burgers", "Slaw", "Saus") */
                    <div className="flex gap-2 items-center pt-2">
                      <DragHandle {...handle} />
                      <input type="text" value={ing.naam}
                        onChange={e => updateIngredient(idx, 'naam', e.target.value)}
                        placeholder="Sectienaam (bijv. Saus)"
                        className="flex-1 min-w-0 px-3 py-2 rounded-2xl border border-terracotta-600/20 bg-terracotta-50/50 text-sm font-bold uppercase tracking-widest text-terracotta-700 placeholder:text-terracotta-600/40 placeholder:font-normal placeholder:normal-case placeholder:tracking-normal focus:outline-none focus:ring-2 focus:ring-terracotta-600/25" />
                      <button type="button" onClick={() => setIngredienten(prev => prev.filter((_, i) => i !== idx))}
                        aria-label="Verwijder sectie"
                        className="w-9 h-9 rounded-xl border border-olive-700/10 text-olive-700/45 hover:text-terracotta-600 hover:border-terracotta-200 text-sm transition-all btn-magnetic flex-shrink-0 flex items-center justify-center">
                        ✕
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <div className="flex flex-wrap sm:flex-nowrap gap-2 items-center">
                        <DragHandle {...handle} />
                        <input type="text" value={ing.naam}
                          onChange={e => updateIngredient(idx, 'naam', e.target.value)}
                          placeholder="Ingrediënt"
                          aria-label={`Naam ingrediënt ${idx + 1}`}
                          className="flex-1 min-w-0 basis-[calc(100%-2.75rem)] sm:basis-auto px-3 py-2 rounded-2xl border border-olive-700/10 bg-white text-sm text-olive-700 placeholder:text-olive-700/50 focus:outline-none focus:ring-2 focus:ring-terracotta-600/25" />
                        <span className="w-7 flex-shrink-0 sm:hidden" aria-hidden="true" />
                        <input
                          type="number"
                          min={0}
                          step={arrowStap(ing.hoeveelheid)}
                          value={ing.hoeveelheid ?? ''}
                          onChange={e => updateIngredient(idx, 'hoeveelheid', e.target.value === '' ? null : parseFloat(e.target.value))}
                          placeholder="0"
                          aria-label={`Hoeveelheid ingrediënt ${idx + 1}`}
                          className="flex-1 min-w-0 sm:flex-none sm:w-20 px-3 py-2 rounded-2xl border border-olive-700/10 bg-white text-sm text-olive-700 text-right tabular-nums placeholder:text-olive-700/50 focus:outline-none focus:ring-2 focus:ring-terracotta-600/25" />
                        <select
                          value={ing.eenheid ?? 'g'}
                          onChange={e => updateEenheid(idx, e.target.value as Eenheid)}
                          aria-label={`Eenheid ingrediënt ${idx + 1}`}
                          className="w-24 flex-shrink-0 px-2 py-2 rounded-2xl border border-olive-700/10 bg-white text-sm text-olive-700 focus:outline-none focus:ring-2 focus:ring-terracotta-600/25 cursor-pointer"
                        >
                          {EENHEID_GROEPEN.map(groep => (
                            <optgroup key={groep.label} label={groep.label}>
                              {groep.eenheden.map(e => (
                                <option key={e} value={e}>{e === '' ? '—' : e}</option>
                              ))}
                            </optgroup>
                          ))}
                        </select>
                        <button type="button"
                          onClick={() => updateIngredient(idx, 'voorraadkast', !ing.voorraadkast)}
                          title="Voorraadkast"
                          aria-label="Voorraadkast-item"
                          aria-pressed={ing.voorraadkast}
                          className={`w-9 h-9 rounded-xl border text-sm transition-all btn-magnetic flex-shrink-0 flex items-center justify-center ${ing.voorraadkast ? 'bg-olive-50 border-olive-700/20' : 'bg-white border-olive-700/8 opacity-30'}`}>
                          <span aria-hidden="true">🏠</span>
                        </button>
                        {ingredienten.length > 1 && (
                          <button type="button" onClick={() => setIngredienten(prev => prev.filter((_, i) => i !== idx))}
                            aria-label={`Verwijder ingrediënt ${idx + 1}`}
                            className="w-9 h-9 rounded-xl border border-olive-700/10 text-olive-700/45 hover:text-terracotta-600 hover:border-terracotta-200 text-sm transition-all btn-magnetic flex-shrink-0 flex items-center justify-center">
                            ✕
                          </button>
                        )}
                      </div>
                      {ing.naam.trim() && (
                        <div className="pl-9 flex items-center gap-1.5">
                          <span className="text-[11px] text-olive-700/45 uppercase tracking-widest font-semibold">Categorie:</span>
                          <select
                            value={ing.categorie || 'Overig'}
                            onChange={e => setIngredientCategorie(idx, e.target.value)}
                            className="text-[11px] text-olive-700/60 bg-transparent border-none focus:outline-none cursor-pointer hover:text-olive-700 transition-colors font-medium"
                          >
                            {CATEGORIE_NAMEN.map(c => (
                              <option key={c} value={c}>{c}</option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  )}
                </Sorteerbaar>
              ))}
            </div>
          </SortableContext>
        </DndContext>
        <div className="mt-4 flex items-center gap-4">
          <button type="button" onClick={() => setIngredienten(prev => [...prev, leegIngredient()])}
            className="text-sm text-terracotta-600 hover:text-terracotta-700 font-semibold btn-magnetic transition-colors">
            + Ingrediënt toevoegen
          </button>
          <button type="button" onClick={() => setIngredienten(prev => [...prev, leegSectie()])}
            className="text-sm text-olive-700/50 hover:text-olive-700 font-semibold btn-magnetic transition-colors">
            + Sectie toevoegen
          </button>
        </div>
      </div>

      <div className={sectionCls}>
        <h2 className="font-semibold text-olive-700 text-sm uppercase tracking-widest mb-1">Onderdelen</h2>
        <p className="text-xs text-olive-700/50 mb-4">
          Andere recepten die in dit gerecht gebruikt worden. Hun ingrediënten verschijnen automatisch
          op de boodschappenlijst, hun macro's tellen mee.
        </p>
        <div className="space-y-2">
          {onderdelen.map((od, idx) => (
            <div key={idx} className="flex flex-wrap sm:flex-nowrap gap-2 items-center">
              <div className="flex basis-full sm:basis-auto sm:flex-1 min-w-0">
                <ReceptKiezer
                  value={od.recept_id}
                  excludeIds={isBewerkModus && id ? [id] : []}
                  onChange={recept_id =>
                    setOnderdelen(prev => prev.map((o, i) => i === idx ? { ...o, recept_id } : o))
                  }
                />
              </div>
              <input
                type="number"
                min={0}
                step={arrowStap(od.porties)}
                value={od.porties}
                onChange={e => setOnderdelen(prev => prev.map((o, i) => i === idx ? { ...o, porties: parseFloat(e.target.value) || 0 } : o))}
                className="w-20 px-3 py-2 rounded-2xl border border-olive-700/10 bg-white text-sm text-olive-700 text-right tabular-nums focus:outline-none focus:ring-2 focus:ring-terracotta-600/25"
              />
              <span className="text-xs text-olive-700/50 font-medium whitespace-nowrap">porties</span>
              <button type="button" onClick={() => setOnderdelen(prev => prev.filter((_, i) => i !== idx))}
                aria-label={`Verwijder onderdeel ${idx + 1}`}
                className="w-9 h-9 rounded-xl border border-olive-700/10 text-olive-700/45 hover:text-terracotta-600 hover:border-terracotta-200 text-sm transition-all btn-magnetic flex-shrink-0 flex items-center justify-center">
                ✕
              </button>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setOnderdelen(prev => [...prev, { recept_id: '', porties: 1 }])}
          className="mt-4 text-sm text-terracotta-600 hover:text-terracotta-700 font-semibold btn-magnetic transition-colors">
          + Onderdeel toevoegen
        </button>
      </div>

      <div className={sectionCls}>
        <h2 className="font-semibold text-olive-700 text-sm uppercase tracking-widest mb-4">Bereiding</h2>
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleStapDragEnd}>
          <SortableContext items={bereiding.map(s => s._key)} strategy={verticalListSortingStrategy}>
            <div className="space-y-3">
              {bereiding.map((stap, idx) => (
                <Sorteerbaar key={stap._key} id={stap._key}>
                  {handle => (
                    <div className="flex gap-1.5 sm:gap-2 items-start">
                      <DragHandle {...handle} />
                      <span className="w-6 h-6 mt-2.5 flex-shrink-0 rounded-full bg-terracotta-600/10 text-terracotta-600 text-xs font-bold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <GroeiendTekstvak value={stap.tekst}
                        onChange={e => setBereiding(prev => prev.map(s => s._key === stap._key ? { ...s, tekst: e.target.value } : s))}
                        placeholder={`Stap ${idx + 1}`} rows={2} aria-label={`Stap ${idx + 1}`}
                        className="flex-1 min-w-0 min-h-[8rem] sm:min-h-[4.5rem] px-3 sm:px-4 py-2.5 rounded-2xl border border-olive-700/10 bg-white text-[15px] sm:text-sm leading-relaxed text-olive-700 placeholder:text-olive-700/50 focus:outline-none focus:ring-2 focus:ring-terracotta-600/25 resize-y overflow-hidden" />
                      {bereiding.length > 1 && (
                        <button type="button" onClick={() => setBereiding(prev => prev.filter(s => s._key !== stap._key))}
                          aria-label={`Verwijder stap ${idx + 1}`}
                          className="w-9 h-9 mt-1 rounded-xl border border-olive-700/10 text-olive-700/45 hover:text-terracotta-600 hover:border-terracotta-200 text-sm transition-all btn-magnetic flex-shrink-0 flex items-center justify-center">
                          ✕
                        </button>
                      )}
                    </div>
                  )}
                </Sorteerbaar>
              ))}
            </div>
          </SortableContext>
        </DndContext>
        <button type="button" onClick={() => setBereiding(prev => [...prev, leegStap()])}
          className="mt-4 text-sm text-terracotta-600 hover:text-terracotta-700 font-semibold btn-magnetic transition-colors">
          + Stap toevoegen
        </button>
      </div>

      <div className={sectionCls + ' mb-7'}>
        <h2 className="font-semibold text-olive-700 text-sm uppercase tracking-widest mb-4">
          Voedingswaarden per portie <span className="text-olive-700/30 font-normal normal-case tracking-normal">(optioneel)</span>
        </h2>
        <div className="grid grid-cols-2 gap-3 mb-4">
          {[
            { label: 'Calorieën (kcal)', value: calorieen, set: setCalorieen },
            { label: 'Koolhydraten (g)', value: koolhydraten, set: setKoolhydraten },
            { label: 'Eiwitten (g)', value: eiwitten, set: setEiwitten },
            { label: 'Vetten (g)', value: vetten, set: setVetten },
          ].map(({ label, value, set }) => (
            <div key={label}>
              <label className={labelCls}>{label}</label>
              <input type="text" inputMode="decimal" value={value}
                onChange={e => set(e.target.value.replace(/[^0-9.,]/g, ''))}
                placeholder="0"
                className="w-full px-4 py-2.5 rounded-2xl border border-olive-700/10 bg-white text-sm text-olive-700 focus:outline-none focus:ring-2 focus:ring-terracotta-600/25" />
            </div>
          ))}
        </div>
        <label className="flex items-center gap-2.5 text-sm text-olive-700/50 cursor-pointer">
          <input type="checkbox" checked={schatting} onChange={e => setSchatting(e.target.checked)} className="rounded" />
          Dit zijn schattingen
        </label>
      </div>

      <button onClick={opslaan} disabled={laden}
        className="btn btn-primary w-full py-3.5 text-sm tracking-wide">
        {laden ? 'Bezig met opslaan…' : isBewerkModus ? 'Wijzigingen opslaan' : 'Recept opslaan'}
      </button>
    </div>
  )
}
