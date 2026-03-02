'use client'

import { useModelStore, type ViewMode } from '@/lib/store'
import { RotateCw, Grid3x3, Box, Layers, Hexagon } from 'lucide-react'

function ToolbarButton({
  active,
  onClick,
  children,
  label,
}: {
  active?: boolean
  onClick: () => void
  children: React.ReactNode
  label: string
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`
        p-2.5 rounded-lg transition-all duration-200
        ${
          active
            ? 'bg-foreground text-background'
            : 'bg-card text-muted-foreground hover:text-foreground hover:bg-accent border border-border'
        }
      `}
    >
      {children}
    </button>
  )
}

const viewModeConfig: { mode: ViewMode; icon: typeof Box; label: string }[] = [
  { mode: 'solid', icon: Box, label: 'Solid' },
  { mode: 'wireframe', icon: Hexagon, label: 'Wireframe' },
  { mode: 'normals', icon: Layers, label: 'Normals' },
]

export function Toolbar() {
  const { viewMode, setViewMode, autoRotate, toggleAutoRotate, showGrid, toggleGrid } =
    useModelStore()

  return (
    <div className="flex items-center gap-2">
      {viewModeConfig.map(({ mode, icon: Icon, label }) => (
        <ToolbarButton
          key={mode}
          active={viewMode === mode}
          onClick={() => setViewMode(mode)}
          label={label}
        >
          <Icon className="w-4 h-4" />
        </ToolbarButton>
      ))}

      <div className="w-px h-6 bg-border mx-1" />

      <ToolbarButton
        active={autoRotate}
        onClick={toggleAutoRotate}
        label="Auto rotate"
      >
        <RotateCw className="w-4 h-4" />
      </ToolbarButton>

      <ToolbarButton
        active={showGrid}
        onClick={toggleGrid}
        label="Toggle grid"
      >
        <Grid3x3 className="w-4 h-4" />
      </ToolbarButton>
    </div>
  )
}
