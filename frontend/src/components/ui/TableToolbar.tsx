import type { ReactNode } from 'react'

export interface TableFilter {
  id: string
  label: string
  options: Array<{ value: string; label: string }>
}

interface TableToolbarProps {
  search: string
  onSearchChange: (value: string) => void
  searchLabel: string
  searchPlaceholder: string
  filters?: TableFilter[]
  filterValues?: Record<string, string>
  onFilterChange?: (id: string, value: string) => void
  actions?: ReactNode
}

function TableToolbar({
  search,
  onSearchChange,
  searchLabel,
  searchPlaceholder,
  filters = [],
  filterValues = {},
  onFilterChange,
  actions,
}: TableToolbarProps) {
  return (
    <div className="ui-table-toolbar">
      <div className="ui-table-toolbar-controls">
        <label className="ui-table-search">
          <i className="bi bi-search" aria-hidden="true" />
          <input
            type="search"
            aria-label={searchLabel}
            placeholder={searchPlaceholder}
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </label>
        {filters.map((filter) => (
          <label className="ui-filter-control" key={filter.id}>
            <span className="visually-hidden">{filter.label}</span>
            <select
              aria-label={filter.label}
              value={filterValues[filter.id] ?? ''}
              onChange={(event) => onFilterChange?.(filter.id, event.target.value)}
            >
              <option value="">Todos: {filter.label}</option>
              {filter.options.map((option) => (
                <option value={option.value} key={option.value}>{option.label}</option>
              ))}
            </select>
            <i className="bi bi-chevron-down" aria-hidden="true" />
          </label>
        ))}
      </div>
      {actions && <div className="ui-table-toolbar-actions">{actions}</div>}
    </div>
  )
}

export default TableToolbar
