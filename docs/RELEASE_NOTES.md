# OTCP release notes (Should milestone)

These notes cover the **Should** feature slice on the `should-features` branch: value tracking, richer item metadata, sharing, and search presets. Apply new SQL files under `supabase/migrations/` to your Supabase project before relying on signed-in preset or collection-note persistence.

## Highlights

- **Value summaries** on Collection, Lists, and Deck show Current, Paid, profit/loss, and how many rows have a purchase price. Deck totals pull purchase price and my-value from matching collection printings.
- **Purchase price and my value** are editable in desktop tables for Collection and want Lists.
- **Condition, EU / 1st / faded flags, and notes** are available as addable table columns (Condition stays on by default for Collection).
- **Deck share** mirrors want-list sharing: create, copy, and revoke links; opens read-only on `/share/:token` with `Referrer-Policy: no-referrer`.
- **Filter presets** (signed-in) save the current Search filters and format/game context from the sidebar.
- **Search table columns** persist through the shared column config store, with profile sync like Lists and Collection.

## Verify locally

```bash
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run build
```

## Documentation

- [Changelog](../CHANGELOG.md)
- [SRS](SRS.md) sections 6.3–6.4 (tables and value)
- [UI design](UI.md) UI-D10 and UI-D11