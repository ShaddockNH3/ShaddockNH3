#!/usr/bin/env node
/**
 * 生成软樱奶白 / 暗梅樱夜主题的全宽 NOW 状态条 SVG（参考 YunYouJun now-bar）。
 * 输出：now-bar-light.svg / now-bar-dark.svg / now-bar-zh-light.svg / now-bar-zh-dark.svg
 */

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { assertValidSvg } from "./lib/svg-utils.mjs";
import { SAKURA_PALETTES } from "./lib/theme.mjs";

/**
 * 渲染单版 NOW 状态条 SVG。
 *
 * @param {"light" | "dark"} variant
 * @param {"en" | "zh"} [lang]
 * @returns {string}
 */
export function buildNowBarSvg(variant = "light", lang = "en") {
  const p = SAKURA_PALETTES[variant];
  if (!p) {
    throw new Error(`未知 NowBar 主题变体: ${variant}`);
  }

  const content =
    lang === "zh"
      ? `<tspan fill="${p.title}" font-weight="600">学习中</tspan> AI &amp; Golang · <tspan fill="${p.title}" font-weight="600">博客</tspan> blog.attilio.cc · <tspan fill="${p.title}" font-weight="600">航线</tspan> Voyage Evermore, Starlit Dawn`
      : `<tspan fill="${p.title}" font-weight="600">Learning</tspan> AI &amp; Golang · <tspan fill="${p.title}" font-weight="600">Blog</tspan> blog.attilio.cc · <tspan fill="${p.title}" font-weight="600">Motto</tspan> Voyage Evermore, Starlit Dawn`;

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 860 42" width="100%" fill="none">` +
    `<rect x="0.5" y="0.5" width="859" height="41" rx="10" fill="${p.bubbleBg}" stroke="${p.bubbleBorder}" stroke-width="1" />` +
    `<circle cx="20" cy="21" r="3.8" fill="${p.primarySoft}">` +
    `<animate attributeName="opacity" values="1;0.3;1" dur="2s" repeatCount="indefinite" />` +
    `</circle>` +
    `<text x="34" y="25" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5" font-weight="700" fill="${p.primary}">NOW</text>` +
    `<text x="72" y="25" font-family="'SF Pro Rounded',ui-rounded,'Hiragino Maru Gothic ProN','Quicksand','Avenir Next','Segoe UI','PingFang SC',sans-serif" font-size="12.5" fill="${p.subtitle}">${content}</text>` +
    `</svg>`;

  assertValidSvg(svg, `now-bar-${lang}-${variant}`);
  return svg;
}

async function main() {
  const outDir = process.env.OUT_DIR || "assets";
  await mkdir(outDir, { recursive: true });
  const targets = [
    { file: "now-bar-light.svg", variant: "light", lang: "en" },
    { file: "now-bar-dark.svg", variant: "dark", lang: "en" },
    { file: "now-bar-zh-light.svg", variant: "light", lang: "zh" },
    { file: "now-bar-zh-dark.svg", variant: "dark", lang: "zh" },
  ];
  for (const { file, variant, lang } of targets) {
    const outPath = join(outDir, file);
    await writeFile(outPath, buildNowBarSvg(variant, lang), "utf8");
    console.log(`已写入 ${outPath}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
