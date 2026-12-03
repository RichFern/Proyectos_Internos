import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { completeTour, isTourCompleted } from '../lib/onboarding'
import { MODAL_BTN_PRIMARY } from './modalForm'

const tourBtnSecondary =
  'rounded-xl bg-gray-800 px-4 py-2 text-sm font-medium text-gray-200 hover:bg-gray-700'

const STEPS = [
  {
    title: 'Bienvenido a A la PaR',
    body: 'Organiza gastos compartidos del hogar, viajes o eventos. Empieza creando un espacio y cargando tu primer gasto.',
  },
  {
    title: 'Cartola y reparto',
    body: 'En Gastos verás la cartola del mes, quién pagó y cómo se reparte. Usa el botón + para registrar un movimiento.',
  },
  {
    title: 'Ahorros',
    body: 'Metas y movimientos aparte de los gastos del día a día. Ideal para vacaciones o fondos del hogar.',
  },
  {
    title: 'Cotizaciones',
    body: 'Compara precios antes de comprar. Cuando compres, puedes registrar el gasto con un clic.',
  },
  {
    title: 'Familia y plan',
    body: 'Invita integrantes, revisa el resumen del hogar y elige tu plan cuando quieras más funciones.',
  },
] as const

interface Props {
  ready: boolean
}

export function OnboardingTour({ ready }: Props) {
  const [visible, setVisible] = useState(false)
  const [step, setStep] = useState(0)

  useEffect(() => {
    if (!ready || isTourCompleted()) return
    const timer = window.setTimeout(() => setVisible(true), 600)
    return () => window.clearTimeout(timer)
  }, [ready])

  if (!visible) return null

  const current = STEPS[step]
  const last = step === STEPS.length - 1

  const finish = () => {
    completeTour()
    setVisible(false)
  }

  return createPortal(
    <div
      className="pointer-events-auto fixed bottom-20 left-4 z-50 max-w-[min(22rem,calc(100vw-2rem))] rounded-xl bg-gray-900 p-4 text-white shadow-2xl md:bottom-6 md:left-6"
      role="dialog"
      aria-live="polite"
      aria-label="Recorrido inicial"
    >
      <button
        type="button"
        className="absolute right-2 top-2 rounded-lg px-2 py-1 text-xs text-gray-400 hover:bg-gray-800 hover:text-white"
        onClick={finish}
        aria-label="Cerrar recorrido"
      >
        ×
      </button>
      <p className="text-xs font-medium text-gray-400">
        Paso {step + 1} de {STEPS.length}
      </p>
      <h2 className="mt-1 text-base font-bold">{current.title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-gray-200">{current.body}</p>
      <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
        <button type="button" className={tourBtnSecondary} onClick={finish}>
          Saltar
        </button>
        {step > 0 ? (
          <button
            type="button"
            className={tourBtnSecondary}
            onClick={() => setStep((value) => value - 1)}
          >
            Anterior
          </button>
        ) : null}
        {last ? (
          <button type="button" className={MODAL_BTN_PRIMARY} onClick={finish}>
            Empezar
          </button>
        ) : (
          <button
            type="button"
            className={MODAL_BTN_PRIMARY}
            onClick={() => setStep((value) => value + 1)}
          >
            Siguiente
          </button>
        )}
      </div>
    </div>,
    document.body,
  )
}