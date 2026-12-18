import assert from "node:assert/strict";
import { roles, scans, utilityCases } from "./consumer-utilities.mjs";

const paint = (locator, prop) => locator.evaluate((node, prop) => getComputedStyle(node)[prop], prop);

// Exercise the published section example on hydrated stock controls, outside
// the Playground's own font rule. A provider can change the font after mount.
export async function checkScopedFonts(page, sectionClasses) {
  const readings = await page.evaluate(classes => {
    const root = document.querySelector("#root");
    const html = document.documentElement;
    const sample = document.createElement("span");
    sample.className = "fluent-type-caption-1";
    root.append(sample);
    const read = () => ["#stock", "#field", ".fluent-type-caption-1"]
      .map(selector => getComputedStyle(root.querySelector(selector)).fontFamily);
    const initial = root.className;
    window.setScope(root, classes);
    const section = read();
    root.style.setProperty("--fontFamilyBase", "monospace");
    const custom = read();
    root.style.removeProperty("--fontFamilyBase");
    root.className = "";
    window.setScope(html, "fluent");
    const fullPage = read();
    html.className = "";
    const nova = read();
    root.className = initial;
    sample.remove();
    return { section, custom, fullPage, nova };
  }, sectionClasses);
  for (const font of readings.fullPage) assert.match(font, /Segoe UI/);
  assert.deepEqual(readings.section, readings.fullPage, "Scoped Button, Input and caption should match full-page Fluent");
  assert.deepEqual(readings.custom, ["monospace", "monospace", "monospace"]);
  for (const font of readings.nova) assert.match(font, /Geist/);
}

