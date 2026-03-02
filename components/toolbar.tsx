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
    <Box sx={{ display: 'flex', borderRadius: 2, border: '1px solid rgba(255,255,255,0.08)', overflow: 'hidden' }}>
      {/* Left Side: View Modes Grid */}
      <Box sx={{ p: 0.75, flex: 1 }}>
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
            gap: 0.4,
            width: '100%',
            '& .MuiToggleButtonGroup-grouped': {
              margin: 0,
              border: '1px solid rgba(255,255,255,0.1) !important',
              borderRadius: '4px !important',
              fontSize: '0.58rem',
              fontWeight: 700,
              letterSpacing: 0.5,
              py: 0.4,
              px: 0,
              color: 'rgba(255,255,255,0.4)',
              '&.Mui-selected': {
                color: '#ffffff',
                bgcolor: 'rgba(255,255,255,0.1)',
              },
              '&:hover': {
                bgcolor: 'rgba(255,255,255,0.05)',
              },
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
      <Divider orientation="vertical" flexItem sx={{ borderColor: 'rgba(255,255,255,0.08)' }} />

      {/* Right Side: Tools */}
      <Box sx={{ p: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1 }}>
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" justifyContent="center" useFlexGap>
          <Tooltip title="Auto Rotate">
            <IconButton
              aria-label="Auto rotate"
              onClick={toggleAutoRotate}
              size="small"
              sx={{ color: autoRotate ? '#ffffff' : 'rgba(255,255,255,0.3)' }}
            >
              <RotateRightRoundedIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Tooltip>

          <Tooltip title="Toggle Grid">
            <IconButton
              aria-label="Toggle grid"
              onClick={toggleGrid}
              size="small"
              sx={{ color: showGrid ? '#ffffff' : 'rgba(255,255,255,0.3)' }}
            >
              <GridOnRoundedIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Tooltip>

          <Tooltip title="Toggle Stats">
            <IconButton
              aria-label="Toggle model stats"
              onClick={toggleStats}
              size="small"
              sx={{ color: showStats ? '#ffffff' : 'rgba(255,255,255,0.3)' }}
            >
              <QueryStatsRoundedIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Tooltip>

          <Tooltip title="Background">
            <IconButton
              aria-label="Change background"
              onClick={cycleBackgroundPreset}
              size="small"
              sx={{ color: backgroundPreset === 'soft' ? 'rgba(255,255,255,0.3)' : '#ffffff' }}
            >
              <PaletteRoundedIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Tooltip>

          <Tooltip title="Reset Camera">
            <IconButton
              aria-label="Reset camera"
              onClick={requestCameraReset}
              size="small"
              sx={{ color: 'rgba(255,255,255,0.3)', '&:hover': { color: '#fff' } }}
            >
              <CenterFocusStrongRoundedIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Tooltip>
        </Stack>
      </Box>
    </Box>
  )
}
