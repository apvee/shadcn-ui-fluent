import { createRequire } from "node:module";

// CSS-only probes switch between real server-rendered theme sheets. Keep
// provider DOM and Griffel's component styles out of the Nova control group.
const require = createRequire(new URL("../playground/package.json", import.meta.url));
const { createElement } = require("react");
const { renderToString } = require("react-dom/server");
const { FluentProvider, webLightTheme, webDarkTheme } = require("@fluentui/react-components");

function sheet(theme, identifierPrefix) {
  const html = renderToString(createElement(FluentProvider, { theme }), { identifierPrefix });
  const [, name, css] = html.match(/<style id="([^"]+)"[^>]*>([^<]+)<\/style>/);
  return { name, css };
}

export const light = sheet(webLightTheme, "light-");
export const dark = sheet(webDarkTheme, "dark-");
