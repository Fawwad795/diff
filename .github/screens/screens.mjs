// Temporary: screenshots and checks for the final polish pass (#54).
// Runs in CI only, where Chrome is installed. Removed before the pull request.

import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const BASE = process.env.BASE ?? "http://localhost:4173/diff/";
const OUT = resolve(process.env.OUT ?? "shots");
const SAMPLES = resolve(process.env.SAMPLES ?? "frontend/public/samples");
const ONLY = process.env.ONLY ? process.env.ONLY.split(",") : null;

const SIZES = process.env.SIZES
  ? process.env.SIZES.split(",").map((s) => s.split("x").map(Number))
  : [
      [390, 844],
      [768, 1024],
      [1366, 768],
      [1920, 1080],
    ];

/** What the PDF canvases hold: size, place and how many pixels are not white. */
function canvasStats() {
  return [...document.querySelectorAll(".pdf-page canvas")]
    .slice(0, 4)
    .map((c) => {
      let inked = -1;

      try {
        const data = c
          .getContext("2d")
          .getImageData(0, 0, c.width, c.height).data;

        inked = 0;
        for (let i = 0; i < data.length; i += 4 * 13) {
          if (data[i + 3] > 0 && data[i] < 200) inked++;
        }
      } catch (e) {
        inked = String(e).slice(0, 80);
      }

      return {
        w: c.width,
        h: c.height,
        top: Math.round(c.getBoundingClientRect().top),
        inked,
      };
    });
}
const THEMES = ["light", "dark"];

mkdirSync(OUT, { recursive: true });

async function ready() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(BASE);

      if (r.ok) return;
    } catch {
      // not yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("preview server did not start");
}

async function openSample(page, label) {
  await page.getByRole("button", { name: "Try a sample" }).click();
  await page.getByRole("menuitem", { name: label }).click();
  await page
    .locator('[role="toolbar"][aria-label="Changes"]')
    .waitFor({ timeout: 30000 });
  await page.waitForTimeout(400);
}

async function waitPdf(page) {
  await page
    .waitForFunction(
      () => {
        // A canvas is 300 wide until its page has been copied onto it.
        const shown = [...document.querySelectorAll(".pdf-page canvas")].filter(
          (c) => c.getBoundingClientRect().top < window.innerHeight,
        );

        return shown.length > 0 && shown.every((c) => c.width !== 300);
      },
      null,
      { timeout: 30000 },
    )
    .catch(() => {});
  await page.waitForTimeout(1800);
}

