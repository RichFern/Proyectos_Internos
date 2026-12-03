import { useState, type FormEvent } from 'react'
import { BrandLogo } from './BrandLogo'
import { CurrencyField, ONBOARDING_FIELD_CLASS, ONBOARDING_SAVE_CLASS } from './CurrencyField'
import { resolveDefaultCurrency } from '../lib/userPreferences'
import { cloudErrorMessage } from '../lib/cloudErrors'

interface Props {
  email: string
  googleName?: string | null
  joiningHouseholdName?: string | null
  loadError?: string | null
  inviteLoading?: boolean
  onHomeClick?: () => void
  onComplete: (input: {
    firstName: string
    lastName: string
    phone: string
    householdName: string
    defaultCurrency: string
  }) => Promise<void>
}

export function ProfileOnboardingModal({
  email,
  googleName,
  joiningHouseholdName,
  loadError,
  inviteLoading = false,
  onHomeClick,
  onComplete,
}: Props) {
  const parts = (googleName ?? '').trim().split(/\s+/)
  const [firstName, setFirstName] = useState(parts[0] ?? '')
  const [lastName, setLastName] = useState(parts.slice(1).join(' '))
  const [phone, setPhone] = useState('')
  const [householdName, setHouseholdName] = useState('Mi hogar')
  const [currency, setCurrency] = useState(resolveDefaultCurrency())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const joining = Boolean(joiningHouseholdName)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!firstName.trim() || !lastName.trim()) {
      setError('Completa tu nombre y apellido.')
      return
    }
    if (!joining && !phone.trim()) {
      setError('Indica un teléfono de contacto.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await onComplete({
        firstName,
        lastName,
        phone: phone.trim() || '—',
        householdName,
        defaultCurrency: currency,
      })
    } catch (cause) {
      setError(cloudErrorMessage(cause, 'No se pudo crear tu cuenta'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-8">
      <div className="w-full max-w-md rounded-2xl border border-gray-100 bg-white p-6 shadow-lg sm:p-8">
        <BrandLogo size="lg" showWordmark onHomeClick={onHomeClick} />
        <h1 className="mt-4 text-xl font-bold text-gray-900">
          {joining ? 'Únete al hogar' : 'Crea tu cuenta'}
        </h1>
        <p className="mt-2 text-sm text-gray-500">
          {joining
            ? `Te estás uniendo a “${joiningHouseholdName}”. Completa tus datos para continuar.`
            : 'Este perfil te identifica dentro de tu familia. Puedes modificarlo más adelante.'}
        </p>
        {loadError ? (
          <p className="mt-3 text-sm font-medium text-rose">{loadError}</p>
        ) : null}
        {inviteLoading ? <p className="mt-2 text-sm text-gray-500">Cargando invitación…</p> : null}

        <form className="mt-4 flex flex-col gap-5" onSubmit={submit} noValidate>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-gray-800" htmlFor="profile-first">
                Nombre
              </label>
              <input
                id="profile-first"
                className={ONBOARDING_FIELD_CLASS}
                value={firstName}
                onChange={(event) => setFirstName(event.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-gray-800" htmlFor="profile-last">
                Apellido
              </label>
              <input
                id="profile-last"
                className={ONBOARDING_FIELD_CLASS}
                value={lastName}
                onChange={(event) => setLastName(event.target.value)}
                required
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-gray-800" htmlFor="profile-phone">
              Teléfono
            </label>
            <input
              id="profile-phone"
              type="tel"
              className={ONBOARDING_FIELD_CLASS}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="+56 9 1234 5678"
              required={!joining}
            />
          </div>

          {!joining ? (
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-gray-800" htmlFor="profile-household">
                Nombre del hogar
              </label>
              <input
                id="profile-household"
                className={ONBOARDING_FIELD_CLASS}
                value={householdName}
                onChange={(event) => setHouseholdName(event.target.value)}
                placeholder="Mi hogar"
                required
              />
            </div>
          ) : null}

          <CurrencyField
            value={currency}
            onChange={setCurrency}
            label="Moneda habitual"
            hint="Se usará al crear espacios. Puedes cambiarla por espacio o por gasto."
          />

          <p className="text-sm text-gray-500">Cuenta Google: {email}</p>
          {error ? <p className="text-sm font-medium text-rose">{error}</p> : null}

          <button
            type="submit"
            className={ONBOARDING_SAVE_CLASS}
            disabled={busy || inviteLoading || Boolean(loadError)}
          >
            {busy ? 'Creando…' : 'Entrar a A la PaR'}
          </button>
        </form>
      </div>
    </div>
  )
}