export async function checkScopes(page, scan) {
  const results = await page.evaluate(() => {
    const root = document.querySelector("#root");
    const box = document.querySelector("#sandbox");
    box.innerHTML = '<div id="primary" class="bg-primary"></div><div id="literal" style="background:var(--primary)"></div><div class="bg-amber-50"></div><div class="bg-amber-950"></div><div id="missing" class="fluent-type-caption-1"></div>';
    const style = selector => {
      const node = document.querySelector(selector);
      node.getAnimations().forEach(animation => animation.finish());
      return getComputedStyle(node);
    };
    const states = ["", "dark", "fluent", "fluent dark"];
    function measure(state) {
      window.setScope(root, "theme-root " + state);
      return {
        brand: style("#stock").getPropertyValue("--colorBrandBackground").trim(),
        stock: style("#stock").backgroundColor,
        cursor: style("#stock").cursor,
        copy: style("#copy button").backgroundColor,
        utility: style("#primary").backgroundColor, direct: style("#literal").backgroundColor,
        underline: style("#mode").textDecorationLine, size: style("#missing").fontSize,
        alert: style("#amber [role=alert]").backgroundColor,
        amber: style(root.classList.contains("dark") ? "#sandbox .bg-amber-950" : "#sandbox .bg-amber-50").backgroundColor,
      };
    }
    const snapshots = states.map(measure);
    const transitions = [];
    for (const from of states) {
      for (const to of states) {
        if (from === to) continue;
        measure(from);
        transitions.push([states.indexOf(to), measure(to)]);
      }
    }
    const ignored = [];
    for (const value of ["nova", "fluent", "fluent-dark"]) {
      root.setAttribute("data-skin", value);
      ignored.push(states.map(measure));
    }
    root.removeAttribute("data-skin");
    const compound = measure("fluent-dark");
    window.setScope(root, "fluent");
    return { snapshots, transitions, ignored, compound };
  });
  const { snapshots, transitions, ignored, compound } = results;
  assert.equal(transitions.length, 12);
  for (const [index, measured] of transitions) assert.deepEqual(measured, snapshots[index]);
  for (const rows of ignored) assert.deepEqual(rows, snapshots);
  assert.deepEqual(compound, snapshots[0]);
  for (const [index, row] of snapshots.entries()) {
    assert.equal(row.brand, ["", "", "#0f6cbd", "#115ea3"][index]);
    assert.equal(row.underline, index % 2 ? "underline" : "none");
    assert.equal(row.cursor === "pointer", index >= 2, "Only Fluent scopes should opt in to action cursors");
    assert.equal(row.copy, row.stock);
    assert.equal(row.stock, row.utility);
    assert.equal(row.direct, row.utility);
    assert.equal(row.size, index >= 2 && scan !== "none" ? "12px" : "16px");
    if (index < 2) assert.equal(row.alert, row.amber);
    else assert.equal(row.stock, index === 2 ? "rgb(15, 108, 189)" : "rgb(17, 94, 163)");
  }
  assert.equal(new Set(snapshots.map(row => row.stock)).size, 4);

  const readings = await page.evaluate(() => {
    const box = document.querySelector("#sandbox");
    const root = document.querySelector("#root");
    const capture = node => {
      const brand = getComputedStyle(node).getPropertyValue("--colorBrandBackground").trim();
      node.innerHTML = '<i class="bg-primary"></i><i class="bg-sidebar-primary"></i><i class="bg-chart-1"></i>';
      return [brand, ...[...node.children].map(el => getComputedStyle(el).backgroundColor)];
    };
    root.style.setProperty("--colorBrandBackground", "#123456");
    box.style.setProperty("--colorBrandBackground", "#654321");
    const inherited = capture(box);
    box.setAttribute("data-token-boundary", "");
    const nested = capture(box);
    box.removeAttribute("data-token-boundary");
    box.removeAttribute("style");
    root.removeAttribute("style");
    return [inherited, nested, capture(box)];
  });
  for (const [index, [brand, ...paints]] of readings.entries()) {
    assert.equal(brand, ["#654321", "#654321", "#0f6cbd"][index]);
    assert.deepEqual(paints, Array(3).fill(["rgb(18, 52, 86)", "rgb(101, 67, 33)", "rgb(15, 108, 189)"][index]));
  }

  const chart = page.locator("[data-slot=chart] svg.recharts-surface");
  await chart.waitFor();
  await page.locator("#field").focus();
  await page.keyboard.press("Tab");
  assert.ok(await chart.evaluate(node => document.activeElement === node && node.clientWidth > 100 && node.clientHeight >= 200));
  assert.equal(await paint(chart, "outlineOffset"), "-2px");
  await page.locator("#root").evaluate(el => {
    el.style.cssText = "--strokeWidthThick:4px;--colorStrokeFocus2:#345678;--colorBrandBackgroundHover:#456789;--colorBrandBackgroundPressed:#56789a";
  });
  assert.equal(await paint(chart, "outlineOffset"), "-4px");
  assert.equal(await paint(chart, "outlineColor"), "rgb(52, 86, 120)");
  await page.emulateMedia({ forcedColors: "active" });
  assert.equal(await paint(chart, "outlineStyle"), "solid");
  assert.equal(await paint(page.locator("#stock"), "height"), "32px");
  await page.emulateMedia({ forcedColors: "none" });
  await page.locator("#field").focus();
  assert.match(await paint(page.locator("#field"), "backgroundSize"), /^100% 4px/);
  const stock = page.locator("#stock");
  const settled = () => stock.evaluate(node => {
    node.getAnimations().forEach(animation => animation.finish());
    return getComputedStyle(node).backgroundColor;
  });
  await stock.hover();
  assert.equal(await settled(), "rgb(69, 103, 137)");
  await page.mouse.down();
  assert.equal(await settled(), "rgb(86, 120, 154)");
  await page.mouse.up();
  assert.equal(await settled(), "rgb(69, 103, 137)");
  await page.mouse.move(1100, 700);
  assert.equal(await settled(), "rgb(15, 108, 189)");
  await page.locator("#root").evaluate(el => el.removeAttribute("style"));
}

export async function checkDetection(page, scan) {
  const names = scans[scan].names;
  const rows = await page.evaluate(({ roles, names }) => {
    const box = document.querySelector("#sandbox");
    return Object.entries(roles).map(([role, expected]) => {
      const name = "fluent-type-" + role;
      box.innerHTML = `<span class="${name}">Sample</span>`;
      const style = getComputedStyle(box.firstChild);
      return { name, expected, actual: [parseFloat(style.fontSize), parseFloat(style.lineHeight), +style.fontWeight],
        family: style.fontFamily, detected: names.includes(name) };
    });
  }, { roles, names });
  for (const row of rows) {
    if (row.detected) {
      assert.deepEqual(row.actual, row.expected, row.name);
      assert.match(row.family, /Segoe UI/);
    } else assert.equal(row.actual[0], 16, row.name);
  }
  if (scan === "responsive") {
    const probe = page.locator("#sandbox");
    await probe.evaluate(node => { node.innerHTML = '<span class="md:fluent-type-caption-1">Responsive</span>'; });
    for (const width of [767, 768]) {
      await page.setViewportSize({ width, height: 900 });
      assert.equal(await paint(probe.locator("span"), "fontSize"), width === 768 ? "12px" : "16px");
    }
    await page.locator("#root").evaluate(node => node.classList.remove("fluent"));
    assert.equal(await paint(probe.locator("span"), "fontSize"), "16px");
  }
}

