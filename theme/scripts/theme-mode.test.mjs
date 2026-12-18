import assert from "node:assert/strict";
import test from "node:test";
import {
  teamsDarkTheme, teamsDarkV21Theme, teamsHighContrastTheme, teamsLightTheme, webDarkTheme, webLightTheme,
} from "@fluentui/react-theme";
import { inferThemeMode, resolveThemeMode } from "../src/theme-mode.ts";

test("the Microsoft background determines the native mode across theme families", () => {
  for (const theme of [webLightTheme, teamsLightTheme]) {
    assert.equal(inferThemeMode(theme), "light");
  }
  for (const theme of [webDarkTheme, teamsDarkTheme, teamsDarkV21Theme, teamsHighContrastTheme]) {
    assert.equal(inferThemeMode(theme), "dark");
  }
});

test("corporate brands and foreground overrides leave the background signal intact", () => {
  const corporate = { ...webDarkTheme, colorBrandBackground: "#fff", colorNeutralForeground1: "#111" };
  assert.equal(resolveThemeMode(corporate), "dark");
  assert.equal(resolveThemeMode({ ...corporate, colorNeutralBackground1: "#FFF" }), "light");
});

test("linear sRGB luminance distinguishes saturated colors and grays near 0.18", () => {
  for (const [color, expected] of [
    ["#757575", "dark"], ["#767676", "light"], ["#F00", "light"], ["#00f", "dark"],
    [" #000F ", "dark"], ["#000000ff", "dark"], ["#FFFf", "light"], ["#ffffffFF", "light"],
  ]) {
    assert.equal(inferThemeMode({ ...webLightTheme, colorNeutralBackground1: color }), expected, color);
  }
});

test("indirect, unsupported, translucent and malformed colors fall back to light without a DOM", () => {
  for (const color of [
    "transparent", "var(--host)", "rgb(0,0,0)", "#0000", "#111e", "#000000fe",
    "black", "000", "#00000", "#0000000", "#zzz", "", undefined, null, 0,
  ]) {
    const theme = { ...webDarkTheme, colorNeutralBackground1: color };
    assert.equal(resolveThemeMode(theme), "light", String(color));
    assert.equal(resolveThemeMode(theme, "dark"), "dark", String(color));
  }
});

test("explicit mode takes precedence without replacing the supplied values", () => {
  const theme = Object.freeze({ ...webDarkTheme });
  assert.equal(resolveThemeMode(theme, "light"), "light");
  assert.equal(resolveThemeMode(webLightTheme, "dark"), "dark");
  assert.equal(theme.colorNeutralBackground1, webDarkTheme.colorNeutralBackground1);
});

test("JavaScript callers must supply a theme even with an explicit mode", () => {
  for (const invalid of [undefined, null, false, "dark", [], {}, { colorBrandBackground: "#000" }]) {
    assert.throws(() => resolveThemeMode(invalid, "light"), /theme/i);
  }
});
