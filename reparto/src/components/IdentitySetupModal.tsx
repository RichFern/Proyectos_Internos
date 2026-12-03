import { useState } from 'react'
import type { FormEvent } from 'react'
import type { LocalIdentity } from '../lib/identity'
import { resolveDefaultCurrency } from '../lib/userPreferences'
import { Modal } from './Modal'
import { CurrencyField, ONBOARDING_FIELD_CLASS, ONBOARDING_SAVE_CLASS } from './CurrencyField'

interface Props {
  initial?: LocalIdentity | null
  required?: boolean
  onSave: (identity: LocalIdentity) => void
  onClose?: () => void
}

export function IdentitySetupModal({ initial, required, onSave, onClose }: Props) {
  const [name, setName] = useState(initial?.name ?? '')
  const [email, setEmail] = useState(initial?.email ?? '')
  const [currency, setCurrency] = useState(
    initial?.defaultCurrency ?? resolveDefaultCurrency(),
  )

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    onSave({
      name: name.trim(),
      email: email.trim() || undefined,
      defaultCurrency: currency,
    })
  }

  return (
    <Modal
      title="¿Cómo te llamas?"
      subtitle="Para espacios personales y elegir tu moneda habitual"
      onClose={required ? () => {} : onClose ?? (() => {})}
    >
      <form className="mt-4 flex flex-col gap-5" onSubmit={submit} noValidate autoComplete="off">
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-semibold text-gray-800" htmlFor="identity-name">
            Tu nombre
          </label>
          <input
            id="identity-name"
            className={ONBOARDING_FIELD_CLASS}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej. Patricia"
            required
            autoFocus
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-semibold text-gray-800" htmlFor="identity-email">
            Email (opcional)
          </label>
          <input
            id="identity-email"
            type="email"
            className={ONBOARDING_FIELD_CLASS}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Si lo cargas, identifica mejor tus espacios"
          />
        </div>

        <CurrencyField
          value={currency}
          onChange={setCurrency}
          label="Moneda habitual"
          hint="Se usará al crear espacios. Puedes cambiarla por espacio o por gasto."
        />

        <p className="text-sm text-gray-500">
          Los espacios personales solo los ves tú en este dispositivo o cuenta.
        </p>

        {!required && onClose ? (
          <button
            type="button"
            className="w-full rounded-xl border border-gray-200 py-3 text-base font-semibold text-gray-700 hover:bg-gray-50"
            onClick={onClose}
          >
            Cancelar
          </button>
        ) : null}

        <button type="submit" className={ONBOARDING_SAVE_CLASS}>
          Guardar
        </button>
      </form>
    </Modal>
  )
}