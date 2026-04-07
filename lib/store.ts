import { create } from 'zustand'

export type ViewMode =
  | 'noochieverse'
  | 'cel'
  | 'ink'
  | 'manga'
  | 'sketch'
  | 'stencil'
  | 'charcoal'
  | 'clay'
  | 'silhouette'
  | 'xray'
  | 'wireframe'
  | 'contour'
  | 'normals'

export type BackgroundPreset = 'light' | 'soft' | 'dark'

interface ModelStats {
  meshes: number
  vertices: number
  triangles: number
  materials: number
}

interface ModelState {
  modelUrl: string | null
  fileName: string | null
  isLoading: boolean
  viewMode: ViewMode
  autoRotate: boolean
  showGrid: boolean
  showStats: boolean
  backgroundPreset: BackgroundPreset
  modelStats: ModelStats | null
  cameraResetTick: number
  error: string | null
  outlineEnabled: boolean
  outlineWeight: number
  detailLevel: number
  toonShadeSteps: number
  modelScale: number
  autoScaleEnabled: boolean
  setModel: (url: string, name: string) => void
  clearModel: () => void
  setLoading: (loading: boolean) => void
  setViewMode: (mode: ViewMode) => void
  toggleAutoRotate: () => void
  toggleGrid: () => void
  toggleStats: () => void
  cycleBackgroundPreset: () => void
  setModelStats: (stats: ModelStats | null) => void
  requestCameraReset: () => void
  setError: (error: string | null) => void
  toggleOutline: () => void
  setOutlineWeight: (weight: number) => void
  setDetailLevel: (level: number) => void
  setToonShadeSteps: (steps: number) => void
  setModelScale: (scale: number) => void
  toggleAutoScale: () => void
}

export const useModelStore = create<ModelState>((set) => ({
  modelUrl: null,
  fileName: null,
  isLoading: false,
  viewMode: 'noochieverse',
  autoRotate: true,
  showGrid: true,
  showStats: true,
  backgroundPreset: 'soft',
  modelStats: null,
  cameraResetTick: 0,
  error: null,
  outlineEnabled: false,
  outlineWeight: 1.5,
  detailLevel: 0.35,
  toonShadeSteps: 0,
  modelScale: 1.0,
  autoScaleEnabled: true,
  setModel: (url, name) =>
    set({ modelUrl: url, fileName: name, error: null, modelStats: null }),
  clearModel: () => {
    set((state) => {
      if (state.modelUrl) {
        URL.revokeObjectURL(state.modelUrl)
      }
      return { modelUrl: null, fileName: null, error: null, modelStats: null }
    })
  },
  setLoading: (loading) => set({ isLoading: loading }),
  setViewMode: (mode) => set({ viewMode: mode }),
  toggleAutoRotate: () => set((state) => ({ autoRotate: !state.autoRotate })),
  toggleGrid: () => set((state) => ({ showGrid: !state.showGrid })),
  toggleStats: () => set((state) => ({ showStats: !state.showStats })),
  cycleBackgroundPreset: () =>
    set((state) => {
      const nextPreset: Record<BackgroundPreset, BackgroundPreset> = {
        light: 'soft',
        soft: 'dark',
        dark: 'light',
      }

      return { backgroundPreset: nextPreset[state.backgroundPreset] }
    }),
  setModelStats: (stats) => set({ modelStats: stats }),
  requestCameraReset: () =>
    set((state) => ({ cameraResetTick: state.cameraResetTick + 1 })),
  setError: (error) => set({ error }),
  toggleOutline: () => set((state) => ({ outlineEnabled: !state.outlineEnabled })),
  setOutlineWeight: (weight) => set({ outlineWeight: weight }),
  setDetailLevel: (level) => set({ detailLevel: level }),
  setToonShadeSteps: (steps) => set({ toonShadeSteps: steps }),
  setModelScale: (scale) => set({ modelScale: Math.max(0.1, Math.min(10, scale)) }),
  toggleAutoScale: () => set((state) => ({ autoScaleEnabled: !state.autoScaleEnabled })),
}))
