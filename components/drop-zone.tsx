'use client'

import { useCallback, useState } from 'react'
import UploadRoundedIcon from '@mui/icons-material/UploadRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import {
  Box,
  Card,
  CardContent,
  Chip,
  IconButton,
  Stack,
  Typography,
} from '@mui/material'
import { useModelStore } from '@/lib/store'

export function DropZone() {
  const { setModel, setLoading, setError } = useModelStore()
  const [isDragging, setIsDragging] = useState(false)

  const handleFile = useCallback(
    (file: File) => {
      const validExtensions = ['.glb', '.gltf']
      const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase()

      if (!validExtensions.includes(ext)) {
        setError('Please upload a .glb or .gltf file')
        return
      }

      setLoading(true)
      setError(null)

      const url = URL.createObjectURL(file)
      setModel(url, file.name)
      setLoading(false)
    },
    [setModel, setLoading, setError]
  )

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)
      const file = e.dataTransfer.files[0]
      if (file) handleFile(file)
    },
    [handleFile]
  )

  const onFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) handleFile(file)
    },
    [handleFile]
  )

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', width: '100%', p: 3 }}>
      <Stack sx={{ maxWidth: 560, width: '100%' }} alignItems="center" spacing={4}>
        <Stack alignItems="center" spacing={1}>
          <Typography variant="h3" sx={{ fontWeight: 700, textAlign: 'center' }}>
            NOOCHIEVERSE
          </Typography>
          <Typography variant="h6" sx={{ fontWeight: 700, textAlign: 'center' }}>
            3D Model Viewing Tool
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ textTransform: 'uppercase', letterSpacing: 1.1 }}>
            For Assets Used In The Noochieverse Project
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', maxWidth: 520 }}>
            This site is a tool for viewing 3D models that we will use in the Noochieverse project.
            Upload a model fragment to preview and validate it before production integration.
          </Typography>
        </Stack>

        <Card
          component="label"
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          sx={{
            width: '100%',
            maxWidth: 380,
            aspectRatio: '1 / 1',
            cursor: 'pointer',
            border: '2px dashed',
            borderColor: isDragging ? 'text.primary' : 'divider',
            bgcolor: isDragging ? 'action.selected' : 'background.paper',
            transition: 'all 0.2s ease',
            transform: isDragging ? 'scale(1.02)' : 'scale(1)',
            '&:hover': {
              borderColor: 'text.primary',
              bgcolor: 'action.hover',
            },
          }}
        >
          <input
            type="file"
            accept=".glb,.gltf"
            onChange={onFileChange}
            hidden
          />

          <CardContent sx={{ height: '100%', display: 'flex' }}>
            <Stack sx={{ height: '100%', width: '100%' }} alignItems="center" justifyContent="center" spacing={2}>
              <Box
                sx={{
                  width: 56,
                  height: 56,
                  borderRadius: '50%',
                  border: '1px solid',
                  borderColor: 'divider',
                  display: 'grid',
                  placeItems: 'center',
                  bgcolor: isDragging ? 'text.primary' : 'action.selected',
                  color: isDragging ? 'background.paper' : 'text.secondary',
                }}
              >
                <UploadRoundedIcon />
              </Box>
              <Typography variant="body1" sx={{ fontWeight: 600 }}>
                {isDragging ? 'Deploy the world fragment' : 'Drag and drop your world fragment'}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                or click to browse mission assets
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      </Stack>
    </Box>
  )
}

export function ModelInfo() {
  const { fileName, clearModel } = useModelStore()

  if (!fileName) return null

  return (
    <Stack 
      direction="row" 
      spacing={1} 
      alignItems="center" 
      justifyContent="space-between"
      sx={{ 
        px: 1.5, 
        py: 0.5, 
        borderRadius: 2, 
        border: '1px solid rgba(255,255,255,0.08)', 
        bgcolor: 'rgba(255,255,255,0.04)',
      }}
    >
      <Typography variant="caption" sx={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'rgba(255,255,255,0.7)', fontSize: '0.7rem' }}>
        {fileName}
      </Typography>
      <IconButton
        onClick={clearModel}
        aria-label="Remove model"
        size="small"
        sx={{ color: 'rgba(255,255,255,0.3)', '&:hover': { color: '#fff' } }}
      >
        <CloseRoundedIcon sx={{ fontSize: 14 }} />
      </IconButton>
    </Stack>
  )
}
