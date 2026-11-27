# Database schema

All collections are Mongoose models. Mongoose timestamps provide `createdAt` and `updatedAt` unless an append-only event collection intentionally omits `updatedAt`. ObjectId references are not embedded so history can be queried independently.

## Models and relationships

| Collection | Fields and constraints | Relationships / indexes |
|---|---|---|
| `users` | `name`, normalized unique `email`, hidden `passwordHash`, `role` (`manager` or `staff`), `isActive`, timestamps | One user records many movements, timeline events, and assignments. |
| `categories` | unique `name`, `description`, `createdBy`, timestamps | One category has many items. Referenced categories cannot be deleted through the API. |
| `locations` | `name`, unique normalized `code`, address, description, `isActive`, `createdBy`, timestamps | Many-to-many with staff through assignments; referenced by movement entries. |
| `stafflocationassignments` | `staff`, `location`, `assignedBy`, `assignedAt` | Unique compound `(staff, location)` index; reverse `(location, staff)` index. |
| `items` | unique normalized `sku`, name, description, unit, category, non-negative `reorderLevel`, `isArchived`, `createdBy`, timestamps | One item has many movements and timeline events. Indexes support name and category/archive filtering. No on-hand balance is stored. |
| `movements` | item, type, positive quantity, location or source/destination locations, adjustment direction/reason, note/reference, recorder, `createdAt` | Append-only API. Indexes on item/location/date and date/type support item history and movement lists. A transfer is one event with both endpoints. |
| `itemtimelines` | item, event type, optional field/old/new values/note, performer, `createdAt` | Append-only API. Compound `(item, createdAt)` index gives ordered item history. |
| `alertstates` | unique item, dismissal actor/time, `isDismissed`, `lastAboveReorderAt`, timestamps | One state per item. The current alert list is computed from ledger quantities and joined with this state. |
| `inventoryguards` | unique item, monotonically incremented `version`, timestamps | One guard per item serializes concurrent inventory writers inside MongoDB transactions; it is not a quantity. |

### Ledger semantics

Receipt contributes `+quantity` at `location`; issue contributes `-quantity`; an adjustment contributes a signed effect from its direction at `location`. A transfer contributes `-quantity` at its source and `+quantity` at its destination. Therefore a transfer changes per-location stock but not the system-wide total. Stock queries aggregate these entries rather than reading a mutable quantity field.

Database unique indexes enforce identity and assignment uniqueness. Mongoose validates document shapes and references' presence; service code verifies that referenced records exist and are active. Authorization and sufficient-stock rules live in the server because they depend on the authenticated user and the transaction's ledger snapshot. Movement and timeline routes expose no update/delete operations, and event fields are marked immutable in Mongoose.

## Denormalization and scale

Movement and timeline rows snapshot the actor relationship but populate the current actor name for display; names are not copied into the event. Category/location names are also populated at read time. This keeps master data normalized. The `InventoryGuard` version is a small coordination record, not an inventory cache.

At 100x volume, repeated ledger aggregation and `$lookup` on item lists/dashboard will be the first bottleneck. The next step would be a materialized, transactionally maintained per-item/per-location balance projection with reconciliation against this immutable ledger, plus aggregation precomputation and archival/partitioning strategy. That projection is deliberately absent until correctness tests can prove it matches the ledger. Transaction operations require a MongoDB replica set; Atlas supplies one, while a standalone local `mongod` does not.
