# Project 01.01 — RESP (REdis Serialization Protocol)

A Redis-compatible TCP server and incremental RESP2 protocol parser/serializer implemented from scratch in TypeScript and Node.js (`node:net`, `Buffer`, `node:test`, `node:assert`).

## Specification & References

- [Redis Serialization Protocol (RESP) Specification](https://redis.io/docs/latest/develop/reference/protocol-spec/)
- Primary target: **RESP2**

## MVP Scope

### Mandatory (MVP)
- **RESP2 Data Types (Codec)**:
  - Simple Strings (`+OK\r\n`)
  - Errors (`-ERR message\r\n`)
  - Integers (`:1000\r\n`)
  - Bulk Strings (`$5\r\nhello\r\n`, empty `$0\r\n\r\n`, null `$-1\r\n`)
  - Arrays (`*2\r\n$3\r\nGET\r\n$3\r\nkey\r\n`, empty `*0\r\n`, null `*-1\r\n`, nested arrays)
- **Incremental Stream Parser**:
  - Handles partial TCP reads (frame split across chunks, including split `\r\n`)
  - Handles coalesced frames (multiple commands in a single TCP chunk / pipelining)
  - Enforces resource bounds (max buffer size, max bulk string length, max array length/nesting depth)
  - Rejects malformed frames with clear protocol errors
- **TCP Server & Command Engine (`node:net`)**:
  - Loopback-bound by default (`127.0.0.1`)
  - Commands: `PING` (with optional message), `GET`, `SET`, `DEL`, `INCR`
  - Handles client disconnects, timeouts/limits, and write backpressure
- **Verification**:
  - Unit tests for valid, boundary, and malformed RESP2 frames
  - Integration tests over `node:net` (fragmented writes, pipelining, concurrent clients)
  - Independent byte fixtures (and `redis-cli` if available)

### Optional Follow-ups (Post-MVP)
- Key expiry (`EX` / `PX` on `SET`, `TTL`, `PTTL`, lazy + active expiration)
- Inline commands (e.g. `PING\r\n` without array framing)
- Additional commands (`ECHO`, `EXISTS`, `DECR`, `MGET`, `MSET`, `QUIT`)
-RESP3 types

## Architecture

```text
01-networking/01.01-resp/
├── src/
│   ├── types.ts        # RESP2 AST types & protocol error types
│   ├── parser.ts       # Incremental/streaming RESP2 parser (Buffer-based)
│   ├── serializer.ts   # RESP2 encoder (values -> Buffer)
│   ├── store.ts        # In-memory key-value store & command handlers
│   └── server.ts       # node:net TCP server, framing loop, limits & backpressure
├── tests/
│   ├── parser.test.ts
│   ├── serializer.test.ts
│   ├── store.test.ts
│   └── server.test.ts
└── examples/
```

## Milestones

1. **Milestone 1 — RESP2 Types & Serializer**: Define the TypeScript types for RESP2 values and implement encoding to `Buffer`.
2. **Milestone 2 — Incremental Parser**: Build a `Buffer`-backed streaming parser that handles partial reads, coalesced frames, nested arrays, and resource limits.
3. **Milestone 3 — Store & Command Dispatcher**: Implement `PING`, `GET`, `SET`, `DEL`, `INCR` with Redis-compatible arity and type errors.
4. **Milestone 4 — TCP Server & Integration**: Wire the parser and command dispatcher to `node:net`, test pipelining, fragmented writes, disconnects, and byte fixtures.

## Definition of Done

- [ ] MVP scope, assumptions and specification documented.
- [ ] Target mechanism implemented without a library implementing it on our behalf.
- [ ] Unit tests for valid, boundary and malformed inputs (where applicable).
- [ ] Integration tests and independent interoperability checks, or simulation invariants when interoperability is not meaningful.
- [ ] Failure handling, resource bounds and known limitations documented.
- [ ] Reproducible run/test commands and a working example provided.
- [ ] Actual test results recorded; benchmark or packet trace included where meaningful.
- [ ] Master progress tracker updated after verification.
