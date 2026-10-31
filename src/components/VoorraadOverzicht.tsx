import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Snowflake, Archive, ChevronDown } from 'lucide-react'
import { useVoorraad, formatVoorraad } from '../store/voorraad'
import type { VoorraadItem } from '../types'

/** Compact overzicht van wat er in huis is, bovenaan het weekmenu. */
export default function VoorraadOverzicht() {
  const { items, laden } = useVoorraad()
  const [open, setOpen] = useState(true)
  const aanwezig = items.filter(i => i.hoeveelheid !== 0)
  if (laden) return null

  const groepen: { label: string; icon: typeof Archive; lijst: VoorraadItem[] }[] = [
    { label: 'Diepvries', icon: Snowflake, lijst: aanwezig.filter(i => i.locatie === 'diepvries') },
    { label: 'Voorraadkast', icon: Archive, lijst: aanwezig.filter(i => i.locatie === 'kast') },
  ]

  return (
    <div className="rounded-3xl bg-white border border-olive-700/8 shadow-card mb-4">
      <button onClick={() => setOpen(o => !o)} aria-expanded={open} className="w-full flex items-center gap-2 px-5 py-3.5 text-left">
        <span className="flex-1 font-semibold text-olive-700 text-sm">In huis</span>
        <span className="text-xs text-olive-700/55 tabular-nums">{aanwezig.length} {aanwezig.length === 1 ? 'item' : 'items'}</span>
        <ChevronDown size={16} aria-hidden="true" className={`text-olive-700/45 transition-transform ${open ? '' : '-rotate-90'}`} />
      </button>
      {open && (
        <div className="px-5 pb-4 space-y-3">
          {aanwezig.length === 0 ? (
            <p className="text-xs text-olive-700/55">
              Nog niets bijgehouden. <Link to="/voorraad" className="text-terracotta-600 underline underline-offset-2">Vul je voorraad aan</Link> om hier te zien wat je nog hebt.
            </p>
          ) : (
            <>
              {groepen.filter(g => g.lijst.length > 0).map(({ label, icon: Icon, lijst }) => (
                <div key={label}>
                  <p className="text-[11px] font-bold text-olive-700/55 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                    <Icon size={12} aria-hidden="true" /> {label}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {lijst.slice(0, 18).map(i => (
                      <span key={i.id} className="text-xs bg-cream border border-olive-700/8 text-olive-700 px-2.5 py-1 rounded-full">
                        {i.naam}{formatVoorraad(i) && <span className="text-olive-700/55"> · {formatVoorraad(i)}</span>}
                      </span>
                    ))}
                    {lijst.length > 18 && <span className="text-xs text-olive-700/55 px-1 py-1">+{lijst.length - 18} meer</span>}
                  </div>
                </div>
              ))}
              <Link to="/voorraad" className="inline-block text-xs font-semibold text-terracotta-600 underline underline-offset-2 py-1">
                Voorraad bekijken en aanpassen →
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  )
}
