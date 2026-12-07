#!/usr/bin/env node
/**
 * 使用 github-readme-stats 官方源码渲染静态统计卡（浅色 / 深色），输出至 dist/。
 *
 * 环境变量：
 *   GHS_DIR      github-readme-stats 本地路径（默认 .cache/github-readme-stats）
 *   PAT_1        GitHub Personal Access Token（上游 fetcher 固定读取此变量名）
 *   TARGET_USER  统计目标用户名（默认回退 GITHUB_REPOSITORY_OWNER）
 *   OUT_DIR      输出目录（默认 dist）
 */

import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { staticizeStatsSvg } from "./lib/svg-utils.mjs";

const GHS_DIR = process.env.GHS_DIR || ".cache/github-readme-stats";
const OUT_DIR = process.env.OUT_DIR || "dist";
const USER = process.env.TARGET_USER || process.env.GITHUB_REPOSITORY_OWNER;

if (!process.env.PAT_1) {
  console.error("缺少 PAT_1（github-readme-stats fetcher 要求此环境变量）");
  process.exit(1);
}
if (!USER) {
  console.error("缺少 TARGET_USER 或 GITHUB_REPOSITORY_OWNER");
  process.exit(1);
}

const CARD_VARIANTS = [
  { name: "light", theme: "default", file: "stats-light.svg" },
  { name: "dark", theme: "dracula", file: "stats-dark.svg" },
];

const base = resolve(GHS_DIR);
const importFrom = (rel) => import(pathToFileURL(join(base, rel)).href);

const { fetchStats } = await importFrom("src/fetchers/stats.js");
const { renderStatsCard } = await importFrom("src/cards/stats.js");

await mkdir(OUT_DIR, { recursive: true });
const stats = await fetchStats(USER);

for (const { theme, file } of CARD_VARIANTS) {
  const rawSvg = renderStatsCard(stats, {
    show_icons: true,
    rank_icon: "default",
    bg_color: "00000000",
    theme,
  });
  const staticSvg = staticizeStatsSvg(rawSvg);
  const outPath = join(OUT_DIR, file);
  await writeFile(outPath, staticSvg, "utf8");
  console.log(`已写入 ${outPath}`);
}

console.log(
  `stats(${USER}): stars=${stats.totalStars} commits=${stats.totalCommits} prs=${stats.totalPRs} issues=${stats.totalIssues} contributedTo=${stats.contributedTo} rank=${stats.rank.level}`,
);
