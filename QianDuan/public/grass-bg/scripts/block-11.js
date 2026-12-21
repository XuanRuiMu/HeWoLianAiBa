
(function () {
  if (!window || window.__caoDiYuBianYi) return;

  var 过渡上限毫秒 = 5000;
  try {
    var 参 = parseInt(new URLSearchParams(window.location.search).get('guoDuYiZhiShangXian'), 10);
    if (isFinite(参) && 参 >= 1000 && 参 <= 30000) 过渡上限毫秒 = 参;
  } catch (eCan) {}

  var 状态 = {
    过渡中: false,
    过渡起时: 0,
    过渡上限毫秒: 过渡上限毫秒,
    jian: function (根, 机) {
      if (!状态.过渡中) return false;
      if (状态.过渡起时 && performance.now() - 状态.过渡起时 > 状态.过渡上限毫秒) {
        状态.过渡中 = false;
        状态.过渡起时 = 0;
        return false;
      }
      return true;
    },
  };

  window.__caoDiYuBianYi = 状态;

  window.addEventListener('message', function (事) {
    var 数 = 事 && 事.data;
    if (!数 || 数.type !== 'grass-transition') return;
    var 新值 = !!数.active;
    if (新值 === 状态.过渡中) return;
    状态.过渡中 = 新值;
    状态.过渡起时 = 新值 ? performance.now() : 0;
  });
})();
