'use client'

import { useModelStore } from '@/lib/store'
import { DropZone, ModelInfo } from '@/components/drop-zone'
import { ModelViewer } from '@/components/model-viewer'
import { Toolbar } from '@/components/toolbar'
import { Upload } from 'lucide-react'

export default function Page() {
  const { modelUrl, error } = useModelStore()

  return (
    <main className="relative h-screen w-full overflow-hidden bg-background">
      {/* 3D Viewer fills the entire background when a model is loaded */}
      <ModelViewer />

      {/* Upload screen when no model */}
      {!modelUrl && <DropZone />}

      {/* Error toast */}
      {error && (
        <div className="absolute top-6 left-1/2 -translate-x-1/2 z-50">
          <div className="px-4 py-2 bg-destructive/10 border border-destructive/30 rounded-lg">
            <p className="text-xs font-mono text-destructive-foreground">{error}</p>
          </div>
        </div>
      )}

      {/* Top bar overlay when model is loaded */}
      {modelUrl && (
        <header className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between p-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-foreground flex items-center justify-center">
                <span className="text-background font-bold text-xs font-mono">3D</span>
              </div>
              <span className="text-foreground text-sm font-medium tracking-tight hidden sm:inline">
                Model Viewer
              </span>
            </div>
            <ModelInfo />
          </div>

          <Toolbar />
        </header>
      )}

      {/* Bottom bar with upload new button */}
      {modelUrl && (
        <div className="absolute bottom-0 left-0 right-0 z-10 flex items-center justify-center p-6">
          <label className="flex items-center gap-2 px-4 py-2.5 bg-card/80 backdrop-blur-sm border border-border rounded-lg cursor-pointer hover:bg-accent transition-colors">
            <Upload className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="text-xs font-mono text-muted-foreground">Upload new model</span>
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
              className="sr-only"
            />
          </label>
        </div>
      )}

      {/* Keyboard hint at bottom of upload screen */}
      {!modelUrl && (
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2">
          <p className="text-muted-foreground/50 text-xs font-mono tracking-wider uppercase">
            Supports .glb and .gltf formats
          </p>
        </div>
      )}
    </main>
  )
}
