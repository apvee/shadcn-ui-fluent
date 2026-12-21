import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { teamsDarkTheme, webLightTheme } from "@fluentui/react-components";
import { FluentDocumentProvider, SHADCN_FLUENT_RADIUS_TOKENS } from "@apvee/shadcn-ui-fluent";
import { browser, server, open, example, choosePalette } from "./fixtures.ts";

test("catalog preferences work without storage and support arrow keys", async t => {
  const page = await open(t, "");
  await page.addInitScript(() => Object.defineProperty(window, "localStorage", {
    get() { throw new DOMException("Blocked", "SecurityError"); },
  }));
  await page.reload();
  const header = page.locator("header.sticky");
  await header.getByRole("radio", { name: "Fluent Design" }).press("ArrowLeft");
  assert.ok(await header.getByRole("radio", { name: "Nova" }).isChecked());
  await header.getByRole("radio", { name: "Dark" }).check();
  await page.locator(".playground.dark:not(.fluent)").waitFor();
});

test("document portals inherit real theme changes while Nova keeps the catalog mounted", async t => {
  const page = await open(t, "");
  assert.deepEqual(await page.locator(".playground").evaluate(el => {
    const { fontSize, lineHeight } = getComputedStyle(el);
    return [fontSize, lineHeight];
  }), ["16px", "24px"]);
  const input = page.locator("#project-name");
  await input.fill("Keep me");
  const original = await input.elementHandle();
  const header = page.locator("header.sticky");
  const rootToken = () => page.locator("html").evaluate(el => getComputedStyle(el).getPropertyValue("--colorBrandBackground").trim());
  assert.equal(await rootToken(), "#0f6cbd");
  await header.getByLabel("Fluent accent").click();
  const option = page.getByRole("option", { name: "Teams purple" });
  assert.equal(await option.evaluate(el => getComputedStyle(el).getPropertyValue("--colorBrandBackground").trim()), "#0f6cbd");
  await option.click();
  assert.equal(await rootToken(), "#5b5fc7");
  await header.getByRole("radio", { name: "Nova" }).check();
  assert.equal(await rootToken(), "");
  assert.equal(await input.inputValue(), "Keep me");
  assert.ok(await original!.evaluate(el => el.isConnected));
});

test("the live catalog and its body portals share the public document provider profile", async t => {
  const page = await open(t, "");
  const consumer = await browser.newPage();
  t.after(() => consumer.close());
  const radii = Object.keys(SHADCN_FLUENT_RADIUS_TOKENS);
  const names = [...radii, "colorBrandBackground", "colorNeutralBackground1", "spacingHorizontalM", "spacingVerticalS"];
  const tokens = (el: Element, names: string[]) =>
    names.map(name => getComputedStyle(el).getPropertyValue("--" + name).trim());
  for (const [accent, theme] of [["web", webLightTheme], ["teams", teamsDarkTheme]] as const) {
    await consumer.setContent(renderToStaticMarkup(createElement(FluentDocumentProvider, { theme, children: createElement("main") })));
    const expected = await consumer.locator("main").evaluate(tokens, names);
    assert.deepEqual(expected.slice(0, radii.length), Object.values(SHADCN_FLUENT_RADIUS_TOKENS));
    await choosePalette(page, accent, accent === "teams");
    assert.deepEqual(await page.locator(".playground").evaluate(tokens, names), expected);
    await page.getByLabel("Fluent accent").click();
    assert.deepEqual(await page.getByRole("option").first().evaluate(tokens, names), expected);
    await page.keyboard.press("Escape");
  }
});

test("activation follows the host even when preferences disagree", async t => {
  const context = await browser.newContext();
  t.after(() => context.close());
  const page = await context.newPage();
  await page.goto(server.resolvedUrls!.local[0] + "?component=sidebar");
  const frame = page.frameLocator("main iframe").first();
  const floating = page.locator('iframe[title="Sidebar Floating"]');
  await floating.scrollIntoViewIfNeeded();
  const email = floating.contentFrame().getByLabel("Email", { exact: true });
  await email.fill("keep@example.com");
  const field = await email.elementHandle();
  const header = page.locator("header.sticky");
  await header.getByRole("radio", { name: "Nova" }).check();
  await frame.locator(".playground:not(.fluent)").waitFor();
  await floating.contentFrame().locator(".playground:not(.fluent)").waitFor();
  assert.ok(await field!.evaluate(el => el.isConnected));
  assert.equal(await email.inputValue(), "keep@example.com");
  const other = await context.newPage();
  await other.goto(server.resolvedUrls!.local[0]);
  await other.getByRole("radio", { name: "Dark", exact: true }).check();
  await other.locator(".playground.dark.fluent").waitFor();
  assert.equal(await frame.locator(".playground:not(.fluent):not(.dark)").count(), 1);
  const standalone = await context.newPage();
  const url = await page.locator("main iframe").first().evaluate(frame => (frame as HTMLIFrameElement).src);
  await standalone.goto(url);
  await standalone.locator(".playground.fluent.dark").waitFor();
  await header.getByRole("radio", { name: "Fluent Design" }).check();
  await standalone.locator(".playground.fluent:not(.dark)").waitFor();
  await header.getByLabel("Fluent accent").click();
  await page.getByRole("option", { name: "Teams purple" }).click();
  await frame.locator(".playground[data-gallery-accent=teams]:not(.dark)").waitFor();
  await header.getByRole("radio", { name: "Dark", exact: true }).check();
  await frame.locator("html.dark.fluent").waitFor();
  assert.equal(await frame.locator("html").evaluate(el => getComputedStyle(el).colorScheme), "dark");
});

