'use client'

import { useModelStore, type ViewMode } from '@/lib/store'
import RotateRightRoundedIcon from '@mui/icons-material/RotateRightRounded'
import GridOnRoundedIcon from '@mui/icons-material/GridOnRounded'
import ViewInArRoundedIcon from '@mui/icons-material/ViewInArRounded'
import PolylineRoundedIcon from '@mui/icons-material/PolylineRounded'
import TextureRoundedIcon from '@mui/icons-material/TextureRounded'
import CenterFocusStrongRoundedIcon from '@mui/icons-material/CenterFocusStrongRounded'
import PaletteRoundedIcon from '@mui/icons-material/PaletteRounded'
import QueryStatsRoundedIcon from '@mui/icons-material/QueryStatsRounded'
import { Divider, IconButton, Paper, Stack, ToggleButton, ToggleButtonGroup } from '@mui/material'

const viewModeConfig: { mode: ViewMode; icon: React.ElementType; label: string }[] = [
  { mode: 'solid', icon: ViewInArRoundedIcon, label: 'Solid' },
  { mode: 'wireframe', icon: PolylineRoundedIcon, label: 'Wireframe' },
  { mode: 'normals', icon: TextureRoundedIcon, label: 'Normals' },
]

export function Toolbar() {
  const {
    viewMode,
    setViewMode,
    autoRotate,
    toggleAutoRotate,
    showGrid,
    toggleGrid,
    showStats,
    toggleStats,
    backgroundPreset,
    cycleBackgroundPreset,
    requestCameraReset,
  } = useModelStore()

  return (
    <Paper elevation={1} sx={{ px: 1, py: 0.75, borderRadius: 2 }}>
      <Stack direction="row" spacing={1} alignItems="center">
        <ToggleButtonGroup
          exclusive
          size="small"
          value={viewMode}
          onChange={(_, value: ViewMode | null) => {
            if (value) setViewMode(value)
          }}
          aria-label="View mode"
        >
          {viewModeConfig.map(({ mode, icon: Icon, label }) => (
            <ToggleButton key={mode} value={mode} aria-label={label}>
              <Icon fontSize="small" />
            </ToggleButton>
          ))}
        </ToggleButtonGroup>

        <Divider orientation="vertical" flexItem />

        <IconButton
          aria-label="Auto rotate"
          color={autoRotate ? 'primary' : 'default'}
          onClick={toggleAutoRotate}
          size="small"
        >
          <RotateRightRoundedIcon fontSize="small" />
        </IconButton>

        <IconButton
          aria-label="Toggle grid"
          color={showGrid ? 'primary' : 'default'}
          onClick={toggleGrid}
          size="small"
        >
          <GridOnRoundedIcon fontSize="small" />
        </IconButton>

        <IconButton
          aria-label="Toggle model stats"
          color={showStats ? 'primary' : 'default'}
          onClick={toggleStats}
          size="small"
        >
          <QueryStatsRoundedIcon fontSize="small" />
        </IconButton>

        <IconButton
          aria-label="Change background"
          color={backgroundPreset === 'soft' ? 'default' : 'primary'}
          onClick={cycleBackgroundPreset}
          size="small"
        >
          <PaletteRoundedIcon fontSize="small" />
        </IconButton>

        <IconButton
          aria-label="Reset camera"
          onClick={requestCameraReset}
          size="small"
        >
          <CenterFocusStrongRoundedIcon fontSize="small" />
        </IconButton>
      </Stack>
    </Paper>
  )
}
