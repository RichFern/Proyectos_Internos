import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import type { Space } from '../types'
import { KIND_LABELS } from '../types'
import { Modal } from './Modal'
import {
  CHILD_KINDS_WITH_FOLDER,
  SPACE_PRESETS,
  foldersForChildKind,
  folderKindForChild,
} from '../lib/spacePresets'
import { IconPicker } from './IconPicker'
import { CurrencyField } from './CurrencyField'
import { resolveDefaultCurrency } from '../lib/userPreferences'
import { AppIcon } from './AppIcon'
import { ModalFormActions } from './ModalFormActions'
import {
  MODAL_BTN_PRIMARY,
  MODAL_CHECKBOX_INPUT,
  MODAL_CHECKBOX_LABEL,
  BANK_FORM,
  MODAL_FIELD,
  MODAL_HINT,
  MODAL_INPUT,
  MODAL_LABEL,
} from './modalForm'

const PRESET_ICONS = new Set(
  Object.values(SPACE_PRESETS).map((preset) => preset.icon),
)

export type SpaceFormDefaults = {
  kind?: Space['kind']
  parentSpaceId?: string
  name?: string
}

interface Props {
  onClose: () => void
  onCreate: (
    input: Pick<Space, 'name' | 'description' | 'kind' | 'icon' | 'currency'> & {
      personal?: boolean
      parentSpaceId?: string
    },
  ) => void
  canCreatePersonal: boolean
  showPersonalUpgrade?: boolean
  onOpenUpgrade?: () => void
  defaultCurrency?: string
  allSpaces?: Space[]
  defaults?: SpaceFormDefaults
}

const KIND_ORDER: Space['kind'][] = [
  'hogar',
  'viajes',
  'viaje',
  'salidas',
  'salida',
  'eventos',
  'evento',
  'otros',
  'otro',
]

