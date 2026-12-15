-- Bank sessions authorised through Enable Banking.
CREATE TABLE IF NOT EXISTS connections (
    id            INTEGER PRIMARY KEY,
    session_id    TEXT NOT NULL UNIQUE,
    bank          TEXT NOT NULL,
    valid_until   TEXT NOT NULL,                 -- ISO 8601, UTC
    status        TEXT NOT NULL DEFAULT 'active'
                  CHECK (status IN ('active', 'expired', 'error')),
    created_at    TEXT NOT NULL,
    last_sync_at  TEXT,
    last_error    TEXT
) STRICT;

CREATE TABLE IF NOT EXISTS accounts (
    id             INTEGER PRIMARY KEY,
    connection_id  INTEGER NOT NULL REFERENCES connections(id) ON DELETE RESTRICT,
    external_uid   TEXT NOT NULL UNIQUE,         -- account id given by the bank API
    iban           TEXT,
    name           TEXT,
    currency       TEXT NOT NULL CHECK (length(currency) = 3)
) STRICT;
CREATE INDEX IF NOT EXISTS idx_accounts_connection ON accounts(connection_id);

CREATE TABLE IF NOT EXISTS balances (
    id            INTEGER PRIMARY KEY,
    account_id    INTEGER NOT NULL REFERENCES accounts(id) ON DELETE RESTRICT,
    kind          TEXT NOT NULL,                 -- balance type reported by the bank
    amount_cents  INTEGER NOT NULL,
    currency      TEXT NOT NULL CHECK (length(currency) = 3),
    fetched_at    TEXT NOT NULL
) STRICT;
CREATE INDEX IF NOT EXISTS idx_balances_account_time ON balances(account_id, fetched_at);

CREATE TABLE IF NOT EXISTS categories (
    id    INTEGER PRIMARY KEY,
    name  TEXT NOT NULL UNIQUE
) STRICT;
INSERT OR IGNORE INTO categories (name) VALUES ('uncategorized');

-- One row per movement. Negative amount = money out, positive = money in.
CREATE TABLE IF NOT EXISTS transactions (
    id            INTEGER PRIMARY KEY,
    source        TEXT NOT NULL CHECK (source IN ('bank', 'shortcut')),
    external_id   TEXT NOT NULL,                 -- bank id, or hash for shortcut payments
    account_id    INTEGER REFERENCES accounts(id) ON DELETE RESTRICT,  -- empty for card payments
    card          TEXT,
    occurred_at   TEXT NOT NULL,                 -- ISO 8601, UTC
    amount_cents  INTEGER,                       -- empty only if status = 'incomplete'
    currency      TEXT NOT NULL DEFAULT 'EUR' CHECK (length(currency) = 3),
    description   TEXT,
    counterparty  TEXT,
    kind          TEXT NOT NULL
                  CHECK (kind IN ('expense', 'income', 'transfer', 'card_settlement')),
    category_id   INTEGER REFERENCES categories(id) ON DELETE RESTRICT,
    status        TEXT NOT NULL DEFAULT 'complete'
                  CHECK (status IN ('complete', 'incomplete')),
    created_at    TEXT NOT NULL,
    UNIQUE (source, external_id),
    CHECK (status = 'incomplete' OR amount_cents IS NOT NULL)
) STRICT;
CREATE INDEX IF NOT EXISTS idx_tx_account_time ON transactions(account_id, occurred_at);
CREATE INDEX IF NOT EXISTS idx_tx_time ON transactions(occurred_at);
CREATE INDEX IF NOT EXISTS idx_tx_category ON transactions(category_id);

-- Closed months: frozen totals per category.
CREATE TABLE IF NOT EXISTS monthly_summaries (
    id                 INTEGER PRIMARY KEY,
    month              TEXT NOT NULL CHECK (length(month) = 7),     -- e.g. 2026-11
    category_id        INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    total_cents        INTEGER NOT NULL,
    transaction_count  INTEGER NOT NULL,
    closed_at          TEXT NOT NULL,
    UNIQUE (month, category_id)
) STRICT;

CREATE TABLE IF NOT EXISTS loans (
    id                     INTEGER PRIMARY KEY,
    name                   TEXT NOT NULL,
    lender                 TEXT,
    principal_cents        INTEGER NOT NULL CHECK (principal_cents > 0),
    interest_rate_bp       INTEGER NOT NULL,     -- basis points: 350 = 3.50 %
    monthly_payment_cents  INTEGER NOT NULL,
    start_date             TEXT NOT NULL,
    end_date               TEXT,
    status                 TEXT NOT NULL DEFAULT 'active'
                           CHECK (status IN ('active', 'closed'))
) STRICT;

CREATE TABLE IF NOT EXISTS subscriptions (
    id                INTEGER PRIMARY KEY,
    name              TEXT NOT NULL,
    merchant_match    TEXT,                      -- text to recognise it in counterparty
    amount_cents      INTEGER NOT NULL,
    currency          TEXT NOT NULL DEFAULT 'EUR' CHECK (length(currency) = 3),
    period            TEXT NOT NULL
                      CHECK (period IN ('weekly', 'monthly', 'quarterly', 'yearly')),
    next_charge_date  TEXT,
    category_id       INTEGER REFERENCES categories(id) ON DELETE RESTRICT,
    status            TEXT NOT NULL DEFAULT 'active'
                      CHECK (status IN ('active', 'paused', 'cancelled'))
) STRICT;