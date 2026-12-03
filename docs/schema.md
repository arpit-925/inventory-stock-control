# Schema

All data lives in MongoDB through Mongoose models (`backend/src/models/`). Unless noted as append-only, each collection includes `createdAt` and `updatedAt` timestamps.

## Table by table: columns and types

### 1. `users` (`User.js`)
- `_id`: `ObjectId`
- `name`: `String` (required, trimmed, max 100)
- `email`: `String` (required, unique, lowercased, trimmed)
- `passwordHash`: `String` (required, `select: false`)
- `role`: `String` (`'manager' | 'staff'`, required)
- `isInitialManager`: `Boolean` (default `false`, hidden from reads, immutable; true only on a public first-manager registration)
- `isActive`: `Boolean` (default `true`)
- `createdAt`, `updatedAt`: `Date`
- Index: unique partial `{ isInitialManager: true }`, allowing only one initial-manager marker without restricting other manager accounts. This database index serializes concurrent initial public registrations.

### 2. `categories` (`Category.js`)
- `_id`: `ObjectId`
- `name`: `String` (required, unique, trimmed, max 80)
- `description`: `String` (trimmed, max 500, default `''`)
- `createdBy`: `ObjectId` -> `User` (required)
- `createdAt`, `updatedAt`: `Date`

### 3. `locations` (`Location.js`)
- `_id`: `ObjectId`
- `name`: `String` (required, trimmed, max 120)
- `code`: `String` (required, unique, uppercased, trimmed, max 24)
- `address`: `String` (trimmed, max 300, default `''`)
- `description`: `String` (trimmed, max 500, default `''`)
- `isActive`: `Boolean` (default `true`)
- `createdBy`: `ObjectId` -> `User` (required)
- `createdAt`, `updatedAt`: `Date`

### 4. `stafflocationassignments` (`StaffLocationAssignment.js`)
- `_id`: `ObjectId`
- `staff`: `ObjectId` -> `User` (required)
- `location`: `ObjectId` -> `Location` (required)
- `assignedBy`: `ObjectId` -> `User` (required)
- `assignedAt`: `Date` (default `Date.now`)
- Indexes: unique `(staff, location)` and `(location, staff)`

### 5. `items` (`Item.js`)
- `_id`: `ObjectId`
- `sku`: `String` (required, unique, uppercased, trimmed, max 64)
- `name`: `String` (required, trimmed, max 160)
- `description`: `String` (trimmed, max 2000, default `''`)
- `unit`: `String` (required, trimmed, max 32)
- `category`: `ObjectId` -> `Category` (required)
- `reorderLevel`: `Number` (required, min `0`, default `0`)
- `isArchived`: `Boolean` (default `false`)
- `createdBy`: `ObjectId` -> `User` (required)
- `createdAt`, `updatedAt`: `Date`
- Indexes: `(name)`, `(category, isArchived)`

### 6. `movements` (`Movement.js`) — append-only
- `_id`: `ObjectId`
- `item`: `ObjectId` -> `Item` (required, immutable)
- `type`: `String` (`'receipt' | 'issue' | 'transfer' | 'adjustment'`, required, immutable)
- `quantity`: `Number` (required, `> 0`, immutable)
- `location`: `ObjectId` -> `Location` (immutable; used for receipt/issue/adjustment)
- `sourceLocation`: `ObjectId` -> `Location` (immutable; used for transfer)
- `destinationLocation`: `ObjectId` -> `Location` (immutable; used for transfer)
- `adjustmentDirection`: `String` (`'increase' | 'decrease'`, immutable; used for adjustment)
- `reason`: `String` (trimmed, max 500, immutable; required for adjustment)
- `note`: `String` (trimmed, max 1000, immutable)
- `reference`: `String` (trimmed, max 100, immutable)
- `recordedBy`: `ObjectId` -> `User` (required, immutable)
- `createdAt`: `Date` (no `updatedAt`)
- Indexes: `(item, createdAt desc)`, `(location, createdAt desc)`, `(sourceLocation, createdAt desc)`, `(destinationLocation, createdAt desc)`, `(createdAt desc, type)`

### 7. `itemtimelines` (`ItemTimeline.js`) — append-only
- `_id`: `ObjectId`
- `item`: `ObjectId` -> `Item` (required, immutable)
- `eventType`: `String` (`'item_created' | 'field_changed' | 'note'`, required, immutable)
- `field`: `String` (`'sku' | 'name' | 'description' | 'unit' | 'category' | 'reorderLevel' | null`, default `null`, immutable)
- `oldValue`: `Mixed` (immutable)
- `newValue`: `Mixed` (immutable)
- `note`: `String` (trimmed, max 2000, immutable)
- `performedBy`: `ObjectId` -> `User` (required, immutable)
- `createdAt`: `Date` (no `updatedAt`)
- Index: `(item, createdAt asc)`

