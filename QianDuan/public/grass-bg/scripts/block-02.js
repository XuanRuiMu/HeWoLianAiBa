
        (function () {
            var 已注入 = false;
            var 兜底毫秒 = 15000;
            var 过渡重试上限毫秒 = 30000;
            try {
                var 参 = new URLSearchParams(window.location.search).get('zhuRuChaoShi');
                var 值 = parseInt(参, 10);
                if (isFinite(值) && 值 >= 1000 && 值 <= 60000) 兜底毫秒 = 值;
            } catch (eCan) {}
            function 注入引擎() {
                if (已注入) return;
                已注入 = true;
                var 节 = document.createElement('script');
                节.type = 'module';
                节.crossOrigin = 'anonymous';
                节.src = './references/-assets-index-G3tB3Owe-purple.patched.js?v=' + Date.now();
                document.head.appendChild(节);
            }
            function 过渡进行中() {
                try {
                    var 父 = window.parent;
                    if (!父 || 父 === window) return false;
                    var 盖 = 父.document.querySelector('.guodu-fugai');
                    if (!盖) return false;
                    return 盖.style.display !== 'none';
                } catch (eFu) {
                    return false;
                }
            }
            window.__caoDiZhuRuYinQing = 注入引擎;
            window.addEventListener('message', function (事) {
                var 数 = 事 && 事.data;
                if (!数 || 数.type !== 'grass-go') return;
                注入引擎();
            });
            var 兜底起 = performance.now();
            function 兜底等待() {
                if (已注入) return;
                if (过渡进行中() && performance.now() - 兜底起 < 过渡重试上限毫秒) {
                    setTimeout(兜底等待, 300);
                    return;
                }
                注入引擎();
            }
            setTimeout(兜底等待, 兜底毫秒);
        })();
