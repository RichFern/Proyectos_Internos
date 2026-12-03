import type { Member, Space } from '../types'
import { categoryLabel } from '../lib/categories'
import type { ExpenseFilters, ExpenseSort, ExpenseTag } from '../lib/months'
import { AppIcon, CategoryIcon } from './AppIcon'
import type { LucideIconName } from '../lib/categoryIcons'

const SORTS: { id: ExpenseSort; label: string }[] = [
  { id: 'date-desc', label: 'Reciente' },
  { id: 'date-asc', label: 'Antiguo' },
  { id: 'amount-desc', label: 'Más caro' },
  { id: 'amount-asc', label: 'Más barato' },
  { id: 'name', label: 'A → Z' },
]

const TAGS: { id: ExpenseTag; label: string; icon: LucideIconName }[] = [
  { id: 'receipt', label: 'Ticket', icon: 'camera' },
  { id: 'installment', label: 'Cuota', icon: 'scroll-text' },
  { id: 'personal', label: 'Mío', icon: 'eye-off' },
]

const selectCls =
  'rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-800 outline-none focus:border-teal focus:ring-2 focus:ring-teal/20'

const filterChip = (active: boolean) =>
  `inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
    active
      ? 'border-teal bg-teal/10 text-teal'
      : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
  }`

interface Props {
  categories: string[]
  members: Member[]
  customCategories?: Space['customCategories']
  filters: ExpenseFilters
  sort: ExpenseSort
  onFilters: (filters: ExpenseFilters) => void
  onSort: (sort: ExpenseSort) => void
}

export function ExpenseFilterBar({
  categories,
  members,
  customCategories,
  filters,
  sort,
  onFilters,
  onSort,
}: Props) {
  const active = Boolean(filters.category || filters.paidById || filters.tag)

  return (
    <div
      className="mb-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center"
      role="toolbar"
      aria-label="Filtros y orden"
    >
      <select
        className={selectCls}
        value={sort}
        aria-label="Ordenar"
        onChange={(event) => onSort(event.target.value as ExpenseSort)}
      >
        {SORTS.map((item) => (
          <option key={item.id} value={item.id}>
            {item.label}
          </option>
        ))}
      </select>
      <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {categories.length > 1
          ? categories.map((id) => (
              <button
                key={id}
                type="button"
                className={filterChip(filters.category === id)}
                onClick={() =>
                  onFilters({
                    ...filters,
                    category: filters.category === id ? null : id,
                  })
                }
              >
                <CategoryIcon id={id} size={14} className="text-current" />
                {categoryLabel(id, customCategories)}
              </button>
            ))
          : null}
        {members.length > 1
          ? members.map((member) => (
              <button
                key={member.id}
                type="button"
                className={filterChip(filters.paidById === member.id)}
                onClick={() =>
                  onFilters({
                    ...filters,
                    paidById: filters.paidById === member.id ? null : member.id,
                  })
                }
              >
                {member.name}
              </button>
            ))
          : null}
        {TAGS.map((tag) => (
          <button
            key={tag.id}
            type="button"
            className={filterChip(filters.tag === tag.id)}
            onClick={() =>
              onFilters({
                ...filters,
                tag: filters.tag === tag.id ? null : tag.id,
              })
            }
          >
            <AppIcon name={tag.icon} size={14} className="text-current" />
            {tag.label}
          </button>
        ))}
      </div>
      {active ? (
        <button
          type="button"
          className="rounded-lg px-3 py-1.5 text-sm font-semibold text-teal hover:bg-teal/10"
          onClick={() => onFilters({})}
        >
          Limpiar
        </button>
      ) : null}
    </div>
  )
}