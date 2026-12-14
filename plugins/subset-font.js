// A Vite plugin that cuts a font down to what the page uses.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import subsetFont from "subset-font";

// Where the subsets are written, with the other tools' generated files.
const CACHE_DIR = "node_modules/.cache/subset-font";

/**
 * Vite plugin that makes a woff2 holding only the given characters, weights
 * and OpenType features of a font, when a build or the dev server starts.
 *
 * The page refers to the subset as `@subset-font/<name>`: in CSS url()s,
 * which Vite resolves like any other asset, giving it a hashed name in the
 * build; and in index.html, where this plugin puts in the URL that CSS got,
 * so a preload fetches the same file.
 *
 * A character the subset lacks is drawn in the next font of the CSS
 * font-family list.
 *
 * @param {object} options
 * @param {string} options.source Path to the full font, relative to Vite's root.
 * @param {string} options.name File name of the subset, such as inter.woff2.
 * @param {string} options.text Every character to keep.
 * @param {Record<string, number | {min: number, max: number}>} [options.axes]
 *   Variation axes to keep, by tag: a range, or one value to fix the axis at.
 * @param {string[]} [options.features] OpenType features to keep, by tag.
 * @returns {import("vite").Plugin}
 */
export function subsetFontFile({ source, name, text, axes, features }) {
  const ref = `@subset-font/${name}`;
  const output = `${CACHE_DIR}/${name}`;
  let root;
  let base;

  return {
    name: "subset-font",
    config(config) {
      const outputPath = path.resolve(config.root ?? "", output);
      return { resolve: { alias: [{ find: ref, replacement: outputPath }] } };
    },
    configResolved(config) {
      root = config.root;
      base = config.base;
    },
    async buildStart() {
      const sourcePath = path.resolve(root, source);
      const outputPath = path.resolve(root, output);
      this.addWatchFile(sourcePath);

      const font = await subsetFont(await readFile(sourcePath), text, {
        targetFormat: "woff2",
        variationAxes: axes,
        keepFeatures: features,
        noHinting: true,
        // The family and style names.
        preserveNameIds: [1, 2],
      });

      // An unchanged subset isn't rewritten, so the dev server sees no change.
      const current = await readFile(outputPath).catch(() => null);
      if (current?.equals(font)) return;
      await mkdir(path.dirname(outputPath), { recursive: true });
      await writeFile(outputPath, font);
    },
    transformIndexHtml: {
      // After Vite has emitted the CSS's assets, so the build's name is known.
      order: "post",
      handler(html, { bundle }) {
        if (!html.includes(ref)) return html;
        let file = output;
        if (bundle) {
          const asset = Object.values(bundle).find(
            (chunk) => chunk.type === "asset" && chunk.originalFileNames?.includes(output),
          );
          if (!asset) throw new Error(`${ref} is in index.html but no CSS url() uses it`);
          file = asset.fileName;
        }
        return html.replaceAll(ref, base + file);
      },
    },
  };
}
