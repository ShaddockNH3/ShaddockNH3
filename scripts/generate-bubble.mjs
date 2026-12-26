#!/usr/bin/env node
/**
 * 生成指向右侧立绘的对话气泡 SVG（v2 软樱奶白 / 暗梅樱夜，双语标签版）。
 * 输出：bubble-light.svg / bubble-dark.svg / bubble-zh-light.svg / bubble-zh-dark.svg
 */

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { buildSparkle } from "./lib/sakura-svg.mjs";
import { assertValidSvg } from "./lib/svg-utils.mjs";
import { SAKURA_PALETTES } from "./lib/theme.mjs";

const QUOTE = "Voyage Evermore, Starlit Dawn";

/**
 * 渲染单版指向右侧角色的对话气泡 SVG。
 *
 * @param {"light" | "dark"} variant
 * @param {"en" | "zh"} [lang]
 * @returns {string}
 */
export function buildBubbleSvg(variant = "light", lang = "en") {
  const p = SAKURA_PALETTES[variant];
  if (!p) {
    throw new Error(`未知气泡主题变体: ${variant}`);
  }

  const label = lang === "zh" ? "阿蒂利奥" : "Attilio";
  const width = lang === "zh" ? 372 : 352;
  const height = 46;
  const rectW = width - 14;
  const textX = lang === "zh" ? 18 : 16;

  const bubblePath = [
    `M12,3`,
    `H${rectW - 10}`,
    `Q${rectW},3 ${rectW},13`,
    `V17`,
    `L${width - 3},23`,
    `L${rectW},29`,
    `V33`,
    `Q${rectW},43 ${rectW - 10},43`,
    `H12`,
    `Q2,43 2,33`,
    `V13`,
    `Q2,3 12,3`,
    "Z",
  ].join(" ");

  const svg =
    `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label='${label}: "${QUOTE}"'>` +
    `<path d="${bubblePath}" fill="${p.bubbleBg}" stroke="${p.bubbleBorder}" stroke-width="1.2"/>` +
    buildSparkle(rectW - 18, 22, 5.2, p.starColor) +
    `<text x="${textX}" y="27.5" font-family="'SF Pro Rounded',ui-rounded,'Hiragino Maru Gothic ProN','Quicksand','Avenir Next','Segoe UI','PingFang SC','Microsoft YaHei',sans-serif" font-size="13.5">` +
    `<tspan font-weight="600" fill="${p.bubbleLabel}">${label}: </tspan>` +
    `<tspan font-weight="400" fill="${p.bubbleText}">"${QUOTE}"</tspan>` +
    `</text>` +
    `</svg>`;

  assertValidSvg(svg, `bubble-${lang}-${variant}`);
  return svg;
}

async function main() {
  const outDir = process.env.OUT_DIR || "assets";
  await mkdir(outDir, { recursive: true });
  const targets = [
    { file: "bubble-light.svg", variant: "light", lang: "en" },
    { file: "bubble-dark.svg", variant: "dark", lang: "en" },
    { file: "bubble-zh-light.svg", variant: "light", lang: "zh" },
    { file: "bubble-zh-dark.svg", variant: "dark", lang: "zh" },
  ];
  for (const { file, variant, lang } of targets) {
    const outPath = join(outDir, file);
    await writeFile(outPath, buildBubbleSvg(variant, lang), "utf8");
    console.log(`已写入 ${outPath}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
