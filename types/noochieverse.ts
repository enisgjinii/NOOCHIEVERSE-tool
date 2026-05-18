export type PanelKind =
  | 'welcome'
  | 'district'
  | 'shop'
  | 'avatar'
  | 'material'
  | 'factory'
  | 'festival'
  | 'karma'
  | 'plot'

export type DistrictId =
  | 'sneaker-farm'
  | 'shoebox-shop'
  | 'harvest-festival'
  | 'carbon-killer'
  | 'material-grove'
  | 'factory-tv'

export type AvatarType = 'guest' | 'participant' | 'previousBatch' | 'impactSupporter'
export type PlotState = 'empty' | 'selected' | 'planted' | 'watered' | 'growing'
export type PhaseId = 'seeding' | 'sowing' | 'growing' | 'harvesting'
export type MapObjectKind = 'district' | 'tree' | 'sign' | 'plot' | 'material' | 'avatar' | 'decoration'

export interface Point {
  x: number
  y: number
}

export interface BatchData {
  id: string
  label: string
  phase: PhaseId
  progress: number
  sneakersGrowing: number
  totalPairsProduced: number
  cyclesCompleted: number
  carbonKg: number
  onlineCitizens: number
  guestsVisiting: number
  months: string[]
}

export interface TimelinePhase {
  id: PhaseId
  label: string
  month: string
  status: 'complete' | 'active' | 'upcoming'
}

export interface WorldDistrict {
  id: DistrictId
  label: string
  sign?: string
  stat?: string
  description: string
  position: Point
  size: 'sm' | 'md' | 'lg'
}

export interface MaterialStory {
  id: string
  name: string
  cue: string
  origin: string
  use: string
  impact: string
  position: Point
}

export interface ImpactItem {
  id: string
  label: string
  perk: string
  impact: string
  statDelta: number
}

export interface ProductData {
  title: string
  color: string
  earlyBirdPrice: string
  normalPrice: string
  url: string
  sizes: string[]
  batches: string[]
}

export interface Avatar {
  id: string
  name: string
  batch: string
  type: AvatarType
  position: Point
  message: string
  perk?: string
  online: boolean
}

export interface FarmPlot {
  id: string
  position: Point
  state: PlotState
  batch?: string
}

export interface MapObjectLayout {
  id: string
  kind: MapObjectKind
  position: Point
  locked?: boolean
}

export interface ChatMessage {
  id: string
  name: string
  text: string
}

export interface SelectedTarget {
  kind: PanelKind
  id: string
}
