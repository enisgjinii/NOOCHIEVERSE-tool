'use client'

import { useModelStore, type ViewMode } from '@/lib/store'
import RotateRightRoundedIcon from '@mui/icons-material/RotateRightRounded'
import GridOnRoundedIcon from '@mui/icons-material/GridOnRounded'
import CenterFocusStrongRoundedIcon from '@mui/icons-material/CenterFocusStrongRounded'
import PaletteRoundedIcon from '@mui/icons-material/PaletteRounded'
import QueryStatsRoundedIcon from '@mui/icons-material/QueryStatsRounded'
import {
  Divider,
  IconButton,
  Paper,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
} from '@mui/material'

const viewModes: { mode: ViewMode; label: string; tip: string }[] = [
  { mode: 'cel', label: 'CEL', tip: 'Cel-shaded toon' },
  { mode: 'ink', label: 'INK', tip: 'High-contrast ink' },
  { mode: 'manga', label: 'MNG', tip: 'Manga 4-step shade' },
  { mode: 'sketch', label: 'SKT', tip: 'Pencil sketch edges' },
  { mode: 'stencil', label: 'STN', tip: 'Stencil / thick outlines' },
  { mode: 'charcoal', label: 'CHR', tip: 'Charcoal soft shade' },
  { mode: 'clay', label: 'CLY', tip: 'Clay matte render' },
  { mode: 'silhouette', label: 'SIL', tip: 'Black silhouette' },
  { mode: 'xray', label: 'X-R', tip: 'X-Ray transparent' },
  { mode: 'wireframe', label: 'WIR', tip: 'Wireframe' },
  { mode: 'contour', label: 'CTR', tip: 'Contour / blueprint' },
  { mode: 'normals', label: 'NRM', tip: 'Normal map colors' },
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
    <Paper elevation={1} sx={{ px: 1, py: 0.75, borderRadius: 2, maxWidth: '100%' }}>
      <Stack direction="row" spacing={1} alignItems="center">
        <ToggleButtonGroup
          exclusive
          size="small"
          value={viewMode}
          onChange={(_, value: ViewMode | null) => {
            if (value) setViewMode(value)
          }}
          aria-label="View mode"
          sx={{
            flexWrap: 'wrap',
            gap: 0.25,
            '& .MuiToggleButton-root': {
              fontSize: '0.65rem',
              fontWeight: 700,
              letterSpacing: 0.6,
              px: 1,
              py: 0.4,
              lineHeight: 1.4,
            },
          }}
        >
          {viewModes.map(({ mode, label, tip }) => (
            <Tooltip key={mode} title={tip} arrow>
              <ToggleButton value={mode} aria-label={tip}>
                {label}
              </ToggleButton>
            </Tooltip>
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
