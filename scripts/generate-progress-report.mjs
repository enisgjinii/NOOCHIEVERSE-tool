import fs from 'node:fs'
import path from 'node:path'

const outputPath = path.resolve(process.cwd(), 'NOOCHIEVERSE-progress-report-2026-04-07.pdf')

const PAGE_WIDTH = 595
const PAGE_HEIGHT = 842
const MARGIN_LEFT = 50
const MARGIN_RIGHT = 50
const MARGIN_TOP = 56
const MARGIN_BOTTOM = 52
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_LEFT - MARGIN_RIGHT

function escapePdfText(text) {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
}

function wrapText(text, fontSize, indent = 0) {
  const availableWidth = CONTENT_WIDTH - indent
  const approxCharWidth = fontSize * 0.52
  const maxChars = Math.max(20, Math.floor(availableWidth / approxCharWidth))
  const words = text.split(/\s+/)
  const lines = []
  let current = ''

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (candidate.length <= maxChars) {
      current = candidate
    } else {
      if (current) lines.push(current)
      current = word
    }
  }

  if (current) lines.push(current)
  return lines
}

const blocks = [
  { type: 'title', font: 'F2', size: 22, leading: 28, gapAfter: 10, text: 'NOOCHIEVERSE Tool Progress Report' },
  { type: 'meta', font: 'F1', size: 10, leading: 14, gapAfter: 18, text: 'Prepared for Trello attachment | Date: 2026-04-07' },

  { type: 'heading', font: 'F2', size: 14, leading: 18, gapAfter: 6, text: 'Project Summary' },
  { type: 'body', font: 'F1', size: 11, leading: 15, gapAfter: 14, text: 'The project is a Next.js, React, Material UI, and React Three Fiber based 3D viewer for GLB and GLTF assets with stylized render modes, model controls, and an upload-first workflow.' },

  { type: 'heading', font: 'F2', size: 14, leading: 18, gapAfter: 6, text: 'Implemented Work' },
  { type: 'body', font: 'F2', size: 11, leading: 15, gapAfter: 4, text: '1) Landing flow and navigation' },
  { type: 'bullet', font: 'F1', size: 11, leading: 15, gapAfter: 2, indent: 14, text: 'Updated the primary CTA text to "Enter to Sneaker Farm".' },
  { type: 'bullet', font: 'F1', size: 11, leading: 15, gapAfter: 2, indent: 14, text: 'Added keyboard shortcuts for Enter, R, G, S, B, C, P, M, and ? / H, including an on-screen shortcuts help panel.' },
  { type: 'bullet', font: 'F1', size: 11, leading: 15, gapAfter: 10, indent: 14, text: 'The control panel can be toggled from the keyboard and still supports upload, stats, and render controls.' },

  { type: 'body', font: 'F2', size: 11, leading: 15, gapAfter: 4, text: '2) Model scaling and camera normalization' },
  { type: 'bullet', font: 'F1', size: 11, leading: 15, gapAfter: 2, indent: 14, text: 'Added lib/scaling-utils.ts with shared logic for metrics calculation, safe scale clamping, centering, grounding, and camera fit distance.' },
  { type: 'bullet', font: 'F1', size: 11, leading: 15, gapAfter: 2, indent: 14, text: 'Integrated the scaling logic into the model viewer so differently sized models are normalized more consistently.' },
  { type: 'bullet', font: 'F1', size: 11, leading: 15, gapAfter: 10, indent: 14, text: 'Camera framing now uses calculated model bounds instead of a fixed simple multiplier.' },

  { type: 'body', font: 'F2', size: 11, leading: 15, gapAfter: 4, text: '3) Ground planner interface' },
  { type: 'bullet', font: 'F1', size: 11, leading: 15, gapAfter: 2, indent: 14, text: 'Added components/ground-planner.tsx as a 2D top-down planner with drag movement, zoom, rotation, undo, centering, and reset controls.' },
  { type: 'bullet', font: 'F1', size: 11, leading: 15, gapAfter: 2, indent: 14, text: 'The planner can be opened from the keyboard with P and is rendered inside the right-side control panel.' },
  { type: 'bullet', font: 'F1', size: 11, leading: 15, gapAfter: 10, indent: 14, text: 'Current planner state is written to window.__modelGroundPosition for future scene-level transform integration. The planner UI exists now, but applying that transform directly to the 3D model scene is still a logical next step.' },

  { type: 'body', font: 'F2', size: 11, leading: 15, gapAfter: 4, text: '4) Performance updates with Draco' },
  { type: 'bullet', font: 'F1', size: 11, leading: 15, gapAfter: 2, indent: 14, text: 'Enabled Draco decoder support in the GLTF loading flow through @react-three/drei useGLTF.' },
  { type: 'bullet', font: 'F1', size: 11, leading: 15, gapAfter: 2, indent: 14, text: 'Added preconnect and prefetch hints for Draco decoder assets in the app layout to reduce first-load overhead.' },
  { type: 'bullet', font: 'F1', size: 11, leading: 15, gapAfter: 10, indent: 14, text: 'Updated the upload UI to note that Draco-compressed assets are supported and benefit from faster loading when the source asset is actually compressed.' },

  { type: 'heading', font: 'F2', size: 14, leading: 18, gapAfter: 6, text: 'Files Added or Updated' },
  { type: 'bullet', font: 'F1', size: 11, leading: 15, gapAfter: 2, indent: 14, text: 'app/page.tsx' },
  { type: 'bullet', font: 'F1', size: 11, leading: 15, gapAfter: 2, indent: 14, text: 'app/layout.tsx' },
  { type: 'bullet', font: 'F1', size: 11, leading: 15, gapAfter: 2, indent: 14, text: 'components/drop-zone.tsx' },
  { type: 'bullet', font: 'F1', size: 11, leading: 15, gapAfter: 2, indent: 14, text: 'components/model-viewer.tsx' },
  { type: 'bullet', font: 'F1', size: 11, leading: 15, gapAfter: 2, indent: 14, text: 'components/ground-planner.tsx' },
  { type: 'bullet', font: 'F1', size: 11, leading: 15, gapAfter: 10, indent: 14, text: 'lib/scaling-utils.ts' },

  { type: 'heading', font: 'F2', size: 14, leading: 18, gapAfter: 6, text: 'Validation Performed' },
  { type: 'bullet', font: 'F1', size: 11, leading: 15, gapAfter: 2, indent: 14, text: 'Ran pnpm build from the workspace root on 2026-04-07.' },
  { type: 'bullet', font: 'F1', size: 11, leading: 15, gapAfter: 10, indent: 14, text: 'Result: production build completed successfully and generated static routes for / and /project.' },

  { type: 'heading', font: 'F2', size: 14, leading: 18, gapAfter: 6, text: 'Recommended Next Steps' },
  { type: 'bullet', font: 'F1', size: 11, leading: 15, gapAfter: 2, indent: 14, text: 'Bind the ground planner transform values to the actual 3D model transform so dragging in the planner repositions the model in the viewer.' },
  { type: 'bullet', font: 'F1', size: 11, leading: 15, gapAfter: 2, indent: 14, text: 'Add optional snapping, persistence, and multiple object placement for layout workflows.' },
  { type: 'bullet', font: 'F1', size: 11, leading: 15, gapAfter: 2, indent: 14, text: 'Consider a broader asset optimization pipeline with Draco, Meshopt, texture compression, and upload-time validation.' },
]

