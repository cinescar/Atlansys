# Atlansys

Atlansys is a multi-agent RAG system with tools and skills for building specialised agents in different areas. Each agent has its own knowledge base, tools and skills, and an orchestrator routes every question to the right specialist.

It is a long-term learning project: the goal is to build, step by step and by hand, the pieces of a real AI-powered software platform (data, retrieval, agents, evaluation and deployment), not a collection of toy exercises. Every piece written along the way stays in the project.

> **Status:** early development. Currently in Phase 0 (foundations), building the data layer of the first module.

## Vision

Atlansys is a **platform of modules**. Each module is normal software (screens, database, business rules) plus a specialist agent that helps inside it.

```
User (CLI, API, web)
        |
   Core: users, history, keys, costs, audit log
        |
   Agent selector / orchestrator
        |
   +---------+-----------+---------------+-----------+
   | Banking | Accounting| Social media  | Economy   | ...
   | module  | module    | module        | module    |
   +---------+-----------+---------------+-----------+
        |
   Model layer (llm.py): one client, several providers, models chosen by alias
```

Planned modules, one at a time:

| Module | What it covers |
|---|---|
| Banking | Accounts, balances, transactions, loans, subscriptions, monthly closings |
| Accounting | Bookkeeping and tax concepts |
| Payments | Payment tracking |
| Social media | Accounts and publishing |
| Economy | General knowledge on accounting, expense management and investing |

## How an agent works

Every agent combines three mechanisms. The agent loop decides which one to use from the descriptions of its tools and its system prompt.

| Need | Mechanism | Example |
|---|---|---|
| Knowledge that rarely changes | RAG, citing the source | How quarterly VAT is filed |
| Own or live data | Tools that call project code | Spending on food this month |
| Multi-step procedure | Skills | Monthly closing |

## Design rules

1. **Numbers are computed by code, never by the model.** The model explains results; functions do the arithmetic.
2. **Money is stored as integer cents**, negative when money goes out. Never as floating point.
3. **An agent never moves money on its own.** It proposes; a person confirms.
4. **Each module is isolated:** its own database, permissions and credentials.
5. **Secrets never go in git.** Keys live in a local `.env` file that is ignored. Real financial data is never committed or used in tests; test data is always invented.
6. **Agents ask for a model alias, never a model name.** Swapping a model means changing one configuration entry.
7. **Everything is measured.** Choices between models and retrieval strategies are made with an evaluation dataset, not by intuition.
8. **One module at a time.** A phase is finished before the next one starts.

## Stack

Planned choices. Exact versions are checked against official documentation at the start of each phase.

| Layer | Choice |
|---|---|
| Language | Python 3.12, managed with `uv` |
| Data | SQLite, one database file per module (STRICT tables, foreign keys on) |
| Vector store | Chroma, one collection per agent |
| Embeddings | BGE-M3 (multilingual, open weights) |
| Reranking | BGE reranker |
| API | FastAPI and Pydantic |
| Models | Provider APIs, starting with Claude and comparing OpenAI, Google, DeepSeek and Mistral on our own evaluation set |
| Observability | Langfuse |
| Orchestration | Own agent loop first; LangGraph later |
| Packaging | Docker Compose |
| Tests | pytest |

### Model aliases

| Alias | Used for | Starting model | Candidates to compare |
|---|---|---|---|
| `rapido` | Routing, classification, extraction | Claude Haiku 5.5 | GPT-6 Luna, GPT-6.1 Terra, DeepSeek V4.1 Flash |
| `capaz` | Tool-using agents, final answers | Claude Sonnet 5.5 | GPT-6.2 Sol, Gemini 4 Hydrogen |

Claude is the starting point for simplicity (one API and one SDK), not because a ranking says so. The choice is revisited with the evaluation dataset.

## Roadmap

Each phase ends with something that works and can be shown. A phase is not closed until its pass criterion is met.

### Phase 0: foundations
Python basics, virtual environments with `uv`, git, files, JSON and HTTP, SQL. First real piece: the data layer of the banking module.
- Banking database: `connections`, `accounts`, `balances`, `categories`, `transactions`, `monthly_summaries`, `loans`, `subscriptions`
- `db.py`: creates the database from the schema, idempotently, with foreign keys on
- Functions to insert and read transactions, with deduplication

### Phase 1: talking to an LLM
- API key kept in a local `.env`, with a monthly spend limit set at the provider
- `llm.py`: a single client with a model alias, error handling and token and cost accounting
- First calls, system prompts, structured output

### Phase 2: basic RAG
- Loading, chunking and embedding documents
- Vector search and answers that cite sources
- A CLI to ask questions over a knowledge base

### Phase 3: advanced RAG and evaluation
- Hybrid search and reranking
- Evaluation dataset and LLM-as-judge
- Comparing models and retrieval strategies with real numbers

### Phase 4: an agent with tools
- The agent loop written by hand
- Banking tools: query transactions, totals by category, balances
- Tool descriptions that make the agent choose correctly; evaluation of tool choice

### Phase 5: multi-agent
- Second and third specialists
- Manual agent selection first, then an LLM orchestrator on the `rapido` alias that returns the specialist and a confidence level, escalating to `capaz` when confidence is low
- The orchestrator stays only if it beats manual selection in the evaluation

### Phase 6: production
- FastAPI service, simple web interface, Docker Compose on the home server
- Users, history, cost limits, observability with Langfuse
- Monthly closing as a scheduled job

### Phase 7: living knowledge
- A scheduled process that looks for new information per topic
- Allow-listed sources, provenance and date on every item, duplicate and contradiction checks
- A review queue with human approval; versioning and rollback
- Expiry dates for fast-changing topics

## Repository layout

```
Atlansys/
  README.md
  pyproject.toml
  src/atlansys/
    llm.py            # model client with aliases (phase 1)
    banking/          # first module: database, ingestion, tools
      bankdb.sql      # database schema
      db.py           # database creation and access
    ingest/           # loading, chunking, embeddings (phase 2)
    retrieval/        # search and reranking (phases 2-3)
    tools/            # agent tools (phase 4)
    agents/           # specialists and orchestrator (phase 5)
    api/              # FastAPI (phase 6)
  evals/              # evaluation datasets and scripts (phase 3)
  tests/
  data/               # local databases and files (ignored by git)
```

## Getting started

Requires Python 3.12 and [uv](https://docs.astral.sh/uv/).

```bash
uv sync
uv run python -c "from atlansys.banking.db import init_db; init_db()"
```

The database is created at `data/banking.db`, which is ignored by git.

## Security notes

- `.env`, `*.db`, key files and the `data/` folder are in `.gitignore`.
- Never open a SQLite database over a network share; use it from the machine where the file is local.
- If a secret is ever committed, revoke it and create a new one. Deleting it in a later commit is not enough, because git keeps history.
