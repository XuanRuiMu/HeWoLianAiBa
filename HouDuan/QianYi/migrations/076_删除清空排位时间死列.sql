-- 076 删除 用户设置.清空排位时间 死列（需求14 的连带清理）
--
-- 背景：前端「账户—隐私—清空排位」入口与后端 POST /用户设置/排位/清空 已随需求14 一并删除，
--       本列随该路由一起成为死列。本迁移的列消费面登记：
--   ① 本仓 HouDuan/src、QianDuan/src 全域对 "清空排位时间" 的请求方已归零；仓内 SQL 侧只剩两处引用，
--      且都没有运行时危害：016 的历史建表 DDL（迁移链顺序上先建后删，全新库跑完本迁移后该列同样不存在），
--      以及本迁移自身；
--   ② 唯一曾是写点的是 routes/用户设置.ts 的排位清空路由，已在本单删除；
--   ③ 读取方：本仓零读者，"用户设置完整" 视图曾把它作为投影列，故须先换视图再删列。
--   「管理端仓（恋爱吧管理中心）对同名列的读取」不在本 worktree 内，本单无法独立复核，
--   按 038 的先例作为**假设**登记：管理端只读 "用户设置完整" 视图与本列不一致的列名（无命中），
--   若放行后管理端出现 42703，应优先回查该假设而不是回滚本迁移。
--
-- 顺序（不可调换）：
--   1) 「用户设置」与「账号公开设置」都在时，先在同一个子事务里 DROP VIEW IF EXISTS "用户设置完整"
--      并立即按新列清单重建 —— PostgreSQL 不允许把被视图引用的列直接 DROP，
--      且视图列清单不能靠 CREATE OR REPLACE VIEW 缩减（删列会被拒），只能删了重建；
--   2) 同一守卫内 ALTER TABLE "用户设置" DROP COLUMN IF EXISTS "清空排位时间"。
--
-- 失败语义：DROP VIEW / DROP COLUMN 若被库内其它对象（如报表视图、SQL 函数）依赖，PostgreSQL 报 2BP01。
--       本迁移捕获该错误，把依赖对象名 RAISE NOTICE 出来后整体跳过「重建视图 + 删列」两步：
--       视图绝不出现「已删未建」，整个文件也不回滚（否则 entrypoint exit 1、容器起不来）。
--       事后清理掉这些依赖对象再重跑本迁移即可，列会照常删除。
--       同理，若库内还留着 "用户设置完整" 但 "账号公开设置" 外部表已缺失（拆分脚本被回退的半残状态），
--       本迁移不会先删视图再跳过重建，而是交由上面的依赖汇报跳过删列，视图与列都保持原样。
--
-- 幂等：所有动作都带 IF EXISTS / to_regclass 守卫 —— 列已删除时删列空操作；
--       视图已按新列清单存在时重建出同一份定义，重复执行结果不变。
--       只跑迁移链、未执行拆分脚本的库没有 "账号公开设置" 外部表，"用户设置完整" 依 069 的口径
--       本来就不存在，本迁移在这种情况下跳过重建视图、只删列，不制造半残视图。
--
-- 备份前置：DROP COLUMN 是破坏性操作，历史值不可恢复；执行前目标库须已完成一次可用物理备份。
-- 无 DOWN：与 032/033/035/037/038/053 同族，库内本就没有回滚机制；
--       撤销只能由人工显式 ALTER TABLE "用户设置" ADD COLUMN "清空排位时间" TIMESTAMPTZ，
--       并按 069 之前的列清单一并改回视图定义，历史值不可恢复。

DO $q$
DECLARE
    依赖对象 text;
BEGIN
    IF to_regclass('public."用户设置"') IS NULL THEN
        RAISE NOTICE '076：本库尚无 用户设置 表，跳过重建视图与删列';
        RETURN;
    END IF;

    BEGIN
        IF to_regclass('public."账号公开设置"') IS NULL THEN
            RAISE NOTICE '076：本库尚无 账号公开设置 外部表（未执行拆分脚本），跳过重建 用户设置完整';
        ELSE
            DROP VIEW IF EXISTS "用户设置完整";
            EXECUTE $v$
                CREATE VIEW "用户设置完整" AS
                SELECT s."用户ID", s."聊天背景", s."气泡自己", s."气泡AI",
                       s."创建时间", s."更新时间", s."聊天背景浅色", s."聊天背景深色",
                       s."外观自定义", s."气泡已显式设置",
                       a."公开账号", a."公开手机号", a."公开邮箱", a."绑定邮箱"
                  FROM "用户设置" s
                  LEFT JOIN "账号公开设置" a ON a."用户ID" = s."用户ID"
            $v$;
            RAISE NOTICE '076：已按新列清单重建 用户设置完整 视图';
        END IF;

        ALTER TABLE "用户设置" DROP COLUMN IF EXISTS "清空排位时间";
        RAISE NOTICE '076：已删除 用户设置.清空排位时间（不存在时为空操作）';
    EXCEPTION WHEN SQLSTATE '2BP01' THEN
        SELECT string_agg(
                   DISTINCT CASE
                       WHEN d.classid = 'pg_rewrite'::regclass
                       THEN pg_describe_object('pg_class'::regclass,
                              (SELECT r.ev_class FROM pg_rewrite r WHERE r.oid = d.objid), 0)
                       ELSE pg_describe_object(d.classid, d.objid, d.objsubid)
                   END, '、')
          INTO 依赖对象
          FROM pg_depend d
         WHERE d.refclassid = 'pg_class'::regclass
           AND d.deptype IN ('n', 'a')
           AND (
                d.refobjid = to_regclass('public."用户设置完整"')
             OR (d.refobjid = to_regclass('public."用户设置"')
                 AND d.refobjsubid = (
                     SELECT a.attnum
                       FROM pg_attribute a
                      WHERE a.attrelid = to_regclass('public."用户设置"')
                        AND a.attname = '清空排位时间'
                        AND NOT a.attisdropped
                 ))
           );
        RAISE NOTICE '076：用户设置完整 或 清空排位时间 仍被下列对象依赖，已跳过重建视图与删列（清理后重跑即可）：%',
            COALESCE(依赖对象, '（未能枚举，请查 pg_depend）');
    END;
END;
$q$;
