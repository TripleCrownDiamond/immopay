import {existsSync, readFileSync} from "node:fs";
import {expect, it} from "vitest";

it("every footer link opens an existing page", () => {
  const links = [...readFileSync("src/components/site-footer.tsx", "utf8").matchAll(/\["(\/[^"#]*)(?:#[^"]*)?",/g)].map(match => match[1]!);
  expect(links).toEqual(expect.arrayContaining(["/mentions-legales", "/cgu", "/cgv", "/confidentialite", "/cookies"]));
  for (const link of links) expect(existsSync(`src/app${link === "/" ? "" : link}/page.tsx`), link).toBe(true);
});
