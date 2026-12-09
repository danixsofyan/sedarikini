# ADR-0006: Ground the chatbot in the catalog with tool calls

- **Status:** accepted
- **Date:** 2026-12-09

## Context

Customers ask about size, material, care, price, and stock. Wrong prices or invented promotions would cost money and trust.

## Decision

The chatbot calls Claude (`claude-opus-5-5`, overridable by `CHATBOT_MODEL`) with low effort and three tools: `search_products`, `get_product`, and `handoff_to_human`. The system prompt requires every product fact to come from a tool result in the same conversation. History is rebuilt from stored text messages on each turn (no replayed thinking), capped at 30 messages and four tool rounds. Refusals, errors, and handoffs switch the conversation to the admin (`is_bot_active = false`, status `pending`). Requests are rate limited to 20 per minute per IP.

## Consequences

- Answers stay tied to current catalog data; promotions must be written into the admin chatbot instructions to be mentioned.
- Each customer message costs one to five API calls; the system prompt is cached to reduce cost.
