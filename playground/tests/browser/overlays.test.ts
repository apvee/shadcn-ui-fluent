import assert from "node:assert/strict";
import { test } from "node:test";
import { teamsDarkTheme, webLightTheme } from "@fluentui/react-components";
import { SHADCN_FLUENT_RADIUS_TOKENS } from "@apvee/shadcn-ui-fluent";
import { open, example, choosePalette } from "./fixtures.ts";

test("Chat Settings aligns horizontal controls and keeps the responsive language row", async t => {
  const page = await open(t, "?component=dialog");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Chat Settings", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Chat Settings" });
  await dialog.waitFor();
  for (const width of [1573, 540, 520, 480]) {
    await page.setViewportSize({ width, height: 900 });
    const rows = await dialog.evaluate(async el => {
      await document.fonts.ready;
      await Promise.allSettled(el.getAnimations().map(a => a.finished));
      return Array.from(el.querySelectorAll("[data-slot=select-trigger]"), trigger => {
        const row = trigger.closest("[data-slot=field]")!;
        const box = trigger.getBoundingClientRect();
        const field = row.getBoundingClientRect();
        return { stacked: getComputedStyle(row).flexDirection === "column", end: field.right - box.right,
          start: box.left - field.left, width: box.width };
      });
    });
    assert.equal(rows.length, 4);
    for (const row of rows) {
      assert.ok(Math.abs(row.end) <= 1, JSON.stringify(rows));
      if (row.stacked) assert.ok(Math.abs(row.start) <= 1);
      else assert.ok(Math.abs(row.start - rows[0].start) <= 1 && row.width >= 125, JSON.stringify(rows));
    }
    // The @md field group needs 448px inside the dialog’s two 16px insets.
    assert.equal(rows[2].stacked, width !== 520 && width !== 540);
  }
});

test("Chat Settings keeps its controls inside the mobile viewport in both skins", async t => {
  const page = await open(t, "?component=dialog", { width: 320, height: 640 });
  for (const skin of ["Fluent Design", "Nova"]) {
    await page.locator("header.sticky").getByRole("radio", { name: skin }).check();
    const trigger = page.getByRole("button", { name: "Chat Settings", exact: true });
    await trigger.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Chat Settings" });
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 640 });
      for (const size of [16, 20, 32]) {
        const bounds = await dialog.evaluate(async (el, size) => {
          document.documentElement.style.fontSize = size + "px";
          await document.fonts.ready;
          await Promise.allSettled(el.getAnimations().map(a => a.finished));
          const { left, right, top, bottom } = el.getBoundingClientRect();
          const triggers = el.querySelectorAll("[data-slot=select-trigger]");
          const inside = Array.from(triggers).every(trigger => {
            const field = trigger.closest("[data-slot=field]")!.getBoundingClientRect();
            const box = trigger.getBoundingClientRect();
            return box.left >= field.left - 1 && box.right <= field.right + 1;
          });
          return { left, right, top, bottom, overflow: el.scrollWidth - el.clientWidth, inside };
        }, size);
        assert.ok(bounds.left >= 0 && bounds.right <= width && bounds.top >= 0 && bounds.bottom <= 640 &&
          bounds.overflow <= 1 && bounds.inside, `${skin} at ${width}px, ${size}px root: ${JSON.stringify(bounds)}`);
      }
    }
    await page.evaluate(() => document.documentElement.style.removeProperty("font-size"));
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert.ok(await trigger.evaluate(el => el === document.activeElement));
  }
});

test("Chat Settings exposes a modal dialog to Chromium accessibility clients", async t => {
  const page = await open(t, "?component=dialog");
  await page.getByRole("button", { name: "Chat Settings", exact: true }).press("Enter");
  await page.getByRole("dialog", { name: "Chat Settings" }).waitFor();
  const client = await page.context().newCDPSession(page);
  const { nodes } = await client.send("Accessibility.getFullAXTree");
  const dialog = nodes.find(node => node.role?.value === "dialog" && node.name?.value === "Chat Settings");
  assert.equal(dialog?.properties?.find(p => p.name === "modal")?.value.value, true);
});

test("Chat Settings names the open listboxes and returns keyboard focus on Escape", async t => {
  const page = await open(t, "?component=dialog", { width: 390, height: 844 });
  await page.getByRole("button", { name: "Chat Settings", exact: true }).press("Enter");
  const dialog = page.getByRole("dialog", { name: "Chat Settings" });
  const client = await page.context().newCDPSession(page);
  for (const name of ["Theme", "Accent Color", "Spoken Language", "Voice"]) {
    const trigger = dialog.getByRole("combobox", { name, exact: true });
    await trigger.press("Enter");
    await page.getByRole("listbox").waitFor();
    const { nodes } = await client.send("Accessibility.getFullAXTree");
    assert.equal(nodes.find(node => node.role?.value === "listbox")?.name?.value, name);
    await page.keyboard.press("Escape");
    await page.getByRole("listbox").waitFor({ state: "hidden" });
    assert.ok(await trigger.evaluate(el => el === document.activeElement));
  }
  assert.equal(await dialog.getByRole("combobox", { name: "Settings section" }).count(), 1);
});

