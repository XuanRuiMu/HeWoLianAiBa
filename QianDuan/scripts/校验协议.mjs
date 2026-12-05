#!/usr/bin/env node
// 协议一致性校验的前置壳：母本存在就硬校验，母本不存在时——CI/强制模式下失败，本地才告警跳过。
// 母本在仓库之外（工作区根目录的「燃烧之陨公共文件/协议」），别人 clone 下来没有它，
// 本地构建不能因此失败；但 CI 与显式强制时必须证明校验真的跑过。
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const 本目录 = dirname(fileURLToPath(import.meta.url));
const 母本目录 = process.env.XIE_YI_MU_BEN
  ? resolve(process.env.XIE_YI_MU_BEN)
  : resolve(本目录, '../../../燃烧之陨公共文件/协议');
const 校验脚本 = join(母本目录, '工具', '校验派生文本.mjs');
const 强制校验 =
  ['1', 'true'].includes(String(process.env.CI).toLowerCase()) ||
  process.env.XIE_YI_QIE_YAN === '1';

if (!existsSync(校验脚本)) {
  if (强制校验) {
    console.error(
      `强制校验已开启（CI=${process.env.CI ?? ''}，XIE_YI_QIE_YAN=${process.env.XIE_YI_QIE_YAN ?? ''}），但公共协议母本未找到：${母本目录}`,
    );
    process.exit(1);
  }
  console.warn(`公共协议母本未找到（${母本目录}），跳过协议一致性校验；本次未校验协议派生文本`);
  process.exit(0);
}

for (const 脚本 of ['校验派生文本.mjs', '校验显示规格.mjs']) {
  const 绝对 = join(母本目录, '工具', 脚本);
  const 结果 = spawnSync(process.execPath, [绝对], { stdio: 'inherit' });
  if (结果.status !== 0) process.exit(结果.status ?? 1);
}
process.exit(0);
