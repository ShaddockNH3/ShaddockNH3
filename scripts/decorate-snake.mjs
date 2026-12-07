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
  assertValidSvg,
  parseSvgViewBox,
  rewriteSvgViewBox,
} from "./lib/svg-utils.mjs";

const HEADER_PAD = 16;

const THEME_PALETTES = {
  light: {
    wire: "#166534",
    treeBody: "#15803d",
    treeTrunk: "#78350f",
    star: "#eab308",
    bulbs: ["#dc2626", "#16a34a", "#d97706", "#0284c7"],
    snowColors: ["#93c5fd", "#bfdbfe", "#cbd5e1"],
    snowMinOpacity: 0.45,
    snowMaxOpacity: 0.78,
  },
  dark: {
    wire: "#14532d",
    treeBody: "#22c55e",
    treeTrunk: "#a16207",
    star: "#facc15",
    bulbs: ["#ef4444", "#22c55e", "#facc15", "#38bdf8"],
    snowColors: ["#ffffff", "#e0f2fe", "#bae6fd"],
    snowMinOpacity: 0.35,
    snowMaxOpacity: 0.75,
  },
};

/**
 * 基于确定性伪随机序列生成均匀分布的飘雪参数，避免每次 CI diff 无意义抖动。
 */
function buildSnowflakes(box, palette) {
  const count = 20;
  const flakes = [];

  for (let i = 0; i < count; i++) {
    const ratioX = ((i * 37 + 13) % 97) / 97;
    const x = Number((box.minX + 12 + ratioX * (box.width - 24)).toFixed(1));
    const startY = Number((box.minY - 8).toFixed(1));
    const radius = Number((1.3 + ((i * 19) % 5) * 0.38).toFixed(2));
    const duration = Number((6.5 + ((i * 23) % 7) * 0.9).toFixed(1));
    const delay = Number((-((i * 17) % 10) * 0.85).toFixed(2));
    const color = palette.snowColors[i % palette.snowColors.length];
    const opacity = Number(
      (
        palette.snowMinOpacity +
        ((i % 4) / 3) * (palette.snowMaxOpacity - palette.snowMinOpacity)
      ).toFixed(2),
    );
    const animName = i % 2 === 0 ? "xmas-snow-a" : "xmas-snow-b";

    // 使用星形路径点缀少数较大雪花，其余用圆点保持画面通透
    const shape =
      i % 5 === 0
        ? `<path d="M0 -2.4 V2.4 M-2.1 -1.2 L2.1 1.2 M-2.1 1.2 L2.1 -1.2" stroke="${color}" stroke-width="0.9" stroke-linecap="round"/>`
        : `<circle cx="0" cy="0" r="${radius}" fill="${color}"/>`;

    flakes.push(
      `<g transform="translate(${x}, ${startY})" opacity="${opacity}"><g class="xmas-flake" style="animation: ${animName} ${duration}s linear ${delay}s infinite">${shape}</g></g>`,
    );
  }

  return flakes.join("");
}

/**
 * 构建顶部松枝彩灯串与两侧迷你圣诞树。
 */