test("Fluent dialog portals fit the viewport and preserve content at 200% text size", async t => {
  const page = await open(t, "");
  for (const name of ["dialog", "alert-dialog"]) {
    await page.setViewportSize({ width: 1280, height: 800 });
    const trigger = await example(page, name, `[data-slot=${name}-trigger]`);
    await trigger.click();
    const popup = page.locator(`[data-slot=${name}-content]:visible`).first();
    await popup.waitFor();
    await popup.evaluate(async el => { await Promise.allSettled(el.getAnimations().map(a => a.finished)); });
    assert.deepEqual(await popup.evaluate(el => [el.closest("html")?.classList.contains("fluent"),
      getComputedStyle(el).width, getComputedStyle(el).padding]), [true, "384px", name === "dialog" ? "16px" : "24px"]);
    await page.setViewportSize({ width: 320, height: 400 });
    await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
    const layout = await popup.evaluate(async el => {
      await document.fonts.ready;
      await new Promise(requestAnimationFrame);
      await Promise.allSettled(el.getAnimations({ subtree: true }).map(animation => animation.finished));
      const box = el.getBoundingClientRect();
      return [el.scrollWidth, el.clientWidth, box.top, box.bottom, box.left, box.right, innerHeight, innerWidth];
    });
    const [content, available, top, bottom, left, right, height, width] = layout;
    assert.ok(content <= available && top >= 0 && bottom <= height && left >= 0 && right <= width, name + " " + layout);
    await page.keyboard.press("Escape");
    await popup.waitFor({ state: "hidden" });
  }
});

for (const name of ["dialog", "sheet", "alert-dialog", "drawer"]) {
  test(`Fluent overlay actions remain reachable by pointer in ${name}`, async t => {
    const page = await open(t, "?component=" + name);
    await page.emulateMedia({ reducedMotion: "reduce" });
    const trigger = name === "drawer"
      ? page.getByRole("button", { name: "Footer", exact: true })
      : page.locator(`main [data-slot=example-content] [data-slot=${name}-trigger]`).first();
    await trigger.click();
    const footer = page.locator(`[data-slot=${name}-footer]`);
    await footer.waitFor();
    if (name === "dialog" || name === "sheet") {
      const popup = page.locator(`[data-slot=${name}-content]:not([data-starting-style])`);
      await popup.evaluate(async el => { await Promise.allSettled(el.getAnimations().map(a => a.finished)); });
      const close = popup.locator(`:scope > [data-slot=${name}-close]`);
      await close.hover();
      assert.ok(await close.evaluate(el => {
        const box = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
      }), name + " close icon");
      assert.equal(await popup.getByRole("textbox").first().evaluate(el => getComputedStyle(el).cursor), "text");
    }
    const buttons = footer.getByRole("button");
    assert.equal(await buttons.count(), 2);
    for (const button of await buttons.all()) {
      await button.hover();
      assert.ok(await button.isEnabled());
      assert.ok(await button.evaluate(el => el.matches(":hover")));
    }
  });
}

test("Fluent menu accepts enabled actions and excludes disabled items", async t => {
  const page = await open(t, "?component=dropdown-menu");
  await page.locator("#example-basic [data-slot=dropdown-menu-trigger]").click();
  const item = page.getByRole("menuitem", { name: "Profile", exact: true });
  const disabled = page.getByRole("menuitem", { name: "API", exact: true });
  await item.hover();
  assert.notEqual(await disabled.evaluate(el => getComputedStyle(el).cursor), "pointer");
  assert.ok(await disabled.isDisabled());
  assert.ok(await item.isEnabled());
  await item.click();
  await item.waitFor({ state: "hidden" });
});

for (const name of ["dialog", "sheet"]) {
  test(`Fluent ${name} keeps the stock close icon clear of the title in either direction`, async t => {
    const page = await open(t, "");
    await page.emulateMedia({ reducedMotion: "reduce" });
    const first = await example(page, name, `[data-slot=${name}-trigger]`);
    const trigger = name === "dialog" ? page.getByRole("button", { name: "Chat Settings", exact: true }) : first;
    await trigger.click();
    const popup = page.locator(`[data-slot=${name}-content]:visible`).first();
    const close = popup.locator(`:scope > [data-slot=${name}-close]`);
    await close.waitFor();
    await popup.evaluate(async el => { await Promise.allSettled(el.getAnimations().map(a => a.finished)); });
    for (const dir of ["ltr", "rtl"]) {
      const result = await popup.evaluate((el, dir) => {
        el.setAttribute("dir", dir);
        const title = el.querySelector(":scope > [data-slot$='-header'] > [data-slot$='-title']")!;
        if (dir === "rtl") title.textContent = "عنوان طويل ".repeat(12);
        const box = title.getBoundingClientRect();
        const icon = el.querySelector(":scope > [data-slot$='-close'] svg")!.getBoundingClientRect();
        const button = el.querySelector(":scope > [data-slot$='-close']")!.getBoundingClientRect();
        return {
          width: Math.round(icon.width),
          centered: Math.abs(icon.top + icon.bottom - button.top - button.bottom) < 1,
          separate: dir === "rtl" ? icon.right <= box.left : icon.left >= box.right,
        };
      }, dir);
      assert.deepEqual(result, { width: 16, centered: true, separate: true }, name + " " + dir);
    }
    await close.click();
    await popup.waitFor({ state: "hidden" });
  });
}

