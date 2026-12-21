import { Component, Suspense, type ReactNode } from "react";

// Keep the catalog usable when an independently loaded section fails.
// A rejected lazy import is cached, so recovery requires a page reload.
export class AsyncSection extends Component<{ children: ReactNode; fallback: ReactNode }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return <p role="alert" className="p-4 text-sm">Unable to load this section. Reload the page or open it in a new tab.</p>;
    }
    return <Suspense fallback={this.props.fallback}>{this.props.children}</Suspense>;
  }
}