async function expectStyle(node, values, label) {
  const result = await node.evaluate((node, values) => {
    const sample = document.createElement("span");
    node.parentElement.append(sample);
    const actual = {}, expected = {};
    for (const [key, value] of Object.entries(values)) {
      actual[key] = getComputedStyle(node)[key];
      if (value.startsWith("color")) {
        sample.style.color = "var(--" + value + ")";
        expected[key] = getComputedStyle(sample).color;
      } else expected[key] = value;
    }
    sample.remove();
    return { actual, expected };
  }, values);
  assert.deepEqual(result.actual, result.expected, label);
}

function interaction(name, state) {
  const disabled = state === "Disabled";
  if (name === "fluent-link") return { color: disabled ? "colorNeutralForegroundDisabled" :
    state === "Hover" ? "colorBrandForegroundLinkHover" : state === "Pressed" ? "colorNeutralForeground1" : "colorBrandForegroundLink" };
  if (name === "fluent-border-interactive") return { borderTopColor: disabled ? "colorNeutralStrokeDisabled" : "colorNeutralStroke1" + state };
  const subtle = name.endsWith("subtle");
  return {
    color: disabled ? "colorNeutralForegroundDisabled" : (subtle ? "colorNeutralForeground2" : "colorNeutralForeground1") + state,
    backgroundColor: disabled ? (subtle ? "colorSubtleBackground" : "colorNeutralBackgroundDisabled") :
      (subtle ? "colorSubtleBackground" : "colorNeutralBackground1") + state,
  };
}

export async function checkUtilities(page, scan) {
  const box = page.locator("#sandbox");
  const root = page.locator("#root");
  const active = utilityCases.filter(item => scans[scan].names.includes(item.name));
  for (const item of active) {
    await page.mouse.move(1100, 700);
    await box.evaluate((node, item) => {
      node.innerHTML = '<button id="before">Before</button>' + item.markup + item.negative;
    }, item);
    const node = box.locator("." + item.name);
    const focus = item.steps.includes("Tab");
    for (const state of ["", "dark", "fluent", "fluent dark"]) {
      await root.evaluate((el, state) => { window.setScope(el, state); }, state);
      const differences = await node.evaluate(el => {
        const a = getComputedStyle(el), b = getComputedStyle(el.nextElementSibling);
        return ["color", "backgroundColor", "borderTopWidth", "borderTopStyle", "borderTopColor",
          "fontSize", "lineHeight", "paddingTop", "textDecorationLine"].filter(prop => a[prop] !== b[prop]);
      });
      const scoped = state.includes("fluent");
      assert.deepEqual(differences.filter(key => !scoped || !item.allowed.includes(key)), [], item.name);
      if (scoped && !focus) await expectStyle(node, item.expected, item.name);
    }
    if (focus) {
      await box.locator("#before").focus();
      await page.keyboard.press("Tab");
      await expectStyle(node, item.expected, item.name);
      await root.evaluate(el => el.style.setProperty("--strokeWidthThick", "4px"));
      assert.equal(await paint(node, "outlineWidth"), "4px");
      assert.equal(await paint(node, "outlineOffset"), item.name.endsWith("inset") ? "-4px" : "2px");
      await page.emulateMedia({ forcedColors: "active" });
      assert.equal(await paint(node, "outlineStyle"), "solid");
      await page.emulateMedia({ forcedColors: "none" });
      await root.evaluate(el => el.removeAttribute("style"));
    } else if (item.steps.includes("press")) {
      await node.evaluate(el => el.setAttribute(el.tagName === "A" ? "aria-current" : "aria-pressed", el.tagName === "A" ? "page" : "true"));
      const check = state => expectStyle(node, interaction(item.name, state), item.name + " " + state);
      await check("Selected");
      await node.hover();
      await check("Hover");
      await page.mouse.down();
      await check("Pressed");
      await page.mouse.up();
      await check("Hover");
      await page.mouse.move(1100, 700);
      await check("Selected");
      await node.evaluate(el => el.setAttribute("aria-disabled", "true"));
      await node.hover();
      await check("Disabled");
      await node.evaluate(el => { el.removeAttribute("aria-disabled"); el.setAttribute("data-disabled", "false"); });
      await check("Hover");
      await node.evaluate(el => el.setAttribute("data-disabled", ""));
      await check("Disabled");
    }
  }
  await root.evaluate(el => { window.setScope(el, "fluent"); });
}

