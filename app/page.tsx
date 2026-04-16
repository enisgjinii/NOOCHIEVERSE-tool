'use client'

import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import styles from './sneakerfarm.module.css'
import { Sneakerfarm3DViewer } from './sneakerfarm-3d-viewer'

type Mode = 'landing' | 'farm' | 'shop' | 'plant' | 'festival' | 'karma' | 'materials' | 'factory'

interface MaterialStory {
  id: string
  name: string
  cue: string
  use: string
  image: string
  alt: string
  source: string
}

interface SocialAvatar {
  name: string
  batch: string
  message: string
}

interface ChatMessage {
  id: number
  name: string
  text: string
}

const SNEAKER_PHOTO_URL = 'https://images.unsplash.com/photo-1699092372518-2dd5c28eb566?auto=format&fit=crop&w=1200&q=82'
const BASE_BATCH_COUNT = 328
const PLAYER_BATCH = 'NV-042'

const MODES: Array<{ id: Mode; label: string }> = [
  { id: 'farm', label: 'Farm' },
  { id: 'shop', label: 'Seed shop' },
  { id: 'plant', label: 'Plant' },
  { id: 'festival', label: 'Festival' },
  { id: 'karma', label: 'Karma' },
  { id: 'materials', label: 'Materials' },
  { id: 'factory', label: 'Factory TV' },
]

const SOCIAL_AVATARS: SocialAvatar[] = [
  { name: 'Mina', batch: 'NV-039', message: 'watering row 3' },
  { name: 'Jo', batch: 'NV-040', message: 'at the shop' },
  { name: 'Rue', batch: 'NV-038', message: 'festival soon' },
  { name: 'Ari', batch: 'NV-041', message: 'rubber grove' },
]

const MATERIAL_STORIES: MaterialStory[] = [
  {
    id: 'linen',
    name: 'Linen',
    cue: 'cool upper weave',
    use: 'breathable panels, batch story tag',
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/Blue_flax_bed_%28Unsplash%29.jpg/1280px-Blue_flax_bed_%28Unsplash%29.jpg',
    alt: 'Blue flax flowers in a field',
    source: 'Wikimedia Commons',
  },
  {
    id: 'cotton',
    name: 'Cotton',
    cue: 'soft lining fiber',
    use: 'lining blend, lace experiments',
    image: 'https://images.unsplash.com/photo-1699805134759-a86751c1b413?auto=format&fit=crop&w=900&q=78',
    alt: 'Close crop of cotton bolls on a plant',
    source: 'Unsplash',
  },
  {
    id: 'rubber',
    name: 'Rubber',
    cue: 'sole energy',
    use: 'outsole compound, wear test notes',
    image: 'https://images.unsplash.com/photo-1558596252-11da88a2d1c5?auto=format&fit=crop&w=900&q=78',
    alt: 'Rubber plant leaves in natural light',
    source: 'Unsplash',
  },
]

const PHASE_COPY: Record<Mode, {
  kicker: string
  title: string
  body: string
  primaryLabel: string
}> = {
  landing: {
    kicker: 'Live entry',
    title: 'Noochieverse Sneakerfarm',
    body: 'Real sneaker batches become crops, avatars, proof, and harvest memories.',
    primaryLabel: 'Enter the Sneakerfarm',
  },
  farm: {
    kicker: 'Guest mode',
    title: 'Click the ground to walk.',
    body: 'Explore the farm, meet online visitors, and head into the seed shop when ready.',
    primaryLabel: 'Visit the seed shop',
  },
  shop: {
    kicker: 'Seed shop',
    title: 'Choose a real batch before planting.',
    body: 'The pixel world stays playful, but the product proof stays photographic and clear.',
    primaryLabel: 'Checkout via Shopify',
  },
  plant: {
    kicker: 'Guided planting',
    title: 'Valid plots are glowing.',
    body: 'Plant the seed, water the plot, and attach your avatar to the production batch.',
    primaryLabel: 'Plant sneaker seeds',
  },
  festival: {
    kicker: 'Harvest district',
    title: 'Batch memory moves to Festival Field.',
    body: 'When production completes, participating avatars gather around the delivered output.',
    primaryLabel: 'Open Karma Shop',
  },
  karma: {
    kicker: 'Karma shop',
    title: 'Kind purchases become visible perks.',
    body: 'Impact support creates small companions, auras, crowns, and stories other players can ask about.',
    primaryLabel: 'Claim piglet companion',
  },
  materials: {
    kicker: 'Material grove',
    title: 'Tap a material to reveal the real source.',
    body: 'Discovery turns transparency into a short world interaction instead of a static product page.',
    primaryLabel: 'Watch Factory TV',
  },
  factory: {
    kicker: 'Factory screen',
    title: 'Production updates become world lore.',
    body: 'Assembly clips, milestones, and behind-the-scenes notes can live on a shared farm screen.',
    primaryLabel: 'Return to farm',
  },
}

function makeParticleStyle(index: number): CSSProperties {
  return {
    left: `${(index * 37) % 100}%`,
    animationDelay: `${index * 0.31}s`,
    animationDuration: `${5 + (index % 6)}s`,
  }
}

