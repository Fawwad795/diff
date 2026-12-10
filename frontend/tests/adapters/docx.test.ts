// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";

import { extractUnits } from "../../src/adapters/docx";

function fragment(html: string): HTMLElement {
  const root = document.createElement("div");

  root.innerHTML = html;

  return root;
}

describe("extractUnits", () => {
  const root = fragment(`
    <section class="docx"><article>
      <p><span>Course   outline</span></p>
      <p></p>
      <p>  Week 1:  intro </p>
      <table><tbody>
        <tr><td>Mon</td><td>Math</td></tr>
        <tr><td>Tue</td><td><p>Physics</p><p>Lab</p></td></tr>
        <tr><td></td><td> </td></tr>
        <tr><td>Wed</td><td>Chemistry</td></tr>
      </tbody></table>
    </article></section>`);

  const units = extractUnits(root);

  it("returns paragraphs and table rows in document order, skipping empty ones", () => {
    expect(units.map((u) => u.text)).toEqual([
      "Course outline",
      "Week 1: intro",
      "Mon\tMath",
      "Tue\tPhysics Lab",
      "Wed\tChemistry",
    ]);
  });

  it("joins a row's cell texts with tabs", () => {
    expect(units[2].key).toBe("Mon\tMath");
  });

  it("anchors each unit to its drawn element", () => {
    expect(units[0].anchor.el.tagName).toBe("P");
    expect(units[2].anchor.el.tagName).toBe("TR");
  });

  it("gives 2 paragraphs and a 3-row table exactly 5 units", () => {
    const small = fragment(`
      <p>One</p><p>Two</p>
      <table><tr><td>a</td></tr><tr><td>b</td></tr><tr><td>c</td></tr></table>`);

    expect(extractUnits(small)).toHaveLength(5);
  });

  it("tells apart paragraphs with the same text but different images", () => {
    const [first, second] = extractUnits(
      fragment(`
        <p>Figure <img src="data:image/png;base64,AAA"></p>
        <p>Figure <img src="data:image/png;base64,BBB"></p>`),
    );

    expect(first.text).toBe(second.text);
    expect(first.key).not.toBe(second.key);
  });

  it("keeps a paragraph that holds only an image", () => {
    const units = extractUnits(fragment(`<p><img src="x.png"></p>`));

    expect(units).toHaveLength(1);
    expect(units[0].key).toBe("x.png");
  });

  it("does not take rows of a nested table as rows of the outer one", () => {
    const units = extractUnits(
      fragment(`
        <table><tr><td>outer
          <table><tr><td>inner</td></tr></table>
        </td></tr></table>`),
    );

    expect(units).toHaveLength(1);
  });
});
