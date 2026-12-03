import { useState, type FormEvent } from 'react'
import { Modal } from './Modal'
import { CurrencyField, ONBOARDING_SAVE_CLASS } from './CurrencyField'
import { DEFAULT_CURRENCY } from '../lib/currency'
import { setDefaultCurrency } from '../lib/userPreferences'

interface Props {
  onComplete: (currency: string) => void
  onClose?: () => void
  required?: boolean
}

export function DefaultCurrencyModal({
  onComplete,
  onClose,
  required = false,
}: Props) {
  const [currency, setCurrency] = useState(DEFAULT_CURRENCY)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    setDefaultCurrency(currency)
    onComplete(currency)
  }

  return (
    <Modal
      title="¿Qué moneda usas habitualmente?"
      subtitle="La usaremos al crear espacios. Puedes cambiarla por espacio o por gasto cuando lo necesites."
      onClose={required ? () => {} : onClose ?? (() => {})}
    >
      <form className="mt-4 flex flex-col gap-5" onSubmit={submit}>
        <CurrencyField
          value={currency}
          onChange={setCurrency}
          label="Moneda habitual"
          hint="Puedes cambiarla después en Ajustes o en cada espacio."
        />

        {!required && onClose ? (
          <button
            type="button"
            className="w-full rounded-xl border border-gray-200 py-3 text-base font-semibold text-gray-700 hover:bg-gray-50"
            onClick={onClose}
          >
            Ahora no
          </button>
        ) : null}

        <button type="submit" className={ONBOARDING_SAVE_CLASS}>
          Guardar moneda
        </button>
      </form>
    </Modal>
  )
}