export default function Page() {
  const [mode, setMode] = useState<Mode>('landing')
  const [accountLinked, setAccountLinked] = useState(false)
  const [planted, setPlanted] = useState(false)
  const [karmaPerk, setKarmaPerk] = useState('none yet')
  const [selectedMaterialId, setSelectedMaterialId] = useState(MATERIAL_STORIES[0].id)
  const [soundEnabled, setSoundEnabled] = useState(false)
  const [chatDraft, setChatDraft] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 1, name: 'Mina', text: 'batch NV-039 just sprouted.' },
    { id: 2, name: 'Rue', text: 'festival field is open after harvest.' },
  ])
  const audioRef = useRef<{
    context: AudioContext
    oscillators: OscillatorNode[]
    gain: GainNode
  } | null>(null)

  const selectedMaterial = useMemo(() => {
    return MATERIAL_STORIES.find((material) => material.id === selectedMaterialId) ?? MATERIAL_STORIES[0]
  }, [selectedMaterialId])

  const batchCount = BASE_BATCH_COUNT + (planted ? 1 : 0)
  const growthPercent = planted ? 38 : 31
  const copy = PHASE_COPY[mode]

  useEffect(() => {
    return () => {
      audioRef.current?.oscillators.forEach((oscillator) => oscillator.stop())
      audioRef.current?.context.close()
      audioRef.current = null
    }
  }, [])

  const toggleSoundscape = async () => {
    if (audioRef.current) {
      audioRef.current.oscillators.forEach((oscillator) => oscillator.stop())
      await audioRef.current.context.close()
      audioRef.current = null
      setSoundEnabled(false)
      return
    }

    const context = new AudioContext()
    const gain = context.createGain()
    gain.gain.value = 0.026
    gain.connect(context.destination)

    const oscillatorSettings = [
      { frequency: 146.83, type: 'sine' as OscillatorType },
      { frequency: 220, type: 'triangle' as OscillatorType },
      { frequency: 329.63, type: 'sine' as OscillatorType },
    ]

    const oscillators = oscillatorSettings.map((setting) => {
      const oscillator = context.createOscillator()
      oscillator.frequency.value = setting.frequency
      oscillator.type = setting.type
      oscillator.connect(gain)
      oscillator.start()
      return oscillator
    })

    audioRef.current = { context, oscillators, gain }
    setSoundEnabled(true)
  }

  const handlePrimaryAction = () => {
    if (mode === 'landing') {
      setMode('farm')
      return
    }

    if (mode === 'farm') {
      setMode('shop')
      return
    }

    if (mode === 'shop') {
      setAccountLinked(true)
      setMode('plant')
      return
    }

    if (mode === 'plant') {
      setAccountLinked(true)
      setPlanted(true)
      setMode('festival')
      return
    }

    if (mode === 'festival') {
      setMode('karma')
      return
    }

    if (mode === 'karma') {
      setKarmaPerk('piglet companion')
      setMode('materials')
      return
    }

    if (mode === 'materials') {
      setMode('factory')
      return
    }

    setMode('farm')
  }

  const handleModeSelect = (nextMode: Mode) => {
    setMode(nextMode)
  }

  const handleChatSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const text = chatDraft.trim()
    if (!text) return

    setMessages((current) => [
      ...current.slice(-3),
      { id: Date.now(), name: accountLinked ? 'You' : 'Guest', text },
    ])
    setChatDraft('')
  }

  return (
    <main className={styles.screen}>
      <section className={styles.worldViewport} aria-label="Noochieverse Sneakerfarm 3D viewer">
        <div className={styles.pixelSky} aria-hidden="true">
          {Array.from({ length: 24 }, (_, index) => (
            <span key={index} className={styles.particle} style={makeParticleStyle(index)} />
          ))}
        </div>

        <Sneakerfarm3DViewer mode={mode} planted={planted} accountLinked={accountLinked} />
      </section>

      <header className={styles.topHud}>
        <div className={styles.brandLockup}>
          <span>Noochieverse</span>
          <strong>Sneakerfarm V2</strong>
        </div>

        <div className={styles.growthHud} aria-label="Sneaker batch growth">
          <div>
            <span>Sneakers currently growing</span>
            <strong>{batchCount}</strong>
          </div>
          <div className={styles.progressTrack}>
            <span style={{ width: `${growthPercent}%` }} />
          </div>
          <small>{growthPercent}% batch growth</small>
        </div>

        <button type="button" className={styles.soundButton} onClick={toggleSoundscape}>
          {soundEnabled ? 'Soundscape on' : 'Soundscape'}
        </button>
      </header>

      <aside className={styles.missionPanel} aria-live="polite">
        <span className={styles.kicker}>{copy.kicker}</span>
        <h1>{copy.title}</h1>
        <p>{copy.body}</p>

        <div className={styles.accountStrip}>
          <span>{accountLinked ? 'Shopify customer linked' : 'Visitor session'}</span>
          <strong>{accountLinked ? PLAYER_BATCH : 'temporary guest'}</strong>
        </div>

        <button type="button" className={styles.primaryButton} onClick={handlePrimaryAction}>
          {copy.primaryLabel}
        </button>
      </aside>

      <section className={styles.detailPanel} aria-label="Active Sneakerfarm detail">
        {mode === 'shop' && (
          <div className={styles.shopPanel}>
            <div className={styles.productPhotoWrap}>
              <img src={SNEAKER_PHOTO_URL} alt="Real sneaker side profile product photography" />
              <span>Real PDP photography</span>
            </div>
            <div className={styles.productInfo}>
              <span>Batch V2 Founders Seed</span>
              <strong>$188</strong>
              <p>Production window: 14 to 16 weeks. Delivery begins after harvest confirmation.</p>
            </div>
            <ol className={styles.stepList}>
              <li>Choose batch</li>
              <li>Review real product</li>
              <li>Checkout via Shopify</li>
              <li>Plant account avatar</li>
            </ol>
          </div>
        )}

        {mode === 'plant' && (
          <div className={styles.plantPanel}>
            <span>Valid tiles glow neon green.</span>
            <strong>{planted ? 'Seed planted' : 'Ready to plant'}</strong>
            <p>{planted ? 'Your plot is now attached to batch NV-042.' : 'Click the action button to till, seed, and water one shared production plot.'}</p>
            <div className={styles.toolRow}>
              <span>watering can</span>
              <span>rake</span>
              <span>mist sprayer</span>
            </div>
          </div>
        )}

        {mode === 'festival' && (
          <div className={styles.festivalPanel}>
            <span>Festival Field</span>
            <strong>Harvest proof lives here.</strong>
            <p>Produced sneaker monuments, music, podium moments, and batch history gather after delivery.</p>
            <div className={styles.monumentRow}>
              <span>NV-038</span>
              <span>NV-039</span>
              <span>NV-040</span>
            </div>
          </div>
        )}

        {mode === 'karma' && (
          <div className={styles.karmaPanel}>
            <span>Karma Shop</span>
            <strong>Current perk: {karmaPerk}</strong>
            <button type="button" onClick={() => setKarmaPerk('piglet companion')}>Animal sanctuary</button>
            <button type="button" onClick={() => setKarmaPerk('linen flower crown')}>Linen growth plot</button>
            <button type="button" onClick={() => setKarmaPerk('leaf aura')}>Tree support</button>
          </div>
        )}

        {mode === 'materials' && (
          <div className={styles.materialPanel}>
            <div className={styles.materialButtons} aria-label="Material discovery">
              {MATERIAL_STORIES.map((material) => (
                <button
                  key={material.id}
                  type="button"
                  className={selectedMaterial.id === material.id ? styles.activeMaterial : ''}
                  onClick={() => setSelectedMaterialId(material.id)}
                >
                  {material.name}
                </button>
              ))}
            </div>
            <img src={selectedMaterial.image} alt={selectedMaterial.alt} />
            <div>
              <span>{selectedMaterial.cue}</span>
              <strong>{selectedMaterial.name}</strong>
              <p>{selectedMaterial.use}</p>
              <small>{selectedMaterial.source}</small>
            </div>
          </div>
        )}

        {mode === 'factory' && (
          <div className={styles.factoryPanel}>
            <div className={styles.videoFrame}>
              <span>Assembly reel</span>
            </div>
            <strong>Milestone feed</strong>
            <p>Last update: outsole mold test passed. Next: stitching sample review.</p>
            <div className={styles.milestones}>
              <span>Pattern</span>
              <span>Cut</span>
              <span>Stitch</span>
              <span>Ship</span>
            </div>
          </div>
        )}

        {(mode === 'landing' || mode === 'farm') && (
          <div className={styles.socialPanel}>
            <div className={styles.onlineRow}>
              <span>Online now</span>
              <strong>{SOCIAL_AVATARS.length + 1}</strong>
            </div>

            <div className={styles.avatarList}>
              {SOCIAL_AVATARS.map((avatar) => (
                <button
                  key={avatar.name}
                  type="button"
                  onClick={() => {
                    setMessages((current) => [
                      ...current.slice(-3),
                      { id: Date.now(), name: avatar.name, text: avatar.message },
                    ])
                  }}
                >
                  <span>{avatar.name}</span>
                  <strong>{avatar.batch}</strong>
                </button>
              ))}
            </div>

            <form className={styles.chatBox} onSubmit={handleChatSubmit}>
              <div className={styles.chatMessages}>
                {messages.map((message) => (
                  <p key={message.id}>
                    <strong>{message.name}:</strong> {message.text}
                  </p>
                ))}
              </div>
              <label>
                <span>Nearby chat</span>
                <input
                  value={chatDraft}
                  onChange={(event) => setChatDraft(event.target.value)}
                  placeholder="Say hi"
                  maxLength={80}
                />
              </label>
            </form>
          </div>
        )}
      </section>

      <nav className={styles.modeDock} aria-label="Sneakerfarm districts">
        {MODES.map((item) => (
          <button
            key={item.id}
            type="button"
            className={mode === item.id ? styles.activeDockButton : ''}
            onClick={() => handleModeSelect(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </main>
  )
}
