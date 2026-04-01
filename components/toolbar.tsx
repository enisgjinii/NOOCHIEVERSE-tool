'use client'

import { useModelStore, type ViewMode } from '@/lib/store'
import RotateRightRoundedIcon from '@mui/icons-material/RotateRightRounded'
import GridOnRoundedIcon from '@mui/icons-material/GridOnRounded'
import CenterFocusStrongRoundedIcon from '@mui/icons-material/CenterFocusStrongRounded'
import PaletteRoundedIcon from '@mui/icons-material/PaletteRounded'
import QueryStatsRoundedIcon from '@mui/icons-material/QueryStatsRounded'
import BorderColorRoundedIcon from '@mui/icons-material/BorderColorRounded'
import {
  Box,
  Divider,
  IconButton,
  Slider,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material'

const viewModes: { mode: ViewMode; label: string; tip: string }[] = [
  { mode: 'cel', label: 'Cel', tip: 'Cel-shaded toon' },
  { mode: 'ink', label: 'Ink', tip: 'High-contrast ink' },
  { mode: 'manga', label: 'Manga', tip: 'Manga 4-step shade' },
  { mode: 'sketch', label: 'Sketch', tip: 'Pencil sketch edges' },
  { mode: 'stencil', label: 'Stencil', tip: 'Stencil / thick outlines' },
  { mode: 'charcoal', label: 'Charcoal', tip: 'Charcoal soft shade' },
  { mode: 'clay', label: 'Clay', tip: 'Clay matte render' },
  { mode: 'silhouette', label: 'Silhouette', tip: 'Black silhouette' },
  { mode: 'xray', label: 'X-Ray', tip: 'X-Ray transparent' },
  { mode: 'wireframe', label: 'Wireframe', tip: 'Wireframe' },
  { mode: 'contour', label: 'Contour', tip: 'Contour / blueprint' },
  { mode: 'normals', label: 'Normals', tip: 'Normal map colors' },
]

const NOOCHIEVERSE_MODE = {
  mode: 'noochieverse' as ViewMode,
  label: 'Noochieverse',
  tip: 'Hand-drawn ink illustration style',
}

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
    outlineEnabled,
    toggleOutline,
    outlineWeight,
    setOutlineWeight,
    detailLevel,
    setDetailLevel,
    toonShadeSteps,
    setToonShadeSteps,
  } = useModelStore()

  const tools = [
    {
      label: 'Rotate',
      tip: 'Auto Rotate',
      active: autoRotate,
      onClick: toggleAutoRotate,
      icon: <RotateRightRoundedIcon sx={{ fontSize: 18 }} />,
    },
    {
      label: 'Grid',
      tip: 'Toggle Grid',
      active: showGrid,
      onClick: toggleGrid,
      icon: <GridOnRoundedIcon sx={{ fontSize: 18 }} />,
    },
    {
      label: 'Stats',
      tip: 'Toggle Stats',
      active: showStats,
      onClick: toggleStats,
      icon: <QueryStatsRoundedIcon sx={{ fontSize: 18 }} />,
    },
    {
      label: 'BG',
      tip: 'Cycle Background',
      active: backgroundPreset !== 'soft',
      onClick: cycleBackgroundPreset,
      icon: <PaletteRoundedIcon sx={{ fontSize: 18 }} />,
    },
    {
      label: 'Reset',
      tip: 'Reset Camera',
      active: false,
      onClick: requestCameraReset,
      icon: <CenterFocusStrongRoundedIcon sx={{ fontSize: 18 }} />,
    },
    {
      label: 'Outline',
      tip: 'Post-Process Outline',
      active: outlineEnabled,
      onClick: toggleOutline,
      icon: <BorderColorRoundedIcon sx={{ fontSize: 18 }} />,
    },
  ]

  return (
    <Box
      sx={{
        borderRadius: 2,
        border: '1px solid rgba(255,255,255,0.1)',
        bgcolor: 'rgba(255,255,255,0.02)',
        p: 1.2,
      }}
    >
      <Stack spacing={1.2}>
        <Stack spacing={0.8}>
          <Typography
            variant="caption"
            sx={{
              color: 'rgba(255,255,255,0.5)',
              fontWeight: 800,
              letterSpacing: 1.2,
              textTransform: 'uppercase',
            }}
          >
            View Style
          </Typography>

          <Tooltip title={NOOCHIEVERSE_MODE.tip} arrow placement="top">
            <ToggleButton
              value={NOOCHIEVERSE_MODE.mode}
              selected={viewMode === 'noochieverse'}
              onChange={() => setViewMode('noochieverse')}
              aria-label={NOOCHIEVERSE_MODE.tip}
              sx={{
                width: '100%',
                border: viewMode === 'noochieverse'
                  ? '1.5px solid rgba(255,255,255,0.45) !important'
                  : '1px solid rgba(255,255,255,0.15) !important',
                borderRadius: '6px !important',
                py: 0.9,
                color: viewMode === 'noochieverse' ? '#ffffff' : 'rgba(255,255,255,0.65)',
                bgcolor: viewMode === 'noochieverse' ? 'rgba(255,255,255,0.12)' : 'transparent',
                fontWeight: 800,
                textTransform: 'none',
                '&:hover': { bgcolor: 'rgba(255,255,255,0.08)' },
              }}
            >
              ✦ {NOOCHIEVERSE_MODE.label}
            </ToggleButton>
          </Tooltip>
        </Stack>

        <ToggleButtonGroup
          exclusive
          value={viewMode}
          onChange={(_, value: ViewMode | null) => {
            if (value) setViewMode(value)
          }}
          aria-label="View mode"
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: 0.55,
            '& .MuiToggleButtonGroup-grouped': {
              margin: 0,
              border: '1px solid rgba(255,255,255,0.1) !important',
              borderRadius: '4px !important',
              fontSize: '0.66rem',
              fontWeight: 700,
              py: 0.7,
              px: 0.4,
              color: 'rgba(255,255,255,0.5)',
              textTransform: 'none',
              '&.Mui-selected': {
                color: '#ffffff',
                bgcolor: 'rgba(255,255,255,0.13)',
              },
              '&:hover': {
                bgcolor: 'rgba(255,255,255,0.07)',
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

        <Divider sx={{ borderColor: 'rgba(255,255,255,0.08)' }} />

        <Stack spacing={0.8}>
          <Typography
            variant="caption"
            sx={{
              color: 'rgba(255,255,255,0.5)',
              fontWeight: 800,
              letterSpacing: 1.2,
              textTransform: 'uppercase',
            }}
          >
            Scene Tools
          </Typography>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: 0.7,
            }}
          >
            {tools.map((tool) => (
              <Tooltip key={tool.label} title={tool.tip}>
                <IconButton
                  aria-label={tool.tip}
                  onClick={tool.onClick}
                  size="small"
                  sx={{
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: 1.25,
                    color: tool.active ? '#ffffff' : 'rgba(255,255,255,0.45)',
                    bgcolor: tool.active ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.03)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 0.3,
                    py: 0.7,
                    px: 0,
                    '&:hover': { bgcolor: 'rgba(255,255,255,0.08)' },
                  }}
                >
                  {tool.icon}
                  <Typography
                    component="span"
                    sx={{ fontSize: '0.57rem', fontWeight: 700, lineHeight: 1 }}
                  >
                    {tool.label}
                  </Typography>
                </IconButton>
              </Tooltip>
            ))}
          </Box>
        </Stack>

        {(viewMode === 'noochieverse' || outlineEnabled) && (
          <>
            <Divider sx={{ borderColor: 'rgba(255,255,255,0.08)' }} />

            <Stack spacing={0.8}>
              <Typography
                variant="caption"
                sx={{
                  color: 'rgba(255,255,255,0.5)',
                  fontWeight: 800,
                  letterSpacing: 1.2,
                  textTransform: 'uppercase',
                }}
              >
                Effect Tuning
              </Typography>

              {viewMode === 'noochieverse' && (
                <Stack spacing={0.3}>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.65)' }}>
                      Detail Preserve
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)' }}>
                      {Math.round(detailLevel * 100)}%
                    </Typography>
                  </Stack>
                  <Slider
                    value={detailLevel}
                    onChange={(_, v) => setDetailLevel(v as number)}
                    min={0}
                    max={1}
                    step={0.05}
                    size="small"
                    sx={{
                      color: '#ffffff',
                      '& .MuiSlider-rail': { opacity: 0.2 },
                    }}
                  />
                </Stack>
              )}

              <Stack spacing={0.3}>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.65)' }}>
                    Line Weight
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)' }}>
                    {outlineWeight.toFixed(1)}
                  </Typography>
                </Stack>
                <Slider
                  value={outlineWeight}
                  onChange={(_, v) => setOutlineWeight(v as number)}
                  min={0.3}
                  max={4}
                  step={0.1}
                  size="small"
                  sx={{
                    color: '#ffffff',
                    '& .MuiSlider-rail': { opacity: 0.2 },
                  }}
                />
              </Stack>

              <Stack spacing={0.4}>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.65)' }}>
                  Toon Steps
                </Typography>
                <ToggleButtonGroup
                  exclusive
                  value={toonShadeSteps}
                  onChange={(_, v) => {
                    if (v !== null) setToonShadeSteps(v)
                  }}
                  size="small"
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                    '& .MuiToggleButtonGroup-grouped': {
                      border: '1px solid rgba(255,255,255,0.1) !important',
                      borderRadius: '4px !important',
                      fontSize: '0.65rem',
                      py: 0.5,
                      textTransform: 'none',
                      color: 'rgba(255,255,255,0.45)',
                      '&.Mui-selected': {
                        color: '#fff',
                        bgcolor: 'rgba(255,255,255,0.13)',
                      },
                    },
                  }}
                >
                  <ToggleButton value={0}>Off</ToggleButton>
                  <ToggleButton value={2}>2</ToggleButton>
                  <ToggleButton value={3}>3</ToggleButton>
                  <ToggleButton value={4}>4</ToggleButton>
                </ToggleButtonGroup>
              </Stack>
            </Stack>
          </>
        )}
      </Stack>
    </Box>
  )
}
