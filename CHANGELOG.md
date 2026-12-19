# Changelog

## 1.0.0 (unreleased)

### Breaking changes

- [Nova Fluent](README.md#install-into-an-existing-base-nova-app) replaces `theme` and `theme-src-app` with one `registry:theme` item named `fluent`. It writes scoped CSS into the configured Tailwind 4 entry. Keep Base Nova's semantic aliases and dark variant.
- [Migrate manually](README.md#migrating-from-pre-v1). Back up local edits, recover overwritten aliases and remove only identified legacy imports and sheets. The CLI leaves obsolete files in place. [Rollback](README.md#rollback) restores the whole checkpoint.
- The item installs four TypeScript sources under the components alias and three license files at the app root under `styles/shadcn-ui-fluent/`. The provider workspace is private. Replace archive imports with the installed sources.
- A complete Microsoft Fluent UI v9 theme supplies runtime values. Remove v0.9.0's `data-skin`, `PortalBoundary` and generated `--fluent-*` aliases. Automatic directional spacing mappings are retired.

### Behavior and verification

- Actions respond to pointer and keyboard states. [Fluent classes](README.md#fluent-classes) select alert intents, card and field appearances, table density, inverted notifications and typography. Dialog, Drawer and Sheet share a backdrop.

- [Document](README.md#wrap-the-app-in-fluentprovider) owns the page and body portals. [Section](README.md#independent-sections-and-popups) mounts client-side content and a dedicated Base UI portal. Both synchronize direction, infer mode and apply shared radius overrides.
- The [Playground](playground/README.md) builds with the locally installed CSS. Its 64 stock UI files remain unchanged. The additional pages cover Form, Data Table, Date Picker and Typography.
- [Verification](CONTRIBUTING.md#before-opening-a-pull-request) covers reinstalling after formatting, both legacy migrations and rollback, provider behavior, consumer overrides and sample comparisons with v0.9.0. Review differences in the rendered examples.

### Support limits

- React 19.2.3 is the full catalog reference. [React 18.3.1](README.md#react-1831-and-refs) has client-side ref and composition limits. React 17 is unsupported.
- [Shared pages](docs/embedded.md) need coordinated CSS, keyboard tracking, unique IDs and one open modal at a time. The Chromium fixture simulates widgets. Verify SharePoint and third-party portals in the target application.
