'use client'

import type {
  Avatar,
  BatchData,
  DistrictId,
  FarmPlot,
  ImpactItem,
  MaterialStory,
  ProductData,
  SelectedTarget,
  WorldDistrict,
} from '@/types/noochieverse'

interface RightDetailPanelProps {
  selected: SelectedTarget
  districts: WorldDistrict[]
  materials: MaterialStory[]
  avatars: Avatar[]
  plots: FarmPlot[]
  product: ProductData
  batch: BatchData
  joined: boolean
  selectedSize: string
  selectedImpact: string | null
  onClose: () => void
  onJoinBatch: () => void
  onOpenShopify: () => void
  onSizeChange: (size: string) => void
  onPlant: (plotId: string) => void
  onWater: (plotId: string) => void
  onClaimImpact: (item: ImpactItem) => void
  onSelectDistrict: (id: DistrictId) => void
  impactItems: ImpactItem[]
}

function PanelShell({ title, eyebrow, onClose, children }: { title: string; eyebrow: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <aside className="nv-detail-panel" aria-live="polite">
      <div className="nv-panel-head">
        <span>{eyebrow}</span>
        <button type="button" onClick={onClose} aria-label="Close detail panel">×</button>
      </div>
      <h2>{title}</h2>
      {children}
    </aside>
  )
}

