# Sharded Work Breakdown (Backlog)

## Definition
"Shard" = smallest independently testable, value-bearing unit.

## Lifecycle
planned → in-progress → review → done (blocked allowed).

## Sizing
XS(1), S(2–3), M(5), L(8), XL(13) points (Fibonacci).

## Dependencies
Tracked via IDs.

## Definition of Done (per shard)
code + tests merged, feature flags default state defined, docs updated, telemetry added, acceptance criteria pass.

## Shard YAML Schema

```yaml
id: SH-0001
title: "Design UI Wireframes"
type: feature
component: "Frontend"
priority: P0
size: M
points: 5
status: planned
owner: "Design Team"
dependencies: []
start_date: "2025-12-16"
target_end: "2025-12-23"
acceptance_criteria:
  - "Given the UI wireframes are designed, When reviewed by stakeholders, Then they are approved."
test_cases:
  - id: TC-0001
    type: "unit"
    description: "Verify UI wireframes meet design standards."
DoD:
  - "Code merged with reviews"
  - "Tests pass (>=95% critical paths)"
  - "Telemetry events shipped"
  - "Docs updated"
links:
  spec: ""
  prd: ""
  repo: ""
  design: ""
notes: ""

id: SH-0002
title: "Integrate edge-tts Library"
type: feature
component: "Backend"
priority: P0
size: L
points: 8
status: planned
owner: "Engineering Team"
dependencies: []
start_date: "2025-12-16"
target_end: "2025-12-30"
acceptance_criteria:
  - "Given the edge-tts library is integrated, When text is input, Then speech is generated accurately."
test_cases:
  - id: TC-0002
    type: "integration"
    description: "Verify edge-tts integration works as expected."
DoD:
  - "Code merged with reviews"
  - "Tests pass (>=95% critical paths)"
  - "Telemetry events shipped"
  - "Docs updated"
links:
  spec: ""
  prd: ""
  repo: ""
  design: ""
notes: ""

id: SH-0003
title: "Fetch Books from NovelBin"
type: feature
component: "Backend"
priority: P0
size: M
points: 5
status: planned
owner: "Engineering Team"
dependencies: []
start_date: "2025-12-16"
target_end: "2025-12-23"
acceptance_criteria:
  - "Given a book request is made, When NovelBin is queried, Then the book is fetched successfully."
test_cases:
  - id: TC-0003
    type: "integration"
    description: "Verify book fetching from NovelBin works as expected."
DoD:
  - "Code merged with reviews"
  - "Tests pass (>=95% critical paths)"
  - "Telemetry events shipped"
  - "Docs updated"
links:
  spec: ""
  prd: ""
  repo: ""
  design: ""
notes: ""

id: SH-0004
title: "Implement IPA Pronunciation Tools"
type: feature
component: "Backend"
priority: P1
size: S
points: 3
status: planned
owner: "Engineering Team"
dependencies: []
start_date: "2025-12-24"
target_end: "2025-12-31"
acceptance_criteria:
  - "Given IPA tools are implemented, When text is input, Then pronunciation is enhanced."
test_cases:
  - id: TC-0004
    type: "unit"
    description: "Verify IPA tools improve pronunciation accuracy."
DoD:
  - "Code merged with reviews"
  - "Tests pass (>=95% critical paths)"
  - "Telemetry events shipped"
  - "Docs updated"
links:
  spec: ""
  prd: ""
  repo: ""
  design: ""
notes: ""
```

## Shard CSV Columns (for Jira/Linear import)
ID,Title,Type,Epic,Component,Priority,Size,Points,Status,Owner,Dependencies,Start Date,Target End,Acceptance Criteria,Test Cases,DoD,Spec Link,PRD Link,Repo Link,Design Link,Notes