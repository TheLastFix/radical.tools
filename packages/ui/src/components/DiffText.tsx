// ─── How a text reads against its base copy ──────────────────────────────────
//
// One rendering of the shared wordDiff and lineDiff, for every place that
// shows what a branch changed in a text: the Inspector's This branch and the
// wiki's changed fields. The words the shared diff removed and added, and
// the lines it did, git-diff style.

import React from 'react'
import { lineDiff, wordDiff } from '@radical/common/branchChanges'
import { MarkdownText } from './MarkdownText'

/** The words removed from and added to a text: one rendering of the shared
 *  wordDiff, for the short fields. `removed` and `added` are the classes
 *  each word is marked with, where the place has its own CSS. */
export function WordChanges({ before, after, className, removedClassName = 'diff-word removed', addedClassName = 'diff-word added' }: {
  before: string; after: string; className?: string; removedClassName?: string; addedClassName?: string
}): React.ReactElement {
  const parts = wordDiff(before, after).map((part, i) =>
    part.kind === 'removed' ? <del key={i} className={removedClassName}>{part.text}</del>
      : part.kind === 'added' ? <ins key={i} className={addedClassName}>{part.text}</ins>
        : <span key={i}>{part.text}</span>)
  return className ? <p className={className}>{parts}</p> : <>{parts}</>
}

/** The lines a long field gained and lost, git-diff style: rendered as the
 *  page renders markdown — the same headings, lists and code — the
 *  highlight the only difference. The long unchanged runs fold into one
 *  ellipsis line, a few lines of context round each change as git keeps
 *  them. */
const DIFF_CONTEXT = 3

export function LineChanges({ before, after }: { before: string; after: string }): React.ReactElement {
  const parts = lineDiff(before, after)
  const out: React.ReactNode[] = []
  // The unchanged lines, one line each: a run arrives as a part of many
  // lines, and it is the lines that fold, not the parts.
  let run: string[] = []
  let at = 0
  const flush = () => {
    const lines = run
    run = []
    if (!lines.length) return
    // A line break left at either end of the run is the diff's own and no
    // line of the text: the blank it would render is no line to keep.
    const all = lines.length > DIFF_CONTEXT * 2 + 1 && lines[0] === '' && lines[lines.length - 1] === ''
      ? lines.slice(1, -1) : lines
    if (all.length > DIFF_CONTEXT * 2) {
      const fold = all.length - DIFF_CONTEXT * 2
      out.push(<MarkdownChunk key={`h${at++}`} kind="same" text={all.slice(0, DIFF_CONTEXT).join('\n')} />)
      out.push(<p key={`d${at++}`} className="diff-line-fold">… {fold} unchanged line{fold === 1 ? '' : 's'}</p>)
      out.push(<MarkdownChunk key={`t${at++}`} kind="same" text={all.slice(-DIFF_CONTEXT).join('\n')} />)
    } else {
      out.push(<MarkdownChunk key={at++} kind="same" text={lines.join('\n')} />)
    }
  }
  for (const part of parts) {
    if (part.kind !== 'same') { flush(); out.push(<MarkdownChunk key={at++} kind={part.kind} text={part.text} />); continue }
    // lineDiff keeps each line's break: a trailing one ends the line, it
    // does not open a new one.
    const lines = part.text.split('\n')
    if (lines[lines.length - 1] === '') lines.pop()
    run.push(...lines)
  }
  flush()
  return <>{out}</>
}

/** A run of lines, one kind, rendered as the page renders markdown, its
 *  highlight from the kind alone. */
function MarkdownChunk({ kind, text }: { kind: 'same' | 'removed' | 'added'; text: string }): React.ReactElement {
  return <div className={`diff-md ${kind}`}><MarkdownText text={text} /></div>
}