function buildHeaderGarland(box, palette) {
  const leftEdge = box.minX + 26;
  const rightEdge = box.minX + box.width - 26;
  const span = Math.max(120, rightEdge - leftEdge);
  const topY = box.minY + 6;
  const sag = 8;

  const bulbCount = Math.max(10, Math.min(20, Math.floor(span / 46)));
  const wireSegments = [];
  const bulbs = [];

  for (let i = 0; i < bulbCount; i++) {
    const x1 = leftEdge + (span * i) / bulbCount;
    const x2 = leftEdge + (span * (i + 1)) / bulbCount;
    const midX = (x1 + x2) / 2;
    wireSegments.push(
      `M${x1.toFixed(1)} ${topY} Q${midX.toFixed(1)} ${topY + sag} ${x2.toFixed(1)} ${topY}`,
    );

    const bulbX = Number(midX.toFixed(1));
    const bulbY = Number((topY + sag * 0.55).toFixed(1));
    const color = palette.bulbs[i % palette.bulbs.length];
    const phaseClass = `xmas-bulb-${i % 3}`;

    bulbs.push(
      `<g class="xmas-bulb ${phaseClass}" transform="translate(${bulbX}, ${bulbY})">` +
        `<rect x="-1.4" y="-1" width="2.8" height="2.4" rx="0.6" fill="${palette.wire}"/>` +
        `<ellipse cx="0" cy="4.2" rx="2.6" ry="3.4" fill="${color}"/>` +
        `<circle cx="-0.8" cy="3.2" r="0.7" fill="#ffffff" opacity="0.55"/>` +
        `</g>`,
    );
  }

  const miniTree = (x, y) =>
    `<g transform="translate(${x}, ${y})">` +
    `<rect x="-1.6" y="13" width="3.2" height="4" rx="0.5" fill="${palette.treeTrunk}"/>` +
    `<polygon points="0,3 -7,13 7,13" fill="${palette.treeBody}"/>` +
    `<polygon points="0,0 -5.4,8.2 5.4,8.2" fill="${palette.treeBody}"/>` +
    `<polygon points="0,-3.5 -3.6,3.5 3.6,3.5" fill="${palette.treeBody}"/>` +
    `<circle cx="0" cy="-4.5" r="1.7" fill="${palette.star}"/>` +
    `<circle cx="-2.2" cy="6.2" r="1" fill="${palette.bulbs[0]}"/>` +
    `<circle cx="2.5" cy="10.4" r="1" fill="${palette.bulbs[2]}"/>` +
    `</g>`;

  const treeY = box.minY + 7;
  return (
    `<g class="xmas-header" aria-hidden="true">` +
    `<path d="${wireSegments.join(" ")}" fill="none" stroke="${palette.wire}" stroke-width="1.6" stroke-linecap="round"/>` +
    bulbs.join("") +
    miniTree(Number((box.minX + 12).toFixed(1)), treeY) +
    miniTree(Number((box.minX + box.width - 12).toFixed(1)), treeY) +
    `</g>`
  );
}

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

  const palette = THEME_PALETTES[variant];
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
  const totalDrop = Number((nextBox.height + 16).toFixed(1));
  const halfDrop = Number((totalDrop * 0.5).toFixed(1));
  const styles =
    `<style>` +
    `.xmas-bulb-0{animation:xmas-twinkle 2.4s ease-in-out 0s infinite}` +
    `.xmas-bulb-1{animation:xmas-twinkle 2.4s ease-in-out 0.8s infinite}` +
    `.xmas-bulb-2{animation:xmas-twinkle 2.4s ease-in-out 1.6s infinite}` +
    `@keyframes xmas-twinkle{0%,100%{opacity:1}50%{opacity:0.35}}` +
    `@keyframes xmas-snow-a{0%{transform:translate(0,0)}50%{transform:translate(6px,${halfDrop}px)}100%{transform:translate(-3px,${totalDrop}px)}}` +
    `@keyframes xmas-snow-b{0%{transform:translate(0,0)}50%{transform:translate(-6px,${halfDrop}px)}100%{transform:translate(4px,${totalDrop}px)}}` +
    `</style>`;

  const decoration =
    `<defs><clipPath id="${clipId}"><rect x="${nextBox.minX}" y="${nextBox.minY}" width="${nextBox.width}" height="${nextBox.height}"/></clipPath></defs>` +
    styles +
    `<g class="xmas-decorations" clip-path="url(#${clipId})" aria-hidden="true">` +
    buildHeaderGarland(nextBox, palette) +
    buildSnowflakes(nextBox, palette) +
    `</g>`;

  out = out.replace(/<\/svg>/i, `${decoration}</svg>`);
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