test("changing a provider accent updates both sides of an open dialog portal", async t => {
  const page = await open(t, "");
  await page.getByText("Try a nested palette and dialog").click();
  await page.getByRole("button", { name: "Open dialog" }).click();
  const expectAccent = (color: string) => page.waitForFunction(expected =>
    ["provider-primary", "provider-portal-primary"].every(id => {
      const button = document.querySelector(`[data-testid="${id}"]`);
      return button && getComputedStyle(button).backgroundColor === expected;
    }), color);
  await expectAccent("rgb(124, 49, 138)");
  const note = page.getByLabel("Note", { exact: true });
  await note.fill("Preserve my edit");
  assert.ok(await note.evaluate(el => !!el.closest("[data-apvee-section][data-base-ui-portal]")));
  await page.getByRole("dialog").getByRole("button", { name: "Change accent" }).click();
  await expectAccent("rgb(36, 99, 65)");
  await page.getByRole("dialog").getByRole("button", { name: "Switch direction" }).click();
  assert.equal(await note.evaluate(el => getComputedStyle(el).direction), "rtl");
  assert.equal(await note.inputValue(), "Preserve my edit");
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  assert.ok(await page.getByRole("button", { name: "Open dialog" }).evaluate(el => el === document.activeElement));
});

test("embedded roots own separate themes and remove their portal destinations on close", async t => {
  const page = await open(t, "");
  await page.locator(".playground").waitFor();
  const summary = page.getByText("Compare two independent roots", { exact: true });
  assert.equal(await summary.count(), 1);
  await summary.click();
  const teams = page.getByRole("button", { name: "Teams options" });
  const contrast = page.getByRole("button", { name: "High contrast options" });
  const token = (el: Element) => getComputedStyle(el).getPropertyValue("--colorBrandBackground").trim();
  assert.equal(await teams.evaluate(token), "#5b5fc7");
  assert.equal(await contrast.evaluate(token), "#ffffff");
  assert.equal(await page.locator("[data-apvee-section][data-base-ui-portal]").count(), 2);
  for (const trigger of [teams, contrast]) {
    await trigger.click();
    assert.equal(await page.getByRole("menu").evaluate(token), await trigger.evaluate(token));
    await page.keyboard.press("Escape");
    await page.getByRole("menu").waitFor({ state: "hidden" });
    assert.ok(await trigger.evaluate(el => el === document.activeElement));
  }
  await summary.click();
  await page.locator("[data-apvee-section][data-base-ui-portal]").first().waitFor({ state: "detached" });
  assert.equal(await page.locator("html").evaluate(token), "#0f6cbd");
});

test("nested token boundaries recompute child roles without changing the root", async t => {
  const page = await open(t, "");
  await page.locator('.playground.fluent').first().waitFor();
  await choosePalette(page, "web", true);
  const values = await page.evaluate(() => {
    const dark = document.body;
    const boundary = dark.appendChild(document.createElement("div"));
    boundary.dataset.tokenBoundary = "";
    boundary.style.setProperty("--fontSizeBase300", "17px");
    boundary.style.setProperty("--colorNeutralForeground1Hover", "#123456");
    const light = boundary.appendChild(document.createElement("div"));
    light.dataset.tokenBoundary = "";
    light.style.setProperty("--colorBrandBackground", "#0f6cbd");
    light.style.setProperty("--colorNeutralForeground1", "#242424");
    light.style.setProperty("--lineHeightBase300", "19px");
    return [dark, boundary, light].map(el => {
      el.style.backgroundColor = "var(--primary)";
      el.style.color = "var(--colorNeutralForeground1)";
      el.style.borderColor = "var(--colorNeutralForeground1Hover)";
      const style = getComputedStyle(el);
      return [style.backgroundColor, style.color, style.borderTopColor,
        style.getPropertyValue("--text-sm").trim(), style.getPropertyValue("--text-sm--line-height").trim()];
    });
  });
  assert.deepEqual(values, [
    ["rgb(17, 94, 163)", "rgb(255, 255, 255)", "rgb(255, 255, 255)", "14px", "20px"],
    ["rgb(17, 94, 163)", "rgb(255, 255, 255)", "rgb(18, 52, 86)", "17px", "20px"],
    ["rgb(15, 108, 189)", "rgb(36, 36, 36)", "rgb(18, 52, 86)", "17px", "19px"],
  ]);
});

