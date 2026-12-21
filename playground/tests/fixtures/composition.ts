import { cn } from "cn";

// Keep Nova's layout classes, including variants that survive cn() merging.
const head = "h-10 px-2 text-left align-middle font-medium whitespace-nowrap [&:has([role=checkbox])]:pr-0";
const cell = "p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0";
function table(padding: string, size?: string) {
  const classes = cn("peer relative flex size-4 shrink-0 items-center justify-center border after:absolute after:-inset-x-3 after:-inset-y-2", padding && "mx-auto", size);
  const column = padding && "w-11 overflow-hidden";
  const checkbox = `<span role="checkbox" data-slot="checkbox" aria-checked="false" tabindex="0" class="${classes}"></span>`;
  return `<table data-slot="table" class="w-full">
    <thead data-slot="table-header"><tr data-slot="table-row">
      <th data-slot="table-head" class="${cn(head, column, padding)}">${checkbox}</th>
      <th data-slot="table-head" aria-sort="none" class="${cn(head, "md:h-12")}">
        <button data-slot="button" class="group/button inline-flex h-8 md:h-10">Name</button>
      </th>
    </tr></thead>
    <tbody data-slot="table-body"><tr data-slot="table-row">
      <td data-slot="table-cell" class="${cn(cell, column, padding)}">${checkbox}</td>
      <td data-slot="table-cell" class="${cn(cell, "md:py-3")}">Order</td>
    </tr></tbody>
  </table>`;
}

const tables = [
  table("p-4"), table("ps-3"), table("p-0", "size-6"), table(""),
].join("");
// Keep Nova's minimum width until the popup would exceed its positioner.
const menus = [
  ["context-menu-content", "min-w-[min(var(--available-width),9rem)]", "w-40 md:min-w-80"],
  ["menubar-content", "min-w-[min(var(--available-width),9rem)]", "w-48 md:min-w-56"],
  ["dropdown-menu-content", "w-(--anchor-width) min-w-[min(var(--available-width),8rem)]", "md:min-w-64"],
  ["context-menu-sub-content", "min-w-[min(var(--available-width),9rem)]", "w-40 md:min-w-52"],
  ["menubar-sub-content", "w-auto min-w-[min(var(--available-width),8rem)]", "md:min-w-56"],
  ["dropdown-menu-sub-content", "w-auto min-w-[min(var(--available-width),96px)]", "md:min-w-64"],
  ["select-content", "w-(--anchor-width) min-w-[min(var(--available-width),9rem)]", "md:min-w-52"],
  ["combobox-content", "w-(--anchor-width) min-w-[min(var(--available-width),calc(var(--anchor-width)+--spacing(7)))]", "md:min-w-64"],
].map(([slot, mobile, desktop]) =>
  `<div style="width:fit-content"><div data-slot="${slot}" class="${cn("p-1 overflow-x-hidden max-w-(--available-width)", mobile, desktop)}">Edit</div></div>`).join("");
export const outside = `<aside class="md:fluent">
  <div data-slot="dialog-footer"><button class="group/button h-8 block">One<br>Two<br>Three</button></div>
  <div data-scope>
    <div data-slot="input-group" class="has-[>[data-align=inline-start]]:[&>input]:pl-1.5">
      <div data-slot="input-group-addon" data-align="inline-start" class="pl-2 md:ps-4"></div>
      <input data-slot="input-group-control" class="px-2.5">
    </div>
  </div>
</aside>`;
const directionProbe = `
  <div data-slot="button-group">
    <button data-slot="button" class="rounded-s-lg">One</button>
    <button data-slot="button" class="rounded-e-lg!">Two</button>
  </div>
  <div data-slot="breadcrumb-list">
    <span data-slot="breadcrumb-separator" class="[&>svg]:size-3.5 [&>svg:dir(rtl)]:-scale-x-100"><svg></svg></span>
  </div>
  <div data-slot="table-head" class="text-left">Name</div>
`;
export const html = `${tables}<section style="--anchor-width:96px">${menus}</section>
  <div dir="rtl" lang="en"><div id="direction" dir="ltr" lang="ar"><div class="fluent">${directionProbe}</div></div></div>`;

