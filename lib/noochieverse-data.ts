import type {
  Avatar,
  BatchData,
  FarmPlot,
  ImpactItem,
  MapObjectLayout,
  MaterialStory,
  ProductData,
  TimelinePhase,
  WorldDistrict,
} from '@/types/noochieverse'

export const NOOCHIE_GREEN = '#00FF00'
export const SHOPIFY_PRODUCT_URL = 'https://nooch.earth/products/the-269'

export const batchData: BatchData = {
  id: 'batch-4',
  label: 'Batch #4',
  phase: 'sowing',
  progress: 42,
  sneakersGrowing: 328,
  totalPairsProduced: 1284,
  cyclesCompleted: 3,
  carbonKg: 2730,
  onlineCitizens: 46,
  guestsVisiting: 18,
  months: ['MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER'],
}

export const timelinePhases: TimelinePhase[] = [
  { id: 'seeding', label: 'SEEDING', month: 'MAY', status: 'complete' },
  { id: 'sowing', label: 'SOWING', month: 'JUNE', status: 'active' },
  { id: 'growing', label: 'GROWING', month: 'JULY', status: 'upcoming' },
  { id: 'harvesting', label: 'HARVESTING', month: 'SEPTEMBER', status: 'upcoming' },
]

export const worldDistricts: WorldDistrict[] = [
  {
    id: 'sneaker-farm',
    label: 'Sneaker Farm',
    sign: 'SNEAKER FARM BATCH #4 IN PROGRESS...',
    stat: '328 sneakers currently growing',
    description: 'Sneakers are planted, grown, harvested, together.',
    position: { x: 34, y: 66 },
    size: 'lg',
  },
  {
    id: 'shoebox-shop',
    label: 'Shoebox Shop',
    sign: 'JOIN NOW!',
    stat: 'Early bird open',
    description: 'Join Batch #4 through the real Noochie product flow.',
    position: { x: 24, y: 55 },
    size: 'md',
  },
  {
    id: 'harvest-festival',
    label: 'Harvest Festival',
    sign: 'HARVEST FESTIVAL',
    stat: '1284 pairs created',
    description: 'All citizens of earlier batches are gathered here.',
    position: { x: 70, y: 29 },
    size: 'lg',
  },
  {
    id: 'carbon-killer',
    label: 'Carbon Killer',
    sign: 'CARBON KILLER COLLAB',
    stat: '2730 KG of CO2',
    description: 'Impact support becomes visible world markers and avatar perks.',
    position: { x: 75, y: 72 },
    size: 'md',
  },
  {
    id: 'material-grove',
    label: 'Material Grove',
    sign: 'FOREST SOUNDS PLAYING',
    stat: 'Linen, cotton, rubber, cork, dyes',
    description: 'Discovery turns material transparency into a living map.',
    position: { x: 47, y: 33 },
    size: 'md',
  },
  {
    id: 'factory-tv',
    label: 'Factory TV',
    sign: 'ASSEMBLY REEL',
    stat: 'Pattern / Cut / Stitch / Ship',
    description: 'Manufacturing updates become world lore.',
    position: { x: 60, y: 50 },
    size: 'sm',
  },
]

export const productData: ProductData = {
  title: "THE '269'",
  color: 'OFF WHITE',
  earlyBirdPrice: '$188 EARLY BIRD',
  normalPrice: '$240 NORMAL PRICE',
  url: SHOPIFY_PRODUCT_URL,
  sizes: ['36', '37', '38', '39', '40', '41', '42', '43', '44', '45'],
  batches: ['Batch #4'],
}