// Compare compiler mappings with direct reads at the same scope. An inline
// expression can be effective even when the compiler emits no DOM variable.
export async function checkRecipes(page, inline) {
  const failures = await page.evaluate(inline => {
    const failures = [];
    const root = document.querySelector("#root");
    const box = document.querySelector("#sandbox");
    const render = (classes, property, value) => {
      box.innerHTML = '<div></div><div></div>';
      box.firstChild.className = classes;
      box.lastChild.style[property] = value;
      const actual = getComputedStyle(box.firstChild)[property];
      const expected = getComputedStyle(box.lastChild)[property];
      // Tailwind pads its shadow stack with transparent rings and inset shadows.
      if (property === "boxShadow" ? !actual.includes(expected) : actual !== expected) {
        failures.push({ root: root.className, classes, property, actual, expected });
      }
    };
    for (const scope of ["", "dark", "fluent", "fluent dark"]) {
      window.setScope(root, scope);
      for (const [name, value] of Object.entries(inline)) {
        const [prefix, property] = name.startsWith("color-") ? ["bg-", "backgroundColor"] :
          name.startsWith("radius-") ? ["rounded-", "borderRadius"] :
          name.startsWith("font-") ? ["font-", "fontFamily"] : ["", "boxShadow"];
        const classes = prefix ? prefix + name.slice(name.indexOf("-") + 1) : name;
        render(classes, property, value);
      }
      const sizes = { "2xs": 2, xs: 4, "sm-nudge": 6, sm: 8, "md-nudge": 10, md: 12, lg: 16, xl: 20, "2xl": 24, "3xl": 32 };
      for (const [name, px] of Object.entries(sizes)) {
        render("px-(--space-x-" + name + ")", "paddingLeft", px + "px");
        render("py-(--space-y-" + name + ")", "paddingTop", px + "px");
      }
      for (const [name, ms] of Object.entries({ fast: 150, normal: 200, slow: 300 })) {
        render("duration-(--duration-" + name + ")", "transitionDuration", ms + "ms");
      }
      render("border-(length:--stroke-thin)", "borderTopWidth", "1px");
      render("border-(length:--stroke-thick)", "borderTopWidth", "2px");
    }
    window.setScope(root, "fluent");
    box.setAttribute("data-token-boundary", "");
    box.style.cssText = "--colorNeutralStroke2:#112233;--colorNeutralForeground2:#334455;--colorNeutralForeground4:#123456;--fontSizeBase500:23px;--durationGentle:450ms;--borderRadius5XLarge:37px;--strokeWidthThin:3px;--curveLinear:linear;--shadow8Brand:0 2px 6px #123456";
    const scoped = "in-[.fluent]:";
    render("border " + scoped + "border-(color:--colorNeutralStroke2)", "borderTopColor", "#112233");
    render("text-foreground " + scoped + "text-(color:--colorNeutralForeground2)", "color", "#334455");
    render("text-foreground " + scoped + "text-(length:--fontSizeBase500)", "fontSize", "23px");
    render(scoped + "[stroke-width:var(--strokeWidthThin)]", "strokeWidth", "3px");
    render(scoped + "rounded-(--borderRadius5XLarge)", "borderRadius", "37px");
    render(scoped + "shadow-(--shadow8Brand)", "boxShadow", "0 2px 6px #123456");
    render(scoped + "duration-(--durationGentle)", "transitionDuration", "450ms");
    render(scoped + "ease-(--curveLinear)", "transitionTimingFunction", "linear");
    render("transition-colors motion-reduce:transition-none", "transitionProperty", "none");
    box.innerHTML = '<input placeholder="Name" class="in-[.fluent]:placeholder:text-(color:--colorNeutralForeground4)">';
    const placeholder = getComputedStyle(box.firstChild, "::placeholder").color;
    if (placeholder !== "rgb(18, 52, 86)") failures.push({ placeholder });
    box.removeAttribute("style");
    box.removeAttribute("data-token-boundary");
    return failures;
  }, inline);
  assert.deepEqual(failures, []);
}