const SCENARIOS = {
  upload: async () => {},
  "upload-files": async (page) => {
    const inputs = page.locator('input[type="file"]');

    await inputs.nth(0).setInputFiles(`${SAMPLES}/datesheet-old.txt`);
    await inputs.nth(1).setInputFiles(`${SAMPLES}/datesheet-new.txt`);
  },
  "upload-error": async (page) => {
    const inputs = page.locator('input[type="file"]');

    await inputs.nth(0).setInputFiles(`${SAMPLES}/datesheet-old.txt`);
    await inputs.nth(1).setInputFiles(`${SAMPLES}/outline-new.pdf`);
  },
  "samples-menu": async (page) => {
    await page.getByRole("button", { name: "Try a sample" }).click();
    await page.waitForTimeout(400);
  },
  text: async (page) => openSample(page, "Date sheet (text)"),
  "text-next": async (page) => {
    await openSample(page, "Date sheet (text)");
    await page.keyboard.press("j");
    await page.keyboard.press("j");
    await page.waitForTimeout(500);
  },
  "docx-datesheet": async (page) => {
    await openSample(page, "Date sheet (Word)");
    await page.waitForTimeout(600);
  },
  "docx-outline": async (page) => {
    await openSample(page, "Course outline (Word)");
    await page.waitForTimeout(600);
  },
  "pdf-inline": async (page) => {
    await openSample(page, "Date sheet (PDF)");
    await waitPdf(page);
  },
  "pdf-outline": async (page) => {
    await openSample(page, "Course outline (PDF)");
    await waitPdf(page);
  },
  "pdf-sbs": async (page) => {
    await openSample(page, "Two-column pages (PDF)");
    await page.getByRole("radio", { name: "Side by side" }).click().catch(
      async () => page.getByRole("button", { name: "Side by side" }).click(),
    );
    await waitPdf(page);
  },
  explain: async (page) => {
    await page.getByRole("tab", { name: "Explain" }).click();
    await page.waitForTimeout(300);
  },
  "explain-mid": async (page) => {
    await page.getByRole("tab", { name: "Explain" }).click();
    const next = page.getByRole("button", { name: /Next/ });

    for (let i = 0; i < 14; i++) await next.click();
    await page.waitForTimeout(300);
  },
  "explain-end": async (page) => {
    await page.getByRole("tab", { name: "Explain" }).click();
    await page.locator('input[type="range"]').focus();
    await page.keyboard.press("End");
    await page.locator("body").click({ position: { x: 2, y: 300 } });
    await page.waitForTimeout(300);
  },
  "explain-files": async (page) => {
    await openSample(page, "Date sheet (text)");
    await page.getByRole("tab", { name: "Explain" }).click();
    await page.waitForTimeout(600);
    await page.locator('input[type="range"]').focus();
    await page.keyboard.press("End");
    await page.locator("body").click({ position: { x: 2, y: 300 } });
    await page.waitForTimeout(300);
  },
  "no-changes": async (page) => {
    const inputs = page.locator('input[type="file"]');

    await inputs.nth(0).setInputFiles(`${SAMPLES}/datesheet-old.txt`);
    await inputs.nth(1).setInputFiles(`${SAMPLES}/datesheet-old.txt`);
    await page.getByRole("button", { name: "Compare", exact: true }).click();
    await page.getByText("No changes found").waitFor({ timeout: 30000 });
    await page.waitForTimeout(400);
  },
  "no-changes-pdf": async (page) => {
    const inputs = page.locator('input[type="file"]');

    await inputs.nth(0).setInputFiles(`${SAMPLES}/outline-new.pdf`);
    await inputs.nth(1).setInputFiles(`${SAMPLES}/outline-new.pdf`);
    await page.getByRole("button", { name: "Compare", exact: true }).click();
    await page.getByText("No changes found").waitFor({ timeout: 30000 });
    await waitPdf(page);
  },
  // Holds the sample files back so the "Reading files" notice stays up.
  loading: async (page) => {
    await page.route(/\/samples\//, async (route) => {
      await new Promise((r) => setTimeout(r, 8000));
      await route.continue();
    });
    await page.getByRole("button", { name: "Try a sample" }).click();
    await page.getByRole("menuitem", { name: "Date sheet (PDF)" }).click();
    await page.getByText("Reading files").waitFor({ timeout: 5000 });
    await page.waitForTimeout(300);
  },
  // The tab icons the page links to, drawn large and small on the page's
  // background, with whether each one loads.
  icons: async (page) => {
    const links = await page.evaluate(() =>
      [...document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]')].map(
        (l) => l.href,
      ),
    );
    const status = [];

    for (const href of links) {
      const res = await page.request.get(href);

      status.push(`${res.status()} ${href}`);
    }
    await page.evaluate((hrefs) => {
      document.body.innerHTML = `<div style="display:flex;flex-direction:column;gap:24px;padding:24px">${hrefs
        .map(
          (h) => `<div style="display:flex;align-items:center;gap:24px">
            <img src="${h}" width="16" height="16"><img src="${h}" width="32" height="32">
            <img src="${h}" width="128" height="128"><span>${h.split("/").pop()}</span></div>`,
        )
        .join("")}</div>`;
    }, links);
    await page.waitForTimeout(500);
    page.iconStatus = status;
  },
};

const FOCUS_SCENARIOS = ["upload", "upload-files", "text", "pdf-sbs", "explain"];

const INTERACTIVE =
  'button, a[href], [role="button"], [role="tab"], [role="menuitem"], [role="radio"], [role="switch"], input:not([type="hidden"]):not([type="file"]), select, textarea, summary, [tabindex]:not([tabindex="-1"])';