test("Fluent typography maps Tailwind sizes inside token boundaries and respects explicit leading", async t => {
  const page = await open(t, "?component=typography");
  const demo = page.locator("#example-demo [data-slot=example-content]").first();
  const metrics = () => demo.evaluate(root => {
    const group = document.createElement("section");
    group.innerHTML = `
      <h2 class="text-2xl font-semibold">Heading</h2>
      <span class="text-xs font-semibold">Caption</span>
      <p class="text-base font-normal">Body</p>
      <h2 class="text-sm font-normal leading-7">Override</h2>`;
    root.append(group);
    const read = () => [...group.children].map(node => {
      const css = getComputedStyle(node);
      return [css.fontSize, css.lineHeight, css.fontWeight].join("/");
    });
    const initial = read();
    group.setAttribute("data-token-boundary", "");
    group.style.setProperty("--fontSizeHero700", "31px");
    group.style.setProperty("--lineHeightBase300", "21px");
    const local = read();
    group.remove();
    return { initial, local };
  });
  const fluent = await metrics();
  assert.deepEqual(fluent.initial, ["28px/36px/600", "12px/16px/600", "16px/22px/400", "14px/28px/400"]);
  assert.deepEqual(fluent.local, ["31px/36px/600", ...fluent.initial.slice(1)]);
  await page.locator("header.sticky").getByRole("radio", { name: "Nova" }).check();
  const nova = await metrics();
  assert.deepEqual(nova.local, nova.initial);
  assert.equal(nova.initial[0], "24px/32px/600");
});

test("Composed actions and structural text keep Nova utility sizing under Fluent", async t => {
  const page = await open(t, "");
  for (const [component, selector] of [
    ["dialog", "[data-slot=dialog-trigger].h-8"],
    ["popover", "[data-slot=popover-trigger].h-7"],
    ["progress", "[data-slot=progress-label]"],
    ["empty", "[data-slot=empty-title]"],
    ["item", "[data-slot=item][data-size=xs] [data-slot=item-description]"],
    ["attachment", "[data-slot=attachment].text-xs [data-slot=attachment-title]"],
    ["card", "[data-slot=card][data-size=sm] [data-slot=card-title]"],
    ["questionnaire", "[data-slot=questionnaire-title]"],
  ]) {
    const el = await example(page, component, selector);
    const measure = () => el.evaluate(node => {
      const css = getComputedStyle(node);
      return [css.fontSize, css.lineHeight, css.fontWeight];
    });
    const header = page.locator("header.sticky");
    await header.getByRole("radio", { name: "Nova" }).check();
    const nova = await measure();
    await header.getByRole("radio", { name: "Fluent Design" }).check();
    assert.deepEqual(await measure(), nova, component);
  }
});

test("Office orange keeps selection ink and updates button and slider hover and press", async t => {
  const page = await open(t, "");
  for (const [component, selector, ink, token] of [
    ["button", "[data-slot=button].bg-primary", "", "--colorBrandBackground"],
    ["progress", "[data-slot=slider]", "[data-slot=slider-range]", "--colorCompoundBrandBackground"],
    ["radio-group", "[data-slot=radio-group-item][data-checked]", "[data-slot=radio-group-indicator] > span", "--colorCompoundBrandForeground1"],
    ["questionnaire", "[data-slot=questionnaire-choice][data-type=checkbox]", "[data-slot=questionnaire-choice-indicator]", "--colorBrandBackground"],
  ]) {
    if (component === "questionnaire") {
      const next = await example(page, component, "[data-slot=questionnaire-next]");
      const form = next.locator("xpath=ancestor::*[@data-slot='questionnaire']");
      await form.locator("[data-slot=questionnaire-choice-input]").first().click();
      await next.click();
    }
    const target = component === "questionnaire"
      ? page.locator("main " + selector + ":visible").first()
      : await example(page, component, selector);
    if (component === "questionnaire") await target.locator("input").check();
    await page.addStyleTag({ content: "* { transition: none !important }" });
    for (const dark of [false, true]) {
      await choosePalette(page, "office", dark);
      await target.hover();
      for (const state of ["Hover", "Pressed"]) {
        if (state === "Pressed") await page.mouse.down();
        const indicator = ink ? target.locator(ink).first() : target;
        const [actual, expected] = await indicator.evaluate((el, name) => {
          const css = getComputedStyle(el);
          const probe = document.createElement("span");
          probe.style.color = css.getPropertyValue(name);
          document.body.append(probe);
          const expected = getComputedStyle(probe).color;
          probe.remove();
          return [css.backgroundColor, expected];
        }, component === "questionnaire" ? token : token + state);
        assert.equal(actual, expected, component + " " + state + " dark=" + dark);
      }
      await page.mouse.move(1, 1);
      await page.mouse.up();
    }
  }
});