export function RightDetailPanel({
  selected,
  districts,
  materials,
  avatars,
  plots,
  product,
  batch,
  joined,
  selectedSize,
  selectedImpact,
  onClose,
  onJoinBatch,
  onOpenShopify,
  onSizeChange,
  onPlant,
  onWater,
  onClaimImpact,
  onSelectDistrict,
  impactItems,
}: RightDetailPanelProps) {
  if (selected.kind === 'shop') {
    return (
      <PanelShell title={product.title} eyebrow="Noochie greets you" onClose={onClose}>
        <div className="nv-product-photo">
          <span>Real sneaker photography placeholder</span>
          <strong>{product.color}</strong>
        </div>
        <div className="nv-price-row">
          <strong>{product.earlyBirdPrice}</strong>
          <span>{product.normalPrice}</span>
        </div>
        <label className="nv-field">
          <span>SELECT SIZE</span>
          <select value={selectedSize} onChange={(event) => onSizeChange(event.target.value)}>
            {product.sizes.map((size) => <option key={size}>{size}</option>)}
          </select>
        </label>
        <button type="button" className="nv-secondary-action">GET YOUR SIZE RECOMMENDATION</button>
        <div className="nv-info-tabs">
          <section>
            <strong>PRODUCT INFO</strong>
            <p>OFF WHITE production seed for Batch #4. The product is bought once, then remembered in the world forever.</p>
          </section>
          <section>
            <strong>MORE INFO</strong>
            <p>After checkout, your visitor becomes a batch citizen and plants a sneaker seed on the shared farm.</p>
          </section>
        </div>
        <button type="button" className="nv-primary-action" onClick={onJoinBatch}>
          JOIN BATCH #4
        </button>
        <button type="button" className="nv-link-action" onClick={onOpenShopify}>
          Checkout via Shopify
        </button>
      </PanelShell>
    )
  }

  if (selected.kind === 'material') {
    const material = materials.find((item) => item.id === selected.id) ?? materials[0]
    return (
      <PanelShell title={material.name} eyebrow={material.cue} onClose={onClose}>
        <div className="nv-photo-placeholder">REAL WORLD PHOTO</div>
        <dl className="nv-definition-list">
          <div><dt>Where it comes from</dt><dd>{material.origin}</dd></div>
          <div><dt>How Noochie uses it</dt><dd>{material.use}</dd></div>
          <div><dt>Why it matters</dt><dd>{material.impact}</dd></div>
        </dl>
        <button type="button" className="nv-primary-action" onClick={() => onSelectDistrict('material-grove')}>SHOW ON MAP</button>
      </PanelShell>
    )
  }

  if (selected.kind === 'factory') {
    return (
      <PanelShell title="Assembly Reel" eyebrow="Factory TV" onClose={onClose}>
        <div className="nv-tv-frame"><span>PLAY MAKING-OF VIDEO</span></div>
        <div className="nv-milestone-feed">
          <strong>Milestone Feed</strong>
          <p>Last update: outsole mold test passed. Next step: stitching sample review.</p>
          <ol><li>Pattern</li><li>Cut</li><li>Stitch</li><li>Ship</li></ol>
        </div>
      </PanelShell>
    )
  }

  if (selected.kind === 'festival') {
    return (
      <PanelShell title="Harvest Festival" eyebrow="Festival playlist playing" onClose={onClose}>
        <div className="nv-festival-proof">
          <strong>{batch.cyclesCompleted} cycles completed; {batch.totalPairsProduced} pairs produced</strong>
          <p>All citizens of earlier batches are gathered here. Produced sneaker monuments become proof of production.</p>
        </div>
        <button type="button" className="nv-primary-action" onClick={() => onSelectDistrict('carbon-killer')}>OPEN KARMA SHOP</button>
      </PanelShell>
    )
  }

  if (selected.kind === 'karma') {
    return (
      <PanelShell title="Karma Shop" eyebrow="Impact perks" onClose={onClose}>
        <div className="nv-impact-list">
          {impactItems.map((item) => (
            <button
              type="button"
              key={item.id}
              className={selectedImpact === item.id ? 'is-active' : undefined}
              onClick={() => onClaimImpact(item)}
            >
              <strong>{item.label}</strong>
              <span>{item.perk}</span>
              <small>{item.impact}</small>
            </button>
          ))}
        </div>
      </PanelShell>
    )
  }

  if (selected.kind === 'plot') {
    const plot = plots.find((item) => item.id === selected.id)
    return (
      <PanelShell title={plot?.state === 'empty' ? 'Valid Farm Plot' : 'Sneaker Seed Plot'} eyebrow={plot?.id ?? 'Plot'} onClose={onClose}>
        <p className="nv-panel-copy">Waiting is not friction. It is part of the process. Planting connects your batch promise to a visible place in the farm.</p>
        <div className="nv-plot-state">STATE: {plot?.state.toUpperCase()}</div>
        <button type="button" className="nv-primary-action" disabled={!joined || plot?.state !== 'empty'} onClick={() => plot && onPlant(plot.id)}>
          PLANT SNEAKER SEED
        </button>
        <button type="button" className="nv-secondary-action" disabled={!joined || (plot?.state !== 'planted' && plot?.state !== 'selected')} onClick={() => plot && onWater(plot.id)}>
          WATER
        </button>
      </PanelShell>
    )
  }

  if (selected.kind === 'avatar') {
    const avatar = selected.id === 'guest'
      ? { name: joined ? 'NV-042' : 'Guest visitor', batch: joined ? 'Batch #4' : 'Temporary', message: 'Real life mirrored in the Noochieverse.', perk: joined ? 'green heart marker' : undefined }
      : avatars.find((item) => item.id === selected.id)
    return (
      <PanelShell title={avatar?.name ?? 'Citizen'} eyebrow={avatar?.batch ?? 'Avatar'} onClose={onClose}>
        <p className="nv-panel-copy">{avatar?.message}</p>
        {avatar?.perk ? <div className="nv-plot-state">PERK: {avatar.perk}</div> : null}
      </PanelShell>
    )
  }

  const district = districts.find((item) => item.id === selected.id) ?? districts[0]
  return (
    <PanelShell title={selected.kind === 'welcome' ? 'Noochieverse Sneakerfarm' : district.label} eyebrow={selected.kind === 'welcome' ? 'Live entry' : district.sign ?? 'District'} onClose={onClose}>
      <p className="nv-panel-copy">{selected.kind === 'welcome' ? 'The live isometric Sneakerfarm is already alive. Enter, visit the shoebox shop, join Batch #4, then plant your sneaker seed.' : district.description}</p>
      {district.stat ? <div className="nv-plot-state">{district.stat}</div> : null}
      {district.id === 'shoebox-shop' ? <button type="button" className="nv-primary-action" onClick={() => onSelectDistrict('shoebox-shop')}>JOIN NOW</button> : null}
    </PanelShell>
  )
}