export const materialStories: MaterialStory[] = [
  {
    id: 'linen',
    name: 'Linen',
    cue: 'Cool upper weave',
    origin: 'Flax fields selected for low-input growth and traceable fiber batches.',
    use: 'Breathable panels, sample tags, and experimental trims.',
    impact: 'Sponsor linen growth m2 to unlock a linen flower crown.',
    position: { x: 40, y: 30 },
  },
  {
    id: 'cotton',
    name: 'Cotton',
    cue: 'Soft lining fiber',
    origin: 'Regenerative cotton sources tracked as part of the batch story.',
    use: 'Lining blend, lace experiments, and comfort tests.',
    impact: 'Support regenerative cotton to add a cotton aura.',
    position: { x: 47, y: 25 },
  },
  {
    id: 'rubber',
    name: 'Rubber',
    cue: 'Sole energy',
    origin: 'Rubber grove restoration links outsole materials to visible land repair.',
    use: 'Outsole compound, wear tests, and tread prototypes.',
    impact: 'Restore rubber grove plots to claim a sapling badge.',
    position: { x: 55, y: 30 },
  },
  {
    id: 'cork',
    name: 'Cork',
    cue: 'Footbed memory',
    origin: 'Harvested bark cycles that keep trees standing.',
    use: 'Footbed experiments and comfort inserts.',
    impact: 'Cork support adds a quiet map marker near your plot.',
    position: { x: 44, y: 39 },
  },
  {
    id: 'dyes',
    name: 'Dyes',
    cue: 'Color with receipts',
    origin: 'Plant and low-impact dye tests logged with each production milestone.',
    use: 'Accent trials, care labels, and batch color studies.',
    impact: 'Dye support adds a tiny green bloom near the workshop.',
    position: { x: 61, y: 37 },
  },
]

export const impactItems: ImpactItem[] = [
  { id: 'sanctuary', label: 'Animal sanctuary donation', perk: 'piglet companion pet', impact: 'Creates a companion marker beside your avatar.', statDelta: 18 },
  { id: 'linen-growth', label: 'Sponsor linen growth m2', perk: 'linen flower crown', impact: 'Adds a crown and a linen grove marker.', statDelta: 12 },
  { id: 'cotton', label: 'Support regenerative cotton', perk: 'cotton aura', impact: 'Adds a soft aura around your citizen.', statDelta: 10 },
  { id: 'trees', label: 'Tree planting', perk: 'leaf aura', impact: 'Adds a leaf aura and forest dot.', statDelta: 20 },
  { id: 'rubber', label: 'Rubber grove restoration', perk: 'rubber sapling badge', impact: 'Adds a sapling badge by your batch tag.', statDelta: 14 },
  { id: 'carbon', label: 'Carbon killer collab', perk: 'carbon heart marker', impact: 'Adds a green heart marker and updates impact proof.', statDelta: 30 },
]

export const initialAvatars: Avatar[] = [
  { id: 'mina', name: 'Mina', batch: 'NV-039', type: 'previousBatch', position: { x: 68, y: 36 }, message: 'Festival playlist is playing.', online: true },
  { id: 'jo', name: 'Jo', batch: 'NV-040', type: 'participant', position: { x: 31, y: 60 }, message: 'Waiting is part of the process.', online: true },
  { id: 'rue', name: 'Rue', batch: 'NV-038', type: 'impactSupporter', position: { x: 78, y: 66 }, message: 'Carbon heart unlocked.', perk: 'carbon heart marker', online: true },
  { id: 'ari', name: 'Ari', batch: 'NV-041', type: 'participant', position: { x: 52, y: 37 }, message: 'Rubber grove found.', online: false },
  { id: 'sol', name: 'Sol', batch: 'NV-037', type: 'previousBatch', position: { x: 75, y: 25 }, message: '1284 pairs created.', online: true },
  { id: 'nina', name: 'Nina', batch: 'NV-041', type: 'participant', position: { x: 25, y: 72 }, message: 'From the ground up.', online: true },
]

export const initialPlots: FarmPlot[] = Array.from({ length: 12 }, (_, index) => ({
  id: `plot-${index + 1}`,
  position: {
    x: 27 + (index % 4) * 5.2,
    y: 63 + Math.floor(index / 4) * 4.4,
  },
  state: index < 4 ? 'growing' : 'empty',
  batch: index < 4 ? 'Batch #4' : undefined,
}))

export const defaultLayouts: MapObjectLayout[] = [
  ...worldDistricts.map((district) => ({
    id: district.id,
    kind: 'district' as const,
    position: district.position,
    locked: district.id === 'sneaker-farm',
  })),
  ...materialStories.map((material) => ({
    id: material.id,
    kind: 'material' as const,
    position: material.position,
  })),
  { id: 'festival-sign', kind: 'sign', position: { x: 77, y: 25 } },
  { id: 'carbon-sign', kind: 'sign', position: { x: 79, y: 62 } },
  { id: 'forest-sign', kind: 'sign', position: { x: 37, y: 22 } },
]

export const initialChat = [
  { id: 'chat-1', name: 'Mina', text: 'People who joined previous runs are gathering at festival.' },
  { id: 'chat-2', name: 'Noochie', text: 'Click the shoebox shop to join Batch #4.' },
]
