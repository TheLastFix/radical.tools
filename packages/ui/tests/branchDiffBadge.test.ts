// The branch's diff marked on the table and wiki views: the badge shows the
// mark the canvas colours the element with, and a changed element's title
// lists its fields before → after, as the base has them. The tests render
// the badge and the table itself (store mocked, as the Elements palette
// tests do), so the marks, the removed section, the colours and the
// no-mark case are what is checked, not just the field helper.
import { describe, expect, it, vi } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { builtInC4Metamodel } from '@radical/common/metamodel'
import type { C4Node } from '@radical/common/c4'

// The store as a plain holder: the components read it through selectors, so
// each test sets the state and renders against it.
const store = vi.hoisted(() => ({ state: {} as Record<string, unknown> }))
vi.mock('../src/store/diagramStore', () => ({
  useDiagramStore: (select: (s: Record<string, unknown>) => unknown) => select(store.state),
  otherModelViewShown: () => undefined,
}))

import { BranchDiffBadge, RemovedHead, branchDiffFields } from '../src/components/BranchDiffBadge'
import { LineChanges, WordChanges } from '../src/components/DiffText'
import { TableView } from '../src/components/TableView'

const node = (props: Partial<C4Node>): C4Node => ({ id: 'x', type: 'requirement', label: 'L', x: 0, y: 0, width: 100, height: 50, collapsed: false, ...props }) as C4Node

