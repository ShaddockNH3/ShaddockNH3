#!/usr/bin/env node
/**
 * 为 Platane/snk 生成的贪吃蛇 SVG 注入圣诞主题视觉元素（纯 SVG + CSS 动画）：
 * - 顶部加出留白带，挂载松枝彩灯串（红/绿/金/冰蓝交替闪烁）
 * - 两侧角落点缀几何小圣诞树（带金星与彩球）
 * - 全局轻柔飘雪动画（按明暗主题自动适配雪花可见度）
 *
 * 环境变量：
 *   OUT_DIR   贪吃蛇 SVG 所在目录（默认 dist）
 */

import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import {
  appendBeforeClosingSvg,
  assertValidSvg,
  parseSvgViewBox,
  rewriteSvgViewBox,
} from "./lib/svg-utils.mjs";
import {
  XMAS_PALETTES,
  buildGarland,
  buildMiniTree,
  buildSnowflakes,
  buildXmasAnimationCss,
} from "./lib/xmas-svg.mjs";

const HEADER_PAD = 16;

/**
 * 将圣诞装饰注入贪吃蛇 SVG（幂等操作：已装饰过会直接返回原文）。
 *
 * @param {string} svg
 * @param {"light" | "dark"} variant
 * @returns {string}
 */
export function decorateSnakeSvg(svg, variant = "light") {
  assertValidSvg(svg, "原始贪吃蛇");

  if (svg.includes('data-xmas-decorated="true"')) {
    return svg;
  }

  const palette = XMAS_PALETTES[variant];
  if (!palette) {
    throw new Error(`未知圣诞主题变体: ${variant}`);
  }

  const box = parseSvgViewBox(svg);
  const nextBox = {
    minX: box.minX,
    minY: box.minY - HEADER_PAD,
    width: box.width,
    height: box.height + HEADER_PAD,
  };

  let out = rewriteSvgViewBox(svg, nextBox, box.height);
  out = out.replace(/<svg\b([^>]*)>/i, '<svg$1 data-xmas-decorated="true">');

  const clipId = `xmas-clip-${variant}`;
  const leftEdge = nextBox.minX + 26;
  const rightEdge = nextBox.minX + nextBox.width - 26;
  const bulbCount = Math.max(10, Math.min(20, Math.floor((rightEdge - leftEdge) / 46)));
  const treeY = nextBox.minY + 7;

  const decoration =
    `<defs><clipPath id="${clipId}"><rect x="${nextBox.minX}" y="${nextBox.minY}" width="${nextBox.width}" height="${nextBox.height}"/></clipPath></defs>` +
    `<style>${buildXmasAnimationCss(nextBox.height + 16)}</style>` +
    `<g class="xmas-decorations" clip-path="url(#${clipId})" aria-hidden="true">` +
    `<g class="xmas-header">` +
    buildGarland({
      leftX: leftEdge,
      rightX: rightEdge,
      topY: nextBox.minY + 6,
      sag: 8,
      bulbCount,
      palette,
    }) +
    buildMiniTree(Number((nextBox.minX + 12).toFixed(1)), treeY, palette) +
    buildMiniTree(Number((nextBox.minX + nextBox.width - 12).toFixed(1)), treeY, palette) +
    `</g>` +
    buildSnowflakes(nextBox, palette) +
    `</g>`;

  out = appendBeforeClosingSvg(out, decoration);
  assertValidSvg(out, "圣诞主题贪吃蛇");
  return out;
}

async function main() {
  const outDir = process.env.OUT_DIR || "dist";
  const targets = [
    { file: join(outDir, "snake.svg"), variant: "light" },
    { file: join(outDir, "snake-dark.svg"), variant: "dark" },
  ];

  for (const { file, variant } of targets) {
    const raw = await readFile(file, "utf8");
    const decorated = decorateSnakeSvg(raw, variant);
    await writeFile(file, decorated, "utf8");
    console.log(`已为 ${file} (${variant}) 添加圣诞主题装饰`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