### 8. `alertstates` (`AlertState.js`)
- `_id`: `ObjectId`
- `item`: `ObjectId` -> `Item` (required, unique)
- `isDismissed`: `Boolean` (default `false`)
- `dismissedBy`: `ObjectId` -> `User` (default `null`)
- `dismissedAt`: `Date` (default `null`)
- `lastAboveReorderAt`: `Date` (default `null`)
- `createdAt`, `updatedAt`: `Date`

### 9. `inventoryguards` (`InventoryGuard.js`)
- `_id`: `ObjectId`
- `item`: `ObjectId` -> `Item` (required, unique)
- `version`: `Number` (default `0`)
- `createdAt`, `updatedAt`: `Date`

## Relationships: one-to-many vs. many-to-many

- **One-to-many:**
  - `User` -> `Category`, `Location`, `Item`, `Movement`, `ItemTimeline` (one user creates or records many records).
  - `Category` -> `Item` (one category groups many items).
  - `Item` -> `Movement`, `ItemTimeline` (one item has many ledger movements and timeline events).
  - `Location` -> `Movement` (one location appears on many receipts, issues, adjustments, and transfers).
- **One-to-one:**
  - `Item` <-> `AlertState` and `Item` <-> `InventoryGuard` (at most one alert state and one concurrency guard per item).
- **Many-to-many:**
  - `User` (staff) <-> `Location` via `StaffLocationAssignment`. Any staff member can be assigned to any number of locations, and any location can have any number of staff assigned to it.

## Database constraints vs. application code

- **Enforced by MongoDB indexes:**
  - Uniqueness for `users.email`, `users.isInitialManager: true` (partial index), `categories.name`, `locations.code`, `items.sku`, `alertstates.item`, `inventoryguards.item`, and the `(staff, location)` pair on `stafflocationassignments`. Database indexes are the only safe way to prevent duplicates under concurrent requests.
- **Enforced by Mongoose/application code, not database constraints:**
  - Field types, enums, string lengths, positive quantities, and immutable fields on `Movement` and `ItemTimeline`.
  - Mongoose middleware rejects update, replacement, bulk-write, and delete operations for movements and timeline events; document `save()` cannot rewrite an existing event.
  - The API exposes create/read paths but no movement or timeline update/delete endpoints. Direct MongoDB collection writes can bypass these protections.
- **Enforced by application code (Zod, middleware, and `services/inventory.js`):**
  - Role and location-assignment authorization (`requireRole`, `requireLocationAccess`), because permissions depend on the authenticated `req.user`.
  - Referential and active-state checks (e.g., blocking movements on archived items or inactive locations, blocking deletion of categories still referenced by items).
  - Sufficient-stock checks before issues and transfers: MongoDB cannot enforce a cross-document sum constraint natively, so the service layer aggregates the item's ledger inside a transaction protected by `InventoryGuard`.

## What did we deliberately denormalise?

Very little—master data stays normalized via `ObjectId` references and is populated at read time so renaming a user, category, or location never leaves stale names on old records. The two intentional exceptions are:

- **`ItemTimeline.oldValue` and `newValue` (`Mixed`):** Field-change events store the actual previous and new values at the time of the edit so the audit trail stays self-contained even if the item is modified again later.
- **`AlertState` and `InventoryGuard`:** Both are small per-item operational state documents (`isDismissed`/`lastAboveReorderAt` and `version`) separated from `Item` so alert dismissals and transaction locking don't contend on or clutter the main catalog collection.

## What would break first at 100x the data?

1. **Repeated ledger aggregation on reads:** Every inventory list query, dashboard chart, and low-stock alert check aggregates the `movements` collection on the fly. At 100x volume, summing hundreds of thousands of movement rows on every page load would slow down reads and spike MongoDB CPU.
   - *Fix:* Maintain a transactional per-item/per-location balance projection (or periodic snapshot + delta) verified against the immutable ledger, plus pre-aggregated daily/weekly dashboard rollups.
2. **Single-item write contention on `InventoryGuard`:** Because every stock movement for an item increments that item's single `InventoryGuard` document, a high-volume SKU receiving many concurrent writes would serialize and hit transaction retry limits.
   - *Fix:* Scope the guard to `(item, location)` rather than `(item)` alone so writes at different warehouses don't contend on the same lock document.
