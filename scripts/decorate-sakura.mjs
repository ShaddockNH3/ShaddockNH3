#!/usr/bin/env node
/**
 * 非 12 月使用的「软樱奶白 / 暗梅樱夜」装饰器（独立于原圣诞脚本，不改动原圣诞实现）。
 * CLI 入口按北京时间自动分流：12 月直接复用原 scripts/decorate-snake.mjs。
 */

import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { decorateSnakeSvg as decorateChristmasSnake } from "./decorate-snake.mjs";
import {
  buildBlossom,
  buildRibbonBow,
  buildSakuraAnimationCss,
  buildSakuraPetals,
  buildStarlitGarland,
} from "./lib/sakura-svg.mjs";
import {
  appendBeforeClosingSvg,
  assertValidSvg,
  parseSvgViewBox,
  rewriteSvgViewBox,
} from "./lib/svg-utils.mjs";
import { SAKURA_PALETTES, resolveProfileTheme } from "./lib/theme.mjs";

const HEADER_PAD = 16;

function parseTranslate(svg, testId) {
  const re = new RegExp(
    `data-testid=["']${testId}["'][^>]*transform=["']translate\\(([\\d.-]+),\\s*([\\d.-]+)\\)["']`,
    "i",
  );
  const m = svg.match(re);
  if (!m) return null;
  return { x: Number(m[1]), y: Number(m[2]) };
}

function resolveRankCircleGeometry(svg, box) {
  const body = parseTranslate(svg, "main-card-body") ?? { x: 0, y: 55 };
  const rankGroup = parseTranslate(svg, "rank-circle");
  const circleMatch = svg.match(
    /<circle\s+class="rank-circle"[^>]*\bcx="([\d.-]+)"\s+cy="([\d.-]+)"\s+r="([\d.-]+)"/i,
  );
  if (!rankGroup || !circleMatch) {
    return { cx: box.minX + box.width - 86.5, cy: box.minY + 110.5, r: 40 };
  }
  return {
    cx: body.x + rankGroup.x + Number(circleMatch[1]),
    cy: body.y + rankGroup.y + Number(circleMatch[2]),
    r: Number(circleMatch[3]),
  };
}

/**
 * 为静态统计卡注入软樱奶白 / 暗梅樱夜装饰（幂等）。
 *
 * @param {string} svg
 * @param {"light" | "dark"} variant
 * @returns {string}
 */
export function decorateSakuraStatsSvg(svg, variant = "light") {
  assertValidSvg(svg, "静态统计卡");
  if (svg.includes('data-sakura-decorated="true"')) {
    return svg;
  }

  const palette = SAKURA_PALETTES[variant];
  if (!palette) throw new Error(`未知樱夜主题变体: ${variant}`);

  const box = parseSvgViewBox(svg);
  const rank = resolveRankCircleGeometry(svg, box);
  const clipId = `sakura-stats-clip-${variant}`;

  const css =
    `<style>` +
    `.rank-circle-rim{stroke:${palette.primarySoft};opacity:0.24}` +
    buildSakuraAnimationCss(box.height + 16) +
    `</style>`;

  const defs =
    `<defs><clipPath id="${clipId}"><rect x="${box.minX + 1}" y="${box.minY + 1}" rx="4.5" width="${box.width - 2}" height="${box.height - 2}"/></clipPath></defs>`;

  const decorations =
    defs +
    css +
    `<g class="sakura-decorations" clip-path="url(#${clipId})" aria-hidden="true">` +
    buildStarlitGarland({
      leftX: box.minX + 18,
      rightX: box.minX + box.width - 42,
      topY: box.minY + 3,
      palette,
      starCount: 7,
    }) +
    buildBlossom(box.minX + box.width - 22, box.minY + 21, 0.9, palette) +
    buildRibbonBow(rank.cx + 4, rank.cy - rank.r - 1.5, palette) +
    buildBlossom(rank.cx - rank.r * 0.72, rank.cy + rank.r * 0.72, 0.78, palette) +
    `<rect x="${box.minX + 1}" y="${box.minY + box.height - 3}" width="${box.width - 2}" height="2.4" fill="${palette.primarySoft}" opacity="0.42"/>` +
    buildSakuraPetals(box, palette, { count: 9, opacityScale: 0.65 }) +
    `</g>`;

  let out = svg.replace(/<svg\b([^>]*)>/i, '<svg$1 data-sakura-decorated="true">');
  out = appendBeforeClosingSvg(out, decorations);
  assertValidSvg(out, "樱夜主题统计卡");
  return out;
}

/**
 * 为贪吃蛇 SVG 注入星轨微星、角落樱花与飘落花瓣（幂等）。
 *
 * @param {string} svg
 * @param {"light" | "dark"} variant
 * @returns {string}
 */
export function decorateSakuraSnakeSvg(svg, variant = "light") {
  assertValidSvg(svg, "原始贪吃蛇");
  if (svg.includes('data-sakura-decorated="true"')) {
    return svg;
  }

  const palette = SAKURA_PALETTES[variant];
  if (!palette) throw new Error(`未知樱夜主题变体: ${variant}`);

  const box = parseSvgViewBox(svg);
  const nextBox = {
    minX: box.minX,
    minY: box.minY - HEADER_PAD,
    width: box.width,
    height: box.height + HEADER_PAD,
  };

  let out = rewriteSvgViewBox(svg, nextBox, box.height);
  out = out.replace(/<svg\b([^>]*)>/i, '<svg$1 data-sakura-decorated="true">');

  const clipId = `sakura-clip-${variant}`;
  const leftEdge = nextBox.minX + 28;
  const rightEdge = nextBox.minX + nextBox.width - 28;
  const starCount = Math.max(7, Math.min(13, Math.floor((rightEdge - leftEdge) / 76)));
  const blossomY = nextBox.minY + 11;

  const decoration =
    `<defs><clipPath id="${clipId}"><rect x="${nextBox.minX}" y="${nextBox.minY}" width="${nextBox.width}" height="${nextBox.height}"/></clipPath></defs>` +
    `<style>${buildSakuraAnimationCss(nextBox.height + 16)}</style>` +
    `<g class="sakura-decorations" clip-path="url(#${clipId})" aria-hidden="true">` +
    `<g class="sakura-header">` +
    buildStarlitGarland({
      leftX: leftEdge,
      rightX: rightEdge,
      topY: nextBox.minY + 4,
      palette,
      starCount,
    }) +
    buildBlossom(nextBox.minX + 14, blossomY, 0.72, palette) +
    buildBlossom(nextBox.minX + nextBox.width - 14, blossomY, 0.72, palette) +
    `</g>` +
    buildSakuraPetals(nextBox, palette, { count: 14, opacityScale: 0.82 }) +
    `</g>`;

  out = appendBeforeClosingSvg(out, decoration);
  assertValidSvg(out, "樱夜主题贪吃蛇");
  return out;
}

async function main() {
  const outDir = process.env.OUT_DIR || "dist";
  const theme = resolveProfileTheme();
  const targets = [
    { file: join(outDir, "snake.svg"), variant: "light" },
    { file: join(outDir, "snake-dark.svg"), variant: "dark" },
  ];

  for (const { file, variant } of targets) {
    const raw = await readFile(file, "utf8");
    const decorated =
      theme === "christmas"
        ? decorateChristmasSnake(raw, variant)
        : decorateSakuraSnakeSvg(raw, variant);
    await writeFile(file, decorated, "utf8");
    console.log(`已为 ${file} (${variant} · ${theme}) 注入主题装饰`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
