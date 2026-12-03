import type { ReactNode } from 'react'
import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

interface Action {
  id: string
  label: string
  onClick: () => void
  danger?: boolean
}

interface Props {
  actions: Action[]
  detail?: ReactNode
}

function useMobileSheet() {
  const [mobile, setMobile] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(max-width: 860px)').matches
      : false,
  )

  useEffect(() => {
    const media = window.matchMedia('(max-width: 860px)')
    const sync = () => setMobile(media.matches)
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])

  return mobile
}

const menuItemCls = (danger?: boolean) =>
  `block w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold ${
    danger ? 'text-rose hover:bg-rose/10' : 'text-gray-800 hover:bg-gray-100'
  }`

export function RowActionsMenu({ actions, detail }: Props) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const menuId = useId()
  const mobileSheet = useMobileSheet()
  const [panelStyle, setPanelStyle] = useState<{
    top: number
    left: number
    width: number
  } | null>(null)

  const close = () => setOpen(false)

  useEffect(() => {
    if (!open) return
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node
      if (rootRef.current?.contains(target)) return
      if (panelRef.current?.contains(target)) return
      close()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    window.addEventListener('mousedown', onPointer)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('mousedown', onPointer)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  useEffect(() => {
    if (!open || mobileSheet) {
      setPanelStyle(null)
      return
    }
    const trigger = rootRef.current?.querySelector('[data-row-menu-trigger]')
    if (!trigger) return

    const place = () => {
      const rect = trigger.getBoundingClientRect()
      const width = Math.min(240, window.innerWidth - 16)
      let left = rect.right - width
      left = Math.max(8, Math.min(left, window.innerWidth - width - 8))
      const panelHeight = panelRef.current?.offsetHeight ?? 220
      const spaceBelow = window.innerHeight - rect.bottom
      const openUp = spaceBelow < panelHeight + 12 && rect.top > panelHeight + 12
      const top = openUp ? rect.top - panelHeight - 6 : rect.bottom + 6
      setPanelStyle({ top, left, width })
    }

    const frame = requestAnimationFrame(place)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open, mobileSheet, detail, actions.length])

  useEffect(() => {
    if (!open || !mobileSheet) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [open, mobileSheet])

  const menuBody = (
    <>
      {detail ? (
        <>
          <div className="px-2 py-1">{detail}</div>
          <div className="my-1 h-px bg-gray-100" role="separator" />
        </>
      ) : null}
      {actions.map((action) => (
        <button
          key={action.id}
          type="button"
          role="menuitem"
          className={menuItemCls(action.danger)}
          onClick={() => {
            close()
            action.onClick()
          }}
        >
          {action.label}
        </button>
      ))}
    </>
  )

  const panelCls =
    'rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg ring-1 ring-black/5'

  const floatingMenu =
    open && !mobileSheet
      ? createPortal(
          <div
            className={panelCls}
            id={menuId}
            role="menu"
            ref={panelRef}
            style={
              panelStyle
                ? {
                    position: 'fixed',
                    top: panelStyle.top,
                    left: panelStyle.left,
                    width: panelStyle.width,
                    right: 'auto',
                    zIndex: 320,
                  }
                : { position: 'fixed', visibility: 'hidden', zIndex: 320 }
            }
          >
            {menuBody}
          </div>,
          document.body,
        )
      : null

  const sheetMenu =
    open && mobileSheet
      ? createPortal(
          <div
            className="fixed inset-0 z-[300] flex items-end justify-center bg-black/40 p-0 backdrop-blur-sm"
            role="presentation"
            onClick={close}
          >
            <div
              className="w-full max-w-lg rounded-t-2xl bg-white px-4 pb-6 pt-3 shadow-2xl"
              role="dialog"
              aria-modal="true"
              aria-labelledby={menuId}
              ref={panelRef}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-gray-200" aria-hidden />
              <div id={menuId} role="menu" className="space-y-0.5">
                {menuBody}
              </div>
            </div>
          </div>,
          document.body,
        )
      : null

  return (
    <div ref={rootRef}>
      <button
        type="button"
        data-row-menu-trigger
        className="flex h-9 w-9 items-center justify-center rounded-full text-lg font-bold text-gray-500 hover:bg-gray-100"
        aria-label="Acciones"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
      >
        ⋮
      </button>
      {floatingMenu}
      {sheetMenu}
    </div>
  )
}