for (const name of ["drawer", "sheet", "dialog"]) {
  test(`Fluent ${name} stacks direct and rendered footer buttons at full width`, async t => {
    const page = await open(t, "?component=" + name, { width: name === "dialog" ? 390 : 1573, height: 1489 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const trigger = name === "drawer"
      ? page.locator("#example-scrollable-content button").filter({ hasText: /^down$/i })
      : page.locator(`#example-with-form [data-slot=${name}-trigger]`);
    await trigger.click();
    const footer = page.locator(`[data-slot=${name}-footer]`);
    await footer.waitFor();
    const layout = await footer.evaluate(async el => {
      await Promise.allSettled(el.closest("[role=dialog]")?.getAnimations().map(a => a.finished) ?? []);
      const style = getComputedStyle(el);
      const width = el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      return {
        widths: Array.from(el.querySelectorAll(":scope > button"), button => button.getBoundingClientRect().width),
        width,
        padding: style.paddingInline,
        bodyPadding: getComputedStyle(el.previousElementSibling!).paddingInline,
      };
    });
    assert.deepEqual(layout.widths, [layout.width, layout.width]);
    if (name !== "dialog") assert.equal(layout.padding, layout.bodyPadding);
    if (name === "dialog") {
      await page.setViewportSize({ width: 1280, height: 900 });
      assert.equal(await footer.evaluate(el => getComputedStyle(el).flexDirection), "row");
      const save = footer.getByRole("button", { name: "Save changes" });
      const lines = await save.evaluate(async el => {
        await document.fonts.ready;
        const range = document.createRange();
        range.selectNodeContents(el);
        return new Set(Array.from(range.getClientRects(), rect => rect.top)).size;
      });
      assert.equal(lines, 1, "Save changes should fit on one line with room to spare");
    }
    const custom = await footer.evaluate(el => {
      // Mirror cn() merging py-1 with DrawerFooter's default pt-0.
      el.classList.remove("pt-0");
      el.classList.add("px-2", "py-1");
      const buttons = Array.from(el.querySelectorAll(":scope > button"), button => {
        button.classList.add("w-32", "pl-2", "pr-8");
        const style = getComputedStyle(button);
        return [style.width, style.paddingLeft, style.paddingRight];
      });
      return [getComputedStyle(el).padding, ...buttons];
    });
    assert.deepEqual(custom, ["4px 8px", ["128px", "8px", "32px"], ["128px", "8px", "32px"]]);
    await footer.locator(`[data-slot=${name}-close]`).click();
    await footer.waitFor({ state: "hidden" });
  });
}

test("Drawer and Sheet use the same provider overlay as Dialog", async t => {
  const page = await open(t, "");
  for (const dark of [false, true]) {
    await choosePalette(page, "web", dark);
    const colors = await page.locator(".playground").evaluate(root => {
      const probe = root.appendChild(document.createElement("div"));
      probe.className = "bg-black/10 supports-backdrop-filter:backdrop-blur-xs";
      const result = ["dialog", "drawer", "sheet"].map(name => {
        probe.dataset.slot = name + "-overlay";
        return [getComputedStyle(probe).backgroundColor, getComputedStyle(probe).backdropFilter];
      });
      probe.remove();
      return result;
    });
    assert.deepEqual(colors, Array(3).fill([dark ? teamsDarkTheme.colorBackgroundOverlay : webLightTheme.colorBackgroundOverlay, "none"]));
  }
});

test("Toast and Sonner invert the entire notification using the live theme", async t => {
  for (const component of ["toast", "sonner"]) {
    const page = await open(t, "?component=" + component);
    for (const dark of [false, true]) {
      await choosePalette(page, "web", dark);
      await page.getByRole("button", { name: component === "toast" ? "Show toast" : "Show inverted", exact: true }).last().click();
      const notification = page.locator(component === "toast" ? "[data-slot=toast].fluent-toast-inverted" : "[data-sonner-toast].fluent-toast-inverted").last();
      await notification.waitFor();
      assert.equal(await notification.evaluate(el => getComputedStyle(el).borderRadius), SHADCN_FLUENT_RADIUS_TOKENS.borderRadiusXLarge);
      const colors = await notification.evaluate(el => {
        const probe = el.appendChild(document.createElement("i"));
        probe.style.color = "var(--colorNeutralForegroundInverted)";
        probe.style.background = "var(--colorNeutralBackgroundInverted)";
        const result = [getComputedStyle(el).backgroundColor === getComputedStyle(probe).backgroundColor,
          ...[el, el.querySelector("[data-description], [data-slot=toast-description]")!].map(node => getComputedStyle(node).color === getComputedStyle(probe).color)];
        probe.remove();
        return result;
      });
      assert.deepEqual(colors, [true, true, true], component);
      await page.reload();
    }
  }
});
