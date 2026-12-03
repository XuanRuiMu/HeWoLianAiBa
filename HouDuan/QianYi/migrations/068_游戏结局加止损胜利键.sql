-- 068 游戏结局.结果状态 放行「止损型胜利」两个结局键（照 044 的工程形态做）。
--
-- 背景：用户裁决「渣型角色的结局判定是正常型的相反判定」——
-- 关系破裂、没陷进去都算赢。于是新增两个胜利结局：
--   sheng_li_hao_gan_du_gui_ling  好感度归零，但对象是渣型（及时抽身）
--   sheng_li_bei_cha_qu           被渣型删掉（对方先动的手）
--
-- 044 建立的 ck_游戏结局_结果状态 只允许那 15 个键，写口 xieRuYouXiJieJu 恒传枚举键，
-- 新键不在白名单里 ⇒ INSERT 触发 check_violation ⇒ 结算事务 ROLLBACK 三次后抛错 ⇒
-- 结局永远落不了库（能编译、能过单测，线上 100% 失败）。
--
-- 为什么不能改 044：已进台账（schema_migrations 校验和固化），迁移器对已登记版本
-- 校验和不一致直接抛错，启动即红。044 头注也写明「日后新增结局键时，另起一个迁移」。
--
-- 键集合与 src/config/translations.ts 的 fanYi.jieJu 一一对应：
--   枚举            YouXiJieGuoLeiXing（src/types/index.ts）
--   标签文案        fanYi.jieJu
--   趣味句池        fanYi.jieGuoTongGuanChi + fanYi.jieGuoShiBaiChi
--   本 CHECK        ck_游戏结局_结果状态
-- 四处必须全等，由 scripts/__tests__/结局键集合与数据库约束同源.test.ts 钉住。
--
-- 幂等：DROP CONSTRAINT IF EXISTS + 重新 ADD CONSTRAINT；表不存在时整段跳过。
-- 数据安全：只做 DDL，无任何 UPDATE/DELETE。

DO $q$
BEGIN
    IF to_regclass('public."游戏结局"') IS NULL THEN
        RAISE NOTICE '068：本库尚无 游戏结局 表，跳过 结果状态 CHECK 的建立';
        RETURN;
    END IF;

    ALTER TABLE "游戏结局" DROP CONSTRAINT IF EXISTS "ck_游戏结局_结果状态";

    BEGIN
        ALTER TABLE "游戏结局"
            ADD CONSTRAINT "ck_游戏结局_结果状态"
            CHECK ("结果状态" IN (
                'sheng_li_ai_qing',
                'sheng_li_hu_shan_sheng_li',
                'sheng_li_shi_po',
                'sheng_li_shen_jing_bing',
                'sheng_li_hao_gan_du_gui_ling',
                'sheng_li_bei_cha_qu',
                'shi_bai_guo_zao_biao_bai',
                'shi_bai_hu_shan_shi_bai',
                'shi_bai_cuo_wu_shi_po',
                'shi_bai_hao_gan_du_gui_ling',
                'shi_bai_ju_jue_biao_bai',
                'shi_bai_bei_qi_pian',
                'shi_bai_bei_zha_xing_qi_pian',
                'shi_bai_shen_jing_bing',
                'shi_bai_fang_qi_tiao_zhan',
                'shi_bai_mian_da_rao',
                'shi_bai_bei_cha_qu'
            ));
    EXCEPTION
        WHEN check_violation THEN
            RAISE EXCEPTION '068：游戏结局.结果状态 仍有归一前的显示文案，CHECK 无法建立。请先按 src/utils/结局.ts 的文案→枚举键映射清洗存量数据，清洗完成后重跑本迁移。';
    END;
END;
$q$;
