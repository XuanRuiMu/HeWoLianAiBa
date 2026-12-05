(function () {
  var 待落定天气 = null;
  var 待落定起点 = 0;
  var 上次雨天 = null;
  var 上次天气 = null;

  function 取天气控制器() {
    var 体验 = window.__experience;
    var 后期 = 体验 && 体验.postProcessing;
    if (!后期 || !后期.weatherController || !后期.weatherController.tweaksValue) return null;
    return 后期.weatherController;
  }

  function 取当前天气(控制器) {
    if (typeof 控制器.getActiveWeatherId === 'function') {
      var 标识 = 控制器.getActiveWeatherId();
      if (标识) return 标识;
    }
    var 强制 = 控制器.tweaksValue.forceState;
    return 强制 && 强制 !== 'none' ? 强制 : null;
  }

  function 上报(控制器) {
    var 天气 = 取当前天气(控制器);
    if (!天气) return;
    var 雨天 = 天气 === 'rain';
    window.__yuZhuangTai = { tianQi: 天气, 雨天: 雨天, 时间: Date.now() };
    if (天气 === 上次天气 && 雨天 === 上次雨天) return;
    上次天气 = 天气;
    上次雨天 = 雨天;
    if (window.parent === window) return;
    window.parent.postMessage(
      { source: 'cao-di-bei-jing', zhuangTai: 'tian-qi', tianQi: 天气, yuShui: 雨天 },
      window.location.origin,
    );
  }

  function 节拍() {
    var 控制器 = 取天气控制器();
    if (!控制器) return;
    if (待落定天气 !== null) {
      var 切换中 = typeof 控制器.isTransitioning === 'function' && 控制器.isTransitioning();
      var 已落定 = 取当前天气(控制器) === 待落定天气;
      if ((已落定 && !切换中) || Date.now() - 待落定起点 > 10000) {
        控制器.tweaksValue.forceState = 'none';
        待落定天气 = null;
      }
    }
    上报(控制器);
  }

  function 切换天气(控制器, 雨天) {
    var 目标 = 雨天 ? 'rain' : 'clear';
    待落定天气 = 目标;
    待落定起点 = Date.now();
    控制器.tweaksValue.forceState = 目标;
  }

  function 同步雨() {
    var 控制器 = 取天气控制器();
    if (!控制器 || 待落定天气 === null) return;
    控制器.tweaksValue.forceState = 待落定天气;
  }

  if (window.__caoDiXunHuan && window.__caoDiXunHuan.guiDangChongFang) {
    window.__caoDiXunHuan.guiDangChongFang('yu-shui', 同步雨);
  }

  window.addEventListener('message', function (事件) {
    if (事件.source !== window.parent) return;
    var 数据 = 事件.data;
    if (!数据) return;
    var 控制器 = 取天气控制器();
    if (!控制器) return;
    if (数据.type === 'grass-rain') 切换天气(控制器, !!数据.enabled);
    else if (数据.type === 'grass-rain-query') 上报(控制器);
  });

  setInterval(节拍, 400);
})();
