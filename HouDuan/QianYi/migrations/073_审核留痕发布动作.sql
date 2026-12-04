ALTER TABLE "审核留痕" DROP CONSTRAINT IF EXISTS "审核留痕_动作合法";
ALTER TABLE "审核留痕" ADD CONSTRAINT "审核留痕_动作合法"
  CHECK ("动作" IN ('chuang_jian', 'yi_shen', 'er_shen', 'pi_liang', 'fa_bu', 'xia_xian', 'jie_shu', 'guan_bi'));

COMMENT ON COLUMN "审核留痕"."动作" IS '审核动作：新建/初审/复审/处理多项/发布/下线/结束/关闭；发布下线同属审核侧写，取值集合与管理端 审核动作白名单 单源一致';
