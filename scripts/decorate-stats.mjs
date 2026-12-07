/**
 * 为静态化后的 GitHub Stats SVG 注入全套圣诞装饰：
 * - 评级圆环改松绿底环（配合红/金进度弧构成圣诞花环）并戴上圣诞帽 + 冬青浆果
 * - 卡片顶边松枝彩灯串 + 右上角迷你圣诞树
 * - 卡片底边拐杖糖细纹点缀 + 轻柔内嵌飘雪
 */

import {
  appendBeforeClosingSvg,
  assertValidSvg,
  parseSvgViewBox,
} from "./lib/svg-utils.mjs";
import {
  XMAS_PALETTES,
  buildGarland,
  buildMiniTree,
  buildSnowflakes,
  buildXmasAnimationCss,
} from "./lib/xmas-svg.mjs";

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
    return {
      cx: box.minX + box.width - 86.5,
      cy: box.minY + 110.5,
      r: 40,
    };
  }

  return {
    cx: body.x + rankGroup.x + Number(circleMatch[1]),
    cy: body.y + rankGroup.y + Number(circleMatch[2]),
    r: Number(circleMatch[3]),
  };
}

function buildSantaHat(x, y, palette) {
  return (
    `<g class="xmas-santa-hat" transform="translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(12)">` +
    `<path d="M-20,0 Q-11,-23 8,-22 Q20,-21 23,-9 Q16,-12 14,-5 L18,0 Z" fill="${palette.hatRed}"/>` +
    `<rect x="-22" y="-3.5" width="42" height="7.5" rx="3.75" fill="${palette.hatWhite}" stroke="${palette.hatOutline}" stroke-width="0.9"/>` +
    `<circle cx="24" cy="-9" r="4.3" fill="${palette.hatWhite}" stroke="${palette.hatOutline}" stroke-width="0.9"/>` +
    `</g>`
  );
}

function buildHollyCluster(x, y, palette) {
  return (
    `<g class="xmas-holly" transform="translate(${x.toFixed(1)}, ${y.toFixed(1)})">` +
    `<path d="M0,0 C-5,-7 -12,-5 -11,1 C-7,3 -3,2 0,0 Z" fill="${palette.treeBody}"/>` +
    `<path d="M0,0 C3,-8 10,-7 11,-1 C7,2 3,2 0,0 Z" fill="${palette.wire}"/>` +
    `<circle cx="-1.5" cy="1.2" r="2.1" fill="${palette.hatRed}"/>` +
    `<circle cx="2.2" cy="1.5" r="2" fill="${palette.hatRed}"/>` +
    `<circle cx="0.2" cy="-1.6" r="2" fill="${palette.hatRed}"/>` +
    `</g>`
  );
}

/**
 * 为静态统计卡 SVG 注入圣诞主题视觉装饰（幂等）。
 *
 * @param {string} svg
 * @param {"light" | "dark"} variant
 * @returns {string}
 */
export function decorateStatsSvg(svg, variant = "light") {
  assertValidSvg(svg, "静态统计卡");

  if (svg.includes('data-xmas-decorated="true"')) {
    return svg;
  }

  const palette = XMAS_PALETTES[variant];
  if (!palette) {
    throw new Error(`未知圣诞主题变体: ${variant}`);
  }

  const box = parseSvgViewBox(svg);
  const rank = resolveRankCircleGeometry(svg, box);
  const clipId = `xmas-stats-clip-${variant}`;
  const candyId = `xmas-candy-${variant}`;

  const css =
    `<style>` +
    `.rank-circle-rim{stroke:${palette.rimStroke};opacity:0.28}` +
    buildXmasAnimationCss(box.height + 16) +
    `</style>`;

  const defs =
    `<defs>` +
    `<clipPath id="${clipId}"><rect x="${box.minX + 1}" y="${box.minY + 1}" rx="4" width="${box.width - 2}" height="${box.height - 2}"/></clipPath>` +
    `<pattern id="${candyId}" width="16" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">` +
    `<rect width="8" height="4" fill="${palette.hatRed}"/>` +
    `<rect x="8" width="8" height="4" fill="${palette.hatWhite}"/>` +
    `</pattern>` +
    `</defs>`;

  const decorations =
    defs +
    css +
    `<g class="xmas-decorations" clip-path="url(#${clipId})" aria-hidden="true">` +
    buildGarland({
      leftX: box.minX + 14,
      rightX: box.minX + box.width - 42,
      topY: box.minY + 2,
      sag: 6,
      bulbCount: 11,
      palette,
    }) +
    buildMiniTree(Number((box.minX + box.width - 21).toFixed(1)), box.minY + 16, palette) +
    buildSantaHat(rank.cx + 2, rank.cy - rank.r + 1.5, palette) +
    buildHollyCluster(rank.cx - rank.r * 0.74, rank.cy + rank.r * 0.7, palette) +
    `<rect x="${box.minX + 1}" y="${box.minY + box.height - 3.5}" width="${box.width - 2}" height="2.8" fill="url(#${candyId})" opacity="0.72"/>` +
    buildSnowflakes(box, palette, { count: 12, opacityScale: 0.65 }) +
    `</g>`;

  let out = svg.replace(/<svg\b([^>]*)>/i, '<svg$1 data-xmas-decorated="true">');
  out = appendBeforeClosingSvg(out, decorations);

  assertValidSvg(out, "圣诞主题统计卡");
  return out;
}
