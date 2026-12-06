(() => {
    'use strict';

    const boot = () => {
        const chat = document.querySelector('#chat');
        const sheld = document.getElementById('sheld');
        if (!chat || !sheld || document.getElementById('sf-fab')) return;

        const STORAGE_KEY = 'st_folio_reader_v1';
        const DB_NAME = 'st_folio_reader_assets';
        const DB_STORE = 'assets';
        const MAX_BG = 6;

        const ICONS = {
            book: '<svg viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
            sun: '<svg class="sf-svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
            moon: '<svg class="sf-svg" viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
            close: '<svg class="sf-svg" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>'
        };

        const DEFAULTS = {
            paper: '#f3efe6', ink: '#322d26', quote: '#7c5c3e', uiTheme: 'light',
            fontSize: 17, lineHeight: 1.9, paraGap: 0.95, firstIndent: false, statusScale: 1,
            leftSpace: 24, rightSpace: 24, topSpace: 10, bottomSpace: 10, textAlign: 'justify',
            flipMode: 'curl', hideFloat: false, floatDock: true,
            backgroundId: null, backgroundEnabled: false, bgColors: {}, floatX: 1, floatY: 0.56
        };

        const THEMES = [
            { name: '素宣白', paper: '#f3efe6', ink: '#322d26', quote: '#7c5c3e' },
            { name: '暖杏黄', paper: '#e7dac2', ink: '#3e3326', quote: '#8a5a36' },
            { name: '雾蓝纸', paper: '#d4dae0', ink: '#2d3540', quote: '#4b6584' },
            { name: '竹影绿', paper: '#d6e2d3', ink: '#263529', quote: '#3d6b4c' },
            { name: '焦糖夜', paper: '#1e1c1a', ink: '#d6cfc5', quote: '#c8a682' },
            { name: '深石板', paper: '#1c2026', ink: '#c8d0da', quote: '#8fa8c8' }
        ];
        const FLIPS = [['curl', '仿真'], ['cover', '覆盖'], ['slide', '平移'], ['vertical', '上下'], ['scroll', '自由滚动'], ['none', '无动画']];
        const ALIGNS = [['left', '左对齐'], ['justify', '两端'], ['right', '右对齐']];

        const settings = Object.assign({}, DEFAULTS);
        try {
            const rawSaved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
            if (rawSaved && typeof rawSaved === 'object') {
                if (rawSaved.leftSpace == null && Number.isFinite(Number(rawSaved.sideSpace))) rawSaved.leftSpace = Number(rawSaved.sideSpace);
                if (rawSaved.rightSpace == null && Number.isFinite(Number(rawSaved.sideSpace))) rawSaved.rightSpace = Number(rawSaved.sideSpace);
                Object.assign(settings, rawSaved);
            }
        } catch {}

        if (!['curl', 'cover', 'slide', 'vertical', 'scroll', 'none'].includes(settings.flipMode)) settings.flipMode = 'curl';
        if (!['left', 'justify', 'right'].includes(settings.textAlign)) settings.textAlign = 'justify';
        if (!['light', 'dark'].includes(settings.uiTheme)) settings.uiTheme = 'light';
        settings.statusScale = Math.min(1, Math.max(0.35, Number.isFinite(Number(settings.statusScale)) ? Number(settings.statusScale) : 1));
        settings.firstIndent = !!settings.firstIndent;


        function normalizeHexColor(raw) {
            const cleaned = String(raw || '').trim().replace(/^#+/, '');
            if (/^[0-9a-fA-F]{3}$/.test(cleaned)) return '#' + cleaned.split('').map(c => c + c).join('').toLowerCase();
            if (/^[0-9a-fA-F]{6}$/.test(cleaned) || /^[0-9a-fA-F]{8}$/.test(cleaned)) return '#' + cleaned.toLowerCase();
            return null;
        }
        settings.paper = normalizeHexColor(settings.paper) || DEFAULTS.paper;
        settings.ink = normalizeHexColor(settings.ink) || DEFAULTS.ink;
        settings.quote = normalizeHexColor(settings.quote) || DEFAULTS.quote;
        if (!settings.bgColors || typeof settings.bgColors !== 'object' || Array.isArray(settings.bgColors)) {
            settings.bgColors = {};
        } else {
            const clean = {};
            for (const [bid, pair] of Object.entries(settings.bgColors)) {
                if (!bid || !pair || typeof pair !== 'object') continue;
                clean[bid] = { ink: normalizeHexColor(pair.ink) || settings.ink, quote: normalizeHexColor(pair.quote) || settings.quote };
            }
            settings.bgColors = clean;
        }

        function ensureBgColorEntry(bgId, seedInk = settings.ink, seedQuote = settings.quote) {
            if (!bgId) return null;
            if (!settings.bgColors[bgId] || typeof settings.bgColors[bgId] !== 'object') {
                settings.bgColors[bgId] = { ink: normalizeHexColor(seedInk) || DEFAULTS.ink, quote: normalizeHexColor(seedQuote) || DEFAULTS.quote };
            }
            return settings.bgColors[bgId];
        }
        function getEffectiveColors() {
            if (settings.backgroundEnabled && settings.backgroundId) {
                const entry = settings.bgColors[settings.backgroundId];
                if (entry) return { ink: normalizeHexColor(entry.ink) || settings.ink, quote: normalizeHexColor(entry.quote) || settings.quote };
            }
            return { ink: settings.ink, quote: settings.quote };
        }
        function setEffectiveColor(key, hex) {
            if (key === 'paper') { settings.paper = hex; return; }
            if (key === 'ink' || key === 'quote') {
                if (settings.backgroundEnabled && settings.backgroundId) ensureBgColorEntry(settings.backgroundId)[key] = hex;
                else settings[key] = hex;
            }
        }

        let enabled = false, active = null, activeIndex = 0, page = 0, frame = 0, turning = null;
        let wasKbOpen = false, lockedSheldH = 0, unlockTimer = null, lastBarCloseTime = 0;
        let origThemeColor = null, vpRaf = 0, toastTimer = null, infoMessage = null, infoTimer = null;
        let loadingEarlier = false, dirSig = '', dbPromise = null, backgrounds = [], bgBusy = false;
        let sweepTimer = null;

        const saveSettings = () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch {} };
        const messages = () => [...chat.querySelectorAll('.mes[mesid]')];

        function showToast(msg) {
            let el = document.getElementById('sf-toast');
            if (!el) { el = document.createElement('div'); el.id = 'sf-toast'; document.body.appendChild(el); }
            el.textContent = msg;
            el.classList.add('show');
            clearTimeout(toastTimer);
            toastTimer = setTimeout(() => el.classList.remove('show'), 1900);
        }

        /* ---- 内置轻量防卡顿：安全休眠/唤醒非当前楼层 iframe ---- */
        function hibernateIframe(ifr) {
            if (!ifr || ifr.dataset.sfHib === '1') return;
            const hasDoc = ifr.hasAttribute('srcdoc') && ifr.getAttribute('srcdoc') !== '';
            const rawSrc = ifr.getAttribute('src') || '';
            const hasSrc = !!rawSrc && rawSrc !== 'about:blank' && /^(https?:|\/|data:)/i.test(rawSrc);
            if (!hasDoc && !hasSrc) return;
            if (hasDoc) { ifr.dataset.sfSrcdoc = ifr.getAttribute('srcdoc'); ifr.removeAttribute('srcdoc'); }
            if (hasSrc) ifr.dataset.sfSrc = rawSrc;
            ifr.dataset.sfHib = '1';
            ifr.setAttribute('src', 'about:blank');
        }
        function wakeIframe(ifr) {
            if (!ifr || ifr.dataset.sfHib !== '1') return;
            delete ifr.dataset.sfHib;
            if (ifr.dataset.sfSrcdoc !== undefined) { ifr.setAttribute('srcdoc', ifr.dataset.sfSrcdoc); delete ifr.dataset.sfSrcdoc; }
            if (ifr.dataset.sfSrc !== undefined) { ifr.setAttribute('src', ifr.dataset.sfSrc); delete ifr.dataset.sfSrc; }
            else ifr.removeAttribute('src');
        }
        function wakeAllIframes() {
            chat.querySelectorAll('iframe[data-sf-hib="1"]').forEach(wakeIframe);
        }
        function scheduleIframeSweep(delay = 650) {
            clearTimeout(sweepTimer);
            if (!enabled) return;
            sweepTimer = setTimeout(() => {
                sweepTimer = null;
                if (!enabled || turning) return;
                const list = chat.querySelectorAll(':scope > .mes[mesid]');
                for (let i = 0; i < list.length; i++) {
                    const mes = list[i], keep = mes === active;
                    const ifrs = mes.querySelectorAll('iframe');
                    for (let j = 0; j < ifrs.length; j++) {
                        if (keep) wakeIframe(ifrs[j]);
                        else hibernateIframe(ifrs[j]);
                    }
                }
            }, delay);
        }

        /* ---- 壁纸取色与 IndexedDB 存储（自动压缩至 1280px 降显存） ---- */
        function extractWallpaperPalette(img) {
            try {
                const w = 36, h = 48, canvas = document.createElement('canvas');
                canvas.width = w; canvas.height = h;
                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                if (!ctx) return null;
                ctx.drawImage(img, 0, 0, w, h);
                const sample = (y0, y1) => {
                    const data = ctx.getImageData(0, y0, w, Math.max(1, y1 - y0)).data;
                    let r = 0, g = 0, b = 0, c = 0;
                    for (let i = 0; i < data.length; i += 4) {
                        if (data[i + 3] < 20) continue;
                        r += data[i]; g += data[i + 1]; b += data[i + 2]; c++;
                    }
                    if (!c) return { hex: '#e8edf2', lum: 220 };
                    r = Math.round(r / c); g = Math.round(g / c); b = Math.round(b / c);
                    return { hex: '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join(''), lum: (r * 299 + g * 587 + b * 114) / 1000 };
                };
                const topS = sample(0, 6), botS = sample(h - 6, h), midS = sample(6, h - 6);
                return { top: topS.hex, bot: botS.hex, mid: midS.hex, topInk: topS.lum < 128 ? '#e6ebf2' : '#2d3540', botInk: botS.lum < 128 ? '#e6ebf2' : '#2d3540' };
            } catch { return null; }
        }
        function getActivePalette() {
            const selBg = backgrounds.find(b => b.id === settings.backgroundId);
            if (selBg && settings.backgroundEnabled && selBg.palette) return selBg.palette;
            return { top: settings.paper, bot: settings.paper, mid: settings.paper, topInk: settings.ink, botInk: settings.ink };
        }
        function syncStatusBarColor(onMode) {
            let meta = document.querySelector('meta[name="theme-color"]');
            if (onMode) {
                if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.appendChild(meta); origThemeColor = ''; }
                else if (origThemeColor === null) origThemeColor = meta.getAttribute('content') || '';
                const pal = getActivePalette();
                meta.setAttribute('content', pal.top);
                document.documentElement.style.setProperty('background-color', pal.top, 'important');
                document.body.style.setProperty('background-color', pal.bot, 'important');
            } else {
                if (meta && origThemeColor !== null) { if (origThemeColor) meta.setAttribute('content', origThemeColor); else meta.remove(); origThemeColor = null; }
                document.documentElement.style.removeProperty('background-color');
                document.body.style.removeProperty('background-color');
            }
        }
        function openDB() {
            if (dbPromise) return dbPromise;
            dbPromise = new Promise((resolve, reject) => {
                if (!indexedDB) return reject(new Error('No IDB'));
                const req = indexedDB.open(DB_NAME, 1);
                req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(DB_STORE)) req.result.createObjectStore(DB_STORE); };
                req.onsuccess = () => resolve(req.result);
                req.onerror = () => reject(req.error);
            });
            return dbPromise;
        }
        const dbGet = key => openDB().then(db => new Promise((res, rej) => { const r = db.transaction(DB_STORE, 'readonly').objectStore(DB_STORE).get(key); r.onsuccess = () => res(r.result || null); r.onerror = () => rej(r.error); }));
        const dbPut = (key, val) => openDB().then(db => new Promise((res, rej) => { const tx = db.transaction(DB_STORE, 'readwrite'); tx.objectStore(DB_STORE).put(val, key); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); }));

        async function prepareImage(item) {
            const rawUrl = URL.createObjectURL(item.blob);
            const img = new Image();
            img.src = rawUrl;
            try { await img.decode(); } catch { URL.revokeObjectURL(rawUrl); throw new Error('图片无法解析'); }
            const palette = extractWallpaperPalette(img);
            let renderUrl = rawUrl;
            const maxDim = 1280, nw = img.naturalWidth || 0, nh = img.naturalHeight || 0;
            if (nw > maxDim || nh > maxDim) {
                try {
                    const scale = maxDim / Math.max(nw, nh), cvs = document.createElement('canvas');
                    cvs.width = Math.max(1, Math.round(nw * scale)); cvs.height = Math.max(1, Math.round(nh * scale));
                    const c2d = cvs.getContext('2d');
                    if (c2d) {
                        c2d.drawImage(img, 0, 0, cvs.width, cvs.height);
                        const scaledBlob = await new Promise(res => cvs.toBlob(res, 'image/jpeg', 0.88));
                        if (scaledBlob) { renderUrl = URL.createObjectURL(scaledBlob); URL.revokeObjectURL(rawUrl); }
                    }
                } catch {}
            }
            return { id: item.id, name: item.name, blob: item.blob, url: renderUrl, palette };
        }

        /* ---- 创建 UI 元素（极简 4 页签控制台） ---- */
        const header = document.createElement('div'); header.id = 'sf-header';
        const heading = document.createElement('div'); heading.id = 'sf-heading';
        const infoBtn = document.createElement('button'); infoBtn.id = 'sf-info-btn'; infoBtn.type = 'button';
        infoBtn.setAttribute('aria-label', '消息信息与思维链');
        infoBtn.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>';
        header.append(heading, infoBtn);

        const footer = document.createElement('div'); footer.id = 'sf-footer';
        const footLeft = document.createElement('span');
        const scrollNav = document.createElement('span'); scrollNav.id = 'sf-scroll-nav'; scrollNav.className = 'sf-scroll-nav';
        const scrollPrevBtn = document.createElement('button'); scrollPrevBtn.type = 'button'; scrollPrevBtn.textContent = '‹ 上一章';
        const scrollNextBtn = document.createElement('button'); scrollNextBtn.type = 'button'; scrollNextBtn.textContent = '下一章 ›';
        scrollNav.append(scrollPrevBtn, scrollNextBtn);
        const footRight = document.createElement('span');
        footer.append(footLeft, scrollNav, footRight);

        const fab = document.createElement('button'); fab.id = 'sf-fab'; fab.type = 'button';
        fab.title = '点按进入阅读 / 打开控制面板，可拖动'; fab.innerHTML = ICONS.book;
        document.body.appendChild(fab);

        const setDlg = document.createElement('dialog'); setDlg.id = 'sf-settings'; setDlg.className = 'sf-sheet';
        setDlg.innerHTML = `
            <div class="sf-handle"></div>
            <div class="sf-sheet-head"><h2>阅读设置</h2><div class="sf-head-actions">
                <button type="button" class="sf-circle-btn" data-act="toggle-ui-theme" title="切换日间/夜间面板">${ICONS.sun}</button>
                <button type="button" class="sf-mode-pill" data-act="toggle-mode">进入阅读</button>
                <button type="button" class="sf-circle-btn" data-act="close" aria-label="关闭">${ICONS.close}</button>
            </div></div>
            <div class="sf-tabs">
                <button type="button" class="sf-tab active" data-tab="color">色彩</button>
                <button type="button" class="sf-tab" data-tab="typo">排版</button>
                <button type="button" class="sf-tab" data-tab="bg">背景</button>
                <button type="button" class="sf-tab" data-tab="pref">偏好</button>
            </div>
            <div class="sf-pane active" data-pane="color">
                <div><div class="sf-sec-title">预设书纸</div><div class="sf-theme-grid">${THEMES.map((t, i) => `<button type="button" class="sf-theme-card" data-theme="${i}" style="--card-bg:${t.paper};--card-fg:${t.ink}" aria-pressed="false"><strong>Aa</strong><span>${t.name}</span></button>`).join('')}</div></div>
                <div><div class="sf-sec-title" id="sf-custom-color-title">自定义调色（输入十六进制色值）</div><div class="sf-color-row">
                    <label class="sf-color-chip"><span>纸张底色</span><span class="sf-hex-box"><span class="sf-hex-prefix">#</span><input type="text" class="sf-hex-input" name="paper" maxlength="9" autocomplete="off" spellcheck="false" placeholder="f3efe6"></span></label>
                    <label class="sf-color-chip"><span>正文颜色</span><span class="sf-hex-box"><span class="sf-hex-prefix">#</span><input type="text" class="sf-hex-input" name="ink" maxlength="9" autocomplete="off" spellcheck="false" placeholder="322d26"></span></label>
                    <label class="sf-color-chip"><span>引用颜色</span><span class="sf-hex-box"><span class="sf-hex-prefix">#</span><input type="text" class="sf-hex-input" name="quote" maxlength="9" autocomplete="off" spellcheck="false" placeholder="f58170"></span></label>
                </div></div>
            </div>
            <div class="sf-pane" data-pane="typo">
                <div class="sf-card-box">
                    <div class="sf-ctrl-row"><span>字号</span><div class="sf-stepper"><button type="button" data-step="fontSize" data-delta="-1">−</button><output data-out="fontSize"></output><button type="button" data-step="fontSize" data-delta="1">+</button></div></div>
                    <div class="sf-ctrl-row"><span>行高</span><div class="sf-stepper"><button type="button" data-step="lineHeight" data-delta="-0.1">−</button><output data-out="lineHeight"></output><button type="button" data-step="lineHeight" data-delta="0.1">+</button></div></div>
                    <div class="sf-ctrl-row"><span>对齐方式</span><div class="sf-align-group">${ALIGNS.map(([v, l]) => `<button type="button" class="sf-align-btn" data-align="${v}" aria-pressed="false">${l}</button>`).join('')}</div></div>
                    <label class="sf-ctrl-row" style="cursor:pointer;"><span>首行缩进</span><input type="checkbox" class="sf-switch" name="firstIndent"></label>
                    <div class="sf-slider-item"><div class="sf-slider-head"><span>左边留白</span><output data-out="leftSpace"></output></div><input type="range" name="leftSpace" min="8" max="80" step="2"></div>
                    <div class="sf-slider-item"><div class="sf-slider-head"><span>右边留白</span><output data-out="rightSpace"></output></div><input type="range" name="rightSpace" min="8" max="80" step="2"></div>
                    <div class="sf-slider-item"><div class="sf-slider-head"><span>正文上留白</span><output data-out="topSpace"></output></div><input type="range" name="topSpace" min="0" max="120" step="2"></div>
                    <div class="sf-slider-item"><div class="sf-slider-head"><span>正文下留白</span><output data-out="bottomSpace"></output></div><input type="range" name="bottomSpace" min="0" max="120" step="2"></div>
                    <div class="sf-slider-item"><div class="sf-slider-head"><span>段落间距</span><output data-out="paraGap"></output></div><input type="range" name="paraGap" min="0" max="2" step="0.05"></div>
                    <div class="sf-slider-item"><div class="sf-slider-head"><span>状态栏大小（翻页模式）</span><output data-out="statusScale"></output></div><input type="range" name="statusScale" min="0.35" max="1" step="0.05"></div>
                </div>
                <div><div class="sf-sec-title">翻页动效</div><div class="sf-flip-grid">${FLIPS.map(([m, l]) => `<button type="button" class="sf-flip-btn" data-flip="${m}" aria-pressed="false">${l}</button>`).join('')}</div></div>
                <button type="button" class="sf-ghost-btn" data-act="reset-typo">恢复默认排版</button>
            </div>
            <div class="sf-pane" data-pane="bg">
                <div class="sf-sec-title">本地背景 · <span id="sf-bg-cnt">0</span> / ${MAX_BG}</div>
                <div class="sf-bg-grid" id="sf-bg-grid"></div>
                <input type="file" name="bgFile" accept="image/png,image/jpeg,image/webp,image/avif" hidden>
                <div id="sf-bg-color-panel" class="sf-bg-color-panel" hidden>
                    <div class="sf-sec-title" id="sf-bg-color-title">当前壁纸专属配色</div>
                    <div class="sf-color-row">
                        <label class="sf-color-chip"><span>正文颜色</span><span class="sf-hex-box"><span class="sf-hex-prefix">#</span><input type="text" class="sf-hex-input" name="bgInk" maxlength="9" autocomplete="off" spellcheck="false" placeholder="322d26"></span></label>
                        <label class="sf-color-chip"><span>引用颜色</span><span class="sf-hex-box"><span class="sf-hex-prefix">#</span><input type="text" class="sf-hex-input" name="bgQuote" maxlength="9" autocomplete="off" spellcheck="false" placeholder="f58170"></span></label>
                    </div>
                </div>
                <p class="sf-note">每张壁纸独立保存专属的正文颜色与引用颜色，切换壁纸时自动生效；点“色彩”里的预设纸色可切回纯色。</p>
            </div>
            <div class="sf-pane" data-pane="pref">
                <label class="sf-switch-row"><span>悬浮球自动贴边收起</span><input type="checkbox" class="sf-switch" name="floatDock"></label>
                <label class="sf-switch-row"><span>隐藏悬浮球</span><input type="checkbox" class="sf-switch" name="hideFloat"></label>
                <button type="button" class="sf-ghost-btn" data-act="open-dir">打开章节目录</button>
                <p class="sf-note">轻量版已内置单层壁纸、复用翻页快照与旧楼层 iframe 自动休眠；隐藏悬浮球后，仍可点顶栏「扩展」面板、底栏魔棒菜单或阅读页右上角「···」打开设置。</p>
            </div>`;
        document.body.appendChild(setDlg);

        const infoDlg = document.createElement('dialog'); infoDlg.id = 'sf-info'; infoDlg.className = 'sf-sheet';
        infoDlg.innerHTML = `<div class="sf-handle"></div><div class="sf-sheet-head"><h2>消息信息与思维链</h2><button type="button" class="sf-circle-btn" data-close aria-label="关闭">${ICONS.close}</button></div>
            <dl class="sf-meta-grid"><div class="sf-meta-card"><dt>耗时</dt><dd data-timer>暂无</dd></div><div class="sf-meta-card"><dt>Token</dt><dd data-tokens>暂无</dd></div><div class="sf-meta-card"><dt>版本</dt><dd data-swipe>1 / 1</dd></div></dl>
            <div class="sf-reasoning-head"><span>思维链</span><small data-state></small></div><div class="sf-reasoning-box" tabindex="0"></div>
            <div class="sf-info-btns"><button type="button" data-sw="left">上一版本</button><button type="button" data-sw="right">下一版本 / 换一条</button><button type="button" data-open-dir>章节目录</button><button type="button" data-open-set>阅读设置</button></div>`;
        document.body.appendChild(infoDlg);

        const dirDlg = document.createElement('dialog'); dirDlg.id = 'sf-dir'; dirDlg.className = 'sf-sheet';
        dirDlg.innerHTML = `<div class="sf-handle"></div><div class="sf-sheet-head"><h2>章节目录 <small data-dir-total style="font-size:12px;font-weight:400;color:var(--sf-sh-muted);margin-left:6px;"></small></h2><button type="button" class="sf-circle-btn" data-close aria-label="关闭">${ICONS.close}</button></div><button type="button" class="sf-ghost-btn" data-load-earlier>加载更早的消息</button><div class="sf-dir-list"></div>`;
        document.body.appendChild(dirDlg);

        [setDlg, infoDlg, dirDlg].forEach(d => d.addEventListener('click', e => {
            if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right) d.close(); }
        }));

        /* ---- 顶底栏与键盘锁高 ---- */
        const hasOpenDrawer = () => !!document.querySelector('#top-settings-holder .drawer-content.openDrawer, #rightNavHolder .drawer-content.openDrawer');
        const isTopOpen = () => document.body.classList.contains('sf-top-open');
        const isBotOpen = () => document.body.classList.contains('sf-bot-open');

        function lockSheldHeight(lock) {
            clearTimeout(unlockTimer);
            const s = document.getElementById('sheld'); if (!s) return;
            if (lock) { const h = lockedSheldH || s.clientHeight || window.innerHeight; if (h > 200) { lockedSheldH = h; s.style.setProperty('height', h + 'px', 'important'); s.style.setProperty('bottom', 'auto', 'important'); } }
            else { s.style.removeProperty('height'); s.style.removeProperty('bottom'); lockedSheldH = 0; }
        }
        function clearBottomInline(form) { if (!form) return; form.style.removeProperty('top'); form.style.removeProperty('bottom'); }
        function syncBottomPos() {
            const form = document.getElementById('form_sheld'); if (!isBotOpen() || !form) return;
            const vv = window.visualViewport, viewTop = vv ? (vv.offsetTop || 0) : 0, viewHeight = vv ? vv.height : (window.innerHeight || document.documentElement.clientHeight || 0);
            const formH = form.getBoundingClientRect().height || 52, targetTop = Math.max(viewTop + 48, Math.round(viewTop + viewHeight - formH));
            form.style.setProperty('bottom', 'auto', 'important'); form.style.setProperty('top', `${targetTop}px`, 'important');
            const dy = form.getBoundingClientRect().top - targetTop;
            if (Math.abs(dy) > 1) form.style.setProperty('top', `${Math.round(targetTop - dy)}px`, 'important');
        }
        function setTopBar(open) { const show = !!open, was = isTopOpen(); document.body.classList.toggle('sf-top-open', show); if (show) setBotBar(false); else if (was) lastBarCloseTime = Date.now(); }
        function setBotBar(open) {
            const show = !!open, was = isBotOpen(), form = document.getElementById('form_sheld');
            document.body.classList.toggle('sf-bot-open', show);
            if (show) { document.body.classList.remove('sf-top-open'); lockSheldHeight(true); syncBottomPos(); setTimeout(syncBottomPos, 60); }
            else {
                if (was) lastBarCloseTime = Date.now();
                if (form) { clearBottomInline(form); if (form.contains(document.activeElement)) document.activeElement?.blur?.(); }
                clearTimeout(unlockTimer);
                unlockTimer = setTimeout(() => { if (!isBotOpen() && !document.body.classList.contains('sf-kb-open')) { lockSheldHeight(false); if (enabled) layout(); } }, 220);
            }
        }
        function closeBars() { lastBarCloseTime = Date.now(); if (!hasOpenDrawer()) setTopBar(false); setBotBar(false); }
        function updateVP() {
            vpRaf = 0; if (!enabled) return;
            const vv = window.visualViewport, ih = window.innerHeight || document.documentElement.clientHeight || 0, kbOpen = !!(vv && ih - vv.height > 100);
            document.body.classList.toggle('sf-kb-open', kbOpen);
            document.documentElement.style.setProperty('--sf-vh', kbOpen ? Math.round(vv.height) + 'px' : '100dvh');
            document.documentElement.style.setProperty('--sf-vtop', kbOpen ? Math.max(0, Math.round(vv.offsetTop || 0)) + 'px' : '0px');
            syncBottomPos();
            if (wasKbOpen && !kbOpen) {
                lastBarCloseTime = Date.now();
                if (!isBotOpen()) { clearTimeout(unlockTimer); unlockTimer = setTimeout(() => { if (!isBotOpen() && !document.body.classList.contains('sf-kb-open')) { lockSheldHeight(false); if (enabled) layout(); } }, 200); }
            }
            wasKbOpen = kbOpen;
        }
        const schedVP = () => { if (!vpRaf && enabled) vpRaf = requestAnimationFrame(updateVP); };

        /* ---- 原地分栏 + 零重复克隆翻页引擎 ---- */
        const getViewport = (mes = active) => mes?.querySelector('.mes_block') || null;
        const getMesText = (mes = active) => mes?.querySelector('.mes_text') || null;
        let pendingSyncAfterTurn = false, messageTemplateCache = null;
        const scrollBound = new WeakSet(), wordCountCache = new WeakMap(), wrappedSigCache = new WeakMap();
        const invalidateTemplate = () => { messageTemplateCache = null; };
        const resetChatTransform = () => { document.body.classList.remove('sf-turning'); chat.style.removeProperty('transform'); chat.style.removeProperty('box-shadow'); chat.style.removeProperty('z-index'); };
        const getExactColWidth = (mes = active) => { const w = mes ? mes.getBoundingClientRect().width : 0; return w > 40 ? Math.floor(w) : 0; };
        const totalPagesOf = (mes = active) => { const v = getViewport(mes), colW = getExactColWidth(mes) || v?.clientWidth || 0; return (!v || !colW) ? 1 : Math.max(1, Math.ceil((v.scrollWidth + 32) / (colW + 40))); };
        const totalChaptersCount = (list = messages()) => Math.max(list.length, window.SillyTavern?.getContext?.()?.chat?.length || 0, list.reduce((mx, el) => Math.max(mx, (Number(el.getAttribute('mesid')) || 0) + 1), 0));

        function getCachedWordCount(mes) {
            const textEl = getMesText(mes); if (!textEl) return 0;
            const raw = textEl.textContent || '', rawLen = raw.length, cached = wordCountCache.get(mes);
            if (cached && cached.rawLen === rawLen) return cached.count;
            let txt = raw;
            if (textEl.querySelector('style, script')) { const c = textEl.cloneNode(true); c.querySelectorAll('style, script').forEach(n => n.remove()); txt = c.textContent || ''; }
            const count = txt.replace(/\s+/g, '').length;
            wordCountCache.set(mes, { rawLen, count });
            return count;
        }
        function updateHeaderFooter(cachedTotalPages = 0) {
            if (!active) { heading.textContent = '小说阅读器'; footLeft.textContent = ''; footRight.textContent = ''; return; }
            const ctx = window.SillyTavern?.getContext?.(), ch = ctx?.characters?.[ctx.characterId];
            const nextTitle = `${active.getAttribute('mesid') || '0'} ${ch?.name || ch?.data?.name || ctx?.name2 || active.getAttribute('ch_name') || ''}`.trim();
            if (heading.textContent !== nextTitle) heading.textContent = nextTitle;
            const len = getCachedWordCount(active), nextLeft = len ? `${len.toLocaleString()} 字` : '';
            if (footLeft.textContent !== nextLeft) footLeft.textContent = nextLeft;
            if (settings.flipMode === 'scroll') {
                const v = getViewport(active), maxScroll = v ? Math.max(0, v.scrollHeight - v.clientHeight) : 0;
                const nextRight = `${maxScroll > 2 ? Math.min(100, Math.max(0, Math.round((v.scrollTop / maxScroll) * 100))) : 100}%`;
                if (footRight.textContent !== nextRight) footRight.textContent = nextRight;
                const list = messages(), idx = list.indexOf(active);
                scrollPrevBtn.disabled = idx <= 0; scrollNextBtn.disabled = idx < 0 || idx >= list.length - 1;
            } else {
                const nextRight = `${page + 1} / ${cachedTotalPages || totalPagesOf(active)}`;
                if (footRight.textContent !== nextRight) footRight.textContent = nextRight;
            }
        }
        function wrapMessage(mes) {
            const v = getViewport(mes), text = getMesText(mes); if (!v || !text) return;
            if (!scrollBound.has(v)) {
                scrollBound.add(v); let scRaf = 0;
                v.addEventListener('scroll', () => { if (!enabled || settings.flipMode !== 'scroll' || scRaf) return; scRaf = requestAnimationFrame(() => { scRaf = 0; updateHeaderFooter(); }); }, { passive: true });
            }
            const sig = text.childElementCount + ':' + (text.textContent?.length || 0);
            if (wrappedSigCache.get(mes) === sig) return;
            wrappedSigCache.set(mes, sig);
            for (const det of text.querySelectorAll('details')) det.classList.toggle('sf-rich-details', !!det.querySelector('iframe, table, svg, canvas, style, img, input, button'));
            for (const child of text.children) {
                if (!child || ['P', 'DETAILS', 'STYLE', 'SCRIPT', 'HR', 'BR', 'IFRAME'].includes(child.tagName)) continue;
                const pCount = child.querySelectorAll('p').length, textLen = (child.textContent || '').replace(/\s+/g, '').length;
                if ((pCount >= 2 && textLen > 160) || textLen > 260) { child.classList.remove('sf-status-card'); continue; }
                const isCard = !!child.querySelector('input[type="checkbox"], input[type="radio"], button, [onclick]') || (!!child.querySelector('table, svg, canvas, iframe') && pCount <= 1);
                child.classList.toggle('sf-status-card', isCard);
            }
            const toMark = [];
            for (const el of text.querySelectorAll('div, section, article, blockquote, pre')) {
                if (el.classList.contains('sf-flow-break') || el.closest('details') || el.querySelector('iframe, table, svg, canvas, style, input, button, details')) continue;
                const cs = window.getComputedStyle(el);
                if (cs.position !== 'static' || /flex|grid/.test(cs.display)) continue;
                if (el.querySelector('p') && el.offsetHeight > 140) toMark.push(el);
            }
            for (const el of toMark) el.classList.add('sf-flow-break');
        }
        function applyColumnsTo(mes) {
            const v = getViewport(mes), text = getMesText(mes), colW = getExactColWidth(mes);
            if (v && text && colW > 0) {
                const colStr = `${colW}px`, vpH = Math.floor(v.clientHeight || 0);
                if (v.style.getPropertyValue('--sf-vp-w') !== colStr) v.style.setProperty('--sf-vp-w', colStr);
                if (vpH > 120 && v.style.getPropertyValue('--sf-vp-h') !== `${vpH}px`) v.style.setProperty('--sf-vp-h', `${vpH}px`);
                if (settings.flipMode !== 'scroll' && text.style.getPropertyValue('--sf-col-w') !== colStr) text.style.setProperty('--sf-col-w', colStr);
                wrapMessage(mes);
            }
            return colW;
        }
        function unwrapAll() {
            clearTimeout(sweepTimer); invalidateTemplate(); resetChatTransform(); wakeAllIframes();
            chat.querySelectorAll('.sf-flow-break').forEach(el => el.classList.remove('sf-flow-break'));
            chat.querySelectorAll('.sf-rich-details').forEach(el => el.classList.remove('sf-rich-details'));
            chat.querySelectorAll('.sf-status-card').forEach(el => el.classList.remove('sf-status-card'));
            chat.querySelectorAll('.mes').forEach(el => {
                el.classList.remove('sf-active');
                const v = getViewport(el), t = getMesText(el);
                if (v) { v.style.removeProperty('--sf-vp-w'); v.style.removeProperty('--sf-vp-h'); v.scrollLeft = 0; }
                if (t) t.style.removeProperty('--sf-col-w');
            });
        }
        function layout() {
            if (!enabled) return;
            let tp = 0;
            if (active) {
                const colW = applyColumnsTo(active), v = getViewport(active);
                if (v && colW > 0) {
                    if (settings.flipMode === 'scroll') v.scrollLeft = 0;
                    else { tp = Math.max(1, Math.ceil((v.scrollWidth + 32) / (colW + 40))); page = Math.max(0, Math.min(page, tp - 1)); v.scrollLeft = page * (colW + 40); }
                }
            }
            const list = messages(), i = list.indexOf(active);
            if (i >= 0) activeIndex = i;
            updateHeaderFooter(tp); syncBottomPos();
        }

        let pendingFollowAfterId = null, pendingFollowUntil = 0;
        const getMaxMesId = (list = messages()) => list.reduce((mx, el) => Math.max(mx, Number(el.getAttribute('mesid')) || -1), -1);
        const armFollowNewMessage = () => { pendingFollowAfterId = getMaxMesId(); pendingFollowUntil = Date.now() + 20000; };
        const clearFollowNewMessage = () => { pendingFollowAfterId = null; pendingFollowUntil = 0; };

        function selectMessage(el, goLast = false) {
            const changed = active !== el;
            if (active && changed) { active.classList.remove('sf-active'); const oldV = getViewport(active); if (oldV) oldV.scrollLeft = 0; invalidateTemplate(); }
            active = el; if (changed) page = 0;
            if (active) {
                active.querySelectorAll('iframe[data-sf-hib="1"]').forEach(wakeIframe);
                active.classList.add('sf-active'); layout();
                if (settings.flipMode === 'scroll') { const v = getViewport(active); if (v && changed) v.scrollTop = goLast ? v.scrollHeight : 0; }
                else if (goLast) { page = Math.max(0, totalPagesOf(active) - 1); layout(); }
                scheduleIframeSweep(650);
            } else layout();
        }
        function cancelTurn() { if (!turning) return; const cur = turning; turning = null; cur.cancel?.(); cur.layer?.remove(); resetChatTransform(); cur.rollback?.(); }
        function finishTurnImmediate() { if (!turning) return; const cur = turning; turning = null; cur.cancel?.(); cur.rollback = null; cur.layer?.remove(); resetChatTransform(); if (pendingSyncAfterTurn) { pendingSyncAfterTurn = false; schedule(); } }
        function stripIdsFast(el) { if (el.hasAttribute('id')) el.removeAttribute('id'); el.querySelectorAll('[id]').forEach(n => n.removeAttribute('id')); }
        function getSanitizedBlockClone(sourceMes, slot = 'front') {
            const srcBlock = getViewport(sourceMes); if (!srcBlock) return null;
            // 同章复用已清洗节点（正面 + 背面各缓存 1 份），翻页零重复 cloneNode
            if (!messageTemplateCache || messageTemplateCache.source !== sourceMes) {
                const cBlock = srcBlock.cloneNode(true);
                cBlock.querySelectorAll('script, iframe, video, audio, object, embed, .mes_reasoning_details, .mes_reasoning_header, .mes_reasoning_content').forEach(n => n.remove());
                stripIdsFast(cBlock); cBlock.scrollLeft = 0;
                messageTemplateCache = { source: sourceMes, front: cBlock, back: null };
            }
            if (slot === 'back') {
                if (!messageTemplateCache.back) messageTemplateCache.back = messageTemplateCache.front.cloneNode(true);
                return messageTemplateCache.back;
            }
            return messageTemplateCache.front;
        }
        function buildChatClone(colW, exactScroll, slot = 'front') {
            const cloneChat = document.createElement('div'); cloneChat.className = 'sf-chat-clone';
            const hClone = header.cloneNode(true); hClone.className = 'sf-header-clone';
            hClone.querySelector('#sf-heading')?.classList.add('sf-heading-clone'); hClone.querySelector('#sf-info-btn')?.classList.add('sf-info-btn-clone'); stripIdsFast(hClone);
            const mClone = document.createElement('div'); mClone.className = active.className;
            const cBlock = getSanitizedBlockClone(active, slot);
            if (cBlock) {
                const colStr = `${colW}px`;
                if (cBlock.style.getPropertyValue('--sf-vp-w') !== colStr) cBlock.style.setProperty('--sf-vp-w', colStr);
                cBlock.scrollLeft = 0;
                const cText = cBlock.querySelector('.mes_text');
                if (cText) {
                    if (cText.style.getPropertyValue('--sf-col-w') !== colStr) cText.style.setProperty('--sf-col-w', colStr);
                    if (exactScroll > 0) cText.style.setProperty('transform', `translate3d(${-exactScroll}px, 0, 0)`, 'important');
                    else cText.style.removeProperty('transform');
                }
                mClone.appendChild(cBlock);
            }
            const fClone = footer.cloneNode(true); fClone.className = 'sf-footer-clone'; fClone.querySelector('#sf-scroll-nav, .sf-scroll-nav')?.remove(); stripIdsFast(fClone);
            cloneChat.append(hClone, mClone, fClone);
            return cloneChat;
        }
        function snapshot(cachedColW = 0, cachedScrollLeft = -1, needBack = false) {
            const srcVp = getViewport(); if (!srcVp || !active) return null;
            const colW = cachedColW || getExactColWidth() || srcVp.clientWidth || 0; if (!colW) return null;
            const exactScroll = cachedScrollLeft >= 0 ? Math.round(cachedScrollLeft) : Math.round(srcVp.scrollLeft || (page * (colW + 40)));
            const layer = document.createElement('div'); layer.className = 'sf-turn-layer';
            const leaf = document.createElement('div'); leaf.className = 'sf-paper-leaf';
            leaf.append(buildChatClone(colW, exactScroll, 'front'));
            layer.append(leaf); sheld.appendChild(layer);
            const backClone = needBack ? buildChatClone(colW, exactScroll, 'back') : null;
            return { layer, leaf, backClone };
        }
        function turn(dir, interactive = false) {
            if (!enabled) return false;
            if (turning) { if (interactive) return false; finishTurnImmediate(); }
            if (isTopOpen() || isBotOpen()) { closeBars(); return false; }
            clearFollowNewMessage();
            const mode = settings.flipMode;
            if (mode === 'scroll') {
                const list = messages(), target = list[list.indexOf(active) + dir];
                if (!target) { if (!interactive) showToast(dir > 0 ? '已是最新一章' : '已是已加载的第一章'); return false; }
                selectMessage(target, false); return true;
            }
            const w = chat.clientWidth || window.innerWidth, h = chat.clientHeight || window.innerHeight;
            const colW = getExactColWidth(), v = getViewport(), curScroll = v ? v.scrollLeft : -1;
            const tp = v && colW ? Math.max(1, Math.ceil((v.scrollWidth + 32) / (colW + 40))) : totalPagesOf();
            const sameCh = page + dir >= 0 && page + dir < tp;
            let nextChap = null;
            if (!sameCh) {
                const list = messages(); nextChap = list[list.indexOf(active) + dir] || null;
                if (!nextChap) { if (!interactive) showToast(dir > 0 ? '已是最新一页' : '已是已加载的第一页'); return false; }
            }
            const original = { active, page }, noAnim = mode === 'none';
            const before = !noAnim ? snapshot(colW, curScroll, mode === 'curl') : null;
            if (sameCh) {
                page = Math.max(0, Math.min(page + dir, tp - 1));
                if (v && colW > 0) v.scrollLeft = page * (colW + 40);
                const nr = `${page + 1} / ${tp}`;
                if (footRight.textContent !== nr) footRight.textContent = nr;
            } else if (nextChap) {
                selectMessage(nextChap, dir < 0);
            }
            if (noAnim || !before) { before?.layer.remove(); return true; }
            document.body.classList.add('sf-turning');
            let paint;
            if (mode === 'curl') {
                // 纯 GPU 整数像素合成：正面遮罩 + 不透明纸背镜像文字 + 立体高光折痕阴影，零重影零左边缘残影
                const mask = document.createElement('div'); mask.className = 'sf-curl-mask';
                before.leaf.before(mask); mask.append(before.leaf);

                const flapOuter = document.createElement('div'); flapOuter.className = 'sf-curl-flap-outer';
                const flapInner = document.createElement('div'); flapInner.className = 'sf-curl-flap-inner';
                const backPaper = document.createElement('div'); backPaper.className = 'sf-curl-back-paper';
                const backContent = document.createElement('div'); backContent.className = 'sf-curl-back-content';
                if (before.backClone) backContent.append(before.backClone);
                const backSheen = document.createElement('div'); backSheen.className = 'sf-curl-back-sheen';
                flapInner.append(backPaper, backContent, backSheen);
                flapOuter.append(flapInner);
                before.layer.append(flapOuter);

                const fold = document.createElement('div'); fold.className = 'sf-curl-fold';
                fold.innerHTML = '<div class="sf-curl-back-shadow"></div><div class="sf-curl-shadow"></div>';
                before.layer.append(fold);
                const [backShadow, castShadow] = fold.children, maxFlap = Math.min(176, w * 0.36);

                paint = eased => {
                    const c = Math.max(0, Math.min(1, eased)), x = Math.round(w * (dir > 0 ? 1 - c : c));
                    const shift = dir > 0 ? x - w : x;
                    mask.style.transform = `translate3d(${shift}px, 0, 0)`;
                    before.leaf.style.transform = `translate3d(${-shift}px, 0, 0)`;

                    const arch = Math.sin(Math.PI * c);
                    const flapW = Math.round(Math.max(0, Math.min(x * 0.56, (w - x) * 0.56, maxFlap * Math.pow(arch, 0.82))));
                    const visible = c > 0.006 && c < 0.994 && flapW >= 2;
                    if (visible) {
                        flapOuter.style.opacity = '1';
                        flapOuter.style.transform = `translate3d(${x - w}px, 0, 0)`;
                        flapInner.style.transform = `translate3d(${w - flapW}px, 0, 0)`;
                        backContent.style.transform = `translate3d(${x + flapW}px, 0, 0) scaleX(-1)`;
                        backSheen.style.transform = `scaleX(${(flapW / 100).toFixed(4)})`;
                    } else {
                        flapOuter.style.opacity = '0';
                    }
                    const foldOp = visible ? Math.pow(arch, 1.05) : 0;
                    fold.style.opacity = foldOp.toFixed(3);
                    fold.style.transform = `translate3d(${x}px, 0, 0)`;
                    backShadow.style.transform = `translate3d(${-flapW}px, 0, 0)`;
                    const shade = Math.min(1, Math.pow(arch, 1.2) * 1.15).toFixed(3);
                    backShadow.style.opacity = shade; castShadow.style.opacity = shade;
                };
            } else {
                const vertical = mode === 'vertical', dist = vertical ? h : w;
                const mv = a => { const s = Math.round(a); return vertical ? `translate3d(0,${s}px,0)` : `translate3d(${s}px,0,0)`; };
                if (mode === 'cover') {
                    if (dir > 0) { before.leaf.classList.add('sf-cover-leaf'); paint = e => { before.leaf.style.transform = mv(-Math.max(0, Math.min(1, e)) * dist); }; }
                    else { before.layer.classList.add('is-under'); chat.style.setProperty('z-index', '5', 'important'); chat.style.setProperty('box-shadow', '6px 0 22px rgba(0,0,0,0.14)', 'important'); paint = e => { chat.style.setProperty('transform', mv((Math.max(0, Math.min(1, e)) - 1) * dist), 'important'); }; }
                } else {
                    before.layer.classList.add('is-under'); chat.style.setProperty('z-index', '5', 'important');
                    paint = e => { const shift = Math.round(dir * Math.max(0, Math.min(1, e)) * dist); before.leaf.style.transform = mv(-shift); chat.style.setProperty('transform', mv(dir * dist - shift), 'important'); };
                }
            }
            let rafId = 0;
            const cleanupTurn = () => { resetChatTransform(); before.layer.remove(); if (turning === cur) turning = null; if (pendingSyncAfterTurn) { pendingSyncAfterTurn = false; schedule(); } };
            const cur = { layer: before.layer, cancel: () => cancelAnimationFrame(rafId) };
            turning = cur;
            const dur = mode === 'curl' ? 380 : 280;
            const easeTap = t => 1 - Math.pow(1 - t, 2.75);
            const easeRelease = t => 1 - Math.pow(1 - t, 2.35);
            if (interactive) {
                cur.rollback = () => { if (original.active?.isConnected) { selectMessage(original.active, false); page = original.page; layout(); } };
                cur.dragTo = paint;
                cur.finish = (from, commit, velocity = 0) => {
                    const targetVal = commit ? 1 : 0, fDur = Math.max(150, Math.round((150 + 230 * Math.abs(targetVal - from)) * (1 - Math.min(0.32, Math.max(0, velocity) * 0.2))));
                    let begin = 0;
                    const step = now => {
                        if (!begin) begin = now;
                        const t = Math.min(1, (now - begin) / fDur);
                        paint(from + (targetVal - from) * easeRelease(t));
                        if (t < 1) rafId = requestAnimationFrame(step);
                        else { if (!commit) cur.rollback?.(); cur.rollback = null; cleanupTurn(); }
                    };
                    rafId = requestAnimationFrame(step);
                };
                paint(0);
            } else {
                paint(0); let started = 0;
                const render = now => { if (!started) started = now; const t = Math.min(1, (now - started) / dur); paint(easeTap(t)); if (t < 1) rafId = requestAnimationFrame(render); else cleanupTurn(); };
                rafId = requestAnimationFrame(render);
            }
            return true;
        }
        function sync() {
            frame = 0; if (!enabled) return;
            if (chat.firstElementChild !== header) chat.prepend(header);
            if (chat.lastElementChild !== footer) chat.append(footer);
            const list = messages(); if (!list.length) { active = null; updateHeaderFooter(); return; }
            if (pendingFollowAfterId !== null) {
                if (Date.now() > pendingFollowUntil) clearFollowNewMessage();
                else {
                    const newest = list[list.length - 1], newestId = Number(newest?.getAttribute('mesid'));
                    if (newest && Number.isFinite(newestId) && newestId > pendingFollowAfterId) {
                        cancelTurn(); selectMessage(newest, false);
                        if (newest.getAttribute('is_user') === 'true') { pendingFollowAfterId = newestId; pendingFollowUntil = Date.now() + 30000; }
                        else clearFollowNewMessage();
                        return;
                    }
                }
            }
            if (!active || !list.includes(active)) { cancelTurn(); selectMessage(list[Math.min(activeIndex, list.length - 1)] || list[list.length - 1]); }
            else { active.classList.add('sf-active'); layout(); }
        }
        const schedule = () => { if (enabled && !frame) frame = requestAnimationFrame(sync); };

        let exitScrollTimers = [];
        function clearExitScrollTimers() {
            exitScrollTimers.forEach(t => clearTimeout(t));
            exitScrollTimers = [];
        }
        function scrollChatToLatest() {
            clearExitScrollTimers();
            const snap = () => {
                if (enabled) return;
                const list = messages(), last = list[list.length - 1];
                if (last) {
                    try { last.scrollIntoView({ block: 'end', behavior: 'instant' }); }
                    catch { try { last.scrollIntoView(false); } catch {} }
                }
                chat.scrollTop = chat.scrollHeight;
            };
            snap();
            requestAnimationFrame(() => { snap(); requestAnimationFrame(snap); });
            exitScrollTimers.push(setTimeout(snap, 80), setTimeout(snap, 220));
        }

        function setEnabled(val) {
            clearExitScrollTimers();
            cancelTurn(); enabled = !!val;
            document.documentElement.classList.toggle('sf-lock', enabled);
            document.body.classList.toggle('sf-reading', enabled);
            if (enabled) {
                lockSheldHeight(false); setTopBar(false); setBotBar(false); syncStatusBarColor(true);
                const list = messages(); if (!active || !list.includes(active)) activeIndex = Math.max(0, list.length - 1);
                sync(); requestAnimationFrame(layout); scheduleIframeSweep(650);
            } else {
                pendingSyncAfterTurn = false; lockSheldHeight(false);
                if (infoDlg.open) infoDlg.close(); if (dirDlg.open) dirDlg.close();
                document.body.classList.remove('sf-top-open', 'sf-bot-open', 'sf-kb-open');
                clearBottomInline(document.getElementById('form_sheld'));
                header.remove(); footer.remove(); unwrapAll(); syncStatusBarColor(false);
                scrollChatToLatest();
            }
            syncSettingsUI(); positionFab();
        }

        /* ---- 外观、独立壁纸配色与设置交互 ---- */
        function applyAppearance() {
            invalidateTemplate();
            const s = document.body.style, pal = getActivePalette(), eff = getEffectiveColors();
            s.setProperty('--sf-paper', settings.paper); s.setProperty('--sf-ink', eff.ink); s.setProperty('--sf-quote', eff.quote);
            s.setProperty('--sf-top-bg', pal.top); s.setProperty('--sf-bot-bg', pal.bot); s.setProperty('--sf-curl-bg', pal.mid);
            s.setProperty('--sf-top-ink', pal.topInk); s.setProperty('--sf-bot-ink', pal.botInk);
            s.setProperty('--sf-font-size', settings.fontSize + 'px'); s.setProperty('--sf-line-height', String(settings.lineHeight));
            s.setProperty('--sf-para-gap', settings.paraGap + 'em'); s.setProperty('--sf-status-scale', String(settings.statusScale));
            s.setProperty('--sf-text-indent', settings.firstIndent ? '2em' : '0em');
            s.setProperty('--sf-left-space', settings.leftSpace + 'px'); s.setProperty('--sf-right-space', settings.rightSpace + 'px');
            s.setProperty('--sf-top-space', settings.topSpace + 'px'); s.setProperty('--sf-bottom-space', settings.bottomSpace + 'px');
            s.setProperty('--sf-text-align', settings.textAlign);
            document.body.classList.toggle('sf-scroll-mode', settings.flipMode === 'scroll');
            [setDlg, infoDlg, dirDlg].forEach(d => d.setAttribute('data-ui-theme', settings.uiTheme));
            const selBg = backgrounds.find(b => b.id === settings.backgroundId);
            if (selBg && settings.backgroundEnabled) s.setProperty('--sf-bg-img', `url("${selBg.url}")`); else s.removeProperty('--sf-bg-img');
            fab.hidden = !!settings.hideFloat;
            if (enabled) syncStatusBarColor(true);
            syncSettingsUI(); if (enabled) layout();
        }
        function syncSettingsUI() {
            const pill = setDlg.querySelector('[data-act="toggle-mode"]');
            pill.textContent = enabled ? '退出阅读' : '进入阅读'; pill.classList.toggle('is-exit', enabled);
            const uiBtn = setDlg.querySelector('[data-act="toggle-ui-theme"]');
            uiBtn.innerHTML = settings.uiTheme === 'dark' ? ICONS.moon : ICONS.sun;
            const eff = getEffectiveColors(), activeBgIdx = settings.backgroundEnabled && settings.backgroundId ? backgrounds.findIndex(b => b.id === settings.backgroundId) : -1;
            const customTitle = setDlg.querySelector('#sf-custom-color-title');
            if (customTitle) customTitle.textContent = activeBgIdx >= 0 ? `自定义调色（壁纸 ${activeBgIdx + 1} 专属，独立保存）` : '自定义调色（输入十六进制色值）';
            const effMap = { paper: settings.paper, ink: eff.ink, quote: eff.quote };
            ['paper', 'ink', 'quote'].forEach(k => { const inp = setDlg.querySelector(`[name="${k}"]`); if (inp && document.activeElement !== inp) inp.value = String(effMap[k] || '').replace(/^#/, ''); });
            const bgPanel = setDlg.querySelector('#sf-bg-color-panel');
            if (bgPanel) {
                bgPanel.hidden = activeBgIdx < 0;
                if (activeBgIdx >= 0) {
                    setDlg.querySelector('#sf-bg-color-title').textContent = `壁纸 ${activeBgIdx + 1} 专属配色（独立保存）`;
                    const bi = setDlg.querySelector('[name="bgInk"]'), bq = setDlg.querySelector('[name="bgQuote"]');
                    if (bi && document.activeElement !== bi) bi.value = String(eff.ink || '').replace(/^#/, '');
                    if (bq && document.activeElement !== bq) bq.value = String(eff.quote || '').replace(/^#/, '');
                }
            }
            setDlg.querySelector('[name="hideFloat"]').checked = !!settings.hideFloat;
            setDlg.querySelector('[name="floatDock"]').checked = settings.floatDock !== false;
            setDlg.querySelector('[name="firstIndent"]').checked = !!settings.firstIndent;
            setDlg.querySelector('[data-out="fontSize"]').textContent = settings.fontSize + 'px';
            setDlg.querySelector('[data-out="lineHeight"]').textContent = settings.lineHeight.toFixed(1);
            setDlg.querySelector('[data-out="leftSpace"]').textContent = settings.leftSpace + 'px';
            setDlg.querySelector('[data-out="rightSpace"]').textContent = settings.rightSpace + 'px';
            setDlg.querySelector('[data-out="topSpace"]').textContent = settings.topSpace + 'px';
            setDlg.querySelector('[data-out="bottomSpace"]').textContent = settings.bottomSpace + 'px';
            setDlg.querySelector('[data-out="paraGap"]').textContent = settings.paraGap.toFixed(2) + 'em';
            setDlg.querySelector('[data-out="statusScale"]').textContent = Math.round(settings.statusScale * 100) + '%';
            ['leftSpace', 'rightSpace', 'topSpace', 'bottomSpace', 'paraGap', 'statusScale'].forEach(k => { setDlg.querySelector(`[name="${k}"]`).value = String(settings[k]); });
            setDlg.querySelectorAll('[data-theme]').forEach(btn => { const t = THEMES[Number(btn.dataset.theme)]; btn.setAttribute('aria-pressed', String(!settings.backgroundEnabled && t.paper.toLowerCase() === settings.paper.toLowerCase() && t.ink.toLowerCase() === settings.ink.toLowerCase() && t.quote.toLowerCase() === settings.quote.toLowerCase())); });
            setDlg.querySelectorAll('[data-align]').forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.align === settings.textAlign)));
            setDlg.querySelectorAll('[data-flip]').forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.flip === settings.flipMode)));
        }
        function renderBgGrid() {
            const grid = setDlg.querySelector('#sf-bg-grid'); setDlg.querySelector('#sf-bg-cnt').textContent = String(backgrounds.length); grid.replaceChildren();
            backgrounds.forEach(item => {
                const tile = document.createElement('div'); tile.className = 'sf-bg-tile'; tile.setAttribute('role', 'button');
                tile.style.backgroundImage = `url("${item.url}")`;
                tile.setAttribute('aria-pressed', String(settings.backgroundEnabled && settings.backgroundId === item.id));
                tile.addEventListener('click', () => { settings.backgroundId = item.id; settings.backgroundEnabled = true; ensureBgColorEntry(item.id); saveSettings(); applyAppearance(); renderBgGrid(); });
                const del = document.createElement('button'); del.type = 'button'; del.className = 'sf-bg-del'; del.textContent = '×';
                del.addEventListener('click', async e => {
                    e.stopPropagation(); if (bgBusy) return; bgBusy = true;
                    try {
                        const remain = backgrounds.filter(b => b !== item);
                        await dbPut('backgrounds', remain.map(({ id, name, blob }) => ({ id, name, blob })));
                        URL.revokeObjectURL(item.url); backgrounds = remain; delete settings.bgColors[item.id];
                        if (settings.backgroundId === item.id) { settings.backgroundId = remain[0]?.id || null; settings.backgroundEnabled = false; }
                        saveSettings(); applyAppearance(); renderBgGrid();
                    } finally { bgBusy = false; }
                });
                tile.append(del); grid.append(tile);
            });
            if (backgrounds.length < MAX_BG) {
                const add = document.createElement('button'); add.type = 'button'; add.className = 'sf-bg-add'; add.disabled = bgBusy;
                add.innerHTML = '<span style="font-size:20px;line-height:1;">+</span><span>导入图片</span>';
                add.addEventListener('click', () => setDlg.querySelector('[name="bgFile"]').click()); grid.append(add);
            }
        }
        function openSettings() {
            if (!setDlg.isConnected) document.body.appendChild(setDlg);
            syncSettingsUI(); renderBgGrid();
            try { if (!setDlg.open) setDlg.showModal(); } catch { try { setDlg.show(); } catch {} }
        }
        setDlg.addEventListener('click', e => {
            const tabBtn = e.target.closest('.sf-tab');
            if (tabBtn) { const k = tabBtn.dataset.tab; setDlg.querySelectorAll('.sf-tab').forEach(b => b.classList.toggle('active', b === tabBtn)); setDlg.querySelectorAll('.sf-pane').forEach(p => p.classList.toggle('active', p.dataset.pane === k)); return; }
            const themeBtn = e.target.closest('[data-theme]');
            if (themeBtn) { const t = THEMES[Number(themeBtn.dataset.theme)]; settings.paper = t.paper; settings.ink = t.ink; settings.quote = t.quote; settings.backgroundEnabled = false; saveSettings(); applyAppearance(); renderBgGrid(); return; }
            const stepBtn = e.target.closest('[data-step]');
            if (stepBtn) { const k = stepBtn.dataset.step, d = Number(stepBtn.dataset.delta); if (k === 'fontSize') settings.fontSize = Math.min(32, Math.max(12, settings.fontSize + d)); else if (k === 'lineHeight') settings.lineHeight = Math.min(2.6, Math.max(1.3, +(settings.lineHeight + d).toFixed(1))); saveSettings(); applyAppearance(); return; }
            const alignBtn = e.target.closest('[data-align]');
            if (alignBtn) { settings.textAlign = alignBtn.dataset.align; saveSettings(); applyAppearance(); return; }
            const flipBtn = e.target.closest('[data-flip]');
            if (flipBtn) { settings.flipMode = flipBtn.dataset.flip; saveSettings(); applyAppearance(); return; }
            const act = e.target.closest('[data-act]')?.dataset.act;
            if (act === 'close') setDlg.close();
            else if (act === 'toggle-mode') { setDlg.close(); setEnabled(!enabled); }
            else if (act === 'toggle-ui-theme') { settings.uiTheme = settings.uiTheme === 'dark' ? 'light' : 'dark'; saveSettings(); applyAppearance(); showToast(settings.uiTheme === 'dark' ? '已切换夜间面板' : '已切换日间面板'); }
            else if (act === 'open-dir') { setDlg.close(); openDirectory(); }
            else if (act === 'reset-typo') { ['fontSize', 'lineHeight', 'paraGap', 'firstIndent', 'statusScale', 'leftSpace', 'rightSpace', 'topSpace', 'bottomSpace', 'textAlign'].forEach(k => settings[k] = DEFAULTS[k]); saveSettings(); applyAppearance(); showToast('已恢复默认排版'); }
        });
        function bindHexColorInput(inp, getCur, onApply) {
            if (!inp) return;
            inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') inp.blur(); });
            inp.addEventListener('input', e => { const raw = e.target.value.replace(/#/g, ''); if (raw !== e.target.value) e.target.value = raw; const hex = normalizeHexColor(raw); if (hex) { onApply(hex); saveSettings(); applyAppearance(); } });
            inp.addEventListener('blur', e => { const hex = normalizeHexColor(e.target.value); if (hex) { onApply(hex); e.target.value = hex.slice(1); saveSettings(); applyAppearance(); } else { e.target.value = String(getCur() || '').replace(/^#/, ''); showToast('请输入 3 位或 6 位十六进制色值，如 f58170'); } });
        }
        ['paper', 'ink', 'quote'].forEach(k => bindHexColorInput(setDlg.querySelector(`[name="${k}"]`), () => (k === 'paper' ? settings.paper : getEffectiveColors()[k]), hex => setEffectiveColor(k, hex)));
        [['bgInk', 'ink'], ['bgQuote', 'quote']].forEach(([n, k]) => bindHexColorInput(setDlg.querySelector(`[name="${n}"]`), () => getEffectiveColors()[k], hex => { if (settings.backgroundEnabled && settings.backgroundId) ensureBgColorEntry(settings.backgroundId)[k] = hex; }));
        ['leftSpace', 'rightSpace', 'topSpace', 'bottomSpace', 'paraGap', 'statusScale'].forEach(k => setDlg.querySelector(`[name="${k}"]`).addEventListener('input', e => { settings[k] = Number(e.target.value); saveSettings(); applyAppearance(); }));
        setDlg.querySelector('[name="hideFloat"]').addEventListener('change', e => { settings.hideFloat = e.target.checked; saveSettings(); applyAppearance(); });
        setDlg.querySelector('[name="floatDock"]').addEventListener('change', e => { settings.floatDock = e.target.checked; saveSettings(); if (settings.floatDock) scheduleFabDock(1200); else applyFabDock(false); });
        setDlg.querySelector('[name="firstIndent"]').addEventListener('change', e => { settings.firstIndent = e.target.checked; saveSettings(); applyAppearance(); });
        setDlg.querySelector('[name="bgFile"]').addEventListener('change', async e => {
            const file = e.target.files?.[0]; e.target.value = ''; if (!file || bgBusy) return;
            if (backgrounds.length >= MAX_BG) return showToast('最多保存 6 张背景图片');
            if (file.size > 15 * 1024 * 1024) return showToast('请选择 15MB 以内的图片');
            bgBusy = true; renderBgGrid();
            try {
                const id = crypto?.randomUUID?.() || String(Date.now()), item = await prepareImage({ id, name: file.name, blob: file });
                const next = [...backgrounds, item];
                await dbPut('backgrounds', next.map(({ id: i, name: n, blob: b }) => ({ id: i, name: n, blob: b })));
                const seed = getEffectiveColors(); backgrounds = next; settings.backgroundId = item.id; settings.backgroundEnabled = true;
                ensureBgColorEntry(item.id, seed.ink, seed.quote); saveSettings(); applyAppearance();
            } catch (err) { showToast(err.message || '图片导入失败'); }
            finally { bgBusy = false; renderBgGrid(); }
        });

        /* ---- 思维链信息与目录 ---- */
        function refreshInfo() {
            if (!infoDlg.open || !enabled || !infoMessage?.isConnected) { try { infoDlg.close(); } catch {} return; }
            const mesId = Number(infoMessage.getAttribute('mesid')), msg = window.SillyTavern?.getContext?.()?.chat?.[mesId];
            let tStr = infoMessage.querySelector('.mes_timer')?.textContent?.trim();
            if (!tStr && msg?.gen_started && msg?.gen_finished) { const ms = new Date(msg.gen_finished) - new Date(msg.gen_started); if (Number.isFinite(ms) && ms >= 0) tStr = `${(ms / 1000).toFixed(1)}s`; }
            infoDlg.querySelector('[data-timer]').textContent = tStr || '暂无';
            infoDlg.querySelector('[data-tokens]').textContent = infoMessage.querySelector('.tokenCounterDisplay')?.textContent?.trim() || (msg?.extra?.token_count != null ? String(msg.extra.token_count) : '') || '暂无';
            const swIdx = msg?.swipe_id ?? 0;
            infoDlg.querySelector('[data-swipe]').textContent = `${swIdx + 1} / ${Math.max(1, msg?.swipes?.length || 1)}`;
            const thinking = infoMessage.dataset.reasoningState === 'thinking';
            infoDlg.querySelector('[data-state]').textContent = thinking ? '思考中…' : '';
            const reasoning = infoMessage.querySelector('.mes_reasoning')?.textContent?.trim() || msg?.extra?.reasoning || '';
            const box = infoDlg.querySelector('.sf-reasoning-box'), follow = box.scrollHeight - box.clientHeight - box.scrollTop < 32;
            const txt = String(reasoning || (thinking ? '等待思维链输出…' : '此楼层暂无思维链内容。'));
            if (box.textContent !== txt) box.textContent = txt;
            if (follow) box.scrollTop = box.scrollHeight;
            infoDlg.querySelector('[data-sw="left"]').disabled = !infoMessage.querySelector('.swipe_left') || swIdx <= 0;
            infoDlg.querySelector('[data-sw="right"]').disabled = !infoMessage.querySelector('.swipe_right');
        }
        infoBtn.addEventListener('click', e => { e.stopPropagation(); if (!active) return; cancelTurn(); infoMessage = active; if (!infoDlg.open) infoDlg.showModal(); infoDlg.querySelector('.sf-reasoning-box').scrollTop = 0; refreshInfo(); clearInterval(infoTimer); infoTimer = setInterval(refreshInfo, 300); });
        infoDlg.querySelector('[data-close]').addEventListener('click', () => infoDlg.close());
        infoDlg.addEventListener('close', () => { clearInterval(infoTimer); infoTimer = null; infoMessage = null; });
        infoDlg.addEventListener('click', e => {
            const sw = e.target.closest('[data-sw]');
            if (sw && infoMessage) { const native = infoMessage.querySelector('.swipe_' + sw.dataset.sw); if (native) { infoDlg.close(); cancelTurn(); page = 0; native.click(); schedule(); } return; }
            if (e.target.closest('[data-open-dir]')) { infoDlg.close(); openDirectory(); return; }
            if (e.target.closest('[data-open-set]')) { infoDlg.close(); openSettings(); }
        });
        function updateLoadBtn() {
            const native = chat.querySelector('#show_more_messages'), btn = dirDlg.querySelector('[data-load-earlier]');
            btn.disabled = loadingEarlier || !native || native.matches(':disabled,[aria-disabled="true"],.disabled');
            btn.textContent = loadingEarlier ? '正在加载…' : native ? '加载更早的消息' : '已全部加载';
        }
        function renderDirectory() {
            const list = messages(); dirDlg.querySelector('[data-dir-total]').textContent = `共 ${totalChaptersCount(list)} 章`;
            dirDlg.querySelector('.sf-dir-list').replaceChildren(...list.map(mes => {
                const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'sf-dir-item';
                const st = document.createElement('strong'); st.textContent = `${mes.getAttribute('mesid')} · ${mes.getAttribute('ch_name') || mes.querySelector('.name_text')?.textContent || '消息'}`;
                const sp = document.createElement('span'); sp.textContent = (getMesText(mes)?.textContent || '暂无正文').replace(/\s+/g, ' ').trim().slice(0, 68);
                btn.append(st, sp); if (mes === active && enabled) btn.setAttribute('aria-current', 'page');
                btn.addEventListener('click', () => { dirDlg.close(); if (!mes.isConnected) return; if (!enabled) setEnabled(true); closeBars(); selectMessage(mes, false); });
                return btn;
            }));
            dirSig = list.map(m => m.getAttribute('mesid')).join(','); updateLoadBtn();
        }
        function openDirectory() { cancelTurn(); renderDirectory(); if (!dirDlg.open) dirDlg.showModal(); dirDlg.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' }); }
        dirDlg.querySelector('[data-close]').addEventListener('click', () => dirDlg.close());
        dirDlg.querySelector('[data-load-earlier]').addEventListener('click', () => {
            const native = chat.querySelector('#show_more_messages'); if (loadingEarlier || !native) return;
            loadingEarlier = true; updateLoadBtn(); native.click(); setTimeout(() => { loadingEarlier = false; renderDirectory(); schedule(); }, 1000);
        });

        /* ---- 悬浮球拖拽与自动贴边收缩 ---- */
        let fabDocked = false, fabDockTimer = null;
        const getFabSide = () => (Number.isFinite(settings.floatX) ? settings.floatX : 1) < 0.5 ? 'left' : 'right';
        function getSafeViewport() {
            const cw = document.documentElement?.clientWidth || 0, ch = document.documentElement?.clientHeight || 0;
            const iw = window.innerWidth || 0, ih = window.innerHeight || 0;
            return { vw: (cw > 100 && iw > 100) ? Math.min(cw, iw) : (cw || iw || 375), vh: (ch > 100 && ih > 100) ? Math.min(ch, ih) : (ch || ih || 720) };
        }
        function positionFab() {
            const { vw, vh } = getSafeViewport(), minX = 8, maxX = Math.max(minX, vw - 54), minY = 56, maxY = Math.max(minY, vh - 80);
            const x = Number.isFinite(settings.floatX) ? Math.max(0, Math.min(1, settings.floatX)) : 1, y = Number.isFinite(settings.floatY) ? Math.max(0, Math.min(1, settings.floatY)) : 0.56;
            fab.style.setProperty('right', 'auto', 'important'); fab.style.setProperty('bottom', 'auto', 'important');
            fab.style.setProperty('top', Math.round(minY + (maxY - minY) * y) + 'px', 'important');
            if (fabDocked && settings.floatDock !== false) {
                const side = getFabSide(); fab.classList.add('is-docked'); fab.classList.toggle('is-dock-left', side === 'left'); fab.classList.toggle('is-dock-right', side === 'right');
                fab.style.setProperty('left', (side === 'left' ? 0 : Math.max(0, vw - 26)) + 'px', 'important');
            } else {
                fab.classList.remove('is-docked', 'is-dock-left', 'is-dock-right');
                fab.style.setProperty('left', Math.round(minX + (maxX - minX) * x) + 'px', 'important');
            }
        }
        function applyFabDock(docked) { clearTimeout(fabDockTimer); fabDocked = !!docked && settings.floatDock !== false; positionFab(); }
        function scheduleFabDock(delay = 3200) { clearTimeout(fabDockTimer); if (settings.floatDock === false) return; fabDockTimer = setTimeout(() => { if (!fab.classList.contains('is-dragging')) applyFabDock(true); }, delay); }

        (() => {
            let sx = 0, sy = 0, ox = 0, oy = 0, moved = false, down = false, dragEndAt = 0;
            fab.addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
            fab.addEventListener('pointerdown', e => { if (!e.isPrimary) return; e.stopPropagation(); down = true; moved = false; sx = e.clientX; sy = e.clientY; const r = fab.getBoundingClientRect(); ox = r.left; oy = r.top; });
            fab.addEventListener('pointermove', e => {
                if (!down || !e.isPrimary) return; e.stopPropagation();
                const dx = e.clientX - sx, dy = e.clientY - sy;
                if (!moved && Math.hypot(dx, dy) > 12) { moved = true; clearTimeout(fabDockTimer); fabDocked = false; fab.classList.remove('is-docked', 'is-dock-left', 'is-dock-right'); fab.classList.add('is-dragging'); try { fab.setPointerCapture(e.pointerId); } catch {} }
                if (moved) {
                    const { vw, vh } = getSafeViewport(), minX = 8, maxX = Math.max(minX, vw - 54), minY = 56, maxY = Math.max(minY, vh - 80);
                    const nx = Math.max(0, Math.min(vw - 44, ox + dx)), ny = Math.max(minY, Math.min(maxY, oy + dy));
                    settings.floatX = Math.max(0, Math.min(1, (nx - minX) / Math.max(1, maxX - minX))); settings.floatY = (ny - minY) / Math.max(1, maxY - minY);
                    fab.style.setProperty('left', Math.round(nx) + 'px', 'important'); fab.style.setProperty('top', Math.round(ny) + 'px', 'important');
                }
            });
            const finishFab = e => {
                if (!down) return; down = false; fab.classList.remove('is-dragging');
                if (moved) {
                    dragEndAt = Date.now(); try { fab.releasePointerCapture(e.pointerId); } catch {}
                    if (settings.floatDock !== false) { settings.floatX = getFabSide() === 'left' ? 0 : 1; saveSettings(); positionFab(); scheduleFabDock(1600); }
                    else { saveSettings(); positionFab(); }
                }
            };
            fab.addEventListener('pointerup', finishFab); fab.addEventListener('pointercancel', finishFab);
            fab.addEventListener('click', e => {
                e.stopPropagation(); if (Date.now() - dragEndAt < 280) return;
                if (fabDocked && settings.floatDock !== false) { applyFabDock(false); scheduleFabDock(3800); return; }
                if (!enabled) setEnabled(true); else { if (isTopOpen() || isBotOpen()) closeBars(); openSettings(); }
                if (settings.floatDock !== false) scheduleFabDock(3200);
            });
        })();

        const extBox = document.createElement('div'); extBox.id = 'sf-ext-container';
        const extBtn = document.createElement('button'); extBtn.id = 'sf-ext-btn'; extBtn.type = 'button'; extBtn.className = 'menu_button';
        extBtn.innerHTML = '<span class="fa-solid fa-book-open"></span><span>小说阅读器·轻量版（打开设置）</span>'; extBtn.addEventListener('click', openSettings); extBox.appendChild(extBtn);
        const wandEntry = document.createElement('div'); wandEntry.id = 'sf-wand-entry'; wandEntry.className = 'list-group-item flex-container flexGap5';
        wandEntry.innerHTML = '<div class="fa-solid fa-book-open extensionsMenuExtensionButton"></div><span>小说阅读器设置</span>'; wandEntry.addEventListener('click', openSettings);
        let mountObs = null;
        const mountEntries = () => {
            const extSettings = document.querySelector('#extensions_settings'), menu = document.querySelector('#extensionsMenu');
            if (extSettings && !extBox.isConnected) extSettings.appendChild(extBox);
            if (menu && !wandEntry.isConnected) menu.appendChild(wandEntry);
            if (extBox.isConnected && wandEntry.isConnected && mountObs) { mountObs.disconnect(); mountObs = null; }
        };
        mountEntries();
        if (!extBox.isConnected || !wandEntry.isConnected) {
            mountObs = new MutationObserver(mountEntries);
            mountObs.observe(document.body, { childList: true, subtree: true });
        }

        /* ---- 触摸拖拽与点击分区 ---- */
        const INTERACTIVE = 'a,button,input,textarea,select,summary,label,video,audio,iframe,[role="button"],[onclick],[contenteditable="true"]';
        let drag = null, suppressTapUntil = 0;

        scrollNav.addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
        scrollNav.addEventListener('pointerdown', e => e.stopPropagation());
        scrollNav.addEventListener('click', e => e.stopPropagation());
        scrollPrevBtn.addEventListener('click', e => { e.stopPropagation(); turn(-1); });
        scrollNextBtn.addEventListener('click', e => { e.stopPropagation(); turn(1); });

        chat.addEventListener('touchstart', e => { if (enabled && !e.target.closest(INTERACTIVE)) e.stopPropagation(); }, { passive: true });
        chat.addEventListener('touchend', e => { if (enabled && !e.target.closest(INTERACTIVE)) e.stopPropagation(); }, { passive: true });

        function isInsideScrollableCard(target) {
            let el = target instanceof Element ? target : null;
            while (el && el !== chat) {
                if (el.classList.contains('mes_block')) break;
                if (el.matches('details.sf-rich-details[open], .sf-status-card') || (el.scrollHeight > el.clientHeight + 4 && /(auto|scroll)/.test(window.getComputedStyle(el).overflowY))) return true;
                el = el.parentElement;
            }
            return false;
        }
        function focusElementPage(el) {
            if (!enabled || settings.flipMode === 'scroll' || !el || !active?.contains(el)) return;
            const v = getViewport(), colW = getExactColWidth(); if (!v || !colW) return;
            const vr = v.getBoundingClientRect(), er = el.getBoundingClientRect(); if (!er.width && !er.height) return;
            const clamped = Math.max(0, Math.min(Math.max(0, Math.floor(((er.left - vr.left) + v.scrollLeft + 8) / (colW + 40))), totalPagesOf() - 1));
            if (clamped !== page) { page = clamped; layout(); }
        }
        chat.addEventListener('toggle', e => {
            if (!enabled || !(e.target instanceof HTMLDetailsElement) || !active?.contains(e.target)) return;
            invalidateTemplate(); wrappedSigCache.delete(active); wrapMessage(active); layout();
            if (e.target.open) requestAnimationFrame(() => { if (!enabled || !e.target.open) return; layout(); focusElementPage(e.target); });
        }, true);
        chat.addEventListener('change', e => {
            if (!enabled || !active?.contains(e.target)) return;
            if (e.target.matches('input[type="checkbox"], input[type="radio"]')) {
                const hostCard = e.target.closest('.sf-status-card, details') || e.target;
                setTimeout(() => { if (!enabled || !active) return; invalidateTemplate(); wrappedSigCache.delete(active); wrapMessage(active); layout(); focusElementPage(hostCard); }, 60);
            }
        }, true);
        chat.addEventListener('touchmove', e => { if (!enabled) return; e.stopPropagation(); if (settings.flipMode === 'scroll' || isInsideScrollableCard(e.target)) return; if (drag?.dir && e.cancelable) e.preventDefault(); }, { passive: false });
        chat.addEventListener('pointerdown', e => {
            if (!enabled || turning || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
            if (settings.flipMode === 'scroll' || isTopOpen() || isBotOpen() || Date.now() - lastBarCloseTime < 420 || isInsideScrollableCard(e.target)) return;
            if (e.target.closest(INTERACTIVE) || e.target.closest('#sf-header') || e.target.closest('#sf-footer')) return;
            const rect = chat.getBoundingClientRect(); if (!rect.width || !rect.height) return;
            const vertical = settings.flipMode === 'vertical';
            drag = { id: e.pointerId, x: e.clientX, y: e.clientY, lastPos: vertical ? e.clientY : e.clientX, lastTime: performance.now(), velocity: 0, span: vertical ? Math.max(220, rect.height * 0.72) : Math.max(200, rect.width * 0.82), vertical, val: 0, dir: 0, noAnim: settings.flipMode === 'none' };
        });
        chat.addEventListener('pointermove', e => {
            if (!drag || drag.id !== e.pointerId) return;
            const dx = e.clientX - drag.x, dy = e.clientY - drag.y, primary = drag.vertical ? dy : dx, cross = drag.vertical ? dx : dy;
            if (!drag.dir) {
                if (Math.abs(cross) > Math.abs(primary) * 1.6 && Math.abs(cross) > 20) { drag = null; return; }
                if (Math.abs(primary) < 10) return;
                drag.dir = primary < 0 ? 1 : -1; window.getSelection?.()?.removeAllRanges();
                if (!drag.noAnim && (!turn(drag.dir, true) || !turning?.dragTo)) { drag = null; return; }
                try { chat.setPointerCapture(e.pointerId); } catch {}
            }
            const curPos = drag.vertical ? e.clientY : e.clientX, now = performance.now(), dt = now - drag.lastTime;
            if (dt > 4) { drag.velocity = drag.velocity * 0.35 + (-(curPos - drag.lastPos) * drag.dir / dt) * 0.65; drag.lastPos = curPos; drag.lastTime = now; }
            drag.val = Math.max(0, Math.min(1, -primary * drag.dir / drag.span));
            if (!drag.raf) drag.raf = requestAnimationFrame(() => { if (!drag) return; drag.raf = 0; turning?.dragTo?.(drag.val); });
            if (e.cancelable) e.preventDefault();
        });
        function endDrag(e) {
            if (!drag || drag.id !== e.pointerId) return;
            if (drag.raf) { cancelAnimationFrame(drag.raf); drag.raf = 0; }
            if (drag.dir) {
                suppressTapUntil = performance.now() + 90;
                const commit = e.type === 'pointerup' && (drag.val >= 0.15 || (performance.now() - drag.lastTime < 100 && drag.velocity >= 0.24 && drag.val >= 0.03));
                if (drag.noAnim) { if (commit) turn(drag.dir, false); } else turning?.finish?.(drag.val, commit, drag.velocity);
            }
            drag = null;
        }
        chat.addEventListener('pointerup', endDrag); chat.addEventListener('pointercancel', endDrag);
        chat.addEventListener('click', e => {
            if (!enabled || performance.now() < suppressTapUntil || e.target.closest('#sf-header') || e.target.closest('#sf-footer')) return;
            if (e.target.closest(INTERACTIVE) || window.getSelection?.()?.toString()) { if (e.target.closest('summary, details')) setTimeout(() => enabled && layout(), 50); return; }
            if (isTopOpen() || isBotOpen()) { closeBars(); return; }
            if (Date.now() - lastBarCloseTime < 420) return;
            const rect = chat.getBoundingClientRect(), py = e.clientY - rect.top, rx = (e.clientX - rect.left) / rect.width, ry = py / rect.height;
            if (settings.flipMode === 'scroll') {
                const nr = scrollNav.getBoundingClientRect();
                if (nr.width > 0 && nr.height > 0 && e.clientX >= nr.left - 24 && e.clientX <= nr.right + 24 && e.clientY >= nr.top - 28 && e.clientY <= nr.bottom + 24) return;
            }
            if (py <= 50) setTopBar(true);
            else if (py >= rect.height - 74) setBotBar(true);
            else if (settings.flipMode === 'scroll') { if (rx >= 0.25 && rx <= 0.75 && ry >= 0.28 && ry <= 0.72) openSettings(); }
            else if (settings.flipMode === 'vertical') { if (ry < 0.34) turn(-1); else if (ry > 0.66) turn(1); else openSettings(); }
            else { if (rx < 0.32) turn(-1); else if (rx > 0.68) turn(1); else openSettings(); }
        });
        document.addEventListener( 'click', e => { if (enabled && e.target?.closest?.('#send_but') && document.getElementById('send_textarea')?.value.trim()) { armFollowNewMessage(); setBotBar(false); } }, true);
        document.addEventListener( 'keydown', e => {
            if (!enabled || document.querySelector('dialog.sf-sheet[open]')) return;
            if (e.target.closest('input,textarea,select,[contenteditable="true"],dialog,.popup') || e.ctrlKey || e.altKey || e.metaKey) return;
            if (e.key === 'Escape') { if (isTopOpen() || isBotOpen()) closeBars(); else setEnabled(false); return; }
            if (isTopOpen() || isBotOpen() || hasOpenDrawer()) return;
            if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); turn(-1); }
            else if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); turn(1); }
        });

        /* ---- 精简监听（忽略隐藏旧楼层无关变动） ---- */
        const chatObs = new MutationObserver(mutations => {
            let needsLayout = false, listChanged = false;
            for (const m of mutations) {
                const t = m.target.nodeType === 1 ? m.target : m.target.parentElement;
                if (!t || header.contains(t) || footer.contains(t)) continue;
                if (m.target === chat && m.type === 'childList') { listChanged = true; needsLayout = true; continue; }
                const mes = t.closest?.('.mes[mesid]');
                if (mes) {
                    wordCountCache.delete(mes); wrappedSigCache.delete(mes);
                    if (mes === active) { invalidateTemplate(); needsLayout = true; }
                }
            }
            if (listChanged && dirDlg.open) { const sig = messages().map(m => m.getAttribute('mesid')).join(','); if (sig !== dirSig) renderDirectory(); else updateLoadBtn(); }
            if (!needsLayout || !enabled || document.body.classList.contains('sf-kb-open')) return;
            if (turning) { pendingSyncAfterTurn = true; return; }
            schedule();
        });
        chatObs.observe(chat, { childList: true, subtree: true, characterData: true });

        window.addEventListener( 'resize', () => { positionFab(); schedVP(); if (enabled && !isBotOpen() && !lockedSheldH) { cancelTurn(); schedule(); } }, { passive: true });
        window.visualViewport?.addEventListener( 'resize', () => { positionFab(); schedVP(); }, { passive: true });
        window.visualViewport?.addEventListener( 'scroll', () => { positionFab(); schedVP(); }, { passive: true });
        const formElForObs = document.getElementById('form_sheld');
        if (formElForObs && typeof ResizeObserver === 'function') { const formObs = new ResizeObserver(() => { if (enabled && isBotOpen()) syncBottomPos(); }); formObs.observe(formElForObs); }

        let unbindST = null;
        try {
            const ctx = window.SillyTavern?.getContext?.(), es = ctx?.eventSource, et = ctx?.eventTypes;
            if (es && et) {
                const onChatChanged = () => { if (infoDlg.open) infoDlg.close(); if (dirDlg.open) dirDlg.close(); cancelTurn(); unwrapAll(); active = null; page = 0; activeIndex = Math.max(0, messages().length - 1); if (enabled) schedule(); };
                const onSwiped = id => { if (enabled && active && Number(active.getAttribute('mesid')) === Number(id)) { cancelTurn(); page = 0; schedule(); } };
                const onSent = () => { if (!enabled) return; if (pendingFollowAfterId === null) { const curId = Number(active?.getAttribute('mesid')); pendingFollowAfterId = Number.isFinite(curId) ? curId : getMaxMesId() - 1; pendingFollowUntil = Date.now() + 30000; } setBotBar(false); schedule(); };
                const onUpdated = () => { if (enabled) { schedule(); scheduleIframeSweep(800); } };
                if (et.CHAT_CHANGED) es.on(et.CHAT_CHANGED, onChatChanged);
                if (et.MESSAGE_SWIPED) es.on(et.MESSAGE_SWIPED, onSwiped);
                if (et.MESSAGE_SENT) es.on(et.MESSAGE_SENT, onSent);
                ['MESSAGE_UPDATED', 'MESSAGE_RECEIVED', 'GENERATION_ENDED'].forEach(ev => { if (et[ev]) es.on(et[ev], onUpdated); });
                unbindST = () => {
                    if (et.CHAT_CHANGED) es.removeListener?.(et.CHAT_CHANGED, onChatChanged);
                    if (et.MESSAGE_SWIPED) es.removeListener?.(et.MESSAGE_SWIPED, onSwiped);
                    if (et.MESSAGE_SENT) es.removeListener?.(et.MESSAGE_SENT, onSent);
                    ['MESSAGE_UPDATED', 'MESSAGE_RECEIVED', 'GENERATION_ENDED'].forEach(ev => { if (et[ev]) es.removeListener?.(et[ev], onUpdated); });
                };
            }
        } catch {}

        try { applyAppearance(); } catch {}
        try { positionFab(); } catch {}
        try { requestAnimationFrame(positionFab); } catch {}
        scheduleFabDock(5000);
        try { renderBgGrid(); } catch {}

        window.__stFolioReaderApi = {
            openSettings,
            showFab() { settings.hideFloat = false; saveSettings(); fab.hidden = false; applyFabDock(false); positionFab(); scheduleFabDock(5000); },
            toggleReading() { setEnabled(!enabled); }
        };


        dbGet('backgrounds').then(async saved => {
            if (!Array.isArray(saved) || !saved.length) return;
            for (const item of saved.slice(0, MAX_BG)) { try { backgrounds.push(await prepareImage(item)); } catch {} }
            if (settings.backgroundEnabled && settings.backgroundId && backgrounds.some(b => b.id === settings.backgroundId)) { ensureBgColorEntry(settings.backgroundId); saveSettings(); }
            applyAppearance(); renderBgGrid();
        }).catch(() => {});
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
    else boot();
})();
