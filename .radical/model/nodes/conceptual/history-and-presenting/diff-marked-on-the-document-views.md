---
id: "3b474a0c-01a5-418b-8d8e-7ddbd0bb797d"
type: "requirement"
label: "Diff marked on the document views"
action: "Where the document views show an element the branch has changed since the base, the view shall mark it as the canvas marks the C4 elements: NEW, CHANGED and REMOVED, with the canvas' colours — a badge beside the table row, the wiki page title and the wiki's list of pages, so the changes are found without opening every page; a table holds a section at its end for the elements the branch removed, each as the base has it, and lists only the removed elements the view shows, as the canvas merges the ghosts and filters them by the view's node set; a view that shows no changed element shows nothing. The marks are the diff overlay's, a branch's or a milestone's: the views read the store fields the canvas reads (diffHighlight, diffGhostNodes and the diff's base, the overlay's or the snapshot diffBaseSnapshotId names), so a milestone's diff marks them too"
ears_type: "state-driven"
precondition: "a folder model with a .state/base.json and the changes shown on the canvas"
rationale: "The diff was visible only on the C4 canvas: a requirement or a scenario is rendered by the table and wiki views, which had no marks, so a review of the branch's changes missed its behaviour changes. Evidence: packages/ui/src/components/BranchDiffBadge.tsx, packages/ui/src/components/TableView.tsx, packages/ui/src/components/WikiView.tsx (the nav), packages/ui/src/index.css"
---
