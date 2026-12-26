#!/usr/bin/env node
/**
 * 生成自适应深浅主题的 Hero Banner SVG：
 * - 浅色：Rosé Pine Dawn（丝绒玫瑰 · 低饱和暖奶油粉）
 * - 深色：Catppuccin Mocha（柔雾樱芋 · 奶油金 × 柔樱 × 芋紫）
 * 采用圆润柔和的系统字体栈 + SMIL 动态海浪与缓动光晕。
 */

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { buildSparkle } from "./lib/sakura-svg.mjs";
import { assertValidSvg } from "./lib/svg-utils.mjs";
import { SAKURA_PALETTES } from "./lib/theme.mjs";

const WIDTH = 860;
const HEIGHT = 188;

const SOFT_FONT =
  "'SF Pro Rounded',ui-rounded,'Hiragino Maru Gothic ProN','Quicksand','Avenir Next','Segoe UI','PingFang SC','Microsoft YaHei',sans-serif";
const SOFT_MONO =
  "'SF Mono',ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace";

function escapeXml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

/**
 * 渲染单版 Hero Banner SVG。
 *
 * @param {"light" | "dark"} variant
 * @param {{ pill?: string, title?: string, subtitle?: string }} [copy]
 * @returns {string}
 */
export function buildBannerSvg(variant = "light", copy = {}) {
  const p = SAKURA_PALETTES[variant];
  if (!p) {
    throw new Error(`未知 Banner 主题变体: ${variant}`);
  }

  const rawPill = copy.pill ?? "attilio.cc · fzu · west2online";
  const pill = escapeXml(rawPill);
  const title = escapeXml(copy.title ?? "ShaddockNH3");
  const subtitle = escapeXml(copy.subtitle ?? "Exploring AI, Golang & Things Worth Remembering");
  const pillWidth = Math.max(228, Math.round(rawPill.length * 7.6 + 48));

  const bgId = `banner-bg-${variant}`;
  const gridId = `banner-grid-${variant}`;
  const fadeId = `banner-fade-${variant}`;
  const glowAId = `banner-glow-a-${variant}`;
  const glowBId = `banner-glow-b-${variant}`;
  const titleGradId = `banner-title-${variant}`;
  const waveGrad1Id = `banner-wave1-${variant}`;
  const waveGrad2Id = `banner-wave2-${variant}`;
  const clipId = `banner-clip-${variant}`;

  const waveDefs =
    `<linearGradient id="${waveGrad1Id}" x1="0%" y1="0%" x2="100%" y2="0%">` +
    `<stop offset="0%" stop-color="${p.wave1[0][0]}" stop-opacity="${p.wave1[0][1]}"/>` +
    `<stop offset="55%" stop-color="${p.wave1[1][0]}" stop-opacity="${p.wave1[1][1]}"/>` +
    `<stop offset="100%" stop-color="${p.wave1[2][0]}" stop-opacity="${p.wave1[2][1]}"/>` +
    `</linearGradient>` +
    `<linearGradient id="${waveGrad2Id}" x1="0%" y1="0%" x2="100%" y2="0%">` +
    `<stop offset="0%" stop-color="${p.wave2[0][0]}" stop-opacity="${p.wave2[0][1]}"/>` +
    `<stop offset="50%" stop-color="${p.wave2[1][0]}" stop-opacity="${p.wave2[1][1]}"/>` +
    `<stop offset="100%" stop-color="${p.wave2[2][0]}" stop-opacity="${p.wave2[2][1]}"/>` +
    `</linearGradient>`;

  const svg =
    `<svg width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${title} — ${subtitle}">` +
    `<defs>` +
    `<linearGradient id="${bgId}" x1="0%" y1="0%" x2="100%" y2="100%">` +
    `<stop offset="0%" stop-color="${p.bgStart}"/>` +
    `<stop offset="55%" stop-color="${p.bgMid}"/>` +
    `<stop offset="100%" stop-color="${p.bgEnd}"/>` +
    `</linearGradient>` +
    `<radialGradient id="${glowAId}" cx="50%" cy="50%" r="50%">` +
    `<stop offset="0%" stop-color="${p.glow}" stop-opacity="${p.glowOp}"/>` +
    `<stop offset="100%" stop-color="${p.glow}" stop-opacity="0"/>` +
    `</radialGradient>` +
    `<radialGradient id="${glowBId}" cx="50%" cy="50%" r="50%">` +
    `<stop offset="0%" stop-color="${p.glowSecondary}" stop-opacity="${p.glowSecondaryOp}"/>` +
    `<stop offset="100%" stop-color="${p.glowSecondary}" stop-opacity="0"/>` +
    `</radialGradient>` +
    `<linearGradient id="${titleGradId}" x1="0%" y1="0%" x2="100%" y2="0%">` +
    `<stop offset="0%" stop-color="${p.title}"/>` +
    `<stop offset="60%" stop-color="${p.titleMid}"/>` +
    `<stop offset="100%" stop-color="${p.titleEnd}"/>` +
    `</linearGradient>` +
    waveDefs +
    `<pattern id="${gridId}" width="32" height="32" patternUnits="userSpaceOnUse">` +
    `<path d="M32 0H0V32" fill="none" stroke="${p.grid}" stroke-width="1"/>` +
    `</pattern>` +
    `<linearGradient id="${fadeId}" x1="0%" y1="0%" x2="100%" y2="0%">` +
    `<stop offset="0%" stop-color="#000000" stop-opacity="0.25"/>` +
    `<stop offset="50%" stop-color="#000000" stop-opacity="0.90"/>` +
    `<stop offset="100%" stop-color="#000000" stop-opacity="0.28"/>` +
    `</linearGradient>` +
    `<mask id="${clipId}-mask"><rect width="${WIDTH}" height="${HEIGHT}" fill="url(#${fadeId})"/></mask>` +
    `<clipPath id="${clipId}"><rect x="0.75" y="0.75" width="${WIDTH - 1.5}" height="${HEIGHT - 1.5}" rx="16"/></clipPath>` +
    `</defs>` +
    `<g clip-path="url(#${clipId})">` +
    `<rect width="${WIDTH}" height="${HEIGHT}" fill="url(#${bgId})"/>` +
    `<circle cx="695" cy="126" r="210" fill="url(#${glowAId})">` +
    `<animate attributeName="cx" values="695;655;695" dur="12s" repeatCount="indefinite"/>` +
    `</circle>` +
    `<circle cx="205" cy="34" r="195" fill="url(#${glowBId})">` +
    `<animate attributeName="cx" values="205;245;205" dur="10s" repeatCount="indefinite"/>` +
    `</circle>` +
    `<rect width="${WIDTH}" height="${HEIGHT}" fill="url(#${gridId})" mask="url(#${clipId}-mask)"/>` +
    `<path d="M0,146 C180,120 320,168 500,140 C680,112 780,158 860,138 L860,188 L0,188 Z" fill="url(#${waveGrad1Id})">` +
    `<animate attributeName="d" dur="9s" repeatCount="indefinite" values="M0,146 C180,120 320,168 500,140 C680,112 780,158 860,138 L860,188 L0,188 Z;M0,136 C200,168 340,116 520,148 C700,174 790,124 860,148 L860,188 L0,188 Z;M0,146 C180,120 320,168 500,140 C680,112 780,158 860,138 L860,188 L0,188 Z"/>` +
    `</path>` +
    `<path d="M0,160 C210,178 410,128 600,158 C740,176 810,144 860,154 L860,188 L0,188 Z" fill="url(#${waveGrad2Id})">` +
    `<animate attributeName="d" dur="11s" repeatCount="indefinite" values="M0,160 C210,178 410,128 600,158 C740,176 810,144 860,154 L860,188 L0,188 Z;M0,150 C190,132 390,174 580,144 C730,124 800,168 860,148 L860,188 L0,188 Z;M0,160 C210,178 410,128 600,158 C740,176 810,144 860,154 L860,188 L0,188 Z"/>` +
    `</path>` +
    `<g transform="translate(722, 92)" aria-hidden="true">` +
    `<circle cx="0" cy="0" r="46" fill="none" stroke="${p.motifSoft}" stroke-width="1" stroke-dasharray="4 6"/>` +
    `<path d="M10,-32 A32,32 0 1,0 32,20 A24,24 0 1,1 10,-32 Z" fill="${p.moonFill}" stroke="${p.motifStroke}" stroke-width="1.8" stroke-linejoin="round"/>` +
    `<path d="M-24,26 C-30,20 -37,22 -36,27 C-35,31 -29,30 -24,26 Z" fill="none" stroke="${p.motifStroke}" stroke-width="1.4"/>` +
    `<path d="M-24,26 C-18,20 -11,22 -12,27 C-13,31 -19,30 -24,26 Z" fill="none" stroke="${p.motifStroke}" stroke-width="1.4"/>` +
    `<g><animate attributeName="opacity" values="0.95;0.28;0.95" dur="3.4s" repeatCount="indefinite"/>${buildSparkle(-36, -10, 7.5, p.sparkColors[0])}</g>` +
    `<g><animate attributeName="opacity" values="0.30;0.95;0.30" dur="4.0s" repeatCount="indefinite"/>${buildSparkle(42, -26, 5.5, p.sparkColors[1])}</g>` +
    `<g><animate attributeName="opacity" values="0.90;0.25;0.90" dur="3.8s" repeatCount="indefinite"/>${buildSparkle(24, 34, 4.2, p.sparkColors[2])}</g>` +
    `<g><animate attributeName="opacity" values="0.35;0.90;0.35" dur="4.6s" repeatCount="indefinite"/>${buildSparkle(-58, 18, 3.6, p.sparkColors[3])}</g>` +
    `</g>` +
    // 顶部等宽胶囊标签 + 呼吸灯圆点
    `<g transform="translate(46, 36)">` +
    `<rect x="0" y="0" width="${pillWidth}" height="28" rx="14" fill="${p.pillBg}" stroke="${p.pillBorder}" stroke-width="1"/>` +
    `<circle cx="16" cy="14" r="3.4" fill="${p.primary}">` +
    `<animate attributeName="opacity" values="1;0.35;1" dur="2.4s" repeatCount="indefinite"/>` +
    `</circle>` +
    `<text x="28" y="18.2" font-family="${SOFT_MONO}" font-size="11.5" font-weight="500" letter-spacing="0.15" fill="${p.pillText}">${pill}</text>` +
    `</g>` +
    // 柔和圆润主标题与轻盈副标题
    `<text x="46" y="114" font-family="${SOFT_FONT}" font-size="41" font-weight="700" letter-spacing="0.3" fill="url(#${titleGradId})">${title}</text>` +
    `<text x="47" y="143" font-family="${SOFT_FONT}" font-size="15.2" font-weight="400" letter-spacing="0.35" fill="${p.subtitle}">${subtitle}</text>` +
    `</g>` +
    `<rect x="0.75" y="0.75" width="${WIDTH - 1.5}" height="${HEIGHT - 1.5}" rx="16" fill="none" stroke="${p.border}" stroke-width="1.2"/>` +
    `</svg>`;

  assertValidSvg(svg, `banner-${variant}`);
  return svg;
}

async function main() {
  const outDir = process.env.OUT_DIR || "assets";
  await mkdir(outDir, { recursive: true });
  for (const variant of ["light", "dark"]) {
    const outPath = join(outDir, `banner-${variant}.svg`);
    await writeFile(outPath, buildBannerSvg(variant), "utf8");
    console.log(`已写入 ${outPath}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
