# Changelog

## 1.0.0 (unreleased)

Changes since 0.9.0. See the [upgrade guide](README.md#upgrade-from-090-to-100) and [verified configurations](README.md#verified-configurations).

### Upgrading

**Check all 13 registry files after an update.** With closed stdin, shadcn CLI 4.24.1 can exit successfully with `add -y` while leaving all ten CSS files at 0.9.0, including the entry file with the old import order. Review conflicts and use the read-only `pnpm check:upgrade` command from the matching checkout. Archive users can replace the package and keep their import.

The package export `./tailwind.css`, both registry item names and targets, 467 Fluent aliases, 53 inline aliases, 32 semantic mappings, eight radius steps and seven shadow steps are unchanged. Private fallback names have changed. Use provider tokens or public `--fluent-*` aliases in custom styles.

### Added

- [17 optional typography roles](README.md#typography) through `data-typography`. Explicit Tailwind utilities can override individual text properties.
- Playground examples for typography, provider changes and interaction states.
- [Server rendering guidance](README.md#server-rendering-with-nextjs-app-router) for keeping page content and dialog triggers in the initial HTML while mounting overlays inside the provider.

### Changed

- Resizable dividers use the panel border color at rest. Toggle and Toggle Group keep label padding next to icons, including bare text in RTL layouts.

- [Table headers](README.md#table-density-and-states) now follow the same minimum heights as body cells. The previous 32 px header gives way to 44, 34 and 24 px for medium, small and extra small. Allow at least 32 px for a checkbox. Review fixed heights and sort buttons.
- [Tabs and Sidebar](README.md#selection-and-keyboard-focus) keep stable widths during selection. Tabs use medium labels in both states. Active Sidebar items keep semibold labels.
- Updated Fluent interaction styles for fields, buttons, menus, calendars and overlays. Check keyboard focus, invalid and disabled states, RTL and forced colors in your own compositions.
