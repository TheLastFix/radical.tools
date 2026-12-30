---
id: "cb6a98d3-c5bf-4dab-a8c3-ef9072d77086"
type: "component"
label: "Wiki and table views"
technology: "React (@radical/ui)"
---

packages/ui/src/components/WikiView.tsx, TableView.tsx and BranchDiffBadge.tsx. The wiki renders the shared @radical/common/wikiDocument projection: view scope and hierarchy, one page per element, lead/facts/sections, requirement sentences and relationship groups. React supplies editing, navigation and rendering; the CLI export uses the same pure content builder. The table shows the view's chain or containment as a tree of names, whose rows open properties or a wizard and add elements along the chain (packages/common/src/viewPipeline.ts). While find in the view is open, the table marks the rows found and dims the others, or shows only those and the rows they are under. When the branch's diff is shown, both views mark what changed since the base the way the canvas colours it (BranchDiffBadge.tsx): NEW, CHANGED or REMOVED beside the element's name, a changed element's mark titling its fields before → after as the base has them, and the table ending with a Removed on this branch section that names the removed elements as the base has them; an element that did not change gets no mark.
