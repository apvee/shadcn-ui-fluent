import assert from "node:assert/strict";
import test from "node:test";
import { createElement as element } from "react";
import { renderToString } from "react-dom/server";
import { useDirection } from "@base-ui/react/direction-provider";
import {
  FluentProvider, IdPrefixProvider, teamsDarkTheme, useFluent, useThemeClassName, webLightTheme,
} from "@fluentui/react-components";
import { FluentDocumentProvider, FluentSectionProvider, SHADCN_FLUENT_RADIUS_TOKENS } from "@apvee/shadcn-ui-fluent";

const expectedRadii = {
  borderRadiusLarge: "6px",
  borderRadiusXLarge: "8px",
  borderRadius2XLarge: "12px",
};

test("manual FluentProvider users can import just the three radius overrides", () => {
  assert.deepEqual(SHADCN_FLUENT_RADIUS_TOKENS, expectedRadii);
});

for (const Provider of [FluentDocumentProvider, FluentSectionProvider]) {
  test(`${Provider.name} overrides only the shared radii and preserves the caller's theme`, () => {
    const theme = Object.freeze({
      ...webLightTheme, borderRadiusMedium: "3px", borderRadiusLarge: "9px",
      borderRadiusXLarge: "11px", borderRadius2XLarge: "13px", colorBrandBackground: "#ab3456",
    });
    const html = renderToString(element(Provider, { theme }, "Save"));
    for (const [token, value] of Object.entries({ ...theme, ...expectedRadii })) {
      if (token.startsWith("borderRadius") || token === "colorBrandBackground") {
        assert.ok(html.includes(`--${token}: ${value};`), token);
      }
    }
  });
}

function Trigger() {
  const { dir } = useFluent();
  const baseDir = useDirection();
  return element("button", { "data-fluent": dir, "data-base": baseDir, "data-theme": useThemeClassName() }, "Save");
}

test("document SSR renders the original content with a theme class and both directions", () => {
  const theme = { ...teamsDarkTheme, colorBrandBackground: "#ab3456" };
  const page = element(FluentDocumentProvider, { theme, dir: "rtl", className: "company" },
    element("h1", null, "Orders"), element(Trigger));
  const html = renderToString(element("html", { dir: "rtl", className: "host" }, element("body", null, page)));
  assert.match(html, /^<html dir="rtl" class="host">/);
  assert.match(html, /<h1>Orders<\/h1>/);
  assert.match(html, /<button [^>]+>Save<\/button>/);
  assert.match(html, /data-fluent="rtl" data-base="rtl"/);
  const themeClass = html.match(/data-theme="([^"\s]+)"/)?.[1];
  assert.ok(themeClass);
  assert.ok(html.includes(`<style id="${themeClass}"`));
  assert.equal(html.match(/<style/g)?.length, 1);
  assert.match(html, /--colorBrandBackground:\s*#ab3456/);
  assert.match(html, /class="[^"]*\bfluent dark company\b/);
});

test("explicit mode changes the scope and preserves native tokens", () => {
  const html = renderToString(element(FluentDocumentProvider, { theme: webLightTheme, mode: "dark" }, "Save"));
  assert.match(html, /class="[^"]*\bfluent dark\b/);
  assert.ok(html.includes(`--colorNeutralBackground1: ${webLightTheme.colorNeutralBackground1}`));
});

test("a section keeps its application client-only, prefixes Fluent, and inherits direction", () => {
  const content = element(FluentSectionProvider, {
    theme: teamsDarkTheme, idPrefix: "sales-", className: "panel",
  }, element(Trigger));
  const html = renderToString(element(FluentProvider, { theme: webLightTheme, dir: "rtl" }, content));
  assert.doesNotMatch(html, /<button/);
  assert.match(html, /<style id="sales-fui-FluentProvider/);
  const section = html.match(/<div [^>]*data-apvee-section=""[^>]*>/)?.[0];
  assert.ok(section);
  assert.match(section, /dir="rtl"/);
  assert.match(section, /\bfluent dark panel\b/);
});

test("a section without idPrefix preserves the inherited Fluent prefix", () => {
  const content = element(FluentSectionProvider, { theme: webLightTheme }, "Client");
  const html = renderToString(element(IdPrefixProvider, { value: "inherited-" }, content));
  assert.match(html, /<style id="inherited-fui-FluentProvider/);
  assert.doesNotMatch(html, /Client/);
});