test("retired skin markers cannot activate Fluent or override a live provider", async t => {
  const page = await open(t, "");
  const header = page.locator("header.sticky");
  const reset = page.locator("#interaction-states button[type=reset]");
  for (const skin of ["Nova", "Fluent Design"]) {
    await header.getByRole("radio", { name: skin }).check();
    for (const mode of ["Light", "Dark"]) {
      await header.getByRole("radio", { name: mode, exact: true }).check();
      const { baseline, stale } = await reset.evaluate(el => {
        const host = document.body.appendChild(document.createElement("section"));
        const button = host.appendChild(el.cloneNode(true)) as HTMLButtonElement;
        button.style.transition = "none";
        const read = () => {
          const css = getComputedStyle(button);
          return [css.getPropertyValue("--colorBrandBackground").trim(), css.backgroundColor, css.color];
        };
        const baseline = read();
        const stale = ["nova", "fluent", "fluent-dark"].map(value => {
          host.dataset.skin = value;
          return read();
        });
        host.removeAttribute("data-skin");
        for (const name of ["fluent-dark", "fluent-type-title-1"]) {
          host.className = name;
          stale.push(read());
        }
        host.remove();
        return { baseline, stale };
      });
      for (const actual of stale) assert.deepEqual(actual, baseline);
      if (skin === "Nova") assert.equal(baseline[0], "");
      else assert.equal(baseline[1], mode === "Light" ? "rgb(15, 108, 189)" : "rgb(17, 94, 163)");
    }
  }
});

test("retired visual attributes cannot select or override a class", async t => {
  const page = await open(t, "");
  const { typographyStyles } = await import("@fluentui/react-theme");
  const failures = await page.locator(".playground").evaluate((root, roles) => {
    const host = root.appendChild(document.createElement("div"));
    host.innerHTML = `
      <div data-slot="alert"><svg></svg>Message</div>
      <div data-slot="card">Card</div>
      <input data-slot="input" />
      <div data-slot="table-container"><table data-slot="table"><tbody><tr><td data-slot="table-cell">Cell</td></tr></tbody></table></div>
      <span>Label</span>`;
    const failures: string[] = [];
    function check(selector: string, attribute: string, values: string[], choice: string) {
      const target = host.querySelector<HTMLElement>(selector)!;
      const paint = () => {
        const element = target.tagName === "TABLE" ? target.parentElement! : target;
        return [element, ...element.querySelectorAll("*")].map(node => {
          const css = getComputedStyle(node);
          return [css.color, css.backgroundColor, css.borderColor, css.height, css.borderRadius, css.boxShadow,
            css.fontFamily, css.fontSize, css.fontWeight, css.lineHeight, getComputedStyle(node, "::after").borderColor].join("/");
        }).join(",");
      };
      for (const className of ["", choice]) {
        target.className = className;
        const expected = paint();
        for (const value of values) {
          target.setAttribute(attribute, value);
          if (paint() !== expected) failures.push([selector, className, attribute, value].join(" "));
          target.removeAttribute(attribute);
        }
      }
      target.className = "";
    }
    check("[data-slot=alert]", "data-intent", ["info", "success", "warning", "error"], "fluent-intent-warning");
    check("[data-slot=card]", "data-appearance", ["filled-alternative", "outline", "subtle"], "fluent-card-outline");
    check("input", "data-appearance", ["underline", "filled-lighter", "filled-darker"], "fluent-field-filled-darker");
    check("table", "data-appearance", ["card"], "fluent-table-extra-small");
    check("table", "data-size", ["medium", "small", "extra-small"], "fluent-table-card fluent-table-small");
    check("span", "data-typography", roles, "fluent-type-caption-1");
    return failures;
  }, Object.keys(typographyStyles).map(name => name.replace(/([A-Z0-9])/g, "-$1").toLowerCase()));
  assert.deepEqual(failures, []);
});
