import { useEffect, useRef, useState } from 'react'
import type { Member, Space } from '../types'
import type { MonthFilter } from '../lib/months'
import { MessageCircle } from 'lucide-react'
import {
  exportCartolaCsv,
  exportMonthCsv,
  exportMonthPdf,
  monthShareText,
  openWhatsApp,
  personBalanceText,
  personDetailText,
  settlementsShareText,
} from '../lib/export'

const shareItemCls =
  'flex w-full flex-col gap-0.5 rounded-lg px-3 py-2 text-left text-sm hover:bg-gray-50'

interface Props {
  space: Space
  month: MonthFilter
  members: Member[]
  memberName: (id: string) => string
  disabled?: boolean
  allowExport?: boolean
  triggerClassName?: string
}

export function ShareMenu({
  space,
  month,
  members,
  memberName,
  disabled = false,
  allowExport = true,
  triggerClassName = 'flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-all duration-200 hover:border-gray-300 hover:bg-gray-50 active:scale-95',
}: Props) {
  const [open, setOpen] = useState(false)
  const [personId, setPersonId] = useState(members[0]?.id ?? '')
  const [copied, setCopied] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const selectedPersonId = members.some((member) => member.id === personId)
    ? personId
    : (members[0]?.id ?? '')

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const send = (text: string | null) => {
    if (!text) return
    openWhatsApp(text)
    setOpen(false)
  }

  const copyMonth = async () => {
    const text = monthShareText(space, month, memberName)
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      send(text)
    }
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        className={`${triggerClassName}${disabled ? ' cursor-not-allowed opacity-50' : ''}`}
        disabled={disabled}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <MessageCircle size={16} className="text-gray-500" aria-hidden />
        WhatsApp
      </button>
      {open ? (
        <div className="absolute left-0 top-full z-30 mt-2 max-h-[min(24rem,70vh)] w-72 overflow-y-auto rounded-xl border border-gray-200 bg-white p-2 shadow-lg">
          <p className="px-2 pb-2 text-xs font-bold uppercase tracking-wide text-gray-500">
            Enviar por WhatsApp
          </p>
          <button
            type="button"
            className={shareItemCls}
            onClick={() => send(monthShareText(space, month, memberName))}
          >
            <strong className="text-gray-900">Detalle completo</strong>
            <span className="text-xs text-gray-500">Gastos, total y cómo saldar</span>
          </button>
          <button
            type="button"
            className={shareItemCls}
            onClick={() => send(settlementsShareText(space, month))}
          >
            <strong className="text-gray-900">Cómo saldar</strong>
            <span className="text-xs text-gray-500">Solo quién le transfiere a quién</span>
          </button>
          {members.length > 0 ? (
            <>
              <label className="mt-2 flex flex-col gap-1 px-2 text-xs font-medium text-gray-600">
                Persona
                <select
                  className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800"
                  value={selectedPersonId}
                  onChange={(event) => setPersonId(event.target.value)}
                >
                  {members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className={shareItemCls}
                onClick={() => send(personBalanceText(space, month, selectedPersonId))}
              >
                <strong className="text-gray-900">Saldo de esa persona</strong>
                <span className="text-xs text-gray-500">Pagó, le corresponde y neto</span>
              </button>
              <button
                type="button"
                className={shareItemCls}
                onClick={() => send(personDetailText(space, month, selectedPersonId))}
              >
                <strong className="text-gray-900">Detalle de esa persona</strong>
                <span className="text-xs text-gray-500">Saldo más lo que pagó</span>
              </button>
            </>
          ) : null}
          <button type="button" className={shareItemCls} onClick={() => void copyMonth()}>
            <strong className="text-gray-900">{copied ? 'Copiado' : 'Copiar el mes'}</strong>
            <span className="text-xs text-gray-500">Para pegarlo donde quieras</span>
          </button>
          {allowExport ? (
            <div className="mt-2 flex flex-wrap gap-2 border-t border-gray-100 px-2 pt-2">
              <button
                type="button"
                className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                onClick={() => {
                  exportCartolaCsv(space, month, memberName)
                  setOpen(false)
                }}
              >
                Cartola CSV
              </button>
              <button
                type="button"
                className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                onClick={() => {
                  exportMonthPdf(space, month, memberName)
                  setOpen(false)
                }}
              >
                PDF
              </button>
              <button
                type="button"
                className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                onClick={() => {
                  exportMonthCsv(space, month, memberName)
                  setOpen(false)
                }}
              >
                CSV mes
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