export const manual = `<div dir="rtl"><div id="manual" class="fluent" dir="ltr">${directionProbe}</div></div>`;

function paginationArrows(iconOnly: boolean, padding = "") {
  const size = iconOnly ? "size-8" : "h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2";
  return ["Previous", "Next"].map((text, index) => {
    const classes = cn("group/button inline-flex items-center justify-center border aria-expanded:bg-muted [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4", size,
      cn(index ? "pr-1.5!" : "pl-1.5!", padding), "aria-disabled:text-(--colorNeutralForegroundDisabled)");
    const arrow = `<svg class="rtl:-scale-x-100" data-icon="${index ? "inline-end" : "inline-start"}"></svg>`;
    const label = `<span class="hidden sm:block">${iconOnly ? "" : text}</span>`;
    return `<a data-slot="pagination-link" class="${classes}" aria-disabled="${!index}">${index ? label + arrow : arrow + label}</a>`;
  }).join("");
}
export const pagination = `<nav class="fluent">
  ${paginationArrows(true)}${paginationArrows(false)}
  ${paginationArrows(true, "px-1! sm:px-2!")}${paginationArrows(false, "pl-4 pr-4")}
  <span style="color:var(--colorNeutralForegroundDisabled)"></span>
</nav><nav>${paginationArrows(true)}${paginationArrows(false)}</nav>`;

export const boundaries = ["", "data-token-boundary", 'class="fui-FluentProvider"'];
export const primaryButtons = `<main class="fluent" style="--colorBrandBackground:#123456">
  ${boundaries.map(boundary => `
    <div ${boundary} style="--colorBrandBackground:#345678;--colorBrandBackgroundHover:#456789;--colorBrandBackgroundPressed:#56789a">
      <button data-slot="button" class="group/button inline-flex transition-all bg-primary text-primary-foreground hover:bg-primary/80">Save</button>
    </div>`).join("")}
</main>`;

// Keep these isolated from the Playground and exercise Nova's actual cursor utilities.
export const controls = `
  <div class="fluent">
    <section id="actions">
      <button data-slot="dialog-close">Close</button><a href="#target">Link</a>
      <select><option>Item</option></select><input type="file">
      <input type="checkbox" id="agree"><label for="agree">Agree</label>
      <label><input type="radio">Plan</label>
      <button data-readonly="false" contenteditable="false">Edit</button>
      <div data-slot="slider"><span data-slot="slider-thumb"></span></div>
      <div class="cursor-text" role="button">More</div>
      ${["button", "checkbox", "switch", "radio", "tab", "link", "combobox"].map(role =>
        `<span role="${role}"></span>`).join("")}
      ${["menuitem", "menuitemcheckbox", "menuitemradio", "option"].map(role =>
        `<div role="${role}" data-disabled="false" class="cursor-default"></div>`).join("")}
    </section>
    <div data-slot="field">
      <div data-slot="field-content"><label for="date">Date</label></div>
      <button id="date" data-slot="popover-trigger">Choose</button>
    </div>
    <section id="other">
      <button class="cursor-wait">Busy</button><button class="cursor-ew-resize">Resize</button>
      <button draggable="true" class="cursor-grab">Move</button>
      <button class="cursor-default">Cancel</button>
      <label class="cursor-wait"><input type="checkbox">Saving</label>
      <input role="combobox"><textarea></textarea><div data-slot="context-menu-trigger"></div>
    </section>
    <section id="inactive">
      <button disabled>Disabled</button><button aria-disabled="true">Unavailable</button>
      <fieldset disabled><button>Disabled child</button></fieldset>
      <div inert><button>Inert</button></div>
      <div aria-disabled="true"><button>Unavailable child</button></div>
      <button inert>Inert action</button>
      <div inert><div class="fluent"><div role="menuitem" class="cursor-default">Move</div></div></div>
      <div aria-disabled="true"><span role="button" class="cursor-text">More</span></div>
      <div role="button" class="cursor-text" data-readonly>Read only</div>
      <button draggable="true">Drag</button><span role="button" contenteditable>Edit</span>
      <a href="#disabled" aria-disabled="true">Unavailable</a>
      <label><input type="checkbox" aria-disabled="true">Unavailable choice</label>
      <label><span role="switch" data-readonly></span><input type="checkbox" hidden>Read only</label>
      <span role="switch" aria-readonly="true"></span><input type="checkbox" id="locked" hidden>
      <label for="locked">Locked</label>
      <div data-slot="field">
        <label for="fixed">Fixed</label><button id="fixed" data-slot="select-trigger" aria-readonly="true"></button>
      </div>
      <div role="option" data-disabled="true" class="cursor-default"></div>
      <label><input type="radio" disabled>Disabled choice</label>
      <span data-slot="select-scroll-up-button" class="cursor-default"></span>
      <div data-slot="card" tabindex="0"></div>
    </section>
  </div>
  <aside><button>Nova</button><input role="combobox"><textarea></textarea></aside>`;

