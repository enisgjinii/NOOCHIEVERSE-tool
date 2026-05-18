'use client'

import type { SelectedTarget } from '@/types/noochieverse'

interface BottomCommandBarProps {
  selected: SelectedTarget
  entered: boolean
  joined: boolean
  soundEnabled: boolean
  editMode: boolean
  zoom: number
  canPlant: boolean
  canWater: boolean
  onEnter: () => void
  onInspect: () => void
  onWalkHere: () => void
  onVisitShop: () => void
  onJoinBatch: () => void
  onPlant: () => void
  onWater: () => void
  onWatchFactory: () => void
  onOpenFestival: () => void
  onOpenKarma: () => void
  onZoomIn: () => void
  onZoomOut: () => void
  onToggleSound: () => void
  onToggleEdit: () => void
  onResetLayout: () => void
}

export function BottomCommandBar({
  selected,
  entered,
  joined,
  soundEnabled,
  editMode,
  zoom,
  canPlant,
  canWater,
  onEnter,
  onInspect,
  onWalkHere,
  onVisitShop,
  onJoinBatch,
  onPlant,
  onWater,
  onWatchFactory,
  onOpenFestival,
  onOpenKarma,
  onZoomIn,
  onZoomOut,
  onToggleSound,
  onToggleEdit,
  onResetLayout,
}: BottomCommandBarProps) {
  return (
    <footer className="nv-command-bar" aria-label="World command bar">
      <div className="nv-selected-readout">
        <span>Selected</span>
        <strong>{selected.kind === 'welcome' ? 'World entry' : `${selected.kind}: ${selected.id}`}</strong>
      </div>
      <div className="nv-command-actions">
        <button type="button" className={!entered ? 'is-primary' : undefined} onClick={onEnter}>{entered ? 'Entered' : 'Enter'}</button>
        <button type="button" onClick={onInspect}>Inspect</button>
        <button type="button" disabled={!entered} onClick={onWalkHere}>Walk Here</button>
        <button type="button" onClick={onVisitShop}>Visit Shop</button>
        <button type="button" disabled={joined} className={!joined ? 'is-primary' : undefined} onClick={onJoinBatch}>Join Batch</button>
        <button type="button" disabled={!canPlant} onClick={onPlant}>Plant</button>
        <button type="button" disabled={!canWater} onClick={onWater}>Water</button>
        <button type="button" onClick={onWatchFactory}>Watch</button>
        <button type="button" onClick={onOpenFestival}>Open Festival</button>
        <button type="button" onClick={onOpenKarma}>Karma Shop</button>
      </div>
      <div className="nv-utility-actions">
        <button type="button" aria-label="Zoom out" onClick={onZoomOut}>−</button>
        <span>{Math.round(zoom * 100)}%</span>
        <button type="button" aria-label="Zoom in" onClick={onZoomIn}>+</button>
        <button type="button" className={soundEnabled ? 'is-active' : undefined} onClick={onToggleSound}>{soundEnabled ? 'Sound on' : 'Sound'}</button>
        <button type="button" className={editMode ? 'is-active' : undefined} onClick={onToggleEdit}>Edit map</button>
        <button type="button" disabled={!editMode} onClick={onResetLayout}>Reset</button>
      </div>
    </footer>
  )
}