/** Checks that run in the page: sideways overflow, targets, radii. */
function pageChecks(selector) {
  const out = { overflow: null, smallTargets: [], radii: {} };
  const doc = document.documentElement;
  const vw = window.innerWidth;
  const describe = (el) => {
    const name =
      el.getAttribute("aria-label") ||
      (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 40);

    return `${el.tagName.toLowerCase()}${el.getAttribute("role") ? `[${el.getAttribute("role")}]` : ""}${el.className && typeof el.className === "string" ? "." + el.className.split(/\s+/).slice(0, 4).join(".") : ""} "${name}"`;
  };
  const clipped = (el) => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      const s = getComputedStyle(p);

      if (["auto", "scroll", "hidden", "clip"].includes(s.overflowX)) return true;
    }

    return false;
  };

  if (doc.scrollWidth > vw + 1) {
    const offenders = [];

    for (const el of document.querySelectorAll("body *")) {
      const r = el.getBoundingClientRect();

      if (r.width > 0 && r.right > vw + 1 && !clipped(el)) {
        offenders.push({ el: describe(el), right: Math.round(r.right) });
      }
    }
    out.overflow = {
      scrollWidth: doc.scrollWidth,
      viewport: vw,
      offenders: offenders.slice(0, 8),
    };
  }

  for (const el of document.querySelectorAll(selector)) {
    const r = el.getBoundingClientRect();

    if (r.width === 0 || r.height === 0) continue;
    if (r.height < 32 || r.width < 32) {
      out.smallTargets.push(`${describe(el)} ${Math.round(r.width)}x${Math.round(r.height)}`);
    }
  }

  for (const el of document.querySelectorAll("body *")) {
    const s = getComputedStyle(el);
    const radius = s.borderTopLeftRadius;

    if (radius === "0px" || !radius) continue;
    const r = el.getBoundingClientRect();

    if (r.width === 0) continue;
    const key = `${el.tagName.toLowerCase()}${el.getAttribute("role") ? `[${el.getAttribute("role")}]` : ""}`;
    const bucket = (out.radii[key] ??= {});

    bucket[radius] = (bucket[radius] ?? 0) + 1;
  }

  return out;
}

/** Hover and cursor audit: every visible control, hovered one by one. */
async function hoverAudit(page) {
  const handles = await page.locator(INTERACTIVE).elementHandles();
  const results = [];
  const props = [
    "backgroundColor",
    "color",
    "borderColor",
    "opacity",
    "boxShadow",
    "outlineColor",
    "textDecorationLine",
    "transform",
  ];

  for (const h of handles) {
    const info = await h.evaluate((el, props) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      const style = Object.fromEntries(props.map((p) => [p, s[p]]));

      return {
        visible: r.width > 0 && r.height > 0 && s.visibility !== "hidden",
        name: (el.getAttribute("aria-label") || el.textContent || "")
          .trim()
          .replace(/\s+/g, " ")
          .slice(0, 40),
        tag: el.tagName.toLowerCase(),
        role: el.getAttribute("role"),
        disabled:
          el.disabled === true ||
          el.getAttribute("aria-disabled") === "true" ||
          el.getAttribute("data-disabled") === "true",
        transition: s.transitionDuration + " " + s.transitionProperty.slice(0, 60),
        style,
      };
    }, props);

    if (!info.visible) continue;
    await page.mouse.move(1, 1);
    await page.waitForTimeout(60);
    const before = await h.evaluate((el, props) => {
      const s = getComputedStyle(el);

      return Object.fromEntries(props.map((p) => [p, s[p]]));
    }, props);

    try {
      await h.hover({ timeout: 1500, force: true });
    } catch {
      results.push({ ...info, error: "could not hover" });
      continue;
    }
    await page.waitForTimeout(260);
    const after = await h.evaluate((el, props) => {
      const s = getComputedStyle(el);

      return {
        cursor: s.cursor,
        style: Object.fromEntries(props.map((p) => [p, s[p]])),
      };
    }, props);
    const changed = props.filter((p) => before[p] !== after.style[p]);

    results.push({
      name: info.name,
      tag: info.tag,
      role: info.role,
      disabled: info.disabled,
      cursor: after.cursor,
      changed,
      transition: info.transition,
    });
  }
  await page.mouse.move(1, 1);

  return results;
}