export async function checkLinks(page) {
  const box = page.locator("#sandbox");
  await box.evaluate(el => {
    el.innerHTML = `<div data-slot="field-description" class="[&>a:hover]:text-primary">
      <a href="#target">Automatic</a>
      <a href="#target" class="md:fluent-foreground-brand">Scoped</a>
      <a href="#target" class="md:fluent-text-brand">Collision</a>
    </div>`;
  });
  const links = box.locator("a");
  assert.equal(await paint(links.nth(1), "color"), await paint(links.first(), "color"));
  assert.notEqual(await paint(links.nth(2), "color"), await paint(links.first(), "color"));
  await links.first().hover();
  await expectStyle(links.first(), { color: "colorBrandForegroundLinkHover" }, "automatic hover");
  await page.mouse.down();
  await expectStyle(links.first(), { color: "colorNeutralForeground1" }, "automatic press");
  await page.mouse.up();
  await page.mouse.move(1100, 700);
}

// Sparse builds must support the complete composition on its intended receivers.
// In particular, keep the two foreground colors on separate elements.
export async function checkMixedUsage(page, scan) {
  const examples = {
    "mix/success": '<span class="fluent-status-success fluent-type-caption-1">Saved</span>',
    "mix/link": '<a href="#report" class="fluent-link fluent-focus">Report</a>',
    "mix/toggle": '<button class="border fluent-interactive fluent-border-interactive fluent-focus-inset">Pin</button>',
    "mix/message": '<span class="fluent-foreground-warning">Check</span><span class="fluent-foreground-brand">Details</span>',
    "mix/panel": '<button class="fluent-interactive-subtle fluent-focus-inset">Retry</button><span class="fluent-foreground-error fluent-type-caption-1">Failed</span>',
  };
  const box = page.locator("#sandbox");
  await box.evaluate((node, html) => {
    node.innerHTML = '<button id="before">Start</button>' + html;
  }, examples[scan]);
  for (const state of ["fluent", "fluent dark"]) {
    await page.locator("#root").evaluate((root, state) => { window.setScope(root, state); }, state);
    if (await box.locator("a, button:not(#before)").count()) {
      await box.locator("#before").focus();
      await page.keyboard.press("Tab");
    }
    for (const name of scans[scan].names) {
      const expected = name === "fluent-type-caption-1" ? { fontSize: "12px", lineHeight: "16px" }
        : utilityCases.find(item => item.name === name).expected;
      await expectStyle(box.locator("." + name), expected, [scan, state, name].join(" "));
    }
  }
}

export async function checkComposition(page, cn) {
  const box = page.locator("#sandbox");
  const controls = [
    ["button", "border fluent-interactive fluent-border-interactive fluent-focus-inset fluent-type-caption-1"],
    ["a", "fluent-link fluent-focus"],
  ];
  for (const [tag, classes] of controls) {
    for (const reverse of [false, true]) {
      const literals = classes.split(" ");
      const resolved = cn(...(reverse ? literals.reverse() : literals));
      assert.deepEqual(new Set(resolved.split(" ")), new Set(literals));
      await box.evaluate((el, { tag, resolved }) => {
        el.innerHTML = `<button id="before">Start</button><fieldset><${tag} class="${resolved}">Control</${tag}></fieldset>`;
        if (tag === "a") el.querySelector("a").href = "#target";
      }, { tag, resolved });
      await box.locator("#before").focus();
      await page.keyboard.press("Tab");
      const node = box.locator("fieldset " + tag);
      await expectStyle(node, { outlineStyle: "solid", outlineWidth: "2px",
        outlineOffset: tag === "a" ? "2px" : "-2px" }, "composed focus");
      if (tag === "a") continue;
      assert.equal(await paint(node, "fontSize"), "12px");
      await page.keyboard.down("Space");
      await expectStyle(node, { ...interaction("fluent-interactive", "Pressed"),
        ...interaction("fluent-border-interactive", "Pressed") }, "keyboard press");
      await page.keyboard.up("Space");
      await box.locator("fieldset").evaluate(el => { el.disabled = true; });
      assert.ok(await node.isDisabled());
      await expectStyle(node, { ...interaction("fluent-interactive", "Disabled"),
        ...interaction("fluent-border-interactive", "Disabled") }, "disabled fieldset");
    }
  }
}
