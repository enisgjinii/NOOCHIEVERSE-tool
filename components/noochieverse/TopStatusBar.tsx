import type { BatchData } from '@/types/noochieverse'

interface TopStatusBarProps {
  batch: BatchData
  activeNav: string
  onNavSelect: (nav: string) => void
}

const NAV_ITEMS = ['THE CURRENT CYCLE', 'SNEAKERS', 'HOW THIS WORKS', 'UPDATES', 'ABOUT']

export function TopStatusBar({ batch, activeNav, onNavSelect }: TopStatusBarProps) {
  return (
    <header className="nv-topbar">
      <button type="button" className="nv-live-pill" onClick={() => onNavSelect('THE CURRENT CYCLE')}>
        <span aria-hidden="true" />
        {batch.label.toUpperCase()} IS LIVE
      </button>
      <nav className="nv-topnav" aria-label="Noochieverse navigation">
        {NAV_ITEMS.map((item) => (
          <button
            key={item}
            type="button"
            className={activeNav === item ? 'is-active' : undefined}
            onClick={() => onNavSelect(item)}
          >
            {item}
          </button>
        ))}
      </nav>
      <div className="nv-wordmark" aria-label="NOOCH">
        NOOCH
      </div>
    </header>
  )
}