describe('the diff badge of the table and wiki views', () => {
  it('a changed element lists its fields before → after, whole text apart', () => {
    const fields = branchDiffFields(
      node({ label: 'New name', description: 'Two words now', technology: '' }),
      node({ label: 'Old name', description: 'One word', technology: '' }),
    )
    expect(fields).toEqual(['label: Old name → New name', 'description: One word → Two words now'])
  })

  it('the fields that did not change are not listed; empty turns to a word', () => {
    const fields = branchDiffFields(
      node({ label: 'Same', description: '' }),
      node({ label: 'Same', description: 'Was there' }),
    )
    expect(fields).toEqual(['description: Was there → empty'])
  })

  it('the base missing (the element was not there), the list is empty', () => {
    expect(branchDiffFields(node({}), undefined)).toEqual([])
  })

  // ── The badge itself, rendered ──────────────────────────────────────────

  /** The badge as drawn for `mark`, with the node and base copy it shows.
   *  The base is the branch overlay's unless `milestoneBase` is given: then
   *  a milestone's diff reads it from the snapshot it is diffed against. */
  function badge(mark: 'new' | 'changed' | 'removed', nodeNow?: C4Node, base?: C4Node, milestoneBase?: boolean): string {
    store.state = milestoneBase
      ? {
          showDiff: true,
          diffHighlight: { x: mark },
          branch: null,
          diffBaseSnapshotId: 'm1',
          snapshots: [{ id: 'm1', nodes: base ? { x: base } : {} }],
          diffGhostNodes: {},
        }
      : {
          showDiff: true,
          diffHighlight: { x: mark },
          branch: { baseNodes: base ? { x: base } : {}, ghostNodes: {} },
          diffBaseSnapshotId: null,
          snapshots: [],
          diffGhostNodes: {},
        }
    return renderToStaticMarkup(createElement(BranchDiffBadge, { id: 'x', node: nodeNow }))
  }

  it('the changed element renders CHANGED, its fields before → after in the title, in the canvas warning colour', () => {
    const html = badge('changed',
      node({ id: 'x', label: 'Same', description: 'Two words now' }),
      node({ id: 'x', label: 'Same', description: 'One word' }))
    expect(html).toContain('data-mark="changed"')
    expect(html).toContain('>CHANGED<')
    expect(html).toContain('title="Changed on this branch · description: One word → Two words now"')
    expect(html).toContain('var(--warning')
  })

  it('the added element renders NEW, the removed one REMOVED dashed, each in the canvas colour', () => {
    const added = badge('new')
    expect(added).toContain('data-mark="new"')
    expect(added).toContain('>NEW<')
    expect(added).toContain('title="New on this branch"')
    expect(added).toContain('var(--success)')
    const removed = badge('removed')
    expect(removed).toContain('data-mark="removed"')
    expect(removed).toContain('>REMOVED<')
    expect(removed).toContain('title="Removed on this branch"')
    expect(removed).toContain('var(--danger)')
  })

  it('a field the diff marks changed renders its lines in place, git-diff style, folded', () => {
    store.state = {
      showDiff: true,
      diffHighlight: { x: 'changed' },
      branch: {
        baseNodes: { x: node({ id: 'x', label: 'Same', description: 'one\ntwo\nthree' }) },
        ghostNodes: {},
      },
    }
    // The lines render as the page renders markdown — a block a run — the
    // highlight the only difference: what left struck out on red, what
    // came on green.
    const html = renderToStaticMarkup(createElement(LineChanges, { before: 'one\ntwo\nthree', after: 'one\nTwo\nthree' }))
    expect(html).toContain('diff-md same"')
    expect(html).toContain('diff-md removed"')
    expect(html).toContain('two')
    expect(html).toContain('diff-md added"')
    expect(html).toContain('Two')
    // A short field diffed word by word: what came on green.
    const words = renderToStaticMarkup(createElement(WordChanges, { before: 'take the payment', after: 'take the card payment' }))
    expect(words).toContain('diff-word added')
    expect(words).not.toContain('diff-word removed')
  })

  it('a long unchanged run folds into one ellipsis line, a few lines kept round each change', () => {
    // One line of nine unchanged between them: context 3 either side, the
    // 3 lines in between folded.
    const before = 'start\na\nb\nc\nd\ne\nf\ng\nh\nend'
    const after = 'start\na\nb\nc\nd\ne\nf\ng\nh\nEND'
    const html = renderToStaticMarkup(createElement(LineChanges, { before, after }))
    expect(html).toContain('diff-line-fold')
    expect(html).toContain('… 3 unchanged lines')
    // The context the fold kept: the 3 lines before the change and the 3 after it.
    expect(html).toContain('start<br/>a<br/>b')
    expect(html).toContain('f<br/>g<br/>h')
    // What sat in the folded middle renders nowhere.
    expect(html).not.toContain('c<br/>d')
    expect(html).not.toContain('e<br/>f')
  })

  it('a run of lines at the end of a text folds the same way', () => {
    const before = 'one\ntwo\nthree\na\nb\nc\nd\ne\nf\ng\nh\nlast'
    const after = 'ONE\ntwo\nthree\na\nb\nc\nd\ne\nf\ng\nh\nlast'
    const html = renderToStaticMarkup(createElement(LineChanges, { before, after }))
    expect(html).toContain('… 5 unchanged lines')
    expect(html).toContain('two<br/>three<br/>a')
    expect(html).toContain('g<br/>h<br/>last')
    expect(html).not.toContain('d<br/>e')
  })

  it('an element that did not change renders no badge at all', () => {
    store.state = { showDiff: true, diffHighlight: {}, branch: { baseNodes: {}, ghostNodes: {} }, diffBaseSnapshotId: null, snapshots: [], diffGhostNodes: {} }
    expect(renderToStaticMarkup(createElement(BranchDiffBadge, { id: 'x', node: node({}) }))).toBe('')
  })

  it("a milestone's diff reads the changed element as its base snapshot has it", () => {
    const html = badge('changed',
      node({ id: 'x', label: 'Same', description: 'Two words now' }),
      node({ id: 'x', label: 'Same', description: 'One word' }),
      true)
    expect(html).toContain('data-mark="changed"')
    expect(html).toContain('title="Changed on this branch · description: One word → Two words now"')
  })

  it('a changed element the base snapshot has no fields compared for still says Changed', () => {
    const html = badge('changed', node({ id: 'x', label: 'Same', description: 'New words' }))
    expect(html).toContain('title="Changed on this branch"')
  })

  // ── The table view, rendered ───────────────────────────────────────────

  /** The live model under test: a changed requirement, the scenario added
   *  under it, and one requirement that stayed as it was. */
  const LIVE = {
    req: node({ id: 'req', label: 'Changed req', description: 'Two words now' }),
    scen: node({ id: 'scen', type: 'scenario', label: 'Added scenario', parentId: 'req' }),
    stay: node({ id: 'stay', label: 'Untouched req' }),
  }
  const BASE = {
    req: node({ id: 'req', label: 'Changed req', description: 'One word' }),
    gone: node({ id: 'gone', label: 'Removed req' }),
    stay: node({ id: 'stay', label: 'Untouched req' }),
  }

  /** The table as drawn with the diff `diff` and ghosts `gone`: the base is
   *  a milestone's diff base (the snapshot the badge reads fields from). */
  function table(diff: Record<string, 'new' | 'changed' | 'removed'>, gone: Record<string, C4Node>, over?: Record<string, unknown>): string {
    store.state = {
      showDiff: true,
      diffHighlight: diff,
      branch: null,
      diffBaseSnapshotId: 'm1',
      snapshots: [{ id: 'm1', nodes: BASE }],
      diffGhostNodes: gone,
      c4Nodes: LIVE,
      c4Relations: {},
      updateNode: () => true,
      selectNode: () => {},
      selectedNodeId: null,
      activeViewId: null,
      views: {},
      appMode: 'viewer',
      presentationActive: false,
      metamodel: builtInC4Metamodel(),
      requestCreateNode: () => undefined,
      pushNotification: () => {},
      addRelation: () => false,
      findInView: null,
      ...over,
    }
    return renderToStaticMarkup(createElement(TableView))
  }

  it('the table marks the changed requirement CHANGED with its before → after, the added scenario NEW, each row in place', () => {
    const html = table({ req: 'changed', scen: 'new' }, {})
    const changedRow = /<tr[^>]*data-node-id="req".*?<\/tr>/.exec(html)![0]
    expect(changedRow).toContain('data-mark="changed"')
    expect(changedRow).toContain('title="Changed on this branch · description: One word → Two words now"')
    const addedRow = /<tr[^>]*data-node-id="scen".*?<\/tr>/.exec(html)![0]
    expect(addedRow).toContain('data-mark="new"')
    expect(addedRow).toContain('>NEW<')
  })

  it('the table ends with a Removed on this branch section naming the removed elements as the base has them', () => {
    const html = table({ gone: 'removed' }, { gone: BASE.gone })
    // The section head, with the count.
    expect(html).toMatch(/diff-removed-row[^]*?Removed on this branch · 1/)
    // The ghost row: the base's name and type, read-only, with REMOVED,
    // framed removed like a ghost is drawn.
    expect(html).toContain('Removed req · as the base had it')
    expect(html).toMatch(/diff-removed-row[^]*?diff-marked-removed[^]*?data-mark="removed"[^]*?REMOVED/)
    // The live rows that remain draw no mark of their own here.
    expect(html).not.toContain('data-mark="changed"')
    expect(html).not.toContain('data-mark="new"')
  })

  it('a view whose elements all stayed as they were shows no mark anywhere in the table', () => {
    const html = table({}, {})
    expect(html).not.toContain('diff-badge')
    expect(html).not.toContain('diff-removed-row')
    expect(html).not.toContain('diff-removed-head')
    expect(html).toContain('data-node-id="stay"')
  })

  it('the removed section names only the ghosts the view shows, as the canvas draws them', () => {
    // A view that lists a requirement, an untouched one and one of the two
    // removed elements: only that one is listed as removed.
    const view = { id: 'v', name: 'V', nodeIds: ['req', 'stay', 'gone'] }
    const ghosts = { gone: BASE.gone, goneOut: node({ id: 'goneOut', type: 'scenario', label: 'Removed elsewhere' }) }
    const html = table({ gone: 'removed' }, ghosts, { activeViewId: 'v', views: { v: view } })
    expect(html).toContain('Removed req · as the base had it')
    expect(html).not.toContain('Removed elsewhere')
    expect(html).toMatch(/Removed on this branch · 1/)
  })

  it('the section head itself states the count', () => {
    expect(renderToStaticMarkup(createElement(RemovedHead, { count: 3 }))).toContain('Removed on this branch · 3')
  })
})
