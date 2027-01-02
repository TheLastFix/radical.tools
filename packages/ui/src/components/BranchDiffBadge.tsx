// ─── The branch's diff, marked on the table and wiki views ───────────────────
//
// The canvas marks what changed since the base green, orange and red
// (nodes/C4Nodes' DiffOverlay). The table and wiki views had no equivalent:
// a requirement or a scenario is rendered by them, not by the canvas, so
// its change showed nowhere. This badge marks an element the same way, and
// a changed element's title lists its fields before → after, as the
// Inspector's This branch shows them. It reads what the canvas reads — the
// shared diffHighlight and diffGhostNodes, so a milestone's diff marks the
// document views too — and the diff's base, the branch overlay's or, for a
// milestone, the snapshot diffBaseSnapshotId names.

import React from 'react'
import type { C4Node } from '@radical/common/c4'
import { useDiagramStore } from '../store/diagramStore'

/** The simple fields a diff title compares, when the element has them. Each
 *  one a node carries as a string or not at all (`description`, `technology`
 *  optional), so the key stays the one the type names. */
const DIFF_FIELDS: ReadonlyArray<'label' | 'description' | 'technology'> = ['label', 'description', 'technology']

/** What `node` has against the base's copy of it, field by field:
 *  `field: before → after`, whole text apart. Empty when they are the same. */
export function branchDiffFields(node: C4Node, base: C4Node | undefined): string[] {
  if (!base) return []
  const out: string[] = []
  for (const field of DIFF_FIELDS) {
    const before = base[field]
    const after = node[field]
    if (typeof before === 'string' && typeof after === 'string' && before !== after) {
      out.push(`${field}: ${before || 'empty'} → ${after || 'empty'}`)
    }
  }
  return out
}

/** The text a node holds at `key`: its name, description and technology, or
 *  a metamodel property the node carries besides those (its own keys). One
 *  lookup, by name, since the key a wiki page asks about is a property of
 *  its type, not always one of the three above. */
function textAt(node: C4Node | undefined, key: string): string | undefined {
  if (!node) return undefined
  const value = (node as unknown as Record<string, unknown>)[key]
  return typeof value === 'string' ? value : undefined
}

/** The field of `node` the diff marks changed, as its base copy has it:
 *  before and after whole, or null when the diff does not show, the
 *  element is not marked changed, or this field did not change. What a
 *  view renders a field with instead of its value while the diff shows.
 *
 *  The store holds the two texts the comparison needs and nothing is built
 *  while reading it: a selector that made a new object on every read would
 *  re-render its field on every update of the store. */
export function useDiffField(node: C4Node, key: string): { before: string; after: string } | null {
  const marked = useDiagramStore((s) => s.showDiff && s.diffHighlight[node.id] === 'changed')
  const baseNode = useDiagramStore((s) =>
    s.branch ? s.branch.baseNodes[node.id]
    : s.diffBaseSnapshotId ? s.snapshots.find((m) => m.id === s.diffBaseSnapshotId)?.nodes[node.id]
    : undefined)
  if (!marked) return null
  const before = textAt(baseNode, key)
  const after = textAt(node, key)
  return before !== undefined && after !== undefined && before !== after ? { before, after } : null
}

/** The branch's mark of one element, or undefined when it did not change:
 *  what the table rows and the wiki headers frame themselves with. */
export function useDiffMark(id: string): 'new' | 'changed' | 'removed' | undefined {
  // Reactive, so the mark follows the branch as it moves: a base-only
  // change re-renders the frame and the badge.
  return useDiagramStore((s) => s.showDiff ? s.diffHighlight[id] : undefined)
}

/** The branch's mark of one element, as the canvas colours it: a full pill
 *  of the colour beside the element's name, nothing when it did not change. */
export function BranchDiffBadge({ id, node }: { id: string; node?: C4Node }): React.ReactElement | null {
  const mark = useDiffMark(id)
  // The element as the diff's base has it: the branch overlay's, or a
  // milestone's diff base (the snapshot diffBaseSnapshotId names).
  const baseMap = useDiagramStore((s) =>
    s.branch ? s.branch.baseNodes
    : s.diffBaseSnapshotId ? s.snapshots.find((m) => m.id === s.diffBaseSnapshotId)?.nodes
    : undefined)
  const base = baseMap?.[id]
  if (!mark) return null
  const color =
    mark === 'new' ? 'var(--success)'
    : mark === 'removed' ? 'var(--danger)'
    : 'var(--warning, #d97706)'
  const label =
    mark === 'new' ? 'NEW'
    : mark === 'removed' ? 'REMOVED'
    : 'CHANGED'
  // The canvas' pill: a fill of the colour, its text dark on the green and
  // white on the orange and the red, as C4Nodes' overlay draws it (its
  // DiffOverlay's `color: diff === 'new' ? '#000' : '#fff'`); the REMOVED
  // pill reads dashed as the canvas draws a ghost (index.css).
  const fg = mark === 'new' ? '#000' : '#fff'
  // Only a changed element compares fields, and it always comes with its
  // node (the row that shows the badge); the ghost rows of removed elements
  // render the badge without one, so `node` stays optional and the compare
  // only runs when it is there — no empty stand-in.
  const fields = mark === 'changed' && node ? branchDiffFields(node, base) : []
  // Three cases apart: a changed element whose change is outside the fields
  // compared (the requirement leaves the rest out) still says Changed.
  const title = mark === 'new'
    ? 'New on this branch'
    : mark === 'removed'
      ? 'Removed on this branch'
      : fields.length
        ? `Changed on this branch · ${fields.join(' · ')}`
        : 'Changed on this branch'
  return (
    <span className="diff-badge" data-mark={mark} title={title} style={{ background: color, color: fg }}>
      {label}
    </span>
  )
}

/** The section head of a table's removed elements: their count and where
 *  the ghosts come from. */
export function RemovedHead({ count }: { count: number }): React.ReactElement {
  return <span className="diff-removed-head">Removed on this branch · {count}</span>
}
