-- Issue #1462 — development-activity shared data store
-- (`/api/v1/management`, contract: docs/domain/management.md).
--
-- Two tables:
--
--   management_records — the six resources (projects / goals /
--     sessions / prompts / agents / runtimes). `data` holds the
--     resource-specific fields as canonical JSON; the shared
--     metadata (revision, timestamps, updated_by) lives in columns so
--     CAS guards and quota accounting stay in SQL. `size_bytes` is the
--     UTF-8 byte length of the API-facing record JSON (metadata
--     included), computed by the writer — the quota guard sums it.
--
--   management_orders — the fixed order collections. `ids` is a JSON
--     array of record ids in priority order (first = most
--     preferred). Order revision is independent of record metadata,
--     per spec §4.
--
--   management_tx_guard — never holds a row. A write batch starts
--     with `INSERT INTO management_tx_guard SELECT ... WHERE NOT
--     (<preconditions>)`; the CHECK(0) makes any attempted insert
--     abort the whole D1 batch, which is how reference / revision /
--     quota preconditions become atomic with the writes they guard
--     (spec §6: "読み→無条件書き込みは禁止").

CREATE TABLE IF NOT EXISTS management_records (
    kind TEXT NOT NULL CHECK (kind IN ('projects', 'goals', 'sessions', 'prompts', 'agents', 'runtimes')),
    id TEXT NOT NULL,
    data TEXT NOT NULL,
    revision INTEGER NOT NULL CHECK (revision >= 1),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    updated_by TEXT NOT NULL,
    size_bytes INTEGER NOT NULL CHECK (size_bytes >= 0),
    PRIMARY KEY (kind, id)
);

CREATE TABLE IF NOT EXISTS management_orders (
    collection TEXT PRIMARY KEY,
    ids TEXT NOT NULL,
    revision INTEGER NOT NULL CHECK (revision >= 1),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    updated_by TEXT NOT NULL,
    size_bytes INTEGER NOT NULL CHECK (size_bytes >= 0)
);

CREATE TABLE IF NOT EXISTS management_tx_guard (
    reason TEXT NOT NULL CHECK (0)
);

-- Spec §3: a Session with external_id set is unique on
-- (client, runtime_id-or-null, external_id). runtime_id NULL and a
-- missing runtime_id collapse to the same bucket via IFNULL, matching
-- the contract's "runtime_idまたはnull".
CREATE UNIQUE INDEX IF NOT EXISTS idx_management_sessions_external_id
    ON management_records(
        json_extract(data, '$.client'),
        IFNULL(json_extract(data, '$.runtime_id'), ''),
        json_extract(data, '$.external_id')
    )
    WHERE kind = 'sessions' AND json_extract(data, '$.external_id') IS NOT NULL;

-- The two singleton collections exist from the start (spec §4:
-- "固定collection"). Scoped collections
-- (`projects:<project_id>:goals`, `goals:<goal_id>:agents`) are created
-- eagerly by the resource-create path instead.
INSERT INTO management_orders (collection, ids, revision, created_at, updated_at, updated_by, size_bytes)
VALUES
    ('projects', '[]', 1, '1970-01-01T00:00:00.000Z', '1970-01-01T00:00:00.000Z', 'system', 149),
    ('agents', '[]', 1, '1970-01-01T00:00:00.000Z', '1970-01-01T00:00:00.000Z', 'system', 147)
ON CONFLICT (collection) DO NOTHING;