export function SpaceFormModal({
  onClose,
  onCreate,
  canCreatePersonal,
  showPersonalUpgrade = false,
  onOpenUpgrade,
  defaultCurrency,
  allSpaces = [],
  defaults,
}: Props) {
  const initialKind = defaults?.kind ?? 'hogar'
  const [name, setName] = useState(defaults?.name ?? '')
  const [description, setDescription] = useState('')
  const [kind, setKind] = useState<Space['kind']>(initialKind)
  const [icon, setIcon] = useState(SPACE_PRESETS[initialKind].icon)
  const [personal, setPersonal] = useState(false)
  const [currency, setCurrency] = useState(
    resolveDefaultCurrency({ localCurrency: defaultCurrency }),
  )
  const [parentSpaceId, setParentSpaceId] = useState(defaults?.parentSpaceId ?? '')

  const folderOptions = useMemo(
    () => foldersForChildKind(allSpaces, kind),
    [allSpaces, kind],
  )
  const canPickFolder = CHILD_KINDS_WITH_FOLDER.includes(kind)

  useEffect(() => {
    if (canPickFolder && !parentSpaceId && folderOptions.length === 1) {
      setParentSpaceId(folderOptions[0]!.id)
    }
  }, [canPickFolder, parentSpaceId, folderOptions])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    onCreate({
      name: name.trim(),
      description: description.trim(),
      kind,
      icon,
      currency,
      personal: personal && canCreatePersonal,
      parentSpaceId: canPickFolder && parentSpaceId ? parentSpaceId : undefined,
    })
    onClose()
  }

  const preset = SPACE_PRESETS[kind]
  const isFolder = preset.isFolder
  const isQuickSalida = kind === 'salida'
  const folderKind = folderKindForChild(kind)

  const namePlaceholder =
    kind === 'viajes'
      ? 'Ej. Mis viajes'
      : kind === 'viaje'
        ? 'Ej. Mendoza 2026'
        : kind === 'salidas'
          ? 'Ej. Salidas con amigos'
          : kind === 'salida'
            ? 'Ej. Cena viernes'
            : kind === 'eventos'
              ? 'Ej. Eventos 2026'
              : kind === 'evento'
                ? 'Ej. Cumpleaños Juan'
                : kind === 'otros'
                  ? 'Ej. Proyectos varios'
                  : 'Ej. Casa, Departamento centro'

  return (
    <Modal
      title="Nuevo espacio"
      subtitle={
        isFolder
          ? 'Carpeta para agrupar espacios del mismo tipo'
          : isQuickSalida
            ? 'Rápido: solo nombres y 50/50'
            : 'Elige icono, moneda y tipo de espacio'
      }
      onClose={onClose}
      banking
    >
      <form className={BANK_FORM} onSubmit={submit}>
        <div className={MODAL_FIELD}>
          <label className={MODAL_LABEL} htmlFor="space-form-name">
            Nombre
          </label>
          <input
            id="space-form-name"
            className={MODAL_INPUT}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={namePlaceholder}
            autoComplete="off"
            enterKeyHint="next"
            required
          />
        </div>

        <div className={MODAL_FIELD}>
          <label className={MODAL_LABEL} htmlFor="space-form-kind">
            Tipo
          </label>
          <select
            id="space-form-kind"
            className={MODAL_INPUT}
            value={kind}
            onChange={(e) => {
              const next = e.target.value as Space['kind']
              setKind(next)
              setParentSpaceId('')
              if (!icon || PRESET_ICONS.has(icon)) {
                setIcon(SPACE_PRESETS[next].icon)
              }
            }}
          >
            {KIND_ORDER.map((k) => (
              <option key={k} value={k}>
                {KIND_LABELS[k]}
              </option>
            ))}
          </select>
          <div className="flex flex-col gap-1 rounded-xl border border-gray-100 bg-white p-3 text-sm text-gray-600">
            <span className="flex items-center gap-2 font-semibold text-gray-800">
              <AppIcon name={preset.icon} size={16} className="text-teal" />
              {preset.description}
            </span>
            <span className={MODAL_HINT}>{preset.suggestedCategories}</span>
          </div>
        </div>

        {canPickFolder && folderKind ? (
          <div className={MODAL_FIELD}>
            <label className={MODAL_LABEL} htmlFor="space-form-folder">
              Carpeta de {KIND_LABELS[folderKind].toLowerCase()} (opcional)
            </label>
            <select
              id="space-form-folder"
              className={MODAL_INPUT}
              value={parentSpaceId}
              onChange={(e) => setParentSpaceId(e.target.value)}
            >
              <option value="">Sin carpeta</option>
              {folderOptions.map((folder) => (
                <option key={folder.id} value={folder.id}>
                  {folder.name}
                </option>
              ))}
            </select>
            <p className={MODAL_HINT}>
              {folderOptions.length === 0
                ? `Puedes crear primero una ${KIND_LABELS[folderKind].toLowerCase()}.`
                : 'Quedará agrupado dentro de la carpeta elegida.'}
            </p>
          </div>
        ) : null}

        {!isQuickSalida ? (
          <>
            <div className={MODAL_FIELD}>
              <span className={MODAL_LABEL}>Icono</span>
              <IconPicker value={icon} onChange={setIcon} />
            </div>
            <CurrencyField
              value={currency}
              onChange={setCurrency}
              label="Moneda del espacio"
              hint="Usa tu moneda habitual por defecto. Puedes cambiarla después en este espacio o por gasto."
            />
          </>
        ) : (
          <p className={MODAL_HINT}>
            Usamos pesos chilenos (CLP) y reparto 50/50. Puedes cambiar la moneda después si lo
            necesitas.
          </p>
        )}

        {!isFolder ? (
          <div className={MODAL_FIELD}>
            <label className={MODAL_LABEL} htmlFor="space-form-desc">
              Descripción
            </label>
            <textarea
              id="space-form-desc"
              className={`${MODAL_INPUT} min-h-[4.5rem] resize-y`}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Opcional: para qué es esta cuenta"
            />
          </div>
        ) : null}

        {canCreatePersonal && !isFolder ? (
          <label className={MODAL_CHECKBOX_LABEL}>
            <input
              type="checkbox"
              className={MODAL_CHECKBOX_INPUT}
              checked={personal}
              onChange={(e) => setPersonal(e.target.checked)}
            />
            <span className="flex flex-col gap-0.5 text-sm text-gray-800">
              <strong>Espacio personal (solo yo)</strong>
              <span className={MODAL_HINT}>
                Solo tú puedes verlo en este dispositivo o cuenta Google.
              </span>
            </span>
          </label>
        ) : showPersonalUpgrade ? (
          <div className={MODAL_FIELD}>
            <p className={MODAL_HINT}>
              Espacios personales están disponibles en el plan Premium.
            </p>
            {onOpenUpgrade ? (
              <button type="button" className={MODAL_BTN_PRIMARY} onClick={onOpenUpgrade}>
                Ver plan Premium
              </button>
            ) : null}
          </div>
        ) : !isFolder ? (
          <p className={MODAL_HINT}>
            Para crear un espacio personal, primero indica tu nombre en la configuración de
            identidad.
          </p>
        ) : null}

        <ModalFormActions
          banking
          onCancel={onClose}
          submitLabel={isFolder ? 'Crear carpeta' : 'Crear espacio'}
        />
      </form>
    </Modal>
  )
}