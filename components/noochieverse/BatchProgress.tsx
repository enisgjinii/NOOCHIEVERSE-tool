import type { BatchData, TimelinePhase } from '@/types/noochieverse'

interface BatchProgressProps {
  batch: BatchData
  timeline: TimelinePhase[]
  plantedCount: number
  impactBonus: number
}

export function BatchProgress({ batch, timeline, plantedCount, impactBonus }: BatchProgressProps) {
  const growing = batch.sneakersGrowing + plantedCount
  const progress = Math.min(100, batch.progress + plantedCount * 2)

  return (
    <section className="nv-batch-card" aria-label="Live production counters">
      <div className="nv-stat-grid">
        <div>
          <span>Sneakers currently growing</span>
          <strong>{growing}</strong>
        </div>
        <div>
          <span>Current phase</span>
          <strong>{batch.phase.toUpperCase()}</strong>
        </div>
        <div>
          <span>Total pairs produced</span>
          <strong>{batch.totalPairsProduced}</strong>
        </div>
        <div>
          <span>CO2 impact tracked</span>
          <strong>{batch.carbonKg + impactBonus} KG</strong>
        </div>
      </div>
      <div className="nv-progress-row">
        <span>{batch.label} progress</span>
        <strong>{progress}%</strong>
      </div>
      <div className="nv-progress-track" aria-hidden="true">
        <span style={{ width: `${progress}%` }} />
      </div>
      <ol className="nv-timeline" aria-label="Production timeline">
        {timeline.map((phase) => (
          <li key={phase.id} className={`is-${phase.status}`}>
            <span>{phase.month}</span>
            <strong>{phase.label}</strong>
          </li>
        ))}
      </ol>
    </section>
  )
}
