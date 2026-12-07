ALTER TABLE "游戏档案" ALTER COLUMN "复盘数据" SET DEFAULT '{}'::jsonb;

UPDATE "游戏档案" AS d
   SET "复盘数据" = 合并.v
  FROM (
    SELECT s."ID", COALESCE(jsonb_object_agg(s.k, s.val), '{}'::jsonb) AS v
      FROM (
        SELECT DISTINCT ON (e."ID", kv.key) e."ID", kv.key AS k, kv.value AS val
          FROM (
            SELECT "ID", "复盘数据" FROM "游戏档案"
             WHERE jsonb_typeof("复盘数据") = 'array'
               AND "复盘数据" <> '[]'::jsonb
               AND EXISTS (
                 SELECT 1 FROM jsonb_array_elements("复盘数据") AS x
                  WHERE jsonb_typeof(x) = 'object'
                    AND (x ? 'duan' OR x ? 'pi_zhu' OR x ? 'zhuang_tai' OR x ? 'ju_pi_zhu')
               )
          ) AS e
          CROSS JOIN LATERAL jsonb_array_elements(e."复盘数据") WITH ORDINALITY AS j(elem, ord)
          CROSS JOIN LATERAL jsonb_each(CASE WHEN jsonb_typeof(j.elem) = 'object' THEN j.elem ELSE '{}'::jsonb END) AS kv
         ORDER BY e."ID", kv.key,
                  CASE WHEN jsonb_typeof(kv.value) = 'array' THEN jsonb_array_length(kv.value) ELSE 0 END DESC,
                  CASE WHEN kv.value IN ('[]'::jsonb, '""'::jsonb, 'null'::jsonb) THEN 1 ELSE 0 END,
                  j.ord DESC
      ) AS s
     GROUP BY s."ID"
  ) AS 合并
 WHERE d."ID" = 合并."ID";

UPDATE "游戏档案"
   SET "复盘数据" = '{}'::jsonb
 WHERE "复盘数据" = '[]'::jsonb;
