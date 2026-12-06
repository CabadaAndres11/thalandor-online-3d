// Convert a "# %%" cell script into a Jupyter notebook for Google Colab.
// Usage: node tools/colab/make_notebook.mjs tools/colab/sprite_gen.py
import { readFileSync, writeFileSync } from "node:fs";
const src = process.argv[2];
const text = readFileSync(src, "utf8").replace(/\r\n/g, "\n");
const cells = [];
for (const block of text.split(/^# %%/m).filter((b) => b.trim())) {
  const md = block.startsWith(" [markdown]");
  const body = block.replace(/^ \[markdown\]/, "").replace(/^\n/, "").replace(/\n+$/, "");
  const lines = (md ? body.split("\n").map((l) => l.replace(/^# ?/, "")) : body.split("\n"));
  const source = lines.map((l, i) => (i < lines.length - 1 ? l + "\n" : l));
  cells.push(md ? { cell_type: "markdown", metadata: {}, source }
    : { cell_type: "code", metadata: {}, execution_count: null, outputs: [], source });
}
const nb = { nbformat: 4, nbformat_minor: 0, cells,
  metadata: { accelerator: "GPU", colab: { gpuType: "T4", provenance: [] },
    kernelspec: { name: "python3", display_name: "Python 3" }, language_info: { name: "python" } } };
writeFileSync(src.replace(/\.py$/, ".ipynb"), JSON.stringify(nb, null, 1));
console.log("notebook cells:", cells.length);