const pages = []
let pageCommands = []
let y = PAGE_HEIGHT - MARGIN_TOP

function pushPage() {
  pages.push(pageCommands.join('\n'))
  pageCommands = []
  y = PAGE_HEIGHT - MARGIN_TOP
}

function addTextLine(text, x, yPos, font, size) {
  pageCommands.push(`BT /${font} ${size} Tf 1 0 0 1 ${x.toFixed(2)} ${yPos.toFixed(2)} Tm (${escapePdfText(text)}) Tj ET`)
}

pageCommands.push('0 0 0 rg')
pageCommands.push('0.75 w')
pageCommands.push(`${MARGIN_LEFT} ${PAGE_HEIGHT - 82} m ${PAGE_WIDTH - MARGIN_RIGHT} ${PAGE_HEIGHT - 82} l S`)

for (const block of blocks) {
  const indent = block.indent || 0
  const prefix = block.type === 'bullet' ? '- ' : ''
  const wrapped = wrapText(prefix + block.text, block.size, indent)
  const blockHeight = wrapped.length * block.leading + block.gapAfter

  if (y - blockHeight < MARGIN_BOTTOM) {
    pushPage()
    pageCommands.push('0 0 0 rg')
    pageCommands.push('0.75 w')
    pageCommands.push(`${MARGIN_LEFT} ${PAGE_HEIGHT - 82} m ${PAGE_WIDTH - MARGIN_RIGHT} ${PAGE_HEIGHT - 82} l S`)
  }

  for (let i = 0; i < wrapped.length; i++) {
    const line = wrapped[i]
    const x = MARGIN_LEFT + indent
    addTextLine(line, x, y, block.font, block.size)
    y -= block.leading
  }

  y -= block.gapAfter
}

if (pageCommands.length) {
  pushPage()
}

for (let i = 0; i < pages.length; i++) {
  const footer = `BT /F1 9 Tf 1 0 0 1 ${PAGE_WIDTH - MARGIN_RIGHT - 65} ${MARGIN_BOTTOM - 16} Tm (${escapePdfText(`Page ${i + 1} of ${pages.length}`)}) Tj ET`
  pages[i] = `${pages[i]}\n${footer}`
}

const objects = []
objects[1] = '<< /Type /Catalog /Pages 2 0 R >>'

const pageRefs = []
let nextObject = 5
for (let i = 0; i < pages.length; i++) {
  const pageObjectNumber = nextObject++
  const contentObjectNumber = nextObject++
  pageRefs.push(`${pageObjectNumber} 0 R`)
  objects[pageObjectNumber] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjectNumber} 0 R >>`
  const stream = pages[i]
  objects[contentObjectNumber] = `<< /Length ${Buffer.byteLength(stream, 'utf8')} >>\nstream\n${stream}\nendstream`
}

objects[2] = `<< /Type /Pages /Kids [${pageRefs.join(' ')}] /Count ${pages.length} >>`
objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
objects[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'

let pdf = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'
const offsets = [0]

for (let i = 1; i < objects.length; i++) {
  if (!objects[i]) continue
  offsets[i] = Buffer.byteLength(pdf, 'utf8')
  pdf += `${i} 0 obj\n${objects[i]}\nendobj\n`
}

const xrefOffset = Buffer.byteLength(pdf, 'utf8')
pdf += `xref\n0 ${objects.length}\n`
pdf += '0000000000 65535 f \n'

for (let i = 1; i < objects.length; i++) {
  const offset = offsets[i] ?? 0
  pdf += `${String(offset).padStart(10, '0')} 00000 n \n`
}

pdf += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`

fs.writeFileSync(outputPath, pdf, 'binary')
console.log(`Created ${outputPath}`)
