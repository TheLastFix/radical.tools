---
id: "c730ed3b-2c8e-4ec3-b7a1-58a199f1a005"
type: "scenario"
label: "Requirement and scenario changes seen on their views"
given: "a folder model with a base where a requirement's description changed, a scenario was added and a requirement was removed, and the changes shown on the canvas"
then: "the Specification and the Traceability mark the changed requirement CHANGED and the added scenario NEW, and the table ends with a Removed on this branch section naming the removed requirement as the base has it, each in the canvas' colours; the wiki's list of pages shows the marks beside the page names without them being opened; a view whose elements all stayed as they were shows no mark"
when: "the user opens the Specification, then the Traceability, then a view of which no element changed"
---
