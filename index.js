(() => {
    'use strict';

    const boot = () => {
        const chat = document.querySelector('#chat');
        const sheld = document.getElementById('sheld');
        if (!chat || !sheld || document.getElementById('sf-fab')) return;

        const STORAGE_KEY = 'st_folio_reader_v1';
        const MUSIC_KEY = 'st_folio_music_v1';
        const DB_NAME = 'st_folio_reader_assets';
        const DB_STORE = 'assets';
        const MAX_BG = 6;

        // 极简线条 SVG 图标集（ins 风格）
        const ICONS = {
            book: '<svg viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
            sun: '<svg class="sf-svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
            moon: '<svg class="sf-svg" viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
            close: '<svg class="sf-svg" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>',
            play: '<svg class="sf-svg" viewBox="0 0 24 24" style="fill:currentColor;stroke:none;margin-left:2px;"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
            pause: '<svg class="sf-svg" viewBox="0 0 24 24" style="fill:currentColor;stroke:none;"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>',
            prev: '<svg class="sf-svg" viewBox="0 0 24 24"><polygon points="19 20 9 12 19 4 19 20"/><line x1="5" y1="19" x2="5" y2="5"/></svg>',
            next: '<svg class="sf-svg" viewBox="0 0 24 24"><polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/></svg>',
            loop: '<svg class="sf-svg" viewBox="0 0 24 24"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>',
            one: '<svg class="sf-svg" viewBox="0 0 24 24"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/><path d="M12 9v6"/></svg>',
            shuffle: '<svg class="sf-svg" viewBox="0 0 24 24"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>',
            vol: '<svg class="sf-svg" viewBox="0 0 24 24" style="width:14px;height:14px;"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>',
            note: '<svg class="sf-svg" viewBox="0 0 24 24" style="width:20px;height:20px;"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>'
        };

        // Meting 播放与歌单解析节点（优先使用支持黑胶/VIP解析的活跃公益节点）
        const METING_APIS = [
            'https://v.iarc.top/',
            'https://api.mizore.cn/meting/api.php',
            'https://api.wuenci.com/meting/api/',
            'https://api.qijieya.cn/meting/',
            'https://api.injahow.cn/meting/',
            'https://api.i-meto.com/meting/api'
        ];

        const DEFAULTS = {
            paper: '#f3efe6',
            ink: '#322d26',
            quote: '#7c5c3e',
            uiTheme: 'light',       // 'light' | 'dark'
            fontSize: 17,
            lineHeight: 1.9,
            paraGap: 0.95,
            firstIndent: false,
            statusScale: 1,
            leftSpace: 24,
            rightSpace: 24,
            topSpace: 10,
            bottomSpace: 10,
            textAlign: 'justify',   // 'left' | 'justify' | 'right'
            flipMode: 'curl',
            hideFloat: false,
            floatDock: true,
            backgroundId: null,
            backgroundEnabled: false,
            bgColors: {},
            floatX: 1,
            floatY: 0.56
        };

        const THEMES = [
            { name: '素宣白', paper: '#f3efe6', ink: '#322d26', quote: '#7c5c3e' },
            { name: '暖杏黄', paper: '#e7dac2', ink: '#3e3326', quote: '#8a5a36' },
            { name: '雾蓝纸', paper: '#d4dae0', ink: '#2d3540', quote: '#4b6584' },
            { name: '竹影绿', paper: '#d6e2d3', ink: '#263529', quote: '#3d6b4c' },
            { name: '焦糖夜', paper: '#1e1c1a', ink: '#d6cfc5', quote: '#c8a682' },
            { name: '深石板', paper: '#1c2026', ink: '#c8d0da', quote: '#8fa8c8' }
        ];

        const FLIPS = [
            ['curl', '仿真'],
            ['cover', '覆盖'],
            ['slide', '平移'],
            ['vertical', '上下'],
            ['scroll', '自由滚动'],
            ['none', '无动画']
        ];

        const ALIGNS = [
            ['left', '左对齐'],
            ['justify', '两端'],
            ['right', '右对齐']
        ];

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
        if (!Number.isFinite(Number(settings.statusScale))) settings.statusScale = 1;
        settings.statusScale = Math.min(1, Math.max(0.35, Number(settings.statusScale)));
        settings.firstIndent = !!settings.firstIndent;
        function normalizeHexColor(raw) {
            const cleaned = String(raw || '').trim().replace(/^#+/, '');
            if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
                return '#' + cleaned.split('').map(c => c + c).join('').toLowerCase();
            }
            if (/^[0-9a-fA-F]{6}$/.test(cleaned) || /^[0-9a-fA-F]{8}$/.test(cleaned)) {
                return '#' + cleaned.toLowerCase();
            }
            return null;
        }
        settings.paper = normalizeHexColor(settings.paper) || DEFAULTS.paper;
        settings.ink = normalizeHexColor(settings.ink) || DEFAULTS.ink;
        settings.quote = normalizeHexColor(settings.quote) || DEFAULTS.quote;
        if (!settings.bgColors || typeof settings.bgColors !== 'object' || Array.isArray(settings.bgColors)) {
            settings.bgColors = {};
        } else {
            const cleanBgColors = {};
            for (const [bid, pair] of Object.entries(settings.bgColors)) {
                if (!bid || !pair || typeof pair !== 'object') continue;
                cleanBgColors[bid] = {
                    ink: normalizeHexColor(pair.ink) || settings.ink,
                    quote: normalizeHexColor(pair.quote) || settings.quote
                };
            }
            settings.bgColors = cleanBgColors;
        }

        function ensureBgColorEntry(bgId, seedInk = settings.ink, seedQuote = settings.quote) {
            if (!bgId) return null;
            if (!settings.bgColors[bgId] || typeof settings.bgColors[bgId] !== 'object') {
                settings.bgColors[bgId] = {
                    ink: normalizeHexColor(seedInk) || DEFAULTS.ink,
                    quote: normalizeHexColor(seedQuote) || DEFAULTS.quote
                };
            }
            return settings.bgColors[bgId];
        }

        function getEffectiveColors() {
            if (settings.backgroundEnabled && settings.backgroundId) {
                const entry = settings.bgColors[settings.backgroundId];
                if (entry) {
                    return {
                        ink: normalizeHexColor(entry.ink) || settings.ink,
                        quote: normalizeHexColor(entry.quote) || settings.quote
                    };
                }
            }
            return { ink: settings.ink, quote: settings.quote };
        }

        function setEffectiveColor(key, hex) {
            if (key === 'paper') {
                settings.paper = hex;
                return;
            }
            if (key === 'ink' || key === 'quote') {
                if (settings.backgroundEnabled && settings.backgroundId) {
                    const entry = ensureBgColorEntry(settings.backgroundId);
                    entry[key] = hex;
                } else {
                    settings[key] = hex;
                }
            }
        }

        let enabled = false;
        let active = null;
        let activeIndex = 0;
        let page = 0;
        let frame = 0;
        let turning = null;
        let wasKbOpen = false;
        let lockedSheldH = 0;
        let unlockTimer = null;
        let lastBarCloseTime = 0;
        let origThemeColor = null;
        let vpRaf = 0;
        let toastTimer = null;
        let infoMessage = null;
        let infoTimer = null;
        let loadingEarlier = false;
        let dirSig = '';
        let dbPromise = null;
        let backgrounds = [];
        let bgBusy = false;

        const saveSettings = () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch {} };
        const messages = () => [...chat.querySelectorAll('.mes[mesid]')];

        function showToast(msg) {
            let el = document.getElementById('sf-toast');
            if (!el) {
                el = document.createElement('div');
                el.id = 'sf-toast';
                document.body.appendChild(el);
            }
            el.textContent = msg;
            el.classList.add('show');
            clearTimeout(toastTimer);
            toastTimer = setTimeout(() => el.classList.remove('show'), 2000);
        }

        /* ---- 自动提取壁纸顶部 / 底部 / 主色调 ---- */
        function extractWallpaperPalette(img) {
            try {
                const w = 48, h = 64;
                const canvas = document.createElement('canvas');
                canvas.width = w; canvas.height = h;
                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                if (!ctx) return null;
                ctx.drawImage(img, 0, 0, w, h);

                const sample = (y0, y1) => {
                    const data = ctx.getImageData(0, y0, w, Math.max(1, y1 - y0)).data;
                    let r = 0, g = 0, b = 0, count = 0;
                    for (let i = 0; i < data.length; i += 4) {
                        if (data[i + 3] < 20) continue;
                        r += data[i]; g += data[i + 1]; b += data[i + 2]; count++;
                    }
                    if (!count) return { hex: '#e8edf2', lum: 220 };
                    r = Math.round(r / count); g = Math.round(g / count); b = Math.round(b / count);
                    const hex = '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
                    const lum = (r * 299 + g * 587 + b * 114) / 1000;
                    return { hex, lum };
                };

                const topS = sample(0, 8);
                const botS = sample(h - 8, h);
                const midS = sample(8, h - 8);
                return {
                    top: topS.hex,
                    bot: botS.hex,
                    mid: midS.hex,
                    topInk: topS.lum < 128 ? '#e6ebf2' : '#2d3540',
                    botInk: botS.lum < 128 ? '#e6ebf2' : '#2d3540'
                };
            } catch {
                return null;
            }
        }

        function getActivePalette() {
            const selBg = backgrounds.find(b => b.id === settings.backgroundId);
            if (selBg && settings.backgroundEnabled && selBg.palette) return selBg.palette;
            return {
                top: settings.paper, bot: settings.paper, mid: settings.paper,
                topInk: settings.ink, botInk: settings.ink
            };
        }

        function syncStatusBarColor(onMode) {
            let meta = document.querySelector('meta[name="theme-color"]');
            if (onMode) {
                if (!meta) {
                    meta = document.createElement('meta');
                    meta.name = 'theme-color';
                    document.head.appendChild(meta);
                    origThemeColor = '';
                } else if (origThemeColor === null) {
                    origThemeColor = meta.getAttribute('content') || '';
                }
                const pal = getActivePalette();
                meta.setAttribute('content', pal.top);
                document.documentElement.style.setProperty('background-color', pal.top, 'important');
                document.body.style.setProperty('background-color', pal.bot, 'important');
            } else {
                if (meta && origThemeColor !== null) {
                    if (origThemeColor) meta.setAttribute('content', origThemeColor);
                    else meta.remove();
                    origThemeColor = null;
                }
                document.documentElement.style.removeProperty('background-color');
                document.body.style.removeProperty('background-color');
            }
        }

        /* ---- IndexedDB 存储（背景图 + 本地音频） ---- */
        function openDB() {
            if (dbPromise) return dbPromise;
            dbPromise = new Promise((resolve, reject) => {
                if (!window.indexedDB) return reject(new Error('No IDB'));
                const req = indexedDB.open(DB_NAME, 1);
                req.onupgradeneeded = () => {
                    if (!req.result.objectStoreNames.contains(DB_STORE)) req.result.createObjectStore(DB_STORE);
                };
                req.onsuccess = () => resolve(req.result);
                req.onerror = () => reject(req.error);
            });
            return dbPromise;
        }
        const dbGet = key => openDB().then(db => new Promise((res, rej) => {
            const req = db.transaction(DB_STORE, 'readonly').objectStore(DB_STORE).get(key);
            req.onsuccess = () => res(req.result || null);
            req.onerror = () => rej(req.error);
        }));
        const dbPut = (key, val) => openDB().then(db => new Promise((res, rej) => {
            const tx = db.transaction(DB_STORE, 'readwrite');
            tx.objectStore(DB_STORE).put(val, key);
            tx.oncomplete = () => res();
            tx.onerror = () => rej(tx.error);
        }));
        const dbDel = key => openDB().then(db => new Promise(res => {
            const tx = db.transaction(DB_STORE, 'readwrite');
            tx.objectStore(DB_STORE).delete(key);
            tx.oncomplete = () => res();
            tx.onerror = () => res();
        })).catch(() => {});

        async function prepareImage(item) {
            const rawUrl = URL.createObjectURL(item.blob);
            const img = new Image();
            img.src = rawUrl;
            try { await img.decode(); }
            catch { URL.revokeObjectURL(rawUrl); throw new Error('图片无法解析'); }
            const palette = extractWallpaperPalette(img);

            // 高分辨率壁纸自动生成适屏渲染图（长边 <= 1280px），大幅降低长时间翻页时的 GPU 显存占用与发热降频
            let renderUrl = rawUrl;
            const maxDim = 1280;
            const nw = img.naturalWidth || 0, nh = img.naturalHeight || 0;
            if (nw > maxDim || nh > maxDim) {
                try {
                    const scale = maxDim / Math.max(nw, nh);
                    const cw = Math.max(1, Math.round(nw * scale));
                    const ch = Math.max(1, Math.round(nh * scale));
                    const cvs = document.createElement('canvas');
                    cvs.width = cw; cvs.height = ch;
                    const c2d = cvs.getContext('2d');
                    if (c2d) {
                        c2d.drawImage(img, 0, 0, cw, ch);
                        const scaledBlob = await new Promise(res => cvs.toBlob(res, 'image/jpeg', 0.9));
                        if (scaledBlob) {
                            renderUrl = URL.createObjectURL(scaledBlob);
                            URL.revokeObjectURL(rawUrl);
                        }
                    }
                } catch {}
            }
            return { id: item.id, name: item.name, blob: item.blob, url: renderUrl, palette };
        }

        /* ---- 创建 UI 元素 ---- */
        const header = document.createElement('div');
        header.id = 'sf-header';
        const heading = document.createElement('div');
        heading.id = 'sf-heading';
        const infoBtn = document.createElement('button');
        infoBtn.id = 'sf-info-btn';
        infoBtn.type = 'button';
        infoBtn.setAttribute('aria-label', '消息信息与思维链');
        infoBtn.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>';
        header.append(heading, infoBtn);

        const footer = document.createElement('div');
        footer.id = 'sf-footer';
        const footLeft = document.createElement('span');
        const scrollNav = document.createElement('span');
        scrollNav.id = 'sf-scroll-nav';
        scrollNav.className = 'sf-scroll-nav';
        const scrollPrevBtn = document.createElement('button');
        scrollPrevBtn.type = 'button';
        scrollPrevBtn.textContent = '‹ 上一章';
        const scrollNextBtn = document.createElement('button');
        scrollNextBtn.type = 'button';
        scrollNextBtn.textContent = '下一章 ›';
        scrollNav.append(scrollPrevBtn, scrollNextBtn);
        const footRight = document.createElement('span');
        footer.append(footLeft, scrollNav, footRight);

        const fab = document.createElement('button');
        fab.id = 'sf-fab';
        fab.type = 'button';
        fab.title = '点按进入阅读 / 打开控制面板，可拖动';
        fab.innerHTML = ICONS.book;
        document.body.appendChild(fab);

        /* ---- 韩系奶油 ins 风底部抽屉：阅读控制台 ---- */
        const setDlg = document.createElement('dialog');
        setDlg.id = 'sf-settings';
        setDlg.className = 'sf-sheet';
        setDlg.innerHTML = `
            <div class="sf-handle"></div>
            <div class="sf-sheet-head">
                <h2>阅读设置</h2>
                <div class="sf-head-actions">
                    <button type="button" class="sf-circle-btn" data-act="toggle-ui-theme" title="切换日间/夜间面板">${ICONS.sun}</button>
                    <button type="button" class="sf-mode-pill" data-act="toggle-mode">进入阅读</button>
                    <button type="button" class="sf-circle-btn" data-act="close" aria-label="关闭">${ICONS.close}</button>
                </div>
            </div>
            <div class="sf-tabs">
                <button type="button" class="sf-tab active" data-tab="color">色彩</button>
                <button type="button" class="sf-tab" data-tab="typo">排版</button>
                <button type="button" class="sf-tab" data-tab="bg">背景</button>
                <button type="button" class="sf-tab" data-tab="music">音乐</button>
                <button type="button" class="sf-tab" data-tab="pref">偏好</button>
            </div>
            <div class="sf-pane active" data-pane="color">
                <div>
                    <div class="sf-sec-title">预设书纸</div>
                    <div class="sf-theme-grid">
                        ${THEMES.map((t, i) => `<button type="button" class="sf-theme-card" data-theme="${i}" style="--card-bg:${t.paper};--card-fg:${t.ink}" aria-pressed="false"><strong>Aa</strong><span>${t.name}</span></button>`).join('')}
                    </div>
                </div>
                <div>
                    <div class="sf-sec-title" id="sf-custom-color-title">自定义调色（输入十六进制色值）</div>
                    <div class="sf-color-row">
                        <label class="sf-color-chip">
                            <span>纸张底色</span>
                            <span class="sf-hex-box">
                                <span class="sf-hex-prefix">#</span>
                                <input type="text" class="sf-hex-input" name="paper" maxlength="9" autocomplete="off" spellcheck="false" placeholder="f3efe6">
                            </span>
                        </label>
                        <label class="sf-color-chip">
                            <span>正文颜色</span>
                            <span class="sf-hex-box">
                                <span class="sf-hex-prefix">#</span>
                                <input type="text" class="sf-hex-input" name="ink" maxlength="9" autocomplete="off" spellcheck="false" placeholder="322d26">
                            </span>
                        </label>
                        <label class="sf-color-chip">
                            <span>引用颜色</span>
                            <span class="sf-hex-box">
                                <span class="sf-hex-prefix">#</span>
                                <input type="text" class="sf-hex-input" name="quote" maxlength="9" autocomplete="off" spellcheck="false" placeholder="f58170">
                            </span>
                        </label>
                    </div>
                </div>
            </div>
            <div class="sf-pane" data-pane="typo">
                <div class="sf-card-box">
                    <div class="sf-ctrl-row">
                        <span>字号</span>
                        <div class="sf-stepper">
                            <button type="button" data-step="fontSize" data-delta="-1">−</button>
                            <output data-out="fontSize"></output>
                            <button type="button" data-step="fontSize" data-delta="1">+</button>
                        </div>
                    </div>
                    <div class="sf-ctrl-row">
                        <span>行高</span>
                        <div class="sf-stepper">
                            <button type="button" data-step="lineHeight" data-delta="-0.1">−</button>
                            <output data-out="lineHeight"></output>
                            <button type="button" data-step="lineHeight" data-delta="0.1">+</button>
                        </div>
                    </div>
                    <div class="sf-ctrl-row">
                        <span>对齐方式</span>
                        <div class="sf-align-group">
                            ${ALIGNS.map(([v, l]) => `<button type="button" class="sf-align-btn" data-align="${v}" aria-pressed="false">${l}</button>`).join('')}
                        </div>
                    </div>
                    <label class="sf-ctrl-row" style="cursor:pointer;">
                        <span>首行缩进</span>
                        <input type="checkbox" class="sf-switch" name="firstIndent">
                    </label>
                    <div class="sf-slider-item">
                        <div class="sf-slider-head"><span>左边留白</span><output data-out="leftSpace"></output></div>
                        <input type="range" name="leftSpace" min="8" max="80" step="2">
                    </div>
                    <div class="sf-slider-item">
                        <div class="sf-slider-head"><span>右边留白</span><output data-out="rightSpace"></output></div>
                        <input type="range" name="rightSpace" min="8" max="80" step="2">
                    </div>
                    <div class="sf-slider-item">
                        <div class="sf-slider-head"><span>正文上留白</span><output data-out="topSpace"></output></div>
                        <input type="range" name="topSpace" min="0" max="120" step="2">
                    </div>
                    <div class="sf-slider-item">
                        <div class="sf-slider-head"><span>正文下留白</span><output data-out="bottomSpace"></output></div>
                        <input type="range" name="bottomSpace" min="0" max="120" step="2">
                    </div>
                    <div class="sf-slider-item">
                        <div class="sf-slider-head"><span>段落间距</span><output data-out="paraGap"></output></div>
                        <input type="range" name="paraGap" min="0" max="2" step="0.05">
                    </div>
                    <div class="sf-slider-item">
                        <div class="sf-slider-head"><span>状态栏大小（翻页模式）</span><output data-out="statusScale"></output></div>
                        <input type="range" name="statusScale" min="0.35" max="1" step="0.05">
                    </div>
                </div>
                <div>
                    <div class="sf-sec-title">翻页动效</div>
                    <div class="sf-flip-grid">
                        ${FLIPS.map(([m, l]) => `<button type="button" class="sf-flip-btn" data-flip="${m}" aria-pressed="false">${l}</button>`).join('')}
                    </div>
                </div>
                <button type="button" class="sf-ghost-btn" data-act="reset-typo">恢复默认排版</button>
            </div>
            <div class="sf-pane" data-pane="bg">
                <div class="sf-sec-title">本地背景 · <span id="sf-bg-cnt">0</span> / ${MAX_BG}</div>
                <div class="sf-bg-grid" id="sf-bg-grid"></div>
                <input type="file" name="bgFile" accept="image/png,image/jpeg,image/webp,image/avif" hidden>
                <div id="sf-bg-color-panel" class="sf-bg-color-panel" hidden>
                    <div class="sf-sec-title" id="sf-bg-color-title">当前壁纸专属配色</div>
                    <div class="sf-color-row">
                        <label class="sf-color-chip">
                            <span>正文颜色</span>
                            <span class="sf-hex-box">
                                <span class="sf-hex-prefix">#</span>
                                <input type="text" class="sf-hex-input" name="bgInk" maxlength="9" autocomplete="off" spellcheck="false" placeholder="322d26">
                            </span>
                        </label>
                        <label class="sf-color-chip">
                            <span>引用颜色</span>
                            <span class="sf-hex-box">
                                <span class="sf-hex-prefix">#</span>
                                <input type="text" class="sf-hex-input" name="bgQuote" maxlength="9" autocomplete="off" spellcheck="false" placeholder="f58170">
                            </span>
                        </label>
                    </div>
                </div>
                <p class="sf-note">每张壁纸都会独立保存专属的正文颜色与引用颜色，切换壁纸时自动生效；点“色彩”里的预设纸色可切回纯色。</p>
            </div>
            <div class="sf-pane" data-pane="music">
                <div class="sf-mu-card">
                    <div class="sf-mu-now">
                        <div class="sf-mu-cover" id="sf-mu-cover">${ICONS.note}</div>
                        <div class="sf-mu-info">
                            <div class="sf-mu-title" id="sf-mu-title">Now Playing</div>
                            <div class="sf-mu-artist" id="sf-mu-artist">搜索歌曲、粘贴网易云链接或导入本地音频</div>
                        </div>
                    </div>
                    <div class="sf-mu-lrc" id="sf-mu-lrc">
                        <div class="sf-mu-lrc-cur" id="sf-mu-lrc-cur">暂无歌词</div>
                        <div class="sf-mu-lrc-nxt" id="sf-mu-lrc-nxt"></div>
                    </div>
                    <div class="sf-mu-prog-row">
                        <span id="sf-mu-cur-t">00:00</span>
                        <input type="range" id="sf-mu-seek" min="0" max="100" step="0.5" value="0">
                        <span id="sf-mu-dur-t">00:00</span>
                    </div>
                    <div class="sf-mu-controls">
                        <button type="button" class="sf-mu-icon-btn" id="sf-mu-mode" title="循环模式">${ICONS.loop}</button>
                        <div class="sf-mu-transport">
                            <button type="button" class="sf-mu-icon-btn" id="sf-mu-prev" title="上一首">${ICONS.prev}</button>
                            <button type="button" class="sf-mu-play-btn" id="sf-mu-play" title="播放/暂停">${ICONS.play}</button>
                            <button type="button" class="sf-mu-icon-btn" id="sf-mu-next" title="下一首">${ICONS.next}</button>
                        </div>
                        <div class="sf-mu-vol">
                            ${ICONS.vol}
                            <input type="range" id="sf-mu-vol" min="0" max="1" step="0.05" value="0.8">
                        </div>
                    </div>
                </div>
                <div class="sf-mu-search-wrap">
                    <input type="search" class="sf-mu-input" id="sf-mu-query" placeholder="搜歌名 / 歌手，或贴网易云链接…">
                    <button type="button" class="sf-mu-pill-btn" id="sf-mu-search-btn">搜索</button>
                </div>
                <div class="sf-mu-tools">
                    <button type="button" id="sf-mu-import-link">导入链接/歌单</button>
                    <button type="button" id="sf-mu-upload-btn">本地音频</button>
                    <button type="button" id="sf-mu-clear-btn">清空歌单</button>
                </div>
                <input type="file" id="sf-mu-file" accept="audio/*,.mp3,.m4a,.flac,.wav,.ogg" multiple hidden>
                <div id="sf-mu-search-box" style="display:none;">
                    <div class="sf-sec-title" style="display:flex;justify-content:space-between;align-items:center;">
                        <span id="sf-mu-search-title">搜索结果</span>
                        <button type="button" id="sf-mu-close-search" style="border:0;background:transparent;color:var(--sf-sh-muted);font-size:11.5px;cursor:pointer;">收起</button>
                    </div>
                    <div class="sf-mu-list" id="sf-mu-results"></div>
                </div>
                <div>
                    <div class="sf-sec-title">播放列表 · <span id="sf-mu-cnt">0</span></div>
                    <div class="sf-mu-list" id="sf-mu-playlist"></div>
                </div>
            </div>
            <div class="sf-pane" data-pane="pref">
                <label class="sf-switch-row">
                    <span>悬浮球自动贴边收起</span>
                    <input type="checkbox" class="sf-switch" name="floatDock">
                </label>
                <label class="sf-switch-row">
                    <span>隐藏悬浮球</span>
                    <input type="checkbox" class="sf-switch" name="hideFloat">
                </label>
                <button type="button" class="sf-ghost-btn" data-act="open-dir">打开章节目录</button>
                <p class="sf-note">隐藏悬浮球后，仍可点顶栏「扩展」面板、底栏魔棒菜单或阅读页右上角「···」打开阅读设置。</p>
                <p class="sf-note">点面板右上角日/月图标切换浅色与夜间面板；点页面顶部唤出顶栏，点底部唤出输入框，点右上角「···」查看思维链。</p>
            </div>
        `;
        document.body.appendChild(setDlg);

        /* ---- 右上角 ··· 消息信息与思维链抽屉 ---- */
        const infoDlg = document.createElement('dialog');
        infoDlg.id = 'sf-info';
        infoDlg.className = 'sf-sheet';
        infoDlg.innerHTML = `
            <div class="sf-handle"></div>
            <div class="sf-sheet-head">
                <h2>消息信息与思维链</h2>
                <button type="button" class="sf-circle-btn" data-close aria-label="关闭">${ICONS.close}</button>
            </div>
            <dl class="sf-meta-grid">
                <div class="sf-meta-card"><dt>耗时</dt><dd data-timer>暂无</dd></div>
                <div class="sf-meta-card"><dt>Token</dt><dd data-tokens>暂无</dd></div>
                <div class="sf-meta-card"><dt>版本</dt><dd data-swipe>1 / 1</dd></div>
            </dl>
            <div class="sf-reasoning-head"><span>思维链</span><small data-state></small></div>
            <div class="sf-reasoning-box" tabindex="0"></div>
            <div class="sf-info-btns">
                <button type="button" data-sw="left">上一版本</button>
                <button type="button" data-sw="right">下一版本 / 换一条</button>
                <button type="button" data-open-dir>章节目录</button>
                <button type="button" data-open-set>阅读设置</button>
            </div>
        `;
        document.body.appendChild(infoDlg);

        /* ---- 章节目录抽屉 ---- */
        const dirDlg = document.createElement('dialog');
        dirDlg.id = 'sf-dir';
        dirDlg.className = 'sf-sheet';
        dirDlg.innerHTML = `
            <div class="sf-handle"></div>
            <div class="sf-sheet-head">
                <h2>章节目录 <small data-dir-total style="font-size:12px;font-weight:400;color:var(--sf-sh-muted);margin-left:6px;"></small></h2>
                <button type="button" class="sf-circle-btn" data-close aria-label="关闭">${ICONS.close}</button>
            </div>
            <button type="button" class="sf-ghost-btn" data-load-earlier>加载更早的消息</button>
            <div class="sf-dir-list"></div>
        `;
        document.body.appendChild(dirDlg);

        [setDlg, infoDlg, dirDlg].forEach(d => {
            d.addEventListener('click', e => {
                if (e.target === d) {
                    const r = d.getBoundingClientRect();
                    if (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right) d.close();
                }
            });
        });

        /* ==================== 音乐播放器内核（多源可靠搜歌 + 音源自动容错） ==================== */
        const musicState = {
            list: [],
            idx: 0,
            mode: 'loop',
            volume: 0.8
        };
        try {
            const saved = JSON.parse(localStorage.getItem(MUSIC_KEY) || '{}');
            if (Array.isArray(saved.list)) musicState.list = saved.list;
            if (Number.isInteger(saved.idx)) musicState.idx = saved.idx;
            if (['loop', 'one', 'shuffle'].includes(saved.mode)) musicState.mode = saved.mode;
            if (Number.isFinite(Number(saved.volume))) musicState.volume = Math.max(0, Math.min(1, Number(saved.volume)));
        } catch {}

        const saveMusic = () => { try { localStorage.setItem(MUSIC_KEY, JSON.stringify(musicState)); } catch {} };

        const audio = new Audio();
        audio.preload = 'metadata';
        audio.volume = musicState.volume;
        let currentAudioBlobUrl = null;
        let parsedLyrics = [];
        let activeMetingIdx = 0;
        let isSeekingMusic = false;
        let retryStep = 0;

        const fmtTime = sec => {
            if (!Number.isFinite(sec) || sec < 0) return '00:00';
            const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
            return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        };

        async function fetchWithTimeout(url, ms = 7500) {
            const ctrl = new AbortController();
            const timer = setTimeout(() => ctrl.abort(), ms);
            try {
                const res = await fetch(url, { signal: ctrl.signal });
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return res;
            } finally {
                clearTimeout(timer);
            }
        }

        function parseLrc(text) {
            if (!text || typeof text !== 'string') return [];
            const lines = [];
            for (const raw of text.split(/\r?\n/)) {
                const tags = [...raw.matchAll(/\[(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?\]/g)];
                if (!tags.length) continue;
                const content = raw.replace(/\[\d{1,3}:\d{2}(?:\.(\d{1,3}))?\]/g, '').trim();
                if (!content) continue;
                for (const m of tags) {
                    const ms = m[3] ? Number(m[3].padEnd(3, '0')) / 1000 : 0;
                    lines.push({ time: Number(m[1]) * 60 + Number(m[2]) + ms, text: content });
                }
            }
            lines.sort((a, b) => a.time - b.time);
            return lines;
        }

        async function metingFetch(type, id) {
            let lastErr = null;
            for (let offset = 0; offset < METING_APIS.length; offset++) {
                const idx = (activeMetingIdx + offset) % METING_APIS.length;
                const base = METING_APIS[idx];
                const sep = base.includes('?') ? '&' : '?';
                const url = `${base}${sep}server=netease&type=${type}&id=${encodeURIComponent(id)}`;
                try {
                    const res = await fetchWithTimeout(url, 7000);
                    const text = await res.text();
                    if (type === 'lrc') { activeMetingIdx = idx; return text; }
                    const json = JSON.parse(text);
                    if (json) { activeMetingIdx = idx; return json; }
                } catch (err) {
                    lastErr = err;
                }
            }
            throw lastErr || new Error('接口暂不可用');
        }

        function makeTrackObj({ title, artist, url = '', pic = '', lrc = '', neteaseId = '', picId = '', source = 'netease', localKey = '' }) {
            return {
                id: crypto?.randomUUID?.() || `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                title: String(title || '未知歌曲').trim(),
                artist: String(artist || '未知歌手').trim(),
                url: String(url || '').trim(),
                pic: String(pic || '').trim(),
                lrc: String(lrc || '').trim(),
                neteaseId: String(neteaseId || '').trim(),
                picId: String(picId || '').trim(),
                source: String(source || 'netease'),
                localKey: String(localKey || '')
            };
        }

        // 多源聚合搜歌：GDStudio -> NetStart CloudSearch -> Qijieya CloudSearch -> Meting
        async function searchSongsMultiSource(keyword) {
            const q = encodeURIComponent(keyword);

            // 源 1：GDStudio 多平台聚合接口（依次尝试 netease / kuwo / joox）
            for (const srcName of ['netease', 'kuwo', 'joox']) {
                try {
                    const res = await fetchWithTimeout(`https://music-api.gdstudio.xyz/api.php?types=search&source=${srcName}&name=${q}&count=15&pages=1`, 7000);
                    const arr = await res.json();
                    if (Array.isArray(arr) && arr.length) {
                        const list = arr.map(it => makeTrackObj({
                            title: it.name,
                            artist: Array.isArray(it.artist) ? it.artist.join(' / ') : it.artist,
                            neteaseId: it.id,
                            picId: it.pic_id || '',
                            source: it.source || srcName
                        }));
                        if (srcName === 'netease') await enrichCoversBatch(list);
                        return list;
                    }
                } catch {}
            }

            // 源 2：NetStart 网易云 CloudSearch 接口
            try {
                const res = await fetchWithTimeout(`https://apis.netstart.cn/music/cloudsearch?keywords=${q}&limit=15`, 7000);
                const data = await res.json();
                const songs = data?.result?.songs;
                if (Array.isArray(songs) && songs.length) {
                    return songs.map(s => makeTrackObj({
                        title: s.name,
                        artist: Array.isArray(s.ar) ? s.ar.map(a => a.name).join(' / ') : '',
                        pic: s.al?.picUrl ? s.al.picUrl.replace(/^http:/, 'https:') + '?param=160y160' : '',
                        neteaseId: s.id,
                        source: 'netease'
                    }));
                }
            } catch {}

            // 源 3：Qijieya 网易云 CloudSearch 接口
            try {
                const res = await fetchWithTimeout(`https://163api.qijieya.cn/cloudsearch?keywords=${q}&limit=15`, 7000);
                const data = await res.json();
                const songs = data?.result?.songs;
                if (Array.isArray(songs) && songs.length) {
                    return songs.map(s => makeTrackObj({
                        title: s.name,
                        artist: Array.isArray(s.ar) ? s.ar.map(a => a.name).join(' / ') : '',
                        pic: s.al?.picUrl ? s.al.picUrl.replace(/^http:/, 'https:') + '?param=160y160' : '',
                        neteaseId: s.id,
                        source: 'netease'
                    }));
                }
            } catch {}

            // 源 4：Meting 兜底
            try {
                const raw = await metingFetch('search', keyword);
                if (Array.isArray(raw) && raw.length) {
                    return raw.slice(0, 15).map(it => {
                        const url = String(it?.url || '');
                        const m = url.match(/[?&]id=(\d+)/);
                        return makeTrackObj({
                            title: it.name || it.title,
                            artist: it.artist || it.author,
                            url, pic: it.pic || '', lrc: it.lrc || '',
                            neteaseId: it.id || (m ? m[1] : '')
                        });
                    });
                }
            } catch {}

            throw new Error('所有搜歌节点均无响应，请检查网络或改用链接/本地音频');
        }

        // 跨平台匹配可播放直链（当网易云受限或 VIP 无法播放时自动换源到酷我/JOOX）
        async function resolveCrossPlatformUrl(track) {
            const kw = `${track.title || ''} ${track.artist || ''}`.trim();
            if (!kw) return '';
            for (const altSrc of ['kuwo', 'joox']) {
                if (track.source === altSrc) continue;
                try {
                    const sRes = await fetchWithTimeout(`https://music-api.gdstudio.xyz/api.php?types=search&source=${altSrc}&name=${encodeURIComponent(kw)}&count=3&pages=1`, 6500);
                    const arr = await sRes.json();
                    const hit = Array.isArray(arr) ? arr[0] : null;
                    if (!hit?.id) continue;
                    const uRes = await fetchWithTimeout(`https://music-api.gdstudio.xyz/api.php?types=url&source=${altSrc}&id=${encodeURIComponent(hit.id)}&br=320`, 6500);
                    const uData = await uRes.json();
                    if (uData?.url && /^https?:\/\//i.test(uData.url)) {
                        return uData.url.replace(/^http:/, 'https:');
                    }
                } catch {}
            }
            return '';
        }

        // 解析可播放音源（依次尝试 GDStudio -> Meting 公益节点 -> 跨平台酷我/JOOX 解灰 -> 网易云外链）
        async function resolvePlayableUrl(track, attempt = 0) {
            if (!track.neteaseId) return track.url || '';

            if (attempt === 0) {
                try {
                    const res = await fetchWithTimeout(`https://music-api.gdstudio.xyz/api.php?types=url&source=${encodeURIComponent(track.source || 'netease')}&id=${encodeURIComponent(track.neteaseId)}&br=320`, 7000);
                    const data = await res.json();
                    if (data?.url && /^https?:\/\//i.test(data.url)) return data.url.replace(/^http:/, 'https:');
                } catch {}
            }

            if (attempt <= 1 && (track.source || 'netease') === 'netease') {
                try {
                    const res = await metingFetch('song', track.neteaseId);
                    const first = Array.isArray(res) ? res[0] : res;
                    if (first?.url) {
                        if (first.pic && !track.pic) track.pic = first.pic;
                        if (first.lrc && !track.lrc) track.lrc = first.lrc;
                        return first.url;
                    }
                } catch {}
            }

            if (attempt <= 2) {
                const altUrl = await resolveCrossPlatformUrl(track);
                if (altUrl) return altUrl;
            }

            return `https://music.163.com/song/media/outer/url?id=${track.neteaseId}.mp3`;
        }

        function normalizePicUrl(u) {
            if (!u || typeof u !== 'string') return '';
            let s = u.trim().replace(/^http:\/\//i, 'https://');
            if (/music\.126\.net/i.test(s) && !s.includes('param=')) {
                s += (s.includes('?') ? '&' : '?') + 'param=240y240';
            }
            return s;
        }

        async function enrichCoversBatch(tracks) {
            const ids = tracks.filter(t => !t.pic && t.neteaseId).map(t => t.neteaseId);
            if (!ids.length) return;
            const endpoints = [
                `https://apis.netstart.cn/music/song/detail?ids=${ids.join(',')}`,
                `https://163api.qijieya.cn/song/detail?ids=${ids.join(',')}`
            ];
            for (const ep of endpoints) {
                try {
                    const res = await fetchWithTimeout(ep, 4500);
                    const data = await res.json();
                    if (Array.isArray(data?.songs) && data.songs.length) {
                        const map = new Map();
                        data.songs.forEach(s => {
                            if (s?.id && s?.al?.picUrl) map.set(String(s.id), normalizePicUrl(s.al.picUrl));
                        });
                        tracks.forEach(t => {
                            if (!t.pic && map.has(String(t.neteaseId))) t.pic = map.get(String(t.neteaseId));
                        });
                        return;
                    }
                } catch {}
            }
        }

        async function resolveTrackCover(track) {
            if (!track) return;
            if (track.pic) {
                track.pic = normalizePicUrl(track.pic);
                return;
            }
            let found = '';
            // 1. 优先用网易云详情接口拿高清专辑封面
            if (track.neteaseId) {
                for (const ep of [
                    `https://apis.netstart.cn/music/song/detail?ids=${encodeURIComponent(track.neteaseId)}`,
                    `https://163api.qijieya.cn/song/detail?ids=${encodeURIComponent(track.neteaseId)}`
                ]) {
                    try {
                        const res = await fetchWithTimeout(ep, 5000);
                        const data = await res.json();
                        const picUrl = data?.songs?.[0]?.al?.picUrl;
                        if (picUrl) { found = normalizePicUrl(picUrl); break; }
                    } catch {}
                }
            }
            // 2. 备用 GDStudio pic 接口
            if (!found && track.picId) {
                try {
                    const res = await fetchWithTimeout(`https://music-api.gdstudio.xyz/api.php?types=pic&source=${encodeURIComponent(track.source || 'netease')}&id=${encodeURIComponent(track.picId)}&size=300`, 5000);
                    const data = await res.json();
                    if (data?.url) found = normalizePicUrl(data.url);
                } catch {}
            }
            // 3. 备用 Meting song 接口
            if (!found && track.neteaseId) {
                try {
                    const res = await metingFetch('song', track.neteaseId);
                    const first = Array.isArray(res) ? res[0] : res;
                    if (first?.pic) found = normalizePicUrl(first.pic);
                } catch {}
            }
            if (found) {
                track.pic = found;
                saveMusic();
                updateMusicUI();
            }
        }

        function setCoverBox(box, picUrl, fallbackHtml) {
            box.replaceChildren();
            if (picUrl) {
                const img = document.createElement('img');
                img.src = normalizePicUrl(picUrl);
                img.referrerPolicy = 'no-referrer';
                img.alt = '';
                img.onerror = () => { box.innerHTML = fallbackHtml; };
                box.appendChild(img);
            } else {
                box.innerHTML = fallbackHtml;
            }
        }

        function renderLyricsAt(sec) {
            const curEl = setDlg.querySelector('#sf-mu-lrc-cur');
            const nxtEl = setDlg.querySelector('#sf-mu-lrc-nxt');
            if (!parsedLyrics.length) {
                curEl.textContent = audio.src ? '纯音乐 · 静心阅读' : '暂无歌词';
                nxtEl.textContent = '';
                return;
            }
            let lo = 0, hi = parsedLyrics.length - 1, ans = 0;
            while (lo <= hi) {
                const mid = (lo + hi) >> 1;
                if (parsedLyrics[mid].time <= sec + 0.15) { ans = mid; lo = mid + 1; }
                else hi = mid - 1;
            }
            curEl.textContent = parsedLyrics[ans]?.text || '';
            nxtEl.textContent = parsedLyrics[ans + 1]?.text || '';
        }

        async function loadTrackLyrics(track) {
            parsedLyrics = [];
            renderLyricsAt(0);
            if (!track) return;
            try {
                let raw = '';
                if (track.lrc && /^https?:\/\//i.test(track.lrc)) {
                    const r = await fetchWithTimeout(track.lrc, 6000);
                    raw = await r.text();
                } else if (track.lrc && track.lrc.includes('[')) {
                    raw = track.lrc;
                } else if (track.neteaseId) {
                    try {
                        const r = await fetchWithTimeout(`https://music-api.gdstudio.xyz/api.php?types=lyric&source=${encodeURIComponent(track.source || 'netease')}&id=${encodeURIComponent(track.neteaseId)}`, 6000);
                        const d = await r.json();
                        raw = d?.lyric || '';
                    } catch {}
                    if (!raw) {
                        try { raw = await metingFetch('lrc', track.neteaseId); } catch {}
                    }
                }
                if (musicState.list[musicState.idx]?.id === track.id) {
                    parsedLyrics = parseLrc(raw);
                    renderLyricsAt(audio.currentTime || 0);
                }
            } catch {}
        }

        function updateMusicUI() {
            const track = musicState.list[musicState.idx] || null;
            setDlg.querySelector('#sf-mu-title').textContent = track ? track.title : 'Now Playing';
            setDlg.querySelector('#sf-mu-artist').textContent = track ? track.artist : '搜索歌曲、粘贴网易云链接或导入本地音频';
            const cov = setDlg.querySelector('#sf-mu-cover');
            setCoverBox(cov, track?.pic || '', ICONS.note);
            if (track && !track.pic && (track.neteaseId || track.picId)) {
                resolveTrackCover(track);
            }
            const playing = !audio.paused && !!audio.src;
            setDlg.querySelector('#sf-mu-play').innerHTML = playing ? ICONS.pause : ICONS.play;
            fab.classList.toggle('is-playing', playing);

            setDlg.querySelector('#sf-mu-mode').innerHTML = ICONS[musicState.mode] || ICONS.loop;
            setDlg.querySelector('#sf-mu-vol').value = String(musicState.volume);
            setDlg.querySelector('#sf-mu-cnt').textContent = String(musicState.list.length);

            const listEl = setDlg.querySelector('#sf-mu-playlist');
            listEl.replaceChildren();
            if (!musicState.list.length) {
                const empty = document.createElement('p');
                empty.className = 'sf-note';
                empty.textContent = '播放列表为空，搜索歌名或导入本地音频开始听歌。';
                listEl.appendChild(empty);
                return;
            }
            musicState.list.forEach((item, i) => {
                const row = document.createElement('div');
                row.className = 'sf-mu-row' + (i === musicState.idx ? ' is-active' : '');
                const thumb = document.createElement('div');
                thumb.className = 'sf-mu-thumb';
                setCoverBox(thumb, item.pic || '', '<span style="font-size:13px;">♪</span>');
                row.appendChild(thumb);
                const meta = document.createElement('div');
                meta.className = 'sf-mu-row-meta';
                const nm = document.createElement('div');
                nm.className = 'sf-mu-row-name';
                nm.textContent = `${i + 1}. ${item.title}`;
                const sub = document.createElement('div');
                sub.className = 'sf-mu-row-sub';
                sub.textContent = item.localKey ? `${item.artist} · 本地` : item.artist;
                meta.append(nm, sub);
                row.addEventListener('click', () => playTrackAt(i, true));

                const del = document.createElement('button');
                del.type = 'button';
                del.className = 'sf-mu-row-act';
                del.textContent = '×';
                del.addEventListener('click', async e => {
                    e.stopPropagation();
                    const removed = musicState.list.splice(i, 1)[0];
                    if (removed?.localKey) await dbDel(removed.localKey);
                    if (i === musicState.idx) {
                        audio.pause();
                        audio.removeAttribute('src');
                        parsedLyrics = [];
                        if (musicState.idx >= musicState.list.length) musicState.idx = Math.max(0, musicState.list.length - 1);
                    } else if (i < musicState.idx) {
                        musicState.idx--;
                    }
                    saveMusic(); updateMusicUI(); renderLyricsAt(0);
                });
                row.append(meta, del);
                listEl.appendChild(row);
            });
        }

        async function playTrackAt(index, autoplay = true) {
            if (!musicState.list.length) return;
            musicState.idx = ((index % musicState.list.length) + musicState.list.length) % musicState.list.length;
            const track = musicState.list[musicState.idx];
            saveMusic();
            retryStep = 0;

            if (currentAudioBlobUrl) {
                URL.revokeObjectURL(currentAudioBlobUrl);
                currentAudioBlobUrl = null;
            }

            updateMusicUI();
            resolveTrackCover(track);

            let src = track.url || '';
            if (track.localKey) {
                try {
                    const blob = await dbGet(track.localKey);
                    if (!blob) { showToast('本地音频文件已失效'); return; }
                    currentAudioBlobUrl = URL.createObjectURL(blob);
                    src = currentAudioBlobUrl;
                } catch {
                    showToast('读取本地音频失败');
                    return;
                }
            } else if (!src && track.neteaseId) {
                setDlg.querySelector('#sf-mu-lrc-cur').textContent = '正在获取音源…';
                src = await resolvePlayableUrl(track, 0);
                if (src) { track.url = src; saveMusic(); }
            }

            if (!src) {
                showToast('未获取到可用音源');
                updateMusicUI();
                return;
            }

            audio.src = src;
            updateMusicUI();
            loadTrackLyrics(track);
            if (autoplay) {
                audio.play().then(updateMusicUI).catch(() => {
                    showToast('请点击 ▶ 开始播放');
                    updateMusicUI();
                });
            }
        }

        function playNextTrack(step = 1) {
            if (!musicState.list.length) return;
            if (musicState.mode === 'shuffle' && musicState.list.length > 1) {
                let nxt = musicState.idx;
                while (nxt === musicState.idx) nxt = Math.floor(Math.random() * musicState.list.length);
                playTrackAt(nxt, true);
            } else {
                playTrackAt(musicState.idx + step, true);
            }
        }

        const syncMusicProgress = () => {
            if (!setDlg.open) return;
            const cur = audio.currentTime || 0;
            const dur = audio.duration || 0;
            setDlg.querySelector('#sf-mu-cur-t').textContent = fmtTime(cur);
            setDlg.querySelector('#sf-mu-dur-t').textContent = fmtTime(dur);
            if (!isSeekingMusic && dur > 0) {
                const seek = setDlg.querySelector('#sf-mu-seek');
                seek.max = String(dur);
                seek.value = String(cur);
            }
            renderLyricsAt(cur);
        };
        audio.addEventListener('timeupdate', syncMusicProgress);
        audio.addEventListener('play', updateMusicUI);
        audio.addEventListener('pause', updateMusicUI);
        audio.addEventListener('ended', () => {
            if (musicState.mode === 'one') { audio.currentTime = 0; audio.play().catch(() => {}); }
            else playNextTrack(1);
        });
        audio.addEventListener('error', async () => {
            const track = musicState.list[musicState.idx];
            if (track?.neteaseId && retryStep < 3) {
                retryStep++;
                activeMetingIdx = (activeMetingIdx + 1) % METING_APIS.length;
                const nextUrl = await resolvePlayableUrl(track, retryStep);
                if (nextUrl && nextUrl !== audio.src) {
                    track.url = nextUrl;
                    saveMusic();
                    audio.src = nextUrl;
                    audio.play().catch(() => {});
                    return;
                }
            }
            showToast('该曲目无法播放（可能是VIP或版权限制）');
            updateMusicUI();
        });

        setDlg.querySelector('#sf-mu-play').addEventListener('click', () => {
            if (!musicState.list.length) { showToast('请先搜索或导入歌曲'); return; }
            if (!audio.src) { playTrackAt(musicState.idx, true); return; }
            if (audio.paused) audio.play().catch(() => showToast('播放失败'));
            else audio.pause();
        });
        setDlg.querySelector('#sf-mu-prev').addEventListener('click', () => playNextTrack(-1));
        setDlg.querySelector('#sf-mu-next').addEventListener('click', () => playNextTrack(1));
        setDlg.querySelector('#sf-mu-mode').addEventListener('click', () => {
            const order = ['loop', 'one', 'shuffle'];
            musicState.mode = order[(order.indexOf(musicState.mode) + 1) % order.length];
            saveMusic(); updateMusicUI();
            showToast(musicState.mode === 'loop' ? '列表循环' : musicState.mode === 'one' ? '单曲循环' : '随机播放');
        });
        setDlg.querySelector('#sf-mu-vol').addEventListener('input', e => {
            musicState.volume = Number(e.target.value);
            audio.volume = musicState.volume;
            saveMusic();
        });
        const muSeek = setDlg.querySelector('#sf-mu-seek');
        muSeek.addEventListener('pointerdown', () => { isSeekingMusic = true; });
        muSeek.addEventListener('input', () => { setDlg.querySelector('#sf-mu-cur-t').textContent = fmtTime(Number(muSeek.value)); });
        muSeek.addEventListener('change', () => {
            isSeekingMusic = false;
            if (Number.isFinite(audio.duration) && audio.duration > 0) {
                audio.currentTime = Math.min(audio.duration, Math.max(0, Number(muSeek.value)));
            }
        });

        async function runMusicSearch() {
            const q = setDlg.querySelector('#sf-mu-query').value.trim();
            if (!q) return showToast('请输入歌名或歌手');
            if (/^https?:\/\//i.test(q)) { return importMusicLink(); }
            const btn = setDlg.querySelector('#sf-mu-search-btn');
            btn.disabled = true; btn.textContent = '搜索中…';
            try {
                const items = await searchSongsMultiSource(q);
                const box = setDlg.querySelector('#sf-mu-search-box');
                const resEl = setDlg.querySelector('#sf-mu-results');
                setDlg.querySelector('#sf-mu-search-title').textContent = `搜索结果 · ${items.length} 首`;
                resEl.replaceChildren();
                items.forEach(item => {
                    const row = document.createElement('div');
                    row.className = 'sf-mu-row';
                    const thumb = document.createElement('div');
                    thumb.className = 'sf-mu-thumb';
                    setCoverBox(thumb, item.pic || '', '<span style="font-size:13px;">♪</span>');
                    row.appendChild(thumb);
                    const meta = document.createElement('div');
                    meta.className = 'sf-mu-row-meta';
                    const nm = document.createElement('div');
                    nm.className = 'sf-mu-row-name'; nm.textContent = item.title;
                    const sub = document.createElement('div');
                    sub.className = 'sf-mu-row-sub'; sub.textContent = item.artist;
                    meta.append(nm, sub);

                    const addBtn = document.createElement('button');
                    addBtn.type = 'button'; addBtn.className = 'sf-mu-row-act'; addBtn.textContent = '+';
                    addBtn.title = '加入列表';
                    addBtn.addEventListener('click', e => {
                        e.stopPropagation();
                        musicState.list.push(item);
                        saveMusic(); updateMusicUI();
                        showToast(`已加入：${item.title}`);
                    });

                    row.addEventListener('click', () => {
                        musicState.list.push(item);
                        saveMusic();
                        playTrackAt(musicState.list.length - 1, true);
                    });
                    row.append(meta, addBtn);
                    resEl.appendChild(row);
                });
                box.style.display = 'block';
            } catch (err) {
                showToast(err?.message || '搜歌失败');
            } finally {
                btn.disabled = false; btn.textContent = '搜索';
            }
        }

        async function importMusicLink() {
            const raw = setDlg.querySelector('#sf-mu-query').value.trim();
            if (!raw) return showToast('请先在输入框粘贴网易云链接/ID 或音频直链');
            const btn = setDlg.querySelector('#sf-mu-import-link');
            btn.disabled = true; btn.textContent = '解析中…';
            try {
                const plMatch = raw.match(/playlist[^\d]*(\d+)/i);
                const songMatch = raw.match(/song[^\d]*(\d+)/i) || (/^\d{5,12}$/.test(raw) ? [raw, raw] : null);
                if (plMatch) {
                    const data = await metingFetch('playlist', plMatch[1]);
                    const items = (Array.isArray(data) ? data : []).map(it => {
                        const url = String(it?.url || '');
                        const m = url.match(/[?&]id=(\d+)/);
                        return makeTrackObj({
                            title: it.name || it.title,
                            artist: it.artist || it.author,
                            url, pic: it.pic || '', lrc: it.lrc || '',
                            neteaseId: it.id || (m ? m[1] : '')
                        });
                    });
                    if (!items.length) throw new Error('歌单为空或无法解析');
                    musicState.list.push(...items);
                    saveMusic(); updateMusicUI();
                    showToast(`已导入歌单 ${items.length} 首歌曲`);
                } else if (songMatch) {
                    const item = makeTrackObj({ title: `单曲 ${songMatch[1]}`, artist: '网易云', neteaseId: songMatch[1] });
                    try {
                        const data = await metingFetch('song', songMatch[1]);
                        const first = Array.isArray(data) ? data[0] : data;
                        if (first) {
                            item.title = first.name || first.title || item.title;
                            item.artist = first.artist || first.author || item.artist;
                            item.url = first.url || '';
                            item.pic = first.pic || '';
                            item.lrc = first.lrc || '';
                        }
                    } catch {}
                    musicState.list.push(item);
                    saveMusic();
                    playTrackAt(musicState.list.length - 1, true);
                    showToast(`已导入：${item.title}`);
                } else if (/^https?:\/\//i.test(raw)) {
                    const cleanName = decodeURIComponent(raw.split('/').pop()?.split('?')[0] || '网络音频').replace(/\.[^.]+$/, '');
                    musicState.list.push(makeTrackObj({ title: cleanName || '网络音频', artist: '音频直链', url: raw }));
                    saveMusic();
                    playTrackAt(musicState.list.length - 1, true);
                    showToast('已添加音频直链');
                } else {
                    throw new Error('请粘贴网易云链接或直接点「搜索」');
                }
                setDlg.querySelector('#sf-mu-query').value = '';
            } catch (err) {
                showToast(err?.message || '解析失败');
            } finally {
                btn.disabled = false; btn.textContent = '导入链接/歌单';
            }
        }

        setDlg.querySelector('#sf-mu-search-btn').addEventListener('click', runMusicSearch);
        setDlg.querySelector('#sf-mu-query').addEventListener('keydown', e => {
            e.stopPropagation();
            if (e.key === 'Enter') { e.preventDefault(); runMusicSearch(); }
        });
        setDlg.querySelector('#sf-mu-close-search').addEventListener('click', () => {
            setDlg.querySelector('#sf-mu-search-box').style.display = 'none';
        });
        setDlg.querySelector('#sf-mu-import-link').addEventListener('click', importMusicLink);
        setDlg.querySelector('#sf-mu-upload-btn').addEventListener('click', () => setDlg.querySelector('#sf-mu-file').click());
        setDlg.querySelector('#sf-mu-file').addEventListener('change', async e => {
            const files = [...(e.target.files || [])];
            e.target.value = '';
            if (!files.length) return;
            let added = 0;
            for (const f of files) {
                try {
                    const key = `audio:${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
                    await dbPut(key, f);
                    const name = (f.name || '本地音频').replace(/\.[^.]+$/, '');
                    musicState.list.push(makeTrackObj({ title: name, artist: '本地音乐', localKey: key }));
                    added++;
                } catch {}
            }
            if (added) {
                saveMusic(); updateMusicUI();
                showToast(`已导入 ${added} 首本地音频`);
                if (!audio.src) playTrackAt(musicState.list.length - added, true);
            }
        });
        setDlg.querySelector('#sf-mu-clear-btn').addEventListener('click', async () => {
            if (!musicState.list.length) return;
            audio.pause();
            audio.removeAttribute('src');
            for (const t of musicState.list) if (t.localKey) await dbDel(t.localKey);
            musicState.list = []; musicState.idx = 0; parsedLyrics = [];
            saveMusic(); updateMusicUI(); renderLyricsAt(0);
            showToast('播放列表已清空');
        });

        /* ---- 顶底栏与键盘锁高（零全屏切换，零闪退） ---- */
        const hasOpenDrawer = () => !!document.querySelector('#top-settings-holder .drawer-content.openDrawer, #rightNavHolder .drawer-content.openDrawer');
        const isTopOpen = () => document.body.classList.contains('sf-top-open');
        const isBotOpen = () => document.body.classList.contains('sf-bot-open');

        function lockSheldHeight(lock) {
            clearTimeout(unlockTimer);
            const sheld = document.getElementById('sheld');
            if (!sheld) return;
            if (lock) {
                const h = lockedSheldH || sheld.clientHeight || window.innerHeight;
                if (h > 200) {
                    lockedSheldH = h;
                    sheld.style.setProperty('height', h + 'px', 'important');
                    sheld.style.setProperty('bottom', 'auto', 'important');
                }
            } else {
                sheld.style.removeProperty('height');
                sheld.style.removeProperty('bottom');
                lockedSheldH = 0;
            }
        }

        function clearBottomInline(form) {
            if (!form) return;
            form.style.removeProperty('top');
            form.style.removeProperty('bottom');
        }

        function syncBottomPos() {
            const form = document.getElementById('form_sheld');
            if (!isBotOpen() || !form) return;
            const vv = window.visualViewport;
            const viewTop = vv ? (vv.offsetTop || 0) : 0;
            const viewHeight = vv ? vv.height : (window.innerHeight || document.documentElement.clientHeight || 0);
            const formH = form.getBoundingClientRect().height || 52;
            const targetTop = Math.max(viewTop + 48, Math.round(viewTop + viewHeight - formH));

            form.style.setProperty('bottom', 'auto', 'important');
            form.style.setProperty('top', `${targetTop}px`, 'important');

            // 实测坐标自校准：兼容不同安卓浏览器对 position:fixed 参照系（布局视口/可视视口）的差异，杜绝双倍偏移飞到顶部
            const actual = form.getBoundingClientRect();
            const dy = actual.top - targetTop;
            if (Math.abs(dy) > 1) {
                form.style.setProperty('top', `${Math.round(targetTop - dy)}px`, 'important');
            }
        }

        function setTopBar(open) {
            const show = !!open;
            const was = isTopOpen();
            document.body.classList.toggle('sf-top-open', show);
            if (show) setBotBar(false);
            else if (was) lastBarCloseTime = Date.now();
        }

        function setBotBar(open) {
            const show = !!open;
            const was = isBotOpen();
            const form = document.getElementById('form_sheld');
            document.body.classList.toggle('sf-bot-open', show);
            if (show) {
                document.body.classList.remove('sf-top-open');
                lockSheldHeight(true);
                syncBottomPos();
                setTimeout(syncBottomPos, 60);
            } else {
                if (was) lastBarCloseTime = Date.now();
                if (form) {
                    clearBottomInline(form);
                    if (form.contains(document.activeElement)) document.activeElement?.blur?.();
                }
                clearTimeout(unlockTimer);
                unlockTimer = setTimeout(() => {
                    if (!isBotOpen() && !document.body.classList.contains('sf-kb-open')) {
                        lockSheldHeight(false);
                        if (enabled) layout();
                    }
                }, 220);
            }
        }

        function closeBars() {
            lastBarCloseTime = Date.now();
            if (!hasOpenDrawer()) setTopBar(false);
            setBotBar(false);
        }

        function updateVP() {
            vpRaf = 0;
            if (!enabled) return;
            const vv = window.visualViewport;
            const ih = window.innerHeight || document.documentElement.clientHeight || 0;
            const kbOpen = !!(vv && ih - vv.height > 100);
            document.body.classList.toggle('sf-kb-open', kbOpen);
            document.documentElement.style.setProperty('--sf-vh', kbOpen ? Math.round(vv.height) + 'px' : '100dvh');
            document.documentElement.style.setProperty('--sf-vtop', kbOpen ? Math.max(0, Math.round(vv.offsetTop || 0)) + 'px' : '0px');
            syncBottomPos();

            if (wasKbOpen && !kbOpen) {
                lastBarCloseTime = Date.now();
                if (!isBotOpen()) {
                    clearTimeout(unlockTimer);
                    unlockTimer = setTimeout(() => {
                        if (!isBotOpen() && !document.body.classList.contains('sf-kb-open')) {
                            lockSheldHeight(false);
                            if (enabled) layout();
                        }
                    }, 200);
                }
            }
            wasKbOpen = kbOpen;
        }
        const schedVP = () => { if (!vpRaf && enabled) vpRaf = requestAnimationFrame(updateVP); };

        /* ---- 零节点搬移原地分栏 + 邻章预渲染 + 实况目标层单快照翻页引擎 ---- */
        const getViewport = (mes = active) => mes?.querySelector('.mes_block') || null;
        const getMesText = (mes = active) => mes?.querySelector('.mes_text') || null;

        let preloadTimer = 0;
        let pendingSyncAfterTurn = false;
        let messageTemplateCache = null; // { source, clone }
        const scrollBound = new WeakSet();
        const wordCountCache = new WeakMap();
        const wrappedSigCache = new WeakMap();

        function invalidateTemplate() {
            messageTemplateCache = null;
        }

        function resetChatTransform() {
            document.body.classList.remove('sf-turning');
            chat.style.removeProperty('transform');
            chat.style.removeProperty('box-shadow');
            chat.style.removeProperty('z-index');
        }

        function getExactColWidth(mes = active) {
            const rawW = mes ? mes.getBoundingClientRect().width : 0;
            return rawW > 40 ? Math.floor(rawW) : 0;
        }

        function totalPagesOf(mes = active) {
            const v = getViewport(mes);
            const colW = getExactColWidth(mes) || v?.clientWidth || 0;
            if (!v || !colW) return 1;
            return Math.max(1, Math.ceil((v.scrollWidth + 32) / (colW + 40)));
        }

        function totalChaptersCount(list = messages()) {
            const ctxLen = window.SillyTavern?.getContext?.()?.chat?.length || 0;
            const maxFloor = list.reduce((mx, el) => Math.max(mx, (Number(el.getAttribute('mesid')) || 0) + 1), 0);
            return Math.max(list.length, ctxLen, maxFloor);
        }

        function getCachedWordCount(mes) {
            const textEl = getMesText(mes);
            if (!textEl) return 0;
            const raw = textEl.textContent || '';
            const rawLen = raw.length;
            const cached = wordCountCache.get(mes);
            if (cached && cached.rawLen === rawLen) return cached.count;
            let txt = raw;
            if (textEl.querySelector('style, script')) {
                const clone = textEl.cloneNode(true);
                clone.querySelectorAll('style, script').forEach(n => n.remove());
                txt = clone.textContent || '';
            }
            const count = txt.replace(/\s+/g, '').length;
            wordCountCache.set(mes, { rawLen, count });
            return count;
        }

        function updateHeaderFooter(cachedTotalPages = 0) {
            if (!active) {
                if (heading.textContent !== '小说阅读器') heading.textContent = '小说阅读器';
                if (footLeft.textContent !== '') footLeft.textContent = '';
                if (footRight.textContent !== '') footRight.textContent = '';
                return;
            }
            const ctx = window.SillyTavern?.getContext?.();
            const ch = ctx?.characters?.[ctx.characterId];
            const cardName = ch?.name || ch?.data?.name || ctx?.name2 || active.getAttribute('ch_name') || '';
            const floor = active.getAttribute('mesid') || '0';
            const nextTitle = `${floor} ${cardName}`.trim();
            if (heading.textContent !== nextTitle) heading.textContent = nextTitle;

            const len = getCachedWordCount(active);
            const nextLeft = len ? `${len.toLocaleString()} 字` : '';
            if (footLeft.textContent !== nextLeft) footLeft.textContent = nextLeft;

            if (settings.flipMode === 'scroll') {
                const v = getViewport(active);
                const maxScroll = v ? Math.max(0, v.scrollHeight - v.clientHeight) : 0;
                const pct = maxScroll > 2 ? Math.min(100, Math.max(0, Math.round((v.scrollTop / maxScroll) * 100))) : 100;
                const nextRight = `${pct}%`;
                if (footRight.textContent !== nextRight) footRight.textContent = nextRight;
                const list = messages();
                const idx = list.indexOf(active);
                scrollPrevBtn.disabled = idx <= 0;
                scrollNextBtn.disabled = idx < 0 || idx >= list.length - 1;
            } else {
                const tp = cachedTotalPages || totalPagesOf(active);
                const nextRight = `${page + 1} / ${tp}`;
                if (footRight.textContent !== nextRight) footRight.textContent = nextRight;
            }
        }

        function wrapMessage(mes) {
            const v = getViewport(mes);
            const text = getMesText(mes);
            if (!v || !text) return;

            if (!scrollBound.has(v)) {
                scrollBound.add(v);
                let scRaf = 0;
                v.addEventListener('scroll', () => {
                    if (!enabled || settings.flipMode !== 'scroll' || scRaf) return;
                    scRaf = requestAnimationFrame(() => { scRaf = 0; updateHeaderFooter(); });
                }, { passive: true });
            }

            const sig = text.childElementCount + ':' + (text.textContent?.length || 0);
            if (wrappedSigCache.get(mes) === sig) return;
            wrappedSigCache.set(mes, sig);

            // 1. 仅识别真正含复杂组件的状态栏型 <details>（避免把带简单背景/边框的纯文字小剧场误判为状态栏）
            const richSelector = 'iframe, table, svg, canvas, style, img, input, button';
            for (const det of text.querySelectorAll('details')) {
                const isRich = !!det.querySelector(richSelector);
                det.classList.toggle('sf-rich-details', isRich);
            }
            // 2. 仅识别真正含交互控件或表格/媒体组件的状态栏卡片，避免普通装饰性正文块被 zoom 缩放导致字体发虚
            for (const child of text.children) {
                if (!child || child.tagName === 'P' || child.tagName === 'DETAILS' || child.tagName === 'STYLE' || child.tagName === 'SCRIPT' || child.tagName === 'HR' || child.tagName === 'BR') continue;
                if (child.tagName === 'IFRAME') continue;
                const pCount = child.querySelectorAll('p').length;
                const textLen = (child.textContent || '').replace(/\s+/g, '').length;
                const hasLongProse = (pCount >= 2 && textLen > 160) || textLen > 260;
                if (hasLongProse) {
                    child.classList.remove('sf-status-card');
                    continue;
                }
                const hasToggle = !!child.querySelector('input[type="checkbox"], input[type="radio"], button, [onclick]');
                const hasComplexMedia = !!child.querySelector('table, svg, canvas, iframe');
                const isStatusCard = hasToggle || (hasComplexMedia && pCount <= 1);
                child.classList.toggle('sf-status-card', isStatusCard);
            }

            // 先批量读取再批量写入：仅对纯正文包裹容器加 .sf-flow-break，绝不破坏状态栏/美化卡片的 flex/grid/定位布局
            const candidates = [...text.querySelectorAll('div, section, article, blockquote, pre')];
            const toMark = [];
            for (const el of candidates) {
                if (el.classList.contains('sf-flow-break')) continue;
                if (el.closest('details')) continue;
                if (el.querySelector('iframe, table, svg, canvas, style, input, button, details')) continue;
                const cs = window.getComputedStyle(el);
                if (cs.position !== 'static' || cs.display === 'flex' || cs.display === 'inline-flex' || cs.display === 'grid' || cs.display === 'inline-grid') continue;
                if (el.querySelector('p') && el.offsetHeight > 140) toMark.push(el);
            }
            for (const el of toMark) el.classList.add('sf-flow-break');
        }

        function applyColumnsTo(mes) {
            const v = getViewport(mes);
            const text = getMesText(mes);
            const colW = getExactColWidth(mes);
            if (v && text && colW > 0) {
                const colStr = `${colW}px`;
                if (v.style.getPropertyValue('--sf-vp-w') !== colStr) v.style.setProperty('--sf-vp-w', colStr);
                const vpH = Math.floor(v.clientHeight || 0);
                if (vpH > 120 && v.style.getPropertyValue('--sf-vp-h') !== `${vpH}px`) {
                    v.style.setProperty('--sf-vp-h', `${vpH}px`);
                }
                if (settings.flipMode !== 'scroll') {
                    if (text.style.getPropertyValue('--sf-col-w') !== colStr) text.style.setProperty('--sf-col-w', colStr);
                }
                wrapMessage(mes);
            }
            return colW;
        }

        function schedulePreloadNeighbor() {
            clearTimeout(preloadTimer);
            if (!enabled || !active || settings.flipMode === 'scroll') return;
            preloadTimer = setTimeout(() => {
                if (!enabled || turning || !active) return;
                const list = messages();
                const idx = list.indexOf(active);
                const nextMes = list[idx + 1] || null;
                // 仅预渲染下一章且跳过含 iframe 的重型楼层，避免后台常驻多章布局拖慢长期翻页
                const targetPreload = nextMes && !nextMes.querySelector('iframe') ? nextMes : null;
                for (const m of list) {
                    if (m === targetPreload) {
                        if (!m.classList.contains('sf-preload')) {
                            m.classList.add('sf-preload');
                            applyColumnsTo(m);
                        }
                    } else if (m.classList.contains('sf-preload')) {
                        m.classList.remove('sf-preload');
                    }
                }
            }, 360);
        }

        function unwrapAll() {
            clearTimeout(preloadTimer);
            invalidateTemplate();
            resetChatTransform();
            chat.querySelectorAll('.sf-flow-break').forEach(el => el.classList.remove('sf-flow-break'));
            chat.querySelectorAll('.sf-rich-details').forEach(el => el.classList.remove('sf-rich-details'));
            chat.querySelectorAll('.sf-status-card').forEach(el => el.classList.remove('sf-status-card'));
            chat.querySelectorAll('.mes').forEach(el => {
                el.classList.remove('sf-active', 'sf-preload');
                const v = getViewport(el);
                const t = getMesText(el);
                if (v) {
                    v.style.removeProperty('--sf-vp-w');
                    v.style.removeProperty('--sf-vp-h');
                    v.scrollLeft = 0;
                }
                if (t) t.style.removeProperty('--sf-col-w');
            });
        }

        function layout() {
            if (!enabled) return;
            let tp = 0;
            if (active) {
                const colW = applyColumnsTo(active);
                const v = getViewport(active);
                if (v && colW > 0) {
                    if (settings.flipMode === 'scroll') {
                        v.scrollLeft = 0;
                    } else {
                        tp = Math.max(1, Math.ceil((v.scrollWidth + 32) / (colW + 40)));
                        page = Math.max(0, Math.min(page, tp - 1));
                        v.scrollLeft = page * (colW + 40);
                    }
                }
            }
            const list = messages();
            const i = list.indexOf(active);
            if (i >= 0) activeIndex = i;
            updateHeaderFooter(tp);
            syncBottomPos();
        }

        let pendingFollowAfterId = null;
        let pendingFollowUntil = 0;
        const getMaxMesId = (list = messages()) => list.reduce((mx, el) => Math.max(mx, Number(el.getAttribute('mesid')) || -1), -1);
        function armFollowNewMessage() {
            pendingFollowAfterId = getMaxMesId();
            pendingFollowUntil = Date.now() + 20000;
        }
        function clearFollowNewMessage() {
            pendingFollowAfterId = null;
            pendingFollowUntil = 0;
        }

        function selectMessage(el, goLast = false) {
            const changed = active !== el;
            if (active && changed) {
                active.classList.remove('sf-active');
                const oldV = getViewport(active);
                if (oldV) oldV.scrollLeft = 0;
                invalidateTemplate();
            }
            active = el;
            if (changed) page = 0;
            if (active) {
                active.classList.remove('sf-preload');
                active.classList.add('sf-active');
                layout();
                if (settings.flipMode === 'scroll') {
                    const v = getViewport(active);
                    if (v && changed) v.scrollTop = goLast ? v.scrollHeight : 0;
                } else if (goLast) {
                    page = Math.max(0, totalPagesOf(active) - 1);
                    layout();
                }
                schedulePreloadNeighbor();
            } else {
                layout();
            }
        }

        function cancelTurn() {
            if (!turning) return;
            const cur = turning;
            turning = null;
            cur.cancel?.();
            cur.layer?.remove();
            resetChatTransform();
            cur.rollback?.();
        }

        function finishTurnImmediate() {
            if (!turning) return;
            const cur = turning;
            turning = null;
            cur.cancel?.();
            cur.rollback = null;
            cur.layer?.remove();
            resetChatTransform();
            if (pendingSyncAfterTurn) {
                pendingSyncAfterTurn = false;
                schedule();
            }
        }

        function stripIdsFast(el) {
            if (el.hasAttribute('id')) el.removeAttribute('id');
            const withIds = el.querySelectorAll('[id]');
            for (let i = 0; i < withIds.length; i++) withIds[i].removeAttribute('id');
        }

        function getSanitizedBlockClone(sourceMes) {
            const srcBlock = getViewport(sourceMes);
            if (!srcBlock) return null;
            // 同章翻页直接复用已清洗节点，避免每次翻页重复 cloneNode(true) 导致 GC 卡顿累积
            if (messageTemplateCache && messageTemplateCache.source === sourceMes) {
                return messageTemplateCache.clone;
            }
            const cBlock = srcBlock.cloneNode(true);
            const heavy = cBlock.querySelectorAll('script, iframe, video, audio, object, embed, .mes_reasoning_details, .mes_reasoning_header, .mes_reasoning_content');
            for (let i = 0; i < heavy.length; i++) heavy[i].remove();
            stripIdsFast(cBlock);
            cBlock.scrollLeft = 0;
            messageTemplateCache = { source: sourceMes, clone: cBlock };
            return cBlock;
        }

        function snapshot(cachedColW = 0, cachedScrollLeft = -1) {
            const srcVp = getViewport();
            if (!srcVp || !active) return null;
            const colW = cachedColW || getExactColWidth() || srcVp.clientWidth || 0;
            if (!colW) return null;
            const exactScroll = cachedScrollLeft >= 0
                ? Math.round(cachedScrollLeft)
                : Math.round(srcVp.scrollLeft || (page * (colW + 40)));

            const layer = document.createElement('div');
            layer.className = 'sf-turn-layer';
            const leaf = document.createElement('div');
            leaf.className = 'sf-paper-leaf';
            const cloneChat = document.createElement('div');
            cloneChat.className = 'sf-chat-clone';

            const hClone = header.cloneNode(true);
            hClone.className = 'sf-header-clone';
            hClone.querySelector('#sf-heading')?.classList.add('sf-heading-clone');
            hClone.querySelector('#sf-info-btn')?.classList.add('sf-info-btn-clone');
            stripIdsFast(hClone);

            const mClone = document.createElement('div');
            mClone.className = active.className;
            const cBlock = getSanitizedBlockClone(active);
            if (cBlock) {
                const colStr = `${colW}px`;
                if (cBlock.style.getPropertyValue('--sf-vp-w') !== colStr) cBlock.style.setProperty('--sf-vp-w', colStr);
                cBlock.scrollLeft = 0;
                const cText = cBlock.querySelector('.mes_text');
                if (cText) {
                    if (cText.style.getPropertyValue('--sf-col-w') !== colStr) cText.style.setProperty('--sf-col-w', colStr);
                    if (exactScroll > 0) {
                        cText.style.setProperty('transform', `translate3d(${-exactScroll}px, 0, 0)`, 'important');
                    } else {
                        cText.style.removeProperty('transform');
                    }
                }
                mClone.appendChild(cBlock);
            }

            const fClone = footer.cloneNode(true);
            fClone.className = 'sf-footer-clone';
            fClone.querySelector('#sf-scroll-nav, .sf-scroll-nav')?.remove();
            stripIdsFast(fClone);

            cloneChat.append(hClone, mClone, fClone);
            leaf.append(cloneChat);
            layer.append(leaf);
            sheld.appendChild(layer);
            return { layer, leaf };
        }

        function applySameChapterPageFast(v, colW, tp) {
            page = Math.max(0, Math.min(page, tp - 1));
            if (v && colW > 0) v.scrollLeft = page * (colW + 40);
            const nextRight = `${page + 1} / ${tp}`;
            if (footRight.textContent !== nextRight) footRight.textContent = nextRight;
        }

        function turn(dir, interactive = false) {
            if (!enabled) return false;
            if (turning) {
                if (interactive) return false;
                finishTurnImmediate();
            }
            if (isTopOpen() || isBotOpen()) { closeBars(); return false; }
            clearFollowNewMessage();

            const mode = settings.flipMode;

            // 自由滚动模式下，切章直接跳转到上一章 / 下一章
            if (mode === 'scroll') {
                const list = messages();
                const curIdx = list.indexOf(active);
                const target = list[curIdx + dir];
                if (!target) {
                    if (!interactive) showToast(dir > 0 ? '已是最新一章' : '已是已加载的第一章');
                    return false;
                }
                selectMessage(target, false);
                return true;
            }

            // 在改动 DOM 前一次性完成所有布局读取，避免强制同步回流导致“慢半拍”
            const w = chat.clientWidth || window.innerWidth;
            const h = chat.clientHeight || window.innerHeight;
            const colW = getExactColWidth();
            const v = getViewport();
            const curScrollLeft = v ? v.scrollLeft : -1;
            const tp = v && colW ? Math.max(1, Math.ceil((v.scrollWidth + 32) / (colW + 40))) : totalPagesOf();
            const sameCh = page + dir >= 0 && page + dir < tp;

            let nextChap = null;
            if (!sameCh) {
                const list = messages();
                const curIdx = list.indexOf(active);
                nextChap = list[curIdx + dir] || null;
                if (!nextChap) {
                    if (!interactive) showToast(dir > 0 ? '已是最新一页' : '已是已加载的第一页');
                    return false;
                }
            }

            const original = { active, page };
            const noAnim = mode === 'none';
            const before = !noAnim ? snapshot(colW, curScrollLeft) : null;

            // 同章翻页走零回流快路径，不再重复扫全楼层与重排
            if (sameCh) {
                page += dir;
                applySameChapterPageFast(v, colW, tp);
            } else if (nextChap) {
                selectMessage(nextChap, dir < 0);
            }

            if (noAnim || !before) { before?.layer.remove(); return true; }

            document.body.classList.add('sf-turning');
            let paint;

            if (mode === 'curl') {
                // 纯 GPU 合成器双层整数像素对齐平移：零主线程重绘、零长期显存抖动、零页边重影
                const mask = document.createElement('div');
                mask.className = 'sf-curl-mask';
                before.leaf.before(mask);
                mask.append(before.leaf);

                const fold = document.createElement('div');
                fold.className = 'sf-curl-fold';
                fold.innerHTML = '<div class="sf-curl-back-shadow"></div><div class="sf-curl-flap"></div><div class="sf-curl-shadow"></div>';
                before.layer.append(fold);
                const [backShadow, flap, castShadow] = fold.children;
                const maxFlap = Math.min(168, w * 0.32);

                paint = eased => {
                    const c = Math.max(0, Math.min(1, eased));
                    const x = Math.round(w * (dir > 0 ? 1 - c : c));
                    const shift = dir > 0 ? x - w : x;
                    mask.style.transform = `translate3d(${shift}px,0,0)`;
                    before.leaf.style.transform = `translate3d(${-shift}px,0,0)`;
                    const arch = Math.sin(Math.PI * c);
                    const edgeFade = c <= 0.004 || c >= 0.996 ? 0 : Math.min(1, c * 14, (1 - c) * 14);
                    fold.style.opacity = edgeFade.toFixed(3);
                    fold.style.transform = `translate3d(${x}px,0,0)`;
                    const flapW = Math.round(Math.max(2, Math.min(x, w - x, maxFlap * Math.pow(arch, 0.72))));
                    flap.style.transform = `scaleX(${(flapW / 100).toFixed(4)})`;
                    backShadow.style.transform = `translate3d(${-flapW}px,0,0)`;
                    const shade = Math.min(1, arch * 1.3).toFixed(3);
                    backShadow.style.opacity = shade;
                    castShadow.style.opacity = shade;
                };
            } else {
                const vertical = mode === 'vertical';
                const dist = vertical ? h : w;
                const mv = a => {
                    const s = Math.round(a);
                    return vertical ? `translate3d(0,${s}px,0)` : `translate3d(${s}px,0,0)`;
                };

                if (mode === 'cover') {
                    if (dir > 0) {
                        before.leaf.classList.add('sf-cover-leaf');
                        paint = e => {
                            const c = Math.max(0, Math.min(1, e));
                            before.leaf.style.transform = mv(-c * dist);
                        };
                    } else {
                        before.layer.classList.add('is-under');
                        chat.style.zIndex = '5';
                        chat.style.boxShadow = '6px 0 22px rgba(0, 0, 0, 0.14)';
                        paint = e => {
                            const c = Math.max(0, Math.min(1, e));
                            chat.style.transform = mv((c - 1) * dist);
                        };
                    }
                } else {
                    before.layer.classList.add('is-under');
                    chat.style.zIndex = '5';
                    paint = e => {
                        const c = Math.max(0, Math.min(1, e));
                        const shift = Math.round(dir * c * dist);
                        before.leaf.style.transform = mv(-shift);
                        chat.style.transform = mv(dir * dist - shift);
                    };
                }
            }

            let rafId = 0;
            const cleanupTurn = () => {
                resetChatTransform();
                before.layer.remove();
                if (turning === cur) turning = null;
                if (pendingSyncAfterTurn) {
                    pendingSyncAfterTurn = false;
                    schedule();
                }
            };
            const cur = { layer: before.layer, cancel: () => cancelAnimationFrame(rafId) };
            turning = cur;
            const dur = mode === 'curl' ? 340 : 270;
            const easeOut = t => 1 - Math.pow(1 - t, 2.8);

            if (interactive) {
                cur.rollback = () => {
                    if (original.active?.isConnected) { selectMessage(original.active, false); page = original.page; layout(); }
                };
                cur.dragTo = paint;
                cur.finish = (from, commit, velocity = 0) => {
                    const targetVal = commit ? 1 : 0;
                    const remain = Math.abs(targetVal - from);
                    const speedBoost = Math.min(0.35, Math.max(0, velocity) * 0.22);
                    const fDur = Math.max(115, Math.round((120 + 180 * remain) * (1 - speedBoost)));
                    let begin = 0;
                    const step = now => {
                        if (!begin) begin = now;
                        const t = Math.min(1, (now - begin) / fDur);
                        paint(from + (targetVal - from) * easeOut(t));
                        if (t < 1) rafId = requestAnimationFrame(step);
                        else {
                            if (!commit) cur.rollback?.();
                            cur.rollback = null;
                            cleanupTurn();
                        }
                    };
                    rafId = requestAnimationFrame(step);
                };
                paint(0);
            } else {
                paint(0);
                let started = 0;
                const render = now => {
                    if (!started) started = now;
                    const t = Math.min(1, (now - started) / dur);
                    paint(easeOut(t));
                    if (t < 1) rafId = requestAnimationFrame(render);
                    else cleanupTurn();
                };
                rafId = requestAnimationFrame(render);
            }
            return true;
        }

        function sync() {
            frame = 0;
            if (!enabled) return;
            if (chat.firstElementChild !== header) chat.prepend(header);
            if (chat.lastElementChild !== footer) chat.append(footer);
            const list = messages();
            if (!list.length) { active = null; updateHeaderFooter(); return; }

            // 仅当真正出现了比发送前更新的楼层时，才切到新楼层，绝不把旧楼层重置回第 1 页
            if (pendingFollowAfterId !== null) {
                if (Date.now() > pendingFollowUntil) {
                    clearFollowNewMessage();
                } else {
                    const newest = list[list.length - 1];
                    const newestId = Number(newest?.getAttribute('mesid'));
                    if (newest && Number.isFinite(newestId) && newestId > pendingFollowAfterId) {
                        cancelTurn();
                        selectMessage(newest, false);
                        if (newest.getAttribute('is_user') === 'true') {
                            pendingFollowAfterId = newestId;
                            pendingFollowUntil = Date.now() + 30000;
                        } else {
                            clearFollowNewMessage();
                        }
                        return;
                    }
                }
            }

            if (!active || !list.includes(active)) {
                cancelTurn();
                selectMessage(list[Math.min(activeIndex, list.length - 1)] || list[list.length - 1]);
            } else {
                active.classList.remove('sf-preload');
                active.classList.add('sf-active');
                layout();
            }
        }
        const schedule = () => { if (enabled && !frame) frame = requestAnimationFrame(sync); };

        function setEnabled(val) {
            cancelTurn();
            enabled = !!val;
            document.documentElement.classList.toggle('sf-lock', enabled);
            document.body.classList.toggle('sf-reading', enabled);
            if (enabled) {
                lockSheldHeight(false);
                setTopBar(false);
                setBotBar(false);
                syncStatusBarColor(true);
                const list = messages();
                if (!active || !list.includes(active)) activeIndex = Math.max(0, list.length - 1);
                sync();
                requestAnimationFrame(layout);
            } else {
                lockSheldHeight(false);
                if (infoDlg.open) infoDlg.close();
                if (dirDlg.open) dirDlg.close();
                document.body.classList.remove('sf-top-open', 'sf-bot-open', 'sf-kb-open');
                clearBottomInline(document.getElementById('form_sheld'));
                pendingSyncAfterTurn = false;
                header.remove();
                footer.remove();
                unwrapAll();
                syncStatusBarColor(false);
            }
            syncSettingsUI();
            positionFab();
        }

        /* ---- 外观、日夜面板与自适应色调控制 ---- */
        function applyAppearance() {
            invalidateTemplate();
            const s = document.body.style;
            const pal = getActivePalette();
            const effColors = getEffectiveColors();
            s.setProperty('--sf-paper', settings.paper);
            s.setProperty('--sf-ink', effColors.ink);
            s.setProperty('--sf-quote', effColors.quote);
            s.setProperty('--sf-top-bg', pal.top);
            s.setProperty('--sf-bot-bg', pal.bot);
            s.setProperty('--sf-curl-bg', pal.mid);
            s.setProperty('--sf-top-ink', pal.topInk);
            s.setProperty('--sf-bot-ink', pal.botInk);
            s.setProperty('--sf-font-size', settings.fontSize + 'px');
            s.setProperty('--sf-line-height', String(settings.lineHeight));
            s.setProperty('--sf-para-gap', settings.paraGap + 'em');
            s.setProperty('--sf-status-scale', String(settings.statusScale));
            s.setProperty('--sf-text-indent', settings.firstIndent ? '2em' : '0em');
            s.setProperty('--sf-left-space', settings.leftSpace + 'px');
            s.setProperty('--sf-right-space', settings.rightSpace + 'px');
            s.setProperty('--sf-top-space', settings.topSpace + 'px');
            s.setProperty('--sf-bottom-space', settings.bottomSpace + 'px');
            s.setProperty('--sf-text-align', settings.textAlign);

            document.body.classList.toggle('sf-scroll-mode', settings.flipMode === 'scroll');
            [setDlg, infoDlg, dirDlg].forEach(d => d.setAttribute('data-ui-theme', settings.uiTheme));

            const selBg = backgrounds.find(b => b.id === settings.backgroundId);
            if (selBg && settings.backgroundEnabled) s.setProperty('--sf-bg-img', `url("${selBg.url}")`);
            else s.removeProperty('--sf-bg-img');

            fab.hidden = !!settings.hideFloat;
            if (enabled) syncStatusBarColor(true);
            syncSettingsUI();
            if (enabled) layout();
        }

        function syncSettingsUI() {
            const pill = setDlg.querySelector('[data-act="toggle-mode"]');
            pill.textContent = enabled ? '退出阅读' : '进入阅读';
            pill.classList.toggle('is-exit', enabled);

            const uiBtn = setDlg.querySelector('[data-act="toggle-ui-theme"]');
            uiBtn.innerHTML = settings.uiTheme === 'dark' ? ICONS.moon : ICONS.sun;
            uiBtn.title = settings.uiTheme === 'dark' ? '当前夜间面板，点击切换日间' : '当前日间面板，点击切换夜间';

            const effColors = getEffectiveColors();
            const activeBgIdx = settings.backgroundEnabled && settings.backgroundId
                ? backgrounds.findIndex(b => b.id === settings.backgroundId)
                : -1;
            const customTitle = setDlg.querySelector('#sf-custom-color-title');
            if (customTitle) {
                customTitle.textContent = activeBgIdx >= 0
                    ? `自定义调色（壁纸 ${activeBgIdx + 1} 专属，独立保存）`
                    : '自定义调色（输入十六进制色值）';
            }
            const effMap = { paper: settings.paper, ink: effColors.ink, quote: effColors.quote };
            ['paper', 'ink', 'quote'].forEach(k => {
                const inp = setDlg.querySelector(`[name="${k}"]`);
                if (inp && document.activeElement !== inp) {
                    inp.value = String(effMap[k] || '').replace(/^#/, '');
                }
            });
            const bgPanel = setDlg.querySelector('#sf-bg-color-panel');
            if (bgPanel) {
                const showBgPanel = activeBgIdx >= 0;
                bgPanel.hidden = !showBgPanel;
                if (showBgPanel) {
                    const bgTitle = setDlg.querySelector('#sf-bg-color-title');
                    if (bgTitle) bgTitle.textContent = `壁纸 ${activeBgIdx + 1} 专属配色（独立保存）`;
                    const bgInkInp = setDlg.querySelector('[name="bgInk"]');
                    const bgQuoteInp = setDlg.querySelector('[name="bgQuote"]');
                    if (bgInkInp && document.activeElement !== bgInkInp) {
                        bgInkInp.value = String(effColors.ink || '').replace(/^#/, '');
                    }
                    if (bgQuoteInp && document.activeElement !== bgQuoteInp) {
                        bgQuoteInp.value = String(effColors.quote || '').replace(/^#/, '');
                    }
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

            ['leftSpace', 'rightSpace', 'topSpace', 'bottomSpace', 'paraGap', 'statusScale'].forEach(k => {
                setDlg.querySelector(`[name="${k}"]`).value = String(settings[k]);
            });
            setDlg.querySelectorAll('[data-theme]').forEach(btn => {
                const t = THEMES[Number(btn.dataset.theme)];
                btn.setAttribute('aria-pressed', String(
                    !settings.backgroundEnabled &&
                    t.paper.toLowerCase() === settings.paper.toLowerCase() &&
                    t.ink.toLowerCase() === settings.ink.toLowerCase() &&
                    t.quote.toLowerCase() === settings.quote.toLowerCase()
                ));
            });
            setDlg.querySelectorAll('[data-align]').forEach(btn => {
                btn.setAttribute('aria-pressed', String(btn.dataset.align === settings.textAlign));
            });
            setDlg.querySelectorAll('[data-flip]').forEach(btn => {
                btn.setAttribute('aria-pressed', String(btn.dataset.flip === settings.flipMode));
            });
        }

        function renderBgGrid() {
            const grid = setDlg.querySelector('#sf-bg-grid');
            setDlg.querySelector('#sf-bg-cnt').textContent = String(backgrounds.length);
            grid.replaceChildren();

            backgrounds.forEach(item => {
                const tile = document.createElement('div');
                tile.className = 'sf-bg-tile';
                tile.setAttribute('role', 'button');
                tile.style.backgroundImage = `url("${item.url}")`;
                tile.setAttribute('aria-pressed', String(settings.backgroundEnabled && settings.backgroundId === item.id));
                tile.addEventListener('click', () => {
                    settings.backgroundId = item.id;
                    settings.backgroundEnabled = true;
                    ensureBgColorEntry(item.id);
                    saveSettings(); applyAppearance(); renderBgGrid();
                });

                const del = document.createElement('button');
                del.type = 'button';
                del.className = 'sf-bg-del';
                del.textContent = '×';
                del.addEventListener('click', async e => {
                    e.stopPropagation();
                    if (bgBusy) return;
                    bgBusy = true;
                    try {
                        const remain = backgrounds.filter(b => b !== item);
                        await dbPut('backgrounds', remain.map(({ id, name, blob }) => ({ id, name, blob })));
                        URL.revokeObjectURL(item.url);
                        backgrounds = remain;
                        delete settings.bgColors[item.id];
                        if (settings.backgroundId === item.id) {
                            settings.backgroundId = remain[0]?.id || null;
                            settings.backgroundEnabled = false;
                        }
                        saveSettings(); applyAppearance(); renderBgGrid();
                    } finally { bgBusy = false; }
                });
                tile.append(del);
                grid.append(tile);
            });

            if (backgrounds.length < MAX_BG) {
                const add = document.createElement('button');
                add.type = 'button';
                add.className = 'sf-bg-add';
                add.disabled = bgBusy;
                add.innerHTML = '<span style="font-size:20px;line-height:1;">+</span><span>导入图片</span>';
                add.addEventListener('click', () => setDlg.querySelector('[name="bgFile"]').click());
                grid.append(add);
            }
        }

        function openSettings() {
            if (!setDlg.isConnected) document.body.appendChild(setDlg);
            syncSettingsUI();
            renderBgGrid();
            updateMusicUI();
            try {
                if (!setDlg.open) setDlg.showModal();
            } catch {
                try { setDlg.show(); } catch {}
            }
            syncMusicProgress();
        }

        setDlg.addEventListener('click', e => {
            const tabBtn = e.target.closest('.sf-tab');
            if (tabBtn) {
                const k = tabBtn.dataset.tab;
                setDlg.querySelectorAll('.sf-tab').forEach(b => b.classList.toggle('active', b === tabBtn));
                setDlg.querySelectorAll('.sf-pane').forEach(p => p.classList.toggle('active', p.dataset.pane === k));
                if (k === 'music') updateMusicUI();
                return;
            }
            const themeBtn = e.target.closest('[data-theme]');
            if (themeBtn) {
                const t = THEMES[Number(themeBtn.dataset.theme)];
                settings.paper = t.paper; settings.ink = t.ink; settings.quote = t.quote; settings.backgroundEnabled = false;
                saveSettings(); applyAppearance(); renderBgGrid();
                return;
            }
            const stepBtn = e.target.closest('[data-step]');
            if (stepBtn) {
                const k = stepBtn.dataset.step, d = Number(stepBtn.dataset.delta);
                if (k === 'fontSize') settings.fontSize = Math.min(32, Math.max(12, settings.fontSize + d));
                else if (k === 'lineHeight') settings.lineHeight = Math.min(2.6, Math.max(1.3, +(settings.lineHeight + d).toFixed(1)));
                saveSettings(); applyAppearance();
                return;
            }
            const alignBtn = e.target.closest('[data-align]');
            if (alignBtn) {
                settings.textAlign = alignBtn.dataset.align;
                saveSettings(); applyAppearance();
                return;
            }
            const flipBtn = e.target.closest('[data-flip]');
            if (flipBtn) { settings.flipMode = flipBtn.dataset.flip; saveSettings(); applyAppearance(); return; }

            const act = e.target.closest('[data-act]')?.dataset.act;
            if (act === 'close') setDlg.close();
            else if (act === 'toggle-mode') { setDlg.close(); setEnabled(!enabled); }
            else if (act === 'toggle-ui-theme') {
                settings.uiTheme = settings.uiTheme === 'dark' ? 'light' : 'dark';
                saveSettings(); applyAppearance();
                showToast(settings.uiTheme === 'dark' ? '已切换夜间面板' : '已切换日间面板');
            }
            else if (act === 'open-dir') { setDlg.close(); openDirectory(); }
            else if (act === 'reset-typo') {
                ['fontSize', 'lineHeight', 'paraGap', 'firstIndent', 'statusScale', 'leftSpace', 'rightSpace', 'topSpace', 'bottomSpace', 'textAlign'].forEach(k => settings[k] = DEFAULTS[k]);
                saveSettings(); applyAppearance(); showToast('已恢复默认排版');
            }
        });

        function bindHexColorInput(inp, getCur, onApply) {
            if (!inp) return;
            inp.addEventListener('keydown', e => {
                e.stopPropagation();
                if (e.key === 'Enter') inp.blur();
            });
            inp.addEventListener('input', e => {
                const raw = e.target.value.replace(/#/g, '');
                if (raw !== e.target.value) e.target.value = raw;
                const hex = normalizeHexColor(raw);
                if (hex) {
                    onApply(hex);
                    saveSettings();
                    applyAppearance();
                }
            });
            inp.addEventListener('blur', e => {
                const hex = normalizeHexColor(e.target.value);
                if (hex) {
                    onApply(hex);
                    e.target.value = hex.slice(1);
                    saveSettings();
                    applyAppearance();
                } else {
                    e.target.value = String(getCur() || '').replace(/^#/, '');
                    showToast('请输入 3 位或 6 位十六进制色值，如 f58170');
                }
            });
        }

        ['paper', 'ink', 'quote'].forEach(k => {
            bindHexColorInput(
                setDlg.querySelector(`[name="${k}"]`),
                () => (k === 'paper' ? settings.paper : getEffectiveColors()[k]),
                hex => setEffectiveColor(k, hex)
            );
        });
        [
            ['bgInk', 'ink'],
            ['bgQuote', 'quote']
        ].forEach(([name, key]) => {
            bindHexColorInput(
                setDlg.querySelector(`[name="${name}"]`),
                () => getEffectiveColors()[key],
                hex => {
                    if (settings.backgroundEnabled && settings.backgroundId) {
                        const entry = ensureBgColorEntry(settings.backgroundId);
                        entry[key] = hex;
                    }
                }
            );
        });
        ['leftSpace', 'rightSpace', 'topSpace', 'bottomSpace', 'paraGap', 'statusScale'].forEach(k => {
            setDlg.querySelector(`[name="${k}"]`).addEventListener('input', e => {
                settings[k] = Number(e.target.value); saveSettings(); applyAppearance();
            });
        });
        setDlg.querySelector('[name="hideFloat"]').addEventListener('change', e => {
            settings.hideFloat = e.target.checked; saveSettings(); applyAppearance();
        });
        setDlg.querySelector('[name="floatDock"]').addEventListener('change', e => {
            settings.floatDock = e.target.checked;
            saveSettings();
            if (settings.floatDock) scheduleFabDock(1200);
            else applyFabDock(false);
        });
        setDlg.querySelector('[name="firstIndent"]').addEventListener('change', e => {
            settings.firstIndent = e.target.checked; saveSettings(); applyAppearance();
        });
        setDlg.querySelector('[name="bgFile"]').addEventListener('change', async e => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file || bgBusy) return;
            if (backgrounds.length >= MAX_BG) return showToast('最多保存 6 张背景图片');
            if (file.size > 15 * 1024 * 1024) return showToast('请选择 15MB 以内的图片');
            bgBusy = true; renderBgGrid();
            try {
                const id = crypto?.randomUUID?.() || String(Date.now());
                const item = await prepareImage({ id, name: file.name, blob: file });
                const next = [...backgrounds, item];
                await dbPut('backgrounds', next.map(({ id: i, name: n, blob: b }) => ({ id: i, name: n, blob: b })));
                const seedColors = getEffectiveColors();
                backgrounds = next;
                settings.backgroundId = item.id;
                settings.backgroundEnabled = true;
                ensureBgColorEntry(item.id, seedColors.ink, seedColors.quote);
                saveSettings(); applyAppearance();
            } catch (err) {
                showToast(err.message || '图片导入失败');
            } finally {
                bgBusy = false; renderBgGrid();
            }
        });

        /* ---- 右上角 ··· 消息信息与思维链抽屉 ---- */
        function refreshInfo() {
            if (!infoDlg.open || !enabled || !infoMessage?.isConnected) { try { infoDlg.close(); } catch {} return; }
            const mesId = Number(infoMessage.getAttribute('mesid'));
            const msg = window.SillyTavern?.getContext?.()?.chat?.[mesId];

            let tStr = infoMessage.querySelector('.mes_timer')?.textContent?.trim();
            if (!tStr && msg?.gen_started && msg?.gen_finished) {
                const ms = new Date(msg.gen_finished) - new Date(msg.gen_started);
                if (Number.isFinite(ms) && ms >= 0) tStr = `${(ms / 1000).toFixed(1)}s`;
            }
            infoDlg.querySelector('[data-timer]').textContent = tStr || '暂无';

            const tok = infoMessage.querySelector('.tokenCounterDisplay')?.textContent?.trim()
                || (msg?.extra?.token_count != null ? String(msg.extra.token_count) : '');
            infoDlg.querySelector('[data-tokens]').textContent = tok || '暂无';

            const swIdx = msg?.swipe_id ?? 0;
            const swTot = Math.max(1, msg?.swipes?.length || 1);
            infoDlg.querySelector('[data-swipe]').textContent = `${swIdx + 1} / ${swTot}`;

            const thinking = infoMessage.dataset.reasoningState === 'thinking';
            infoDlg.querySelector('[data-state]').textContent = thinking ? '思考中…' : '';

            const reasoning = infoMessage.querySelector('.mes_reasoning')?.textContent?.trim() || msg?.extra?.reasoning || '';
            const box = infoDlg.querySelector('.sf-reasoning-box');
            const follow = box.scrollHeight - box.clientHeight - box.scrollTop < 32;
            const txt = String(reasoning || (thinking ? '等待思维链输出…' : '此楼层暂无思维链内容。'));
            if (box.textContent !== txt) box.textContent = txt;
            if (follow) box.scrollTop = box.scrollHeight;

            infoDlg.querySelector('[data-sw="left"]').disabled = !infoMessage.querySelector('.swipe_left') || swIdx <= 0;
            infoDlg.querySelector('[data-sw="right"]').disabled = !infoMessage.querySelector('.swipe_right');
        }

        infoBtn.addEventListener('click', e => {
            e.stopPropagation();
            if (!active) return;
            cancelTurn();
            infoMessage = active;
            if (!infoDlg.open) infoDlg.showModal();
            infoDlg.querySelector('.sf-reasoning-box').scrollTop = 0;
            refreshInfo();
            clearInterval(infoTimer);
            infoTimer = setInterval(refreshInfo, 250);
        });
        infoDlg.querySelector('[data-close]').addEventListener('click', () => infoDlg.close());
        infoDlg.addEventListener('close', () => { clearInterval(infoTimer); infoTimer = null; infoMessage = null; });
        infoDlg.addEventListener('click', e => {
            const sw = e.target.closest('[data-sw]');
            if (sw && infoMessage) {
                const native = infoMessage.querySelector('.swipe_' + sw.dataset.sw);
                if (native) { infoDlg.close(); cancelTurn(); page = 0; native.click(); schedule(); }
                return;
            }
            if (e.target.closest('[data-open-dir]')) { infoDlg.close(); openDirectory(); return; }
            if (e.target.closest('[data-open-set]')) { infoDlg.close(); openSettings(); }
        });

        /* ---- 目录抽屉 ---- */
        function updateLoadBtn() {
            const native = chat.querySelector('#show_more_messages');
            const btn = dirDlg.querySelector('[data-load-earlier]');
            btn.disabled = loadingEarlier || !native || native.matches(':disabled,[aria-disabled="true"],.disabled');
            btn.textContent = loadingEarlier ? '正在加载…' : native ? '加载更早的消息' : '已全部加载';
        }
        function renderDirectory() {
            const list = messages();
            dirDlg.querySelector('[data-dir-total]').textContent = `共 ${totalChaptersCount(list)} 章`;
            const box = dirDlg.querySelector('.sf-dir-list');
            box.replaceChildren(...list.map(mes => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'sf-dir-item';
                const st = document.createElement('strong');
                st.textContent = `${mes.getAttribute('mesid')} · ${mes.getAttribute('ch_name') || mes.querySelector('.name_text')?.textContent || '消息'}`;
                const sp = document.createElement('span');
                sp.textContent = (getMesText(mes)?.textContent || '暂无正文').replace(/\s+/g, ' ').trim().slice(0, 68);
                btn.append(st, sp);
                if (mes === active && enabled) btn.setAttribute('aria-current', 'page');
                btn.addEventListener('click', () => {
                    dirDlg.close();
                    if (!mes.isConnected) return;
                    if (!enabled) setEnabled(true);
                    closeBars();
                    selectMessage(mes, false);
                });
                return btn;
            }));
            dirSig = list.map(m => m.getAttribute('mesid')).join(',');
            updateLoadBtn();
        }
        function openDirectory() {
            cancelTurn();
            renderDirectory();
            if (!dirDlg.open) dirDlg.showModal();
            dirDlg.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
        }
        dirDlg.querySelector('[data-close]').addEventListener('click', () => dirDlg.close());
        dirDlg.querySelector('[data-load-earlier]').addEventListener('click', () => {
            const native = chat.querySelector('#show_more_messages');
            if (loadingEarlier || !native) return;
            loadingEarlier = true; updateLoadBtn();
            native.click();
            setTimeout(() => { loadingEarlier = false; renderDirectory(); schedule(); }, 1000);
        });

        /* ---- 悬浮球拖拽、侧边贴边收缩 & 高灵敏点击 ---- */
        let fabDocked = false;
        let fabDockTimer = null;

        function getFabSide() {
            const x = Number.isFinite(settings.floatX) ? settings.floatX : 1;
            return x < 0.5 ? 'left' : 'right';
        }

        function positionFab() {
            const vw = window.innerWidth || 375, vh = window.innerHeight || 720;
            const minX = 8, maxX = Math.max(minX, vw - 52);
            const minY = 56, maxY = Math.max(minY, vh - 80);
            const x = Number.isFinite(settings.floatX) ? Math.max(0, Math.min(1, settings.floatX)) : 1;
            const y = Number.isFinite(settings.floatY) ? Math.max(0, Math.min(1, settings.floatY)) : 0.56;
            const topPx = Math.round(minY + (maxY - minY) * y);
            fab.style.setProperty('top', topPx + 'px', 'important');
            if (fabDocked && settings.floatDock !== false) {
                const side = getFabSide();
                fab.classList.add('is-docked');
                fab.classList.toggle('is-dock-left', side === 'left');
                fab.classList.toggle('is-dock-right', side === 'right');
                fab.style.setProperty('left', (side === 'left' ? 0 : Math.max(0, vw - 22)) + 'px', 'important');
            } else {
                fab.classList.remove('is-docked', 'is-dock-left', 'is-dock-right');
                fab.style.setProperty('left', Math.round(minX + (maxX - minX) * x) + 'px', 'important');
            }
        }

        function applyFabDock(docked) {
            clearTimeout(fabDockTimer);
            fabDocked = !!docked && settings.floatDock !== false;
            positionFab();
        }

        function scheduleFabDock(delay = 3200) {
            clearTimeout(fabDockTimer);
            if (settings.floatDock === false) return;
            fabDockTimer = setTimeout(() => {
                if (!fab.classList.contains('is-dragging')) applyFabDock(true);
            }, delay);
        }

        (() => {
            let sx = 0, sy = 0, ox = 0, oy = 0, moved = false, down = false, dragEndAt = 0;

            fab.addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
            fab.addEventListener('pointerdown', e => {
                if (!e.isPrimary) return;
                e.stopPropagation();
                down = true; moved = false;
                sx = e.clientX; sy = e.clientY;
                const r = fab.getBoundingClientRect();
                ox = r.left; oy = r.top;
            });
            fab.addEventListener('pointermove', e => {
                if (!down || !e.isPrimary) return;
                e.stopPropagation();
                const dx = e.clientX - sx, dy = e.clientY - sy;
                if (!moved && Math.hypot(dx, dy) > 12) {
                    moved = true;
                    clearTimeout(fabDockTimer);
                    fabDocked = false;
                    fab.classList.remove('is-docked', 'is-dock-left', 'is-dock-right');
                    fab.classList.add('is-dragging');
                    try { fab.setPointerCapture(e.pointerId); } catch {}
                }
                if (moved) {
                    const vw = window.innerWidth || 375, vh = window.innerHeight || 720;
                    const minX = 8, maxX = Math.max(minX, vw - 52);
                    const minY = 56, maxY = Math.max(minY, vh - 80);
                    const nx = Math.max(0, Math.min(vw - 44, ox + dx));
                    const ny = Math.max(minY, Math.min(maxY, oy + dy));
                    settings.floatX = Math.max(0, Math.min(1, (nx - minX) / Math.max(1, maxX - minX)));
                    settings.floatY = (ny - minY) / Math.max(1, maxY - minY);
                    fab.style.setProperty('left', Math.round(nx) + 'px', 'important');
                    fab.style.setProperty('top', Math.round(ny) + 'px', 'important');
                }
            });
            const finishFab = e => {
                if (!down) return;
                down = false;
                fab.classList.remove('is-dragging');
                if (moved) {
                    dragEndAt = Date.now();
                    try { fab.releasePointerCapture(e.pointerId); } catch {}
                    if (settings.floatDock !== false) {
                        const side = getFabSide();
                        settings.floatX = side === 'left' ? 0 : 1;
                        saveSettings();
                        positionFab();
                        scheduleFabDock(1600);
                    } else {
                        saveSettings();
                        positionFab();
                    }
                }
            };
            fab.addEventListener('pointerup', finishFab);
            fab.addEventListener('pointercancel', finishFab);
            fab.addEventListener('click', e => {
                e.stopPropagation();
                if (Date.now() - dragEndAt < 280) return;
                if (fabDocked && settings.floatDock !== false) {
                    applyFabDock(false);
                    scheduleFabDock(3800);
                    return;
                }
                if (!enabled) setEnabled(true);
                else {
                    if (isTopOpen() || isBotOpen()) closeBars();
                    openSettings();
                }
                if (settings.floatDock !== false) scheduleFabDock(3200);
            });
        })();

        const extBox = document.createElement('div');
        extBox.id = 'sf-ext-container';
        const extBtn = document.createElement('button');
        extBtn.id = 'sf-ext-btn';
        extBtn.type = 'button';
        extBtn.className = 'menu_button';
        extBtn.innerHTML = '<span class="fa-solid fa-book-open"></span><span>小说阅读器（打开设置）</span>';
        extBtn.addEventListener('click', openSettings);
        extBox.appendChild(extBtn);

        const wandEntry = document.createElement('div');
        wandEntry.id = 'sf-wand-entry';
        wandEntry.className = 'list-group-item flex-container flexGap5';
        wandEntry.innerHTML = '<div class="fa-solid fa-book-open extensionsMenuExtensionButton"></div><span>小说阅读器设置</span>';
        wandEntry.addEventListener('click', openSettings);

        let mountObs = null;
        const mountEntries = () => {
            const extSettings = document.querySelector('#extensions_settings');
            if (extSettings && !extBox.isConnected) extSettings.appendChild(extBox);
            const menu = document.querySelector('#extensionsMenu');
            if (menu && !wandEntry.isConnected) menu.appendChild(wandEntry);
            if (extBox.isConnected && wandEntry.isConnected && mountObs) {
                mountObs.disconnect();
                mountObs = null;
            }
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
                if (el.matches('details.sf-rich-details[open], .sf-status-card') || (el.scrollHeight > el.clientHeight + 4 && /(auto|scroll)/.test(window.getComputedStyle(el).overflowY))) {
                    return true;
                }
                el = el.parentElement;
            }
            return false;
        }

        function focusElementPage(el) {
            if (!enabled || settings.flipMode === 'scroll' || !el || !active?.contains(el)) return;
            const v = getViewport();
            const colW = getExactColWidth();
            if (!v || !colW) return;
            const vr = v.getBoundingClientRect();
            const er = el.getBoundingClientRect();
            if (!er.width && !er.height) return;
            const absLeft = (er.left - vr.left) + v.scrollLeft;
            const targetPage = Math.max(0, Math.floor((absLeft + 8) / (colW + 40)));
            const tp = totalPagesOf();
            const clamped = Math.max(0, Math.min(targetPage, tp - 1));
            if (clamped !== page) {
                page = clamped;
                layout();
            }
        }

        // 监听状态栏 <details> 展开/收起及 checkbox 切换：重新排版并自动跟进到展开后所在页，避免停留在原空白页
        chat.addEventListener('toggle', e => {
            if (!enabled || !(e.target instanceof HTMLDetailsElement) || !active?.contains(e.target)) return;
            invalidateTemplate();
            wrappedSigCache.delete(active);
            wrapMessage(active);
            layout();
            if (e.target.open) {
                requestAnimationFrame(() => {
                    if (!enabled || !e.target.open) return;
                    layout();
                    focusElementPage(e.target);
                });
            }
        }, true);

        chat.addEventListener('change', e => {
            if (!enabled || !active?.contains(e.target)) return;
            if (e.target.matches('input[type="checkbox"], input[type="radio"]')) {
                const hostCard = e.target.closest('.sf-status-card, details') || e.target;
                setTimeout(() => {
                    if (!enabled || !active) return;
                    invalidateTemplate();
                    wrappedSigCache.delete(active);
                    wrapMessage(active);
                    layout();
                    focusElementPage(hostCard);
                }, 60);
            }
        }, true);

        chat.addEventListener('touchmove', e => {
            if (!enabled) return;
            e.stopPropagation();
            if (settings.flipMode === 'scroll' || isInsideScrollableCard(e.target)) return;
            if (drag?.dir && e.cancelable) e.preventDefault();
        }, { passive: false });

        chat.addEventListener('pointerdown', e => {
            if (!enabled || turning || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
            if (settings.flipMode === 'scroll') return;
            if (isTopOpen() || isBotOpen() || Date.now() - lastBarCloseTime < 420) return;
            if (isInsideScrollableCard(e.target)) return;
            if (e.target.closest(INTERACTIVE) || e.target.closest('#sf-header') || e.target.closest('#sf-footer')) return;
            const rect = chat.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const vertical = settings.flipMode === 'vertical';
            drag = {
                id: e.pointerId, x: e.clientX, y: e.clientY,
                lastPos: vertical ? e.clientY : e.clientX,
                lastTime: performance.now(), velocity: 0,
                span: vertical ? Math.max(220, rect.height * 0.72) : Math.max(200, rect.width * 0.82),
                vertical, val: 0, dir: 0,
                noAnim: settings.flipMode === 'none'
            };
        });

        chat.addEventListener('pointermove', e => {
            if (!drag || drag.id !== e.pointerId) return;
            const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
            const primary = drag.vertical ? dy : dx;
            const cross = drag.vertical ? dx : dy;
            if (!drag.dir) {
                if (Math.abs(cross) > Math.abs(primary) * 1.6 && Math.abs(cross) > 20) { drag = null; return; }
                if (Math.abs(primary) < 10) return;
                drag.dir = primary < 0 ? 1 : -1;
                window.getSelection?.()?.removeAllRanges();
                if (!drag.noAnim) {
                    if (!turn(drag.dir, true) || !turning?.dragTo) { drag = null; return; }
                }
                try { chat.setPointerCapture(e.pointerId); } catch {}
            }
            const curPos = drag.vertical ? e.clientY : e.clientX;
            const now = performance.now(), dt = now - drag.lastTime;
            if (dt > 4) {
                const instV = -(curPos - drag.lastPos) * drag.dir / dt;
                drag.velocity = drag.velocity * 0.35 + instV * 0.65;
                drag.lastPos = curPos; drag.lastTime = now;
            }
            drag.val = Math.max(0, Math.min(1, -primary * drag.dir / drag.span));
            if (!drag.raf) {
                drag.raf = requestAnimationFrame(() => {
                    if (!drag) return;
                    drag.raf = 0;
                    turning?.dragTo?.(drag.val);
                });
            }
            if (e.cancelable) e.preventDefault();
        });

        function endDrag(e) {
            if (!drag || drag.id !== e.pointerId) return;
            if (drag.raf) { cancelAnimationFrame(drag.raf); drag.raf = 0; }
            if (drag.dir) {
                suppressTapUntil = performance.now() + 90;
                const flick = performance.now() - drag.lastTime < 100 && drag.velocity >= 0.24 && drag.val >= 0.03;
                const commit = e.type === 'pointerup' && (drag.val >= 0.15 || flick);
                if (drag.noAnim) { if (commit) turn(drag.dir, false); }
                else turning?.finish?.(drag.val, commit, drag.velocity);
            }
            drag = null;
        }
        chat.addEventListener('pointerup', endDrag);
        chat.addEventListener('pointercancel', endDrag);

        chat.addEventListener('click', e => {
            if (!enabled || performance.now() < suppressTapUntil || e.target.closest('#sf-header') || e.target.closest('#sf-footer')) return;
            if (e.target.closest(INTERACTIVE) || window.getSelection?.()?.toString()) {
                if (e.target.closest('summary, details')) setTimeout(() => enabled && layout(), 50);
                return;
            }
            if (isTopOpen() || isBotOpen()) { closeBars(); return; }
            if (Date.now() - lastBarCloseTime < 420) return;

            const rect = chat.getBoundingClientRect();
            const py = e.clientY - rect.top;
            const rx = (e.clientX - rect.left) / rect.width;
            const ry = py / rect.height;
            if (settings.flipMode === 'scroll') {
                const nr = scrollNav.getBoundingClientRect();
                if (nr.width > 0 && nr.height > 0 &&
                    e.clientX >= nr.left - 24 && e.clientX <= nr.right + 24 &&
                    e.clientY >= nr.top - 28 && e.clientY <= nr.bottom + 24) {
                    return;
                }
            }
            if (py <= 50) setTopBar(true);
            else if (py >= rect.height - 74) setBotBar(true);
            else if (settings.flipMode === 'scroll') {
                if (rx >= 0.25 && rx <= 0.75 && ry >= 0.28 && ry <= 0.72) openSettings();
            } else if (settings.flipMode === 'vertical') {
                if (ry < 0.34) turn(-1);
                else if (ry > 0.66) turn(1);
                else openSettings();
            } else {
                if (rx < 0.32) turn(-1);
                else if (rx > 0.68) turn(1);
                else openSettings();
            }
        });

        document.addEventListener('click', e => {
            if (!enabled) return;
            if (e.target?.closest?.('#send_but')) {
                const ta = document.getElementById('send_textarea');
                if (ta && ta.value.trim()) {
                    armFollowNewMessage();
                    setBotBar(false);
                }
            }
        }, true);

        document.addEventListener('keydown', e => {
            if (!enabled || document.querySelector('dialog.sf-sheet[open]')) return;
            if (e.target.closest('input,textarea,select,[contenteditable="true"],dialog,.popup') || e.ctrlKey || e.altKey || e.metaKey) return;
            if (e.key === 'Escape') {
                if (isTopOpen() || isBotOpen()) closeBars();
                else setEnabled(false);
                return;
            }
            if (isTopOpen() || isBotOpen() || hasOpenDrawer()) return;
            if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); turn(-1); }
            else if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); turn(1); }
        });

        /* ---- 监听 DOM 与酒馆事件（忽略页眉页脚自身更新，彻底杜绝翻页反馈死循环） ---- */
        new MutationObserver(mutations => {
            let needsLayout = false;
            let listChanged = false;
            for (const m of mutations) {
                const t = m.target.nodeType === 1 ? m.target : m.target.parentElement;
                if (!t || header.contains(t) || footer.contains(t)) continue;
                if (m.target === chat && m.type === 'childList') {
                    listChanged = true;
                    needsLayout = true;
                    continue;
                }
                const mes = t.closest?.('.mes[mesid]');
                if (mes) {
                    wordCountCache.delete(mes);
                    wrappedSigCache.delete(mes);
                    if (mes === active) {
                        invalidateTemplate();
                        needsLayout = true;
                    }
                }
            }
            if (listChanged && dirDlg.open) {
                const sig = messages().map(m => m.getAttribute('mesid')).join(',');
                if (sig !== dirSig) renderDirectory();
                else updateLoadBtn();
            }
            if (!needsLayout || !enabled || document.body.classList.contains('sf-kb-open')) return;
            if (turning) { pendingSyncAfterTurn = true; return; }
            schedule();
        }).observe(chat, { childList: true, subtree: true, characterData: true });

        window.addEventListener('resize', () => { positionFab(); schedVP(); if (enabled && !isBotOpen() && !lockedSheldH) { cancelTurn(); schedule(); } }, { passive: true });
        window.visualViewport?.addEventListener('resize', () => { positionFab(); schedVP(); }, { passive: true });
        window.visualViewport?.addEventListener('scroll', () => { positionFab(); schedVP(); }, { passive: true });
        const formElForObs = document.getElementById('form_sheld');
        if (formElForObs && typeof ResizeObserver === 'function') {
            new ResizeObserver(() => { if (enabled && isBotOpen()) syncBottomPos(); }).observe(formElForObs);
        }

        const ctx = window.SillyTavern?.getContext?.();
        const es = ctx?.eventSource, et = ctx?.eventTypes;
        if (es && et) {
            if (et.CHAT_CHANGED) es.on(et.CHAT_CHANGED, () => {
                if (infoDlg.open) infoDlg.close();
                if (dirDlg.open) dirDlg.close();
                cancelTurn();
                unwrapAll();
                active = null; page = 0;
                activeIndex = Math.max(0, messages().length - 1);
                if (enabled) schedule();
            });
            if (et.MESSAGE_SWIPED) es.on(et.MESSAGE_SWIPED, id => {
                if (enabled && active && Number(active.getAttribute('mesid')) === Number(id)) {
                    cancelTurn(); page = 0; schedule();
                }
            });
            if (et.MESSAGE_SENT) es.on(et.MESSAGE_SENT, () => {
                if (!enabled) return;
                if (pendingFollowAfterId === null) {
                    const curId = Number(active?.getAttribute('mesid'));
                    pendingFollowAfterId = Number.isFinite(curId) ? curId : getMaxMesId() - 1;
                    pendingFollowUntil = Date.now() + 30000;
                }
                setBotBar(false);
                schedule();
            });
            ['MESSAGE_UPDATED', 'MESSAGE_RECEIVED', 'GENERATION_ENDED'].forEach(ev => {
                if (et[ev]) es.on(et[ev], () => { if (enabled) schedule(); });
            });
        }

        applyAppearance();
        positionFab();
        scheduleFabDock(2400);
        renderBgGrid();
        updateMusicUI();

        dbGet('backgrounds').then(async saved => {
            if (!Array.isArray(saved) || !saved.length) return;
            for (const item of saved.slice(0, MAX_BG)) {
                try { backgrounds.push(await prepareImage(item)); } catch {}
            }
            if (settings.backgroundEnabled && settings.backgroundId && backgrounds.some(b => b.id === settings.backgroundId)) {
                ensureBgColorEntry(settings.backgroundId);
                saveSettings();
            }
            applyAppearance();
            renderBgGrid();
        }).catch(() => {});
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
    else boot();
})();
