'use client'

import { useModelStore, type ViewMode } from '@/lib/store'
import RotateRightRoundedIcon from '@mui/icons-material/RotateRightRounded'
import GridOnRoundedIcon from '@mui/icons-material/GridOnRounded'
import CenterFocusStrongRoundedIcon from '@mui/icons-material/CenterFocusStrongRounded'
import PaletteRoundedIcon from '@mui/icons-material/PaletteRounded'
import QueryStatsRoundedIcon from '@mui/icons-material/QueryStatsRounded'
import {
  Box,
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
    <Paper elevation={0} sx={{ display: 'flex', borderRadius: 3, border: '1px solid #000000', overflow: 'hidden' }}>
      {/* Left Side: View Modes Grid */}
      <Box sx={{ p: 1, flex: 1 }}>
        <ToggleButtonGroup
          exclusive
          value={viewMode}
          onChange={(_, value: ViewMode | null) => {
            if (value) setViewMode(value)
          }}
          aria-label="View mode"
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: 0.5,
            width: '100%',
            '& .MuiToggleButtonGroup-grouped': {
              margin: 0,
              border: '1px solid #000000 !important',
              borderRadius: '4px !important',
              fontSize: '0.65rem',
              fontWeight: 800,
              letterSpacing: 0.5,
              py: 0.5,
              px: 0,
              color: 'text.secondary',
              '&.Mui-selected': {
                color: '#000000',
                bgcolor: 'rgba(0,0,0,0.04)',
              }
            },
          }}
        >
          {viewModes.map(({ mode, label, tip }) => (
            <Tooltip key={mode} title={tip} arrow placement="top">
              <ToggleButton value={mode} aria-label={tip}>
                {label}
              </ToggleButton>
            </Tooltip>
          ))}
        </ToggleButtonGroup>
      </Box>

      {/* Divider */}
      <Divider orientation="vertical" flexItem sx={{ borderColor: '#000000', borderRightWidth: 1 }} />

      {/* Right Side: Tools */}
      <Box sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1 }}>
        <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" justifyContent="center" useFlexGap>
          <Tooltip title="Auto Rotate">
            <IconButton
              aria-label="Auto rotate"
              onClick={toggleAutoRotate}
              size="small"
              sx={{ color: autoRotate ? '#000000' : 'text.secondary' }}
            >
              <RotateRightRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Tooltip title="Toggle Grid">
            <IconButton
              aria-label="Toggle grid"
              onClick={toggleGrid}
              size="small"
              sx={{ color: showGrid ? '#000000' : 'text.secondary' }}
            >
              <GridOnRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Tooltip title="Toggle Stats">
            <IconButton
              aria-label="Toggle model stats"
              onClick={toggleStats}
              size="small"
              sx={{ color: showStats ? '#000000' : 'text.secondary' }}
            >
              <QueryStatsRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Tooltip title="Background Color">
            <IconButton
              aria-label="Change background"
              onClick={cycleBackgroundPreset}
              size="small"
              sx={{ color: backgroundPreset === 'soft' ? 'text.secondary' : '#000000' }}
            >
              <PaletteRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Tooltip title="Reset Camera">
            <IconButton
              aria-label="Reset camera"
              onClick={requestCameraReset}
              size="small"
              sx={{ color: 'text.secondary' }}
            >
              <CenterFocusStrongRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      </Box>
    </Paper>
  )
}