export const states = `<main class="fluent" style="
    --colorNeutralForeground4:#111; --colorNeutralForegroundDisabled:#222;
    --colorNeutralForeground1Selected:#333; --colorNeutralForeground2Selected:#444;
    --colorNeutralBackground1Selected:#555; --colorNeutralBackground2Selected:#666">
    <button data-slot="select-trigger" class="data-placeholder:text-muted-foreground" data-placeholder>Choose</button>
    <div data-slot="card" class="has-checked:bg-(--colorNeutralBackground1Selected) has-checked:text-(--colorNeutralForeground1Selected)"><input type="checkbox" checked>Default</div>
    <div data-slot="card" class="has-checked:bg-(--colorNeutralBackground2Selected) has-checked:text-(--colorNeutralForeground2Selected)"><input type="checkbox" checked>Alternative</div>
  </main>`;

export const fields = `
  <div data-slot="field" data-orientation="vertical" class="flex flex-col gap-2 md:gap-6">
    <label data-slot="label" class="flex text-sm leading-none font-medium md:font-bold md:leading-8">Name</label>
    <input data-slot="input" class="px-2.5 md:px-6">
    <p data-slot="field-description" class="text-sm leading-normal nth-last-2:-mt-1 md:text-lg md:leading-8">Hint</p>
    <div data-slot="field-error" class="text-sm">Error</div>
  </div>
  <div data-slot="field" data-orientation="horizontal" class="flex gap-2">
    <label data-slot="field-label" class="text-sm leading-snug font-medium">Choice</label>
    <div data-slot="field-content" class="flex flex-col gap-0.5">
      <p data-slot="field-description" class="text-sm leading-normal">Details</p>
    </div>
  </div>
  <div data-slot="questionnaire-error" class="mt-2 text-sm">Required</div>`;

export const partial = `
  <div data-slot="field" class="${cn("flex gap-2", "gap-y-1 md:gap-2")}"></div>
  <div data-slot="alert-dialog-content" class="${cn("grid p-4", "py-0 md:p-4")}">
    <div data-slot="alert-dialog-footer" class="${cn("flex p-4", "px-1 md:p-4")}"></div>
  </div>
  <div data-slot="alert" class="${cn("grid gap-0.5", "gap-x-4")}">
    <div data-slot="alert-action" class="absolute">Action</div>
  </div>
  <div data-slot="input-group" class="has-[>[data-align=inline-start]]:[&>input]:pl-1.5">
    <span data-align="inline-start">@</span><input class="${cn("px-2.5", "pr-8 md:px-2.5")}">
  </div>
  <div data-slot="input-group" class="has-[>[data-align=inline-end]]:[&>input]:pr-1.5">
    <input class="${cn("px-2.5", "pl-8 md:px-2.5")}"><span data-align="inline-end">kg</span>
  </div>`;
