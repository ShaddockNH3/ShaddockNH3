#!/usr/bin/env node
/**
 * 使用 github-readme-stats 官方源码渲染静态统计卡（浅色 / 深色），输出至 dist/。
 * - 12 月：直接复用原本的圣诞配色与 scripts/decorate-stats.mjs
 * - 其余月份：使用「软樱奶白 / 暗梅樱夜」配色与 scripts/decorate-sakura.mjs
 *
 * 环境变量：
 *   GHS_DIR        github-readme-stats 本地路径（默认 .cache/github-readme-stats）
 *   PAT_1          GitHub Personal Access Token（上游 fetcher 固定读取此变量名）
 *   TARGET_USER    统计目标用户名（默认回退 GITHUB_REPOSITORY_OWNER）
 *   OUT_DIR        输出目录（默认 dist）
 *   PROFILE_THEME  可选显式覆盖主题（sakura | christmas）
 */

import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { decorateSakuraStatsSvg } from "./decorate-sakura.mjs";
import { decorateStatsSvg } from "./decorate-stats.mjs";
import { staticizeStatsSvg } from "./lib/svg-utils.mjs";
import { SAKURA_PALETTES, resolveProfileTheme } from "./lib/theme.mjs";

const GHS_DIR = process.env.GHS_DIR || ".cache/github-readme-stats";
const OUT_DIR = process.env.OUT_DIR || "dist";
const USER = process.env.TARGET_USER || process.env.GITHUB_REPOSITORY_OWNER;
const ACTIVE_THEME = resolveProfileTheme();

if (!process.env.PAT_1) {
  console.error("缺少 PAT_1（github-readme-stats fetcher 要求此环境变量）");
  process.exit(1);
}
if (!USER) {
  console.error("缺少 TARGET_USER 或 GITHUB_REPOSITORY_OWNER");
  process.exit(1);
}

const CHRISTMAS_VARIANTS = [
  {
    name: "light",
    theme: "default",
    file: "stats-light.svg",
    colors: {
      title_color: "c81e1e",
      icon_color: "15803d",
      text_color: "334155",
      ring_color: "dc2626",
      border_color: "bbf7d0",
    },
  },
  {
    name: "dark",
    theme: "dracula",
    file: "stats-dark.svg",
    colors: {
      title_color: "f87171",
      icon_color: "4ade80",
      text_color: "e2e8f0",
      ring_color: "facc15",
      border_color: "1e4620",
    },
  },
];

const SAKURA_VARIANTS = ["light", "dark"].map((name) => {
  const s = SAKURA_PALETTES[name].stats;
  return {
    name,
    theme: s.theme,
    file: `stats-${name}.svg`,
    colors: {
      title_color: s.title_color,
      icon_color: s.icon_color,
      text_color: s.text_color,
      ring_color: s.ring_color,
      border_color: s.border_color,
    },
  };
});

const CARD_VARIANTS = ACTIVE_THEME === "christmas" ? CHRISTMAS_VARIANTS : SAKURA_VARIANTS;

const base = resolve(GHS_DIR);
const importFrom = (rel) => import(pathToFileURL(join(base, rel)).href);

const { fetchStats } = await importFrom("src/fetchers/stats.js");
const { renderStatsCard } = await importFrom("src/cards/stats.js");

await mkdir(OUT_DIR, { recursive: true });
const stats = await fetchStats(USER);

for (const { name, theme, file, colors } of CARD_VARIANTS) {
  const rawSvg = renderStatsCard(stats, {
    show_icons: true,
    rank_icon: "default",
    bg_color: "00000000",
    theme,
    ...colors,
  });
  const staticSvg = staticizeStatsSvg(rawSvg);
  const decoratedSvg =
    ACTIVE_THEME === "christmas"
      ? decorateStatsSvg(staticSvg, name)
      : decorateSakuraStatsSvg(staticSvg, name);
  const outPath = join(OUT_DIR, file);
  await writeFile(outPath, decoratedSvg, "utf8");
  console.log(`已写入 ${outPath} (${name} · ${ACTIVE_THEME} 主题)`);
}

console.log(
  `stats(${USER}): stars=${stats.totalStars} commits=${stats.totalCommits} prs=${stats.totalPRs} issues=${stats.totalIssues} contributedTo=${stats.contributedTo} rank=${stats.rank.level}`,
);
