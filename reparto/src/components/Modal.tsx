import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'
import { createPortal } from 'react-dom'
import type { PointerEvent, ReactNode } from 'react'

interface ModalProps {
  title: ReactNode
  subtitle?: string
  onClose: () => void
  children: ReactNode
  wide?: boolean
  /** Hoja inferior en móvil + inputs tipo banca. */
  banking?: boolean
}

let lockCount = 0
let savedBody = ''
let savedHtmlOverflow = ''
let savedScrollY = 0

function lockPageScroll() {
  if (lockCount === 0) {
    savedScrollY = window.scrollY
    savedBody = document.body.style.cssText
    savedHtmlOverflow = document.documentElement.style.overflow
    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'
  }
  lockCount += 1
}

function unlockPageScroll() {
  lockCount = Math.max(0, lockCount - 1)
  if (lockCount > 0) return
  document.body.style.cssText = savedBody
  document.documentElement.style.overflow = savedHtmlOverflow
  window.scrollTo(0, savedScrollY)
}

export function Modal({
  title,
  subtitle,
  onClose,
  children,
  wide = false,
  banking = false,
}: ModalProps) {
  const titleId = useId()
  const ref = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  const pointerStart = useRef<{ x: number; y: number } | null>(null)
  onCloseRef.current = onClose

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current()
    }
    window.addEventListener('keydown', onKey)
    lockPageScroll()

    const coarse = window.matchMedia('(pointer: coarse)').matches
    if (!coarse) {
      ref.current
        ?.querySelector<HTMLElement>('input, select, textarea')
        ?.focus()
    }

    return () => {
      window.removeEventListener('keydown', onKey)
      unlockPageScroll()
    }
  }, [])

  const maybeCloseFromBackdrop = (event: PointerEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return
    const start = pointerStart.current
    pointerStart.current = null
    if (!start) return
    const moved =
      Math.abs(event.clientX - start.x) > 8 ||
      Math.abs(event.clientY - start.y) > 8
    if (!moved) onCloseRef.current()
  }

  return createPortal(
    <div
      className={`fixed inset-0 z-[100] flex bg-black/50 backdrop-blur-sm ${
        banking
          ? 'items-end justify-center p-0 md:items-center md:p-4'
          : 'items-center justify-center p-3 sm:p-4'
      }`}
      role="presentation"
      onPointerDown={(event) => {
        pointerStart.current =
          event.target === event.currentTarget
            ? { x: event.clientX, y: event.clientY }
            : null
      }}
      onPointerUp={maybeCloseFromBackdrop}
      onPointerCancel={() => {
        pointerStart.current = null
      }}
    >
      <div
        className={`relative flex max-h-[min(92dvh,52rem)] w-full flex-col overflow-hidden bg-white shadow-2xl ${
          banking ? 'rounded-t-3xl md:rounded-2xl' : 'rounded-2xl'
        } ${wide ? 'max-w-2xl' : 'max-w-lg'}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        ref={ref}
        onPointerDown={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-100"
          aria-label="Cerrar"
          onClick={() => onCloseRef.current()}
        >
          <X size={22} aria-hidden />
        </button>
        <div
          className={
            banking
              ? 'shrink-0 px-6 pb-2 pt-6 pr-14'
              : 'shrink-0 border-b border-gray-100 px-6 pb-4 pt-6 pr-14'
          }
        >
          <h2 id={titleId} className="text-lg font-bold tracking-tight text-gray-900">
            {title}
          </h2>
          {subtitle ? <p className="mt-1 text-sm text-gray-500">{subtitle}</p> : null}
        </div>
        <div
          className={`min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain ${
            banking ? 'p-6 pt-2' : 'px-6 py-5 pb-6'
          }`}
        >
          {children}
        </div>
      </div>
    </div>,
    document.body,
  )
}