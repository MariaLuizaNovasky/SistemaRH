import { useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'

export interface TabItem {
  id: string
  label: string
  content: ReactNode
}

function Tabs({ items, defaultActiveId }: { items: TabItem[]; defaultActiveId?: string }) {
  const [activeId, setActiveId] = useState(defaultActiveId ?? items[0]?.id ?? '')
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])
  const activeIndex = Math.max(items.findIndex((item) => item.id === activeId), 0)
  const activeItem = items[activeIndex]

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    let nextIndex = activeIndex
    if (event.key === 'ArrowRight') nextIndex = (activeIndex + 1) % items.length
    else if (event.key === 'ArrowLeft') nextIndex = (activeIndex - 1 + items.length) % items.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = items.length - 1
    else return

    event.preventDefault()
    setActiveId(items[nextIndex].id)
    tabRefs.current[nextIndex]?.focus()
  }

  if (!activeItem) return null

  return (
    <div className="ui-tabs" onKeyDown={handleKeyDown}>
      <div className="ui-tabs-list" role="tablist" aria-label="Seções do componente">
        {items.map((item, index) => (
          <button
            ref={(element) => { tabRefs.current[index] = element }}
            type="button"
            role="tab"
            id={`tab-${item.id}`}
            aria-controls={`panel-${item.id}`}
            aria-selected={item.id === activeItem.id}
            tabIndex={item.id === activeItem.id ? 0 : -1}
            className={`ui-tab${item.id === activeItem.id ? ' active' : ''}`}
            key={item.id}
            onClick={() => setActiveId(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div
        className="ui-tab-panel"
        role="tabpanel"
        id={`panel-${activeItem.id}`}
        aria-labelledby={`tab-${activeItem.id}`}
        tabIndex={0}
      >
        {activeItem.content}
      </div>
    </div>
  )
}

export default Tabs
