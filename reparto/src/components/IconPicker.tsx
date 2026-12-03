import { AppIcon } from './AppIcon'
import { SPACE_ICONS } from '../lib/spacePresets'

interface Props {
  value: string
  onChange: (icon: string) => void
}

const pickerWrap =
  'flex flex-wrap gap-2 rounded-xl border border-gray-200 bg-gray-50 p-2'

const iconBtn = (active: boolean) =>
  `rounded-lg p-2 text-xl transition-all hover:bg-white hover:shadow-sm ${
    active ? 'bg-white shadow-sm ring-2 ring-teal/40' : ''
  }`

export function IconPicker({ value, onChange }: Props) {
  return (
    <div className={pickerWrap} role="listbox" aria-label="Icono del espacio">
      {SPACE_ICONS.map((icon) => (
        <button
          key={icon}
          type="button"
          role="option"
          aria-selected={value === icon}
          aria-label={icon}
          className={iconBtn(value === icon)}
          onClick={() => onChange(icon)}
        >
          <AppIcon name={icon} size={22} className="text-gray-800" />
        </button>
      ))}
    </div>
  )
}