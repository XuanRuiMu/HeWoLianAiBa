/* 铺墨过渡期的渲染闸：
   过渡时父页用全屏画布铺墨，草背景要么全冻结、要么降频，避免抢 GPU。
   但"整段冻结"会让镜头逻辑继续跑、画面却停在冻结前那一帧：解冻首帧的 TAA 历史仍是旧帧，
   一晃镜头就拖残影。所以这里改成"按时间预算降频放行"，镜头始终跟手；
   解冻瞬间再让 TAAPass 丢弃历史（needsHistoryReset），残影从源头消失。 */
(function () {
  if (!window || window.__caoDiYuBianYi) return;

  var 过渡上限毫秒 = 5000;
  var 放行间隔毫秒 = 20;
  var 慢帧阈值毫秒 = 24;
  try {
    var 参表 = new URLSearchParams(window.location.search);
    var 参 = parseInt(参表.get('guoDuYiZhiShangXian'), 10);
    if (isFinite(参) && 参 >= 1000 && 参 <= 30000) 过渡上限毫秒 = 参;
    var 参频 = parseInt(参表.get('caoDiJiangPin'), 10);
    if (isFinite(参频) && 参频 >= 0 && 参频 <= 200) 放行间隔毫秒 = 参频;
  } catch (eCan) {}

  var 状态 = {
    过渡中: false,
    过渡起时: 0,
    过渡上限毫秒: 过渡上限毫秒,
    放行间隔毫秒: 放行间隔毫秒,
    上次放行: 0,
    上次调用: 0,
    放行帧数: 0,
    跳过帧数: 0,
    历史重置次数: 0,
    jian: function (根, 机) {
      if (!状态.过渡中) return false;
      var 现在 = performance.now();
      if (状态.过渡起时 && 现在 - 状态.过渡起时 > 状态.过渡上限毫秒) {
        状态.过渡中 = false;
        状态.过渡起时 = 0;
        重置时域历史();
        return false;
      }
      var 帧间隔 = 状态.上次调用 ? 现在 - 状态.上次调用 : 0;
      状态.上次调用 = 现在;
      var 预算 = 状态.放行间隔毫秒;
      if (预算 > 0 && 帧间隔 > 慢帧阈值毫秒) 预算 = 帧间隔 * 2;
      if (预算 > 0 && 现在 - 状态.上次放行 < 预算) {
        状态.跳过帧数++;
        return true;
      }
      状态.上次放行 = 现在;
      状态.放行帧数++;
      return false;
    },
    重置时域历史: 重置时域历史,
  };

  function 取后期处理() {
    var 体验 = window.__experience;
    var 引擎 = 体验 && 体验.engine;
    if (!引擎 || typeof 引擎.getPostProcessing !== 'function') return null;
    try {
      return 引擎.getPostProcessing() || null;
    } catch (eHou) {
      return null;
    }
  }

  function 重置时域历史() {
    var 后期 = 取后期处理();
    if (!后期 || typeof 后期.getTAAPass !== 'function') return false;
    var 期 = null;
    try {
      期 = 后期.getTAAPass();
    } catch (eTaa) {
      return false;
    }
    if (!期) return false;
    期.needsHistoryReset = true;
    状态.历史重置次数++;
    return true;
  }

  window.__caoDiYuBianYi = 状态;

  window.addEventListener('message', function (事) {
    var 数 = 事 && 事.data;
    if (!数 || 数.type !== 'grass-transition') return;
    var 新值 = !!数.active;
    if (新值 === 状态.过渡中) return;
    状态.过渡中 = 新值;
    状态.过渡起时 = 新值 ? performance.now() : 0;
    状态.上次放行 = 0;
    状态.上次调用 = 0;
    if (!新值) 重置时域历史();
  });
})();
