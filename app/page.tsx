"use client";

import { useMemo } from "react";
import { useModelStore } from "@/lib/store";
import { DropZone, ModelInfo } from "@/components/drop-zone";
import { ModelViewer } from "@/components/model-viewer";
import { Toolbar } from "@/components/toolbar";
import CloudUploadRoundedIcon from "@mui/icons-material/CloudUploadRounded";
import {
  Box,
  Button,
  Chip,
  LinearProgress,
  Paper,
  Snackbar,
  Stack,
  Typography,
} from "@mui/material";

export default function Page() {
  const {
    modelUrl,
    error,
    autoRotate,
    showGrid,
    showStats,
    backgroundPreset,
    modelStats,
  } = useModelStore();

  const explorationScore = useMemo(() => {
    if (!modelUrl) return 0;

    let score = 40;
    if (autoRotate) score += 20;
    if (showGrid) score += 20;
    if (showStats) score += 20;

    return Math.min(score, 100);
  }, [autoRotate, modelUrl, showGrid, showStats]);

  return (
    <Box
      component="main"
      sx={{
        position: "relative",
        height: "100vh",
        width: "100%",
        overflow: "hidden",
      }}
    >
      <ModelViewer />

      {!modelUrl && <DropZone />}

      <Snackbar
        open={Boolean(error)}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
        message={error}
      />

      {modelUrl && (
        <Box
          sx={{
            position: "absolute",
            top: { xs: "auto", sm: 0 },
            right: 0,
            bottom: 0,
            left: { xs: 0, sm: "auto" },
            zIndex: 10,
            p: { xs: 1.5, sm: 2 },
            width: { xs: "100%", sm: 370 },
            maxHeight: { xs: "50vh", sm: "100%" },
            display: "flex",
            pointerEvents: "none",
          }}
        >
          <Paper
            elevation={4}
            sx={{
              width: "100%",
              p: 1.5,
              display: "flex",
              flexDirection: "column",
              gap: 1.5,
              overflowY: "auto",
              pointerEvents: "auto",
              bgcolor: "rgba(255, 255, 255, 0.75)",
              backdropFilter: "blur(20px)",
              WebkitBackdropFilter: "blur(20px)",
              border: "1px solid rgba(0, 0, 0, 0.08)",
            }}
          >
            {/* Title Block */}
            <Paper elevation={0} sx={{ px: 1.5, py: 1.25, borderRadius: 3, border: '1px solid #000000' }}>
              <Typography variant="body2" sx={{ fontWeight: 800 }}>
                NOOCHIEVERSE — 3D Model Viewing Tool
              </Typography>
            </Paper>

            <ModelInfo />
            <Toolbar />

            <Stack spacing={2} sx={{ mt: 1 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 900, fontSize: '0.95rem', letterSpacing: 0.5 }}>
                NOOCHIEVERSE WORLD PROTOCOL
              </Typography>
              
              <Stack spacing={1.5}>
                <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.5 }}>
                  High-performance interactive WebGL world.<br />
                  Monochrome exploration is the core brand mechanic.
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.5 }}>
                  This site is a 3D model viewing tool for assets we are going to use in the Noochieverse project.
                </Typography>
              </Stack>
              
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ pt: 0.5 }}>
                <Chip size="small" label={`Background: ${backgroundPreset.toUpperCase()}`} variant="outlined" sx={{ borderRadius: 4, px: 0.5 }} />
                <Chip size="small" label={`Meshes: ${modelStats?.meshes ?? 0}`} variant="outlined" sx={{ borderRadius: 4, px: 0.5 }} />
                <Chip size="small" label={`Triangles: ${(modelStats?.triangles ?? 0).toLocaleString()}`} variant="outlined" sx={{ borderRadius: 4, px: 0.5 }} />
              </Stack>
              
              <Stack spacing={1} sx={{ pt: 1 }}>
                <Typography variant="body2" sx={{ fontWeight: 800 }}>
                  Exploration Readiness: {explorationScore}%
                </Typography>
                <LinearProgress
                  variant="determinate"
                  value={explorationScore}
                  sx={{
                    height: 10,
                    borderRadius: 999,
                    bgcolor: '#e0e0e0',
                    border: '1px solid #000000',
                    '& .MuiLinearProgress-bar': { bgcolor: '#000000' },
                  }}
                />
              </Stack>
            </Stack>

            <Button
              variant="outlined"
              component="label"
              startIcon={<CloudUploadRoundedIcon />}
              fullWidth
              sx={{ 
                mt: 1,
                py: 1.25,
                bgcolor: '#ffffff', 
                color: '#000000', 
                borderColor: '#000000',
                borderWidth: '1px',
                borderRadius: 2,
                fontWeight: 800,
                fontSize: '0.85rem',
                justifyContent: 'center',
                '&:hover': {
                  bgcolor: '#f5f5f5',
                  borderColor: '#000000',
                }
              }}
            >
              UPLOAD NEW FRAGMENT
              <input
                type="file"
                accept=".glb,.gltf"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) {
                    const { setModel, clearModel, setError } = useModelStore.getState()
                    const validExtensions = ['.glb', '.gltf']
                    const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase()
                    if (!validExtensions.includes(ext)) {
                      setError('Please upload a .glb or .gltf file')
                      return
                    }
                    clearModel()
                    const url = URL.createObjectURL(file)
                    setModel(url, file.name)
                  }
                }}
                hidden
              />
            </Button>
          </Paper>
        </Box>
      )}

      {!modelUrl && (
        <Box
          sx={{
            position: "absolute",
            bottom: 32,
            left: "50%",
            transform: "translateX(-50%)",
          }}
        >
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ textTransform: "uppercase", letterSpacing: 1.1 }}
          >
            Black & White / Supports .glb and .gltf
          </Typography>
        </Box>
      )}
    </Box>
  );
}
