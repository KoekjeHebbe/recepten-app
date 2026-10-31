import { useCallback, useEffect, useState } from 'react'
import { api } from '../api/client'
import { useAuth } from './auth'
import type { VoorraadItem } from '../types'

export const VOORRAAD_EENHEDEN = ['stuk', 'blik', 'pot', 'pak', 'zak', 'fles', 'doos', 'portie', 'g', 'kg', 'ml', 'l'] as const

/** Stapgrootte voor de −/+ knoppen per eenheid. */
export function voorraadStap(eenheid: string): number {
  if (eenheid === 'g' || eenheid === 'ml') return 50
  if (eenheid === 'kg' || eenheid === 'l') return 0.25
  return 1
}

export function formatVoorraad(item: Pick<VoorraadItem, 'hoeveelheid' | 'eenheid'>): string {
  if (item.hoeveelheid === null) return ''
  const n = Math.round(item.hoeveelheid * 100) / 100
  const getal = String(n).replace('.', ',')
  const meervoud: Record<string, string> = { stuk: 'stuks', blik: 'blikken', pot: 'potten', pak: 'pakken', zak: 'zakken', fles: 'flessen', doos: 'dozen', portie: 'porties' }
  const eenheid = n !== 1 && meervoud[item.eenheid] ? meervoud[item.eenheid] : item.eenheid
  return `${getal} ${eenheid}`
}

const normaliseer = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\(.*?\)/g, '').split(',')[0].trim()

/**
 * Voorraaditems die bij een ingrediëntnaam passen: "tomatenblokjes" ↔ "blik tomatenblokjes",
 * "kidneybonen" ↔ "rode kidneybonen". Korte namen (< 4 tekens) moeten exact gelijk zijn.
 */
export function zoekInVoorraad(naam: string, items: VoorraadItem[]): VoorraadItem[] {
  const n = normaliseer(naam)
  if (!n) return []
  return items.filter(it => {
    const v = normaliseer(it.naam)
    if (!v || it.hoeveelheid === 0) return false
    if (n.length < 4 || v.length < 4) return n === v
    return v.includes(n) || n.includes(v)
  })
}

export function useVoorraad() {
  const { isIngelogd } = useAuth()
  const [items, setItems] = useState<VoorraadItem[]>([])
  const [laden, setLaden] = useState(true)
  const [fout, setFout] = useState('')

  const herlaad = useCallback(async () => {
    if (!isIngelogd) { setItems([]); setLaden(false); return }
    try {
      const d = await api.get<{ items: VoorraadItem[] }>('/voorraad')
      setItems(d.items)
      setFout('')
    } catch (e) {
      setFout(e instanceof Error ? e.message : 'Voorraad laden mislukt')
    } finally {
      setLaden(false)
    }
  }, [isIngelogd])

  useEffect(() => { herlaad() }, [herlaad])

  async function voegToe(item: Omit<VoorraadItem, 'id'>) {
    const nieuw = await api.post<VoorraadItem>('/voorraad', item)
    setItems(prev => [...prev, nieuw])
    return nieuw
  }

  async function werkBij(id: number, velden: Partial<Omit<VoorraadItem, 'id'>>) {
    const vorige = items
    setItems(prev => prev.map(i => (i.id === id ? { ...i, ...velden } : i)))
    try {
      const bijgewerkt = await api.put<VoorraadItem>(`/voorraad/${id}`, velden)
      setItems(prev => prev.map(i => (i.id === id ? bijgewerkt : i)))
    } catch (e) {
      setItems(vorige)
      throw e
    }
  }

  async function verwijder(id: number) {
    const vorige = items
    setItems(prev => prev.filter(i => i.id !== id))
    try {
      await api.delete(`/voorraad/${id}`)
    } catch (e) {
      setItems(vorige)
      throw e
    }
  }

  return { items, laden, fout, setFout, herlaad, voegToe, werkBij, verwijder }
}
