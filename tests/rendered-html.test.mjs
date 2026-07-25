import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

test("builds a self-contained GitHub Pages site", async () => {
  const html = await readFile(new URL("../dist/index.html", import.meta.url), "utf8");

  assert.match(html, /<title>Kids Move &amp; Play<\/title>/i);
  assert.match(html, /src="\.\/assets\//i);
  assert.match(html, /href="\.\/assets\//i);
  await access(new URL("../dist/pose_landmarker_lite.task", import.meta.url));
  await access(
    new URL("../dist/wasm/vision_wasm_internal.wasm", import.meta.url),
  );
});