/** Tabs through the page and records whether each stop shows a focus ring. */
async function focusAudit(page, name) {
  await page.evaluate(() => {
    document.activeElement?.blur?.();
    window.scrollTo(0, 0);
  });
  // Clicking an empty spot in the header moves the place Tab starts from to
  // the top of the page.
  await page.mouse.click(1, 1);
  await page.mouse.move(1, 1);
  const stops = [];
  const clips = [];

  for (let i = 0; i < 40; i++) {
    await page.keyboard.press("Tab");
    await page.waitForTimeout(180);
    const stop = await page.evaluate(() => {
      const el = document.activeElement;

      if (!el || el === document.body) return null;
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();

      return {
        name: (el.getAttribute("aria-label") || el.textContent || "")
          .trim()
          .replace(/\s+/g, " ")
          .slice(0, 40),
        tag: el.tagName.toLowerCase(),
        role: el.getAttribute("role"),
        outline: `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}`,
        boxShadow: s.boxShadow,
        rect: { x: r.x, y: r.y, width: r.width, height: r.height },
        id: el.outerHTML.slice(0, 120),
      };
    });

    if (!stop) break;
    if (stops.length && stops[0].id === stop.id) break; // wrapped round
    stops.push(stop);
    const pad = 10;
    const vp = page.viewportSize();
    const x = Math.max(0, stop.rect.x - pad);
    const y = Math.max(0, stop.rect.y - pad);
    const w = Math.min(vp.width - x, stop.rect.width + pad * 2);
    const h = Math.min(vp.height - y, stop.rect.height + pad * 2);

    if (w > 4 && h > 4 && stop.rect.y >= 0 && stop.rect.y < vp.height) {
      const file = `${OUT}/focus-${name}-${String(i).padStart(2, "0")}.png`;

      await page.screenshot({ path: file, clip: { x, y, width: w, height: h } });
      clips.push(file);
    }
  }

  return stops.map(({ id, ...rest }) => rest);
}

async function run() {
  await ready();
  const browser = await chromium.launch({
    executablePath: process.env.CHROME ?? "/usr/bin/google-chrome",
  });
  const report = {};
  const combos = [];

  for (const theme of THEMES) for (const size of SIZES) combos.push([theme, size]);

  const work = async ([theme, [width, height]]) => {
    const context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: 1,
      colorScheme: theme,
      reducedMotion: "no-preference",
    });

    await context.addInitScript((t) => {
      localStorage.setItem("heroui-theme", t);
    }, theme);

    for (const [name, act] of Object.entries(SCENARIOS)) {
      if (ONLY && !ONLY.includes(name)) continue;
      const page = await context.newPage();
      const errors = [];
      const logs = [];

      page.on("pageerror", (e) => errors.push(String(e).slice(0, 300)));
      page.on("console", (m) => {
        logs.push(`${m.type()}: ${m.text().slice(0, 200)}`);
        if (m.type() === "error") errors.push(m.text().slice(0, 300));
      });
      const key = `${theme}-${width}-${name}`;

      try {
        await page.goto(BASE, { waitUntil: "networkidle" });
        const started = Date.now();

        await act(page);
        let pdf;

        if (process.env.PDFDEBUG && name.startsWith("pdf")) {
          pdf = { actMs: Date.now() - started, before: await page.evaluate(canvasStats) };
          await page.waitForTimeout(6000);
          pdf.after6s = await page.evaluate(canvasStats);
          pdf.dpr = await page.evaluate(() => window.devicePixelRatio);
        }
        const checks = await page.evaluate(pageChecks, INTERACTIVE);
        const fullHeight = await page.evaluate(
          () => document.documentElement.scrollHeight,
        );
        const cap = width <= 768 ? 2600 : 2000;

        await page.screenshot({
          path: `${OUT}/${key}.jpg`,
          type: "jpeg",
          quality: 72,
          // A full-page capture can show drawn PDF canvases as blank, so the
          // PDF views are taken as one window only.
          ...(name.startsWith("pdf")
            ? {}
            : {
                fullPage: true,
                clip: { x: 0, y: 0, width, height: Math.min(fullHeight, cap) },
              }),
        });
        report[key] = {
          ...checks,
          errors,
          ...(pdf ? { pdf } : {}),
          ...(page.iconStatus ? { icons: page.iconStatus } : {}),
        };
        if (pdf) {
          report[key].afterShot = await page.evaluate(canvasStats);
          report[key].log = logs.slice(0, 30);
        }

        if (width === 1366 && !["samples-menu", "icons"].includes(name)) {
          report[key].hover = await hoverAudit(page);
        }
        if (
          FOCUS_SCENARIOS.includes(name) &&
          (width === 1366 || (width === 390 && theme === "light"))
        ) {
          report[key].focus = await focusAudit(page, key);
        }
      } catch (error) {
        report[key] = { failed: String(error).slice(0, 500), errors };
        await page
          .screenshot({ path: `${OUT}/${key}-FAILED.jpg`, type: "jpeg" })
          .catch(() => {});
      }
      await page.close();
    }
    await context.close();
  };

  // Four at a time.
  for (let i = 0; i < combos.length; i += 4) {
    await Promise.all(combos.slice(i, i + 4).map(work));
  }
  await browser.close();
  writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 1));
  console.log("done", Object.keys(report).length);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
