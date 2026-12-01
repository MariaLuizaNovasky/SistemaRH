import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import Button from './Button'
import EmptyState from './Feedback'
import TableToolbar from './TableToolbar'
import type { TableFilter } from './TableToolbar'

export interface DataTableColumn<T> {
  key: keyof T
  header: string
  sortable?: boolean
  searchValue?: (row: T) => string
  sortValue?: (row: T) => string | number
  render?: (row: T) => ReactNode
}

interface DataTableProps<T> {
  rows: T[]
  columns: DataTableColumn<T>[]
  rowKey: (row: T) => string
  caption: string
  searchLabel?: string
  searchPlaceholder?: string
  filters?: TableFilter[]
  pageSize?: number
  actions?: ReactNode
  emptyTitle?: string
  emptyDescription?: string
}

function DataTable<T>({
  rows,
  columns,
  rowKey,
  caption,
  searchLabel = 'Pesquisar registros',
  searchPlaceholder = 'Pesquisar...',
  filters = [],
  pageSize = 5,
  actions,
  emptyTitle = 'Nenhum registro encontrado',
  emptyDescription = 'Ajuste a pesquisa ou os filtros e tente novamente.',
}: DataTableProps<T>) {
  const [search, setSearch] = useState('')
  const [filterValues, setFilterValues] = useState<Record<string, string>>({})
  const [sortKey, setSortKey] = useState<keyof T | null>(null)
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')
  const [page, setPage] = useState(1)

  const filteredRows = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('pt-BR')
    return rows.filter((row) => {
      const matchesSearch = !query || columns.some((column) => {
        const value = column.searchValue?.(row) ?? String(row[column.key] ?? '')
        return value.toLocaleLowerCase('pt-BR').includes(query)
      })
      const matchesFilters = filters.every((filter) => {
        const selected = filterValues[filter.id]
        if (!selected) return true
        const column = columns.find((candidate) => String(candidate.key) === filter.id)
        return column ? String(row[column.key] ?? '') === selected : true
      })
      return matchesSearch && matchesFilters
    })
  }, [columns, filterValues, filters, rows, search])

  const sortedRows = useMemo(() => {
    if (sortKey === null) return filteredRows
    const column = columns.find((candidate) => candidate.key === sortKey)
    if (!column) return filteredRows

    return [...filteredRows].sort((left, right) => {
      const leftValue = column.sortValue?.(left) ?? String(left[sortKey] ?? '')
      const rightValue = column.sortValue?.(right) ?? String(right[sortKey] ?? '')
      const comparison = typeof leftValue === 'number' && typeof rightValue === 'number'
        ? leftValue - rightValue
        : String(leftValue).localeCompare(String(rightValue), 'pt-BR', { numeric: true, sensitivity: 'base' })
      return sortDirection === 'asc' ? comparison : -comparison
    })
  }, [columns, filteredRows, sortDirection, sortKey])

  const pageCount = Math.max(1, Math.ceil(sortedRows.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const visibleRows = sortedRows.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  function changeSort(key: keyof T) {
    if (sortKey === key) {
      setSortDirection((direction) => direction === 'asc' ? 'desc' : 'asc')
    } else {
      setSortKey(key)
      setSortDirection('asc')
    }
    setPage(1)
  }

  return (
    <div className="ui-data-table">
      <TableToolbar
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        searchLabel={searchLabel}
        searchPlaceholder={searchPlaceholder}
        filters={filters}
        filterValues={filterValues}
        onFilterChange={(id, value) => {
          setFilterValues((current) => ({ ...current, [id]: value }))
          setPage(1)
        }}
        actions={actions}
      />
      <div className="ui-data-table-scroll">
        <table className="ui-table">
          <caption className="visually-hidden">{caption}</caption>
          <thead>
            <tr>
              {columns.map((column) => (
                <th
                  scope="col"
                  key={String(column.key)}
                  aria-sort={column.sortable && sortKey === column.key
                    ? (sortDirection === 'asc' ? 'ascending' : 'descending')
                    : column.sortable ? 'none' : undefined}
                >
                  {column.sortable ? (
                    <button
                      type="button"
                      className="ui-sort-button"
                      aria-label={`Ordenar por ${column.header}${sortKey === column.key ? (sortDirection === 'asc' ? ', crescente' : ', decrescente') : ''}`}
                      onClick={() => changeSort(column.key)}
                    >
                      {column.header}
                      <i
                        className={`bi ${sortKey === column.key ? (sortDirection === 'asc' ? 'bi-sort-up' : 'bi-sort-down') : 'bi-arrow-down-up'}`}
                        aria-hidden="true"
                      />
                    </button>
                  ) : column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleRows.length > 0 ? visibleRows.map((row) => (
              <tr key={rowKey(row)}>
                {columns.map((column) => (
                  <td key={String(column.key)}>
                    {column.render ? column.render(row) : String(row[column.key] ?? '')}
                  </td>
                ))}
              </tr>
            )) : (
              <tr>
                <td colSpan={columns.length}>
                  <EmptyState title={emptyTitle} description={emptyDescription} compact />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="ui-table-pagination">
        <span>
          {sortedRows.length === 0
            ? 'Nenhum registro'
            : `${(currentPage - 1) * pageSize + 1}–${Math.min(currentPage * pageSize, sortedRows.length)} de ${sortedRows.length} registros`}
        </span>
        <div>
          <Button
            size="sm"
            variant="secondary"
            icon="bi-chevron-left"
            aria-label="Página anterior"
            disabled={currentPage <= 1}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
          />
          <span className="ui-pagination-current">{currentPage} / {pageCount}</span>
          <Button
            size="sm"
            variant="secondary"
            icon="bi-chevron-right"
            aria-label="Próxima página"
            disabled={currentPage >= pageCount}
            onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
          />
        </div>
      </div>
    </div>
  )
}

export default DataTable
