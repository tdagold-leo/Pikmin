// JS logic begins
    const CURRENT_APP_VERSION = typeof APP_VERSION !== 'undefined' ? APP_VERSION : "2026.11.04.0241";

    // 自動清理網址列上的版本號參數，保持網址乾淨漂亮 (例如保持為 https://tdagold-leo.github.io/Pikmin/)
    // 注意：Firebase 登入跳轉回來時，網址會帶驗證參數，必須保留給登入程式讀取；
    // 只有當網址參數全部都是版本參數時才清除
    (function() {
        var search = window.location.search;
        if (!search) return;
        var params = search.substring(1).split('&');
        var onlyVersionParams = params.length > 0 && params.every(function(p) {
            var name = p.split('=')[0];
            return name === 'v' || name === '_t' || name === '_v';
        });
        if (onlyVersionParams) {
            try {
                window.history.replaceState({}, document.title, window.location.pathname + window.location.hash);
            } catch(e) {}
        }
    })();

    // 防無限循環重載保護
    const RELOAD_KEY = 'pikmin_last_reload_ts';
    const lastReload = parseInt(sessionStorage.getItem(RELOAD_KEY) || '0', 10);
    const now = Date.now();

    function checkForUpdate(isManual = false) {
        // 檢查距離上次重載是否小於 15 秒（避免 GitHub Pages 部署延遲時造成無限重整）
        if (!isManual && (Date.now() - lastReload < 15000)) {
            console.log('剛重載過，暫停自動檢查以防循環');
            return;
        }

        // 檢查當前部署站點的 index.html（確保 GitHub Pages 已完成發布才重整）
        const basePath = window.location.pathname.replace(/\/index\.html$/i, '').replace(/\/+$/, '');
        const checkUrl = window.location.origin + basePath + '/index.html?nocache=' + Date.now();
        fetch(checkUrl, { cache: 'no-store', headers: { 'Cache-Control': 'no-cache', 'Pragma': 'no-cache' } })
            .then(res => res.text())
            .then(html => {
                const match = html.match(/const APP_VERSION = ['"]([^'"]+)['"]/);
                if (match && match[1] && match[1] !== CURRENT_APP_VERSION) {
                    console.log('🚀 發現新版本：', match[1], '（當前版本：' + CURRENT_APP_VERSION + '）');

                    // 若網址帶有非版本參數（例如 Firebase 登入跳轉回來的驗證參數），跳過自動更新，
                    // 避免在登入流程中途重整頁面、把驗證結果弄丟（手動檢查不受影響）
                    if (!isManual && window.location.search) {
                        var _params = window.location.search.substring(1).split('&');
                        var _hasNonVersionParam = _params.some(function(p) {
                            var _name = p.split('=')[0];
                            return _name !== 'v' && _name !== '_t' && _name !== '_v';
                        });
                        if (_hasNonVersionParam) {
                            console.log('網址帶有登入驗證參數，跳過自動更新');
                            return;
                        }
                    }

                    // 如果用戶正在編輯，則不強制更新（避免資料遺失）
                    const editModal = document.getElementById('time-modal');
                    if (editModal && editModal.style.display === 'flex') {
                        console.log('用戶正在編輯中，稍後更新');
                        return;
                    }

                    // 記錄重載時間防止循環
                    sessionStorage.setItem(RELOAD_KEY, Date.now().toString());

                    // 清除瀏覽器 Cache API 快取
                    if ('caches' in window) {
                        caches.keys().then(names => {
                            names.forEach(name => caches.delete(name));
                        });
                    }

                    // 提示並載入最新版本
                    const toast = document.createElement('div');
                    toast.id = 'update-toast';
                    toast.style.cssText = 'position:fixed; top:20px; left:50%; transform:translateX(-50%); background:#0284c7; color:#fff; padding:12px 24px; border-radius:12px; font-size:14px; font-weight:bold; z-index:999999; box-shadow:0 8px 24px rgba(0,0,0,0.4); text-align:center; animation:fadeIn 0.3s ease; cursor:pointer;';
                    toast.innerHTML = '🚀 發現新版本 (v' + match[1] + ')，正在載入最新版...';
                    document.body.appendChild(toast);

                    setTimeout(() => {
                        window.location.replace(window.location.origin + window.location.pathname + '?v=' + encodeURIComponent(match[1]) + '&_t=' + Date.now());
                    }, 600);
                } else if (isManual) {
                    alert('✅ 當前已是最新版本 (v' + CURRENT_APP_VERSION + ')！');
                }
            })
            .catch(err => {
                console.log('檢查更新失敗:', err);
                if (isManual) alert('⚠️ 檢查更新失敗，請檢查網路連線。');
            });
    }

    // 1. 頁面載入後 1 秒立刻執行檢查
    setTimeout(() => checkForUpdate(false), 1000);

    // 2. 每次網頁切換回前景時檢查
    window.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') checkForUpdate(false);
    });

    // 3. 背景每 60 秒自動輪詢一次
    setInterval(() => checkForUpdate(false), 60000);

    // 4. 點擊頂部版號標籤可手動強制檢查更新
    window.addEventListener('DOMContentLoaded', () => {
        const verTag = document.getElementById('header-version-tag');
        if (verTag) {
            verTag.style.cursor = 'pointer';
            verTag.title = '點擊手動檢查更新';
            verTag.addEventListener('click', () => checkForUpdate(true));
        }

        // 巨菇搜尋欄：支援行動裝置 IME 輸入法（如注音、倉頡）
        const mushSearch = document.getElementById('mushroom-search');
        if (mushSearch) {
            mushSearch.addEventListener('compositionend', () => updateView());
            mushSearch.addEventListener('input', () => updateView());
        }

        // 明信片與金盆搜尋欄：支援行動裝置 IME 輸入法
        const pcSearch = document.getElementById('postcard-search');
        if (pcSearch) {
            pcSearch.addEventListener('compositionend', () => updateView());
            pcSearch.addEventListener('input', () => updateView());
        }
        const gbSearch = document.getElementById('goldbasin-search');
        if (gbSearch) {
            gbSearch.addEventListener('compositionend', () => updateView());
            gbSearch.addEventListener('input', () => updateView());
        }
    });

    function escapeHtml(str) { 
        if (str == null) return '';
        return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;"); 
    }

    function linkifyHtml(str) {
        const escaped = escapeHtml(str).replace(/\n/g, '<br>');
        return escaped.replace(/(https?:\/\/[^\s<>"']+)/g, (rawUrl) => {
            const cleaned = rawUrl.replace(/[.,;:!?)]+$/, '');
            const trailing = rawUrl.slice(cleaned.length);
            return `<a href="${cleaned}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()" style="color:#0284c7; text-decoration:underline; word-break:break-all;">${cleaned}</a>${trailing}`;
        });
    }

    var mapInstance = null;
    var routePolyline = null;
    var routeCoordinates = [];
    window.currentCloudRoute = null;
    var routeMarkers = [];
    window.isRouteDrawMode = false;
    var mapMarkers = [];
    var mapClusterer = null;
    var mapInfoWindow = null;
    var isMapScriptLoading = false;
    var isMapScriptLoaded = false;
    var isAutoDeleteOn = false;

    const avatarGuan = 'data:image/jpeg;base64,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56gHIABPb9fXND6K91p1/V6Le3yuwvdbNadfn0+71KRkwBgDpjGD15/n7DihNvRt236d/P17/foFknpZb/106drXASNzuA4PGD/IenToMdiKb8tdN/m3/m/Pp5rr2X/DK68raaLTqBnyDhSOuAc4zk8dO4wQMAgHPPORJaNtfc/zfpbtrbsS016atdW3fqktH8+zto7SxXJVfmUgnIA5x+YUA9yeP/rqyb7Ld7fgui1tbW/yErxequ3t39PwXoTfamkTBDAcjg89ucYIOM88Hg5+qcVqr3TT1tp16333t0voy9GtvK3X/NWv92vU6n4XfHD4qfs+eJdd8T/CnxANGvfE/hXXfBPiW0ubK11HTNc8M+IrOWw1LTb+zu43X5opWe2vLZra/s5hvtrqIPMsnwfFvBmS8V4alhM6wvt4YetDE4atBunXoVab92dOcG5RVrpxfuzWkk1t7mSZ7mGRVp1cDWUPaU/ZVacoRnTqxejU4S38mrSi9VJK6eB4s+IXi74nXtnrPjK9hu7vTvD+h+F9MitbaO1trHQ/DtkthptnBGmSWWJTJNPK8ss00ru8hUxqvVw1wxlvDmBrYHLKMqVOriKuLxFSrJznVr1X785yfeyioxSjFWVu+ec5xis4xcMRjZRk6dKNGCpx5Iwpw2jGN22uZyu2227u6tY87fS4jIWCDJOc449xxnGcjJ6HP0r2fqak3JLR3vbRPXrpp11fp1PPu2tJxte9m1p5b79Gt1d2J006MDPlp06c5JPHXI59+n860WClypR5UlZfJX09O3dag6tlaLV7bu793qr7NfPa/cG05GIHlKeT/sn8h6E59T/J/UpXTvq7aLVK1rt3vo7dNbd3YlVF8+39dP61Ohs2FvCI1XGT1yOg64x1xwM4PIzz37qNJ0la9++91/5KtPn/AJLB3lK/yfZp/N30f4aaloTEk/KSO3ORnr2HXg464xk46nob0S2fW+mr3/P7n6glFN6LZ269+i7PTz2uMa5XPAB7HnA7gnoefz6celT567/126Wt+g0o7dPJvvd+X5769CISNksdwGQpBPb8AOB06exB7U2kla27el/Jdb67/g0LfRprTr+S9NPVb9ANwScDOcAY5I5x0yCOOPbP1oSW7/4L32s/62Hbzbs9Nvlp+fXz2Ox+I3w98afCbxhq3gXx9o8+h+I9GlRZ7eYrLbXlpOnnWGraTfx7rXVNF1W1aK+0rVrGWey1GyljubaV0cV5OS5xl3EGW4fNcqxNPFYPEwU4Tg05QbvejWivep1qbTjUhLWLXazOvHYHF5ZiauCxlGdHE0XyzjJPlb0tKEnZShJaxktGnprocQJCxPPQgZxwOucEfw47npgHrXqf539flqu/3nLq7/5bfPr52t8mSBgAATx6jA74xjAPPrjOf0L3d2936W8rvz29RWa0T081+VrXv1/pAJA3OSBznIA69TxwOBg9Se3OaG9LdV6+ej9Li6u102tHZPr09dd9+5IH44PTA698nsO/HTGD+NIavo2ktLPV3fy2vf8ADSxWkQP1x+B6c84zz36genapklL3XZ9dV0fy/Xp12bfbro/Lf/gd/wALiJsQcd89T1HODxjPqD6DJyeQ1FRVklbrotfJ6efmgav626/h8tNO3SxIduRxnoevH45zyPr+I5qlGNtopPfTdpL9fLTvsiXdOyS5rXuvV33/AFb6aCAAnA4A7Z9O3BHb1Pvk0afgtrW6Pz8/TTpokovy6779d+nbutNPMyAMcYB65U5x69h6ccDnr0pX73/Fv+v6v1KSe7sn5bNea7+f/DC7uOSAD0wcHpnoSBnn0z29Mu+39X8tn2Wmqv5Dez+flv31+d9xWkGAOcnp7dePpyP8RyaNdr77/wDB66EyTbTvt0X4Wv8Ad5u3oRnKgEt27YB54GeD6EHHXnPrS6Wvpe9/6t+gJb8r9b/8D/hvXoxpCeOOuTj3xnjjnnjnj1xyWtHvZ/J/0k7dGNq+u/X8tFt09Nd/L0H4X/DPxp8YPHGifDzwBpEmt+JtfnaO3g86K1stPs4EM2pa3rmp3LLY6L4e0azSXUda1rUpoNP0vT4Zrm6mjRMnyM7znL8gy3FZpmeJhhcJhYOc5z3qSs3GjRjdOpVqNctOEXdvTY6sDgsXmmKo4LA0ZVq9aSSSulGPWc2vhhHRylol53P/2Q==';
    const avatarY = 'data:image/png;base64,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';
    const avatarF = 'data:image/jpeg;base64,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';

    let userProfiles = {};

    function getUserColorTheme(username, skipCustom = false) {
        if (!username) return { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe', fw: '900', fs: '14px', ff: 'inherit' }; // Default blue for empty
        
        // 「官」特殊頭像：必須在 custom profile 檢查之前，防止被意外覆寫
        if (username === '官') return { bg: 'transparent', color: 'transparent', border: '#d4af37', fw: 'normal', fs: '0px', ff: 'inherit', bgImg: 'url(' + avatarGuan + ')', bgSize: 'cover', bgPos: 'center' };

        if (!skipCustom) {
            const safeKey = username.replace(/[.#$\[\]]/g, '_');
            if (userProfiles && userProfiles[safeKey] && userProfiles[safeKey].avatar) {
                return { bg: 'transparent', color: 'transparent', border: '#10b981', fw: 'normal', fs: '0px', ff: 'inherit', bgImg: 'url(' + userProfiles[safeKey].avatar + ')', bgSize: 'cover', bgPos: 'center' };
            }

            const savedName = localStorage.getItem('pikmin_custom_name');
            if (savedName && username.toLowerCase() === savedName.toLowerCase()) {
                const customAvatar = localStorage.getItem('pikmin_custom_avatar');
                if (customAvatar) {
                    return { bg: 'transparent', color: 'transparent', border: '#10b981', fw: 'normal', fs: '0px', ff: 'inherit', bgImg: 'url(' + customAvatar + ')', bgSize: 'cover', bgPos: 'center' };
                }
            }
        }
        
        const lowerName = username.toLowerCase();
        if (lowerName === 'y') {
            return { bg: 'transparent', color: 'transparent', border: 'transparent', fw: 'normal', fs: '0px', ff: 'inherit', bgImg: 'url(' + avatarY + ')', bgSize: 'contain', bgPos: 'center' };
        }
        if (lowerName === 'f') {
            return { bg: 'transparent', color: 'transparent', border: 'transparent', fw: 'normal', fs: '0px', ff: 'inherit', bgImg: 'url(' + avatarF + ')', bgSize: 'contain', bgPos: 'center' };
        }
        
        let hash = 0;
        for (let i = 0; i < username.length; i++) {
            hash = username.charCodeAt(i) + ((hash << 5) - hash);
        }
        
        // 使用黃金角 (Golden Angle) 137.5度來分散色相，這樣即使雜湊值接近，顏色也會落在大不相同的色系
        const hue = (Math.abs(hash) * 137.5) % 360;
        
        return {
            bg: `hsl(${hue}, 85%, 90%)`,
            color: `hsl(${hue}, 85%, 25%)`,
            border: `hsl(${hue}, 85%, 80%)`,
            fw: '900', fs: '14px', ff: 'inherit'
        };
    }

    let selectedMushPlayer = '';
    let selectedMushPlayerMode = 'all'; // 'all' | 'claimed' | 'joined'
    let mushQuickFilter = 'all'; // 'all' | 'active' | 'unclaimed' | '24h' | 'open_slots' | 'giant' | 'elemental'
    let currentFilteredMushrooms = [];

    function mushHasPlayer(item, playerName, mode = 'all') {
        const lower = (playerName || '').trim().toLowerCase();
        if (!lower || !item) return false;
        const isClaimer = (item.user || '').trim().toLowerCase() === lower;
        const inSlots = Array.isArray(item.slots) && item.slots.some(s => {
            const v = (s || '').trim();
            return v !== '' && v !== '✔️' && v.toLowerCase() === lower;
        });
        if (mode === 'claimed') return isClaimer;
        if (mode === 'joined') return inSlots;
        return isClaimer || inSlots;
    }

    window.toggleMushPlayerFilter = function(playerName) {
        if (window._rosterDeleteMode) return;
        const clean = (playerName || '').trim();
        if (selectedMushPlayer.toLowerCase() === clean.toLowerCase()) {
            selectedMushPlayer = '';
            selectedMushPlayerMode = 'all';
        } else {
            selectedMushPlayer = clean;
            selectedMushPlayerMode = 'all';
            if (mushQuickFilter === 'unclaimed') mushQuickFilter = 'all';
        }
        updateView();
    };

    window.setMushPlayerFilterMode = function(mode) {
        selectedMushPlayerMode = (mode === 'claimed' || mode === 'joined') ? mode : 'all';
        updateView();
    };

    window.setMushQuickFilter = function(mode) {
        mushQuickFilter = mode || 'all';
        if (mushQuickFilter === 'unclaimed') {
            selectedMushPlayer = '';
            selectedMushPlayerMode = 'all';
        }
        updateView();
    };

    window.copyFilteredMushroomCoords = function(btn) {
        const list = currentFilteredMushrooms || [];
        if (list.length === 0) {
            alert('目前篩選條件下沒有可複製的巨菇座標！');
            return;
        }
        const seen = new Set();
        const lines = [];
        list.forEach(item => {
            if (!item.coords) return;
            const normalized = normalizeCoords(String(item.coords));
            if (!normalized || seen.has(normalized)) return;
            seen.add(normalized);
            lines.push(normalized);
        });
        if (lines.length === 0) {
            alert('目前篩選結果中沒有有效座標！');
            return;
        }
        const origHtml = btn ? btn.innerHTML : '';
        navigator.clipboard.writeText(lines.join('\n')).then(() => {
            if (btn) {
                btn.innerHTML = `✅ 已複製 ${lines.length} 筆！`;
                setTimeout(() => { btn.innerHTML = origHtml; }, 1800);
            }
        }).catch(() => alert('複製失敗，請手動複製。'));
    };

    function getRosterPlayerNames() {
        const profileUsers = userProfiles ? Object.keys(userProfiles).filter(k => userProfiles[k] && userProfiles[k].avatar) : [];
        const specialUsers = ['官', 'y', 'f'];
        const mushUsers = [];
        (dataList || []).forEach(i => {
            if (i.user && i.user.trim()) mushUsers.push(i.user.trim());
            if (Array.isArray(i.slots)) {
                i.slots.forEach(s => {
                    const v = (s || '').trim();
                    if (v && v !== '✔️') mushUsers.push(v);
                });
            }
        });

        const seen = new Set();
        const allUsers = [];
        const add = (name) => {
            const key = name.trim().toLowerCase();
            if (!seen.has(key) && name.trim()) { seen.add(key); allUsers.push(name.trim()); }
        };
        specialUsers.forEach(add);
        profileUsers.forEach(k => add(k.replace(/_/g, '.')));
        mushUsers.forEach(add);
        return allUsers;
    }

    function renderPlayerRoster() {
        const container = document.getElementById('player-roster');
        if (!container) return;

        // 分別統計每位玩家目前「認領」與「參戰（空位）」的巨菇數量
        const claimCounts = {};
        const joinCounts = {};
        (dataList || []).forEach(item => {
            const u = (item.user || '').trim();
            if (u) {
                const k = u.toLowerCase();
                claimCounts[k] = (claimCounts[k] || 0) + 1;
            }
            if (Array.isArray(item.slots)) {
                const seenInItem = new Set();
                item.slots.forEach(s => {
                    const v = (s || '').trim();
                    if (v && v !== '✔️') {
                        const k = v.toLowerCase();
                        if (!seenInItem.has(k)) {
                            seenInItem.add(k);
                            joinCounts[k] = (joinCounts[k] || 0) + 1;
                        }
                    }
                });
            }
        });

        const profileUsers = userProfiles ? Object.keys(userProfiles).filter(k => userProfiles[k] && userProfiles[k].avatar) : [];
        const specialUsers = ['官', 'y', 'f'];
        const allUsers = getRosterPlayerNames();

        if (allUsers.length === 0) {
            container.innerHTML = '<span style="font-size:12px; color:var(--text-muted);">尚無玩家設定頭像</span>';
            return;
        }

        container.innerHTML = allUsers.map(name => {
            const theme = getUserColorTheme(name);
            const avatarStyle = theme.bgImg
                ? `background-image:${theme.bgImg}; background-size:${theme.bgSize||'cover'}; background-position:${theme.bgPos||'center'}; background-color:transparent;`
                : `background:${theme.bg}; color:${theme.color};`;
            const initials = theme.bgImg ? '' : (name.slice(0, 2));
            const isSelected = Boolean(selectedMushPlayer && selectedMushPlayer.toLowerCase() === name.toLowerCase());
            const border = isSelected
                ? 'border:2.5px solid #10b981; box-shadow:0 0 0 3px rgba(16,185,129,0.28), 0 3px 8px rgba(16,185,129,0.3);'
                : ((theme.border && theme.border !== 'transparent' ? `border:2px solid ${theme.border};` : 'border:2px solid #e5e7eb;') + ' box-shadow:0 1px 3px rgba(0,0,0,0.1);');
            
            const safeKey = name.replace(/[.#$\[\]]/g, '_');
            const hasFirebaseProfile = profileUsers.includes(safeKey);
            const canDelete = window._rosterDeleteMode && hasFirebaseProfile && !specialUsers.includes(name);
            const isDeleteMode = window._rosterDeleteMode;
            const lowerName = name.toLowerCase();
            const claimCount = claimCounts[lowerName] || 0;
            const joinCount = joinCounts[lowerName] || 0;

            const topBadge = canDelete
                ? `<div onclick="event.stopPropagation(); deleteUserProfile('${safeKey}', '${escapeHtml(name).replace(/'/g, "\\'")}' )" style="position:absolute; top:-4px; right:-4px; width:16px; height:16px; background:#ef4444; color:white; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:10px; font-weight:bold; cursor:pointer; box-shadow:0 1px 3px rgba(0,0,0,0.3); z-index:10;" title="刪除雲端頭像">✕</div>`
                : (claimCount > 0 && !isDeleteMode
                    ? `<div style="position:absolute; top:-4px; right:-4px; min-width:17px; height:17px; padding:0 4px; background:${isSelected ? '#059669' : '#10b981'}; color:white; border-radius:999px; display:flex; align-items:center; justify-content:center; font-size:10px; font-weight:900; border:1.5px solid #ffffff; box-shadow:0 1px 3px rgba(0,0,0,0.2); z-index:9; box-sizing:border-box;" title="認領 ${claimCount} 顆">${claimCount}</div>`
                    : '');
            const bottomBadge = (joinCount > 0 && !isDeleteMode)
                ? `<div style="position:absolute; bottom:-4px; right:-4px; min-width:17px; height:17px; padding:0 4px; background:${isSelected ? '#0369a1' : '#0284c7'}; color:white; border-radius:999px; display:flex; align-items:center; justify-content:center; font-size:10px; font-weight:900; border:1.5px solid #ffffff; box-shadow:0 1px 3px rgba(0,0,0,0.2); z-index:9; box-sizing:border-box;" title="參戰 ${joinCount} 顆">${joinCount}</div>`
                : '';
            const shakeClass = isDeleteMode ? 'shake-avatar' : 'roster-avatar-item';
            let opacityStyle = '';
            if (isDeleteMode && !canDelete) opacityStyle = 'opacity:0.5;';
            else if (!isDeleteMode && selectedMushPlayer && !isSelected) opacityStyle = 'opacity:0.52;';

            const safeClickName = escapeHtml(name).replace(/'/g, "\\'");
            const dragAttrs = isDeleteMode
                ? 'draggable="false"'
                : `draggable="true" ondragstart="handleRosterDragStart(event, '${safeClickName}')" ondragend="handleRosterDragEnd(event)"`;
            return `<div ${dragAttrs} onclick="toggleMushPlayerFilter('${safeClickName}')" style="display:flex; flex-direction:column; align-items:center; gap:3px; cursor:${isDeleteMode ? 'default' : 'grab'}; position:relative; transition:all 0.15s; ${isSelected ? 'transform:translateY(-2px);' : ''} ${opacityStyle}" title="${escapeHtml(name)}（認領 ${claimCount} 顆 / 參戰 ${joinCount} 顆，點擊${isSelected ? '取消篩選' : '篩選'}，或拖曳至巨菇空位）" class="${shakeClass}">
                <div style="position:relative; width:40px; height:40px; flex-shrink:0;">
                    ${topBadge}
                    ${bottomBadge}
                    <div style="width:40px; height:40px; border-radius:50%; ${avatarStyle} ${border} display:flex; align-items:center; justify-content:center; font-size:${theme.fs||'13px'}; font-weight:${theme.fw||'700'}; font-family:${theme.ff||'inherit'}; box-sizing:border-box;">${initials}</div>
                </div>
                <div style="font-size:10px; font-weight:${isSelected ? '800' : '600'}; color:${isSelected ? '#059669' : 'var(--text-muted)'}; max-width:48px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; text-align:center;">${escapeHtml(name)}</div>
            </div>`;
        }).join('');
    }

    window.deleteUserProfile = function(safeKey, name) {
        if (!requireApproved('更改個人資料')) return;
        if (confirm(`確定要刪除「${name}」的自訂頭像資料嗎？\n這將會清除雲端上與此名稱綁定的頭像。`)) {
            dbRef('user_profiles/' + safeKey).remove();
        }
    };

    function handleProfileAvatarUpload(e) {
        if (!requireApproved('更改個人資料')) return;
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(event) {
            const img = new Image();
            img.onload = function() {
                const canvas = document.createElement('canvas');
                const MAX_SIZE = 150;
                let width = img.width;
                let height = img.height;
                if (width > height) {
                    if (width > MAX_SIZE) { height *= MAX_SIZE / width; width = MAX_SIZE; }
                } else {
                    if (height > MAX_SIZE) { width *= MAX_SIZE / height; height = MAX_SIZE; }
                }
                canvas.width = width; canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
                try {
                    localStorage.setItem('pikmin_custom_avatar', dataUrl);
                    const name = document.getElementById('profile-name-input').value.trim();
                    if (name) {
                        const safeKey = name.replace(/[.#$\[\]]/g, '_');
                        dbRef('user_profiles/' + safeKey).set({ avatar: dataUrl });
                    }
                    updateProfileUI();
                    if(typeof updateView === 'function') updateView();
                } catch (err) {
                    alert('圖片太大，儲存失敗！請嘗試較小的圖片。');
                }
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    }

    function saveProfileName() {
        if (!requireApproved('更改個人資料')) return;
        const name = document.getElementById('profile-name-input').value.trim();
        localStorage.setItem('pikmin_custom_name', name);
        const dataUrl = localStorage.getItem('pikmin_custom_avatar');
        if (name && dataUrl) {
            const safeKey = name.replace(/[.#$\[\]]/g, '_');
            dbRef('user_profiles/' + safeKey).set({ avatar: dataUrl });
        }
        updateProfileUI();
        if(typeof updateView === 'function') updateView();
    }

    function clearProfileAvatar(e) {
        if (!requireApproved('更改個人資料')) return;
        e.stopPropagation();
        if(confirm("確定要移除專屬頭像嗎？")) {
            localStorage.removeItem('pikmin_custom_avatar');
            const name = document.getElementById('profile-name-input').value.trim();
            if (name) {
                const safeKey = name.replace(/[.#$\[\]]/g, '_');
                dbRef('user_profiles/' + safeKey).remove();
            }
            updateProfileUI();
            if(typeof updateView === 'function') updateView();
        }
    }

    function updateProfileUI() {
        const savedName = localStorage.getItem('pikmin_custom_name') || '';
        const nameInput = document.getElementById('profile-name-input');
        if (nameInput && nameInput.value !== savedName) nameInput.value = savedName;

        const preview = document.getElementById('profile-avatar-preview');
        const customAvatar = localStorage.getItem('pikmin_custom_avatar');
        const clearBtn = document.getElementById('profile-avatar-clear');
        if (preview) {
            if (customAvatar) {
                preview.style.backgroundImage = `url(${customAvatar})`;
                preview.innerHTML = '';
                preview.style.border = '2px solid #10b981';
                if(clearBtn) clearBtn.style.display = 'flex';
            } else {
                preview.style.backgroundImage = '';
                preview.innerHTML = savedName ? savedName.charAt(0).toUpperCase() : '圖像';
                if(clearBtn) clearBtn.style.display = 'none';
                if (savedName) {
                    const theme = getUserColorTheme(savedName, true);
                    preview.style.backgroundColor = theme.bg === 'transparent' ? '#e5e7eb' : theme.bg;
                    preview.style.color = theme.color === 'transparent' ? '#6b7280' : theme.color;
                    preview.style.border = `2px solid ${theme.border === 'transparent' ? '#d1d5db' : theme.border}`;
                } else {
                    preview.style.backgroundColor = '#e5e7eb';
                    preview.style.color = '#6b7280';
                    preview.style.border = 'none';
                }
            }
        }
        
        // 新增巨菇的「認領人」預設保持空白，以便區分待認領與 OCR 自動填入「路人」
    }
    
    // 初始化呼叫
    setTimeout(updateProfileUI, 100);

    // ======= Firebase 設定 ==========
    const firebaseConfig = {
        apiKey: "AIzaSyBkmQhSKbiSTeHkbAnjSZtGyTgbmPySJbo",
        authDomain: "pikmin-tracker-3cf56.firebaseapp.com",
        databaseURL: "https://pikmin-tracker-3cf56-default-rtdb.firebaseio.com/",
        projectId: "pikmin-tracker-3cf56",
        storageBucket: "pikmin-tracker-3cf56.firebasestorage.app",
        messagingSenderId: "848190561510",
        appId: "1:848190561510:web:07ceb7fa8bc57a7004af27"
    };
    firebase.initializeApp(firebaseConfig);
    const database = firebase.database();

    // --- Security Encryption Mechanism ---
    const SECRET_KEY = "PikminTrackerSecretKey2026";
    
    function encryptPayload(data) {
        if (!data) return data;
        try {
            const jsonStr = JSON.stringify(data);
            const encrypted = CryptoJS.AES.encrypt(jsonStr, SECRET_KEY).toString();
            return { _encrypted: encrypted };
        } catch (e) { return data; }
    }

    function decryptPayload(data) {
        if (!data || !data._encrypted) return data;
        try {
            const decryptedBytes = CryptoJS.AES.decrypt(data._encrypted, SECRET_KEY);
            const decryptedStr = decryptedBytes.toString(CryptoJS.enc.Utf8);
            return JSON.parse(decryptedStr);
        } catch (e) { return data; }
    }

    function dbEncrypt(obj) {
        if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) return encryptPayload(obj);
        let res = {};
        for (let k in obj) res[k] = encryptPayload(obj[k]);
        return res;
    }
    
    function dbDecrypt(obj) {
        if (obj === null || obj === undefined) return obj;
        if (typeof obj === 'object' && obj._encrypted) return decryptPayload(obj);
        if (typeof obj !== 'object') return obj;
        
        let res = Array.isArray(obj) ? [] : {};
        for (let k in obj) res[k] = dbDecrypt(obj[k]);
        return res;
    }
    
    function dbRef(path) {
        const ref = database.ref(path);
        const needsEnc = path && (path.includes('mushrooms_v2') || path.includes('postcards') || path.includes('landmarks'));
        if (!needsEnc) return ref;

        const proxyRef = {
            key: ref.key,
            push: (data) => ref.push(dbEncrypt(data)),
            set: (data) => ref.set(dbEncrypt(data)),
            update: (data) => ref.update(dbEncrypt(data)),
            remove: () => ref.remove(),
            transaction: (fn) => ref.transaction(fn),
            on: (event, callback) => {
                return ref.on(event, snap => {
                    const dec = dbDecrypt(snap.val());
                    callback({ val: () => dec, key: snap.key, exists: () => snap.exists() });
                });
            },
            once: (event, callback) => {
                if (callback) {
                    return ref.once(event, snap => {
                        const dec = dbDecrypt(snap.val());
                        callback({ val: () => dec, key: snap.key, exists: () => snap.exists() });
                    });
                }
                return ref.once(event).then(snap => {
                    const dec = dbDecrypt(snap.val());
                    return { val: () => dec, key: snap.key, exists: () => snap.exists() };
                });
            }
        };
        return proxyRef;
    }

// =====================================================================
// 登入與審核（Firebase v8）— 要貼進 js/main.js 的程式碼片段
// ---------------------------------------------------------------------
// 用途：Google 登入＋Email 登入／註冊，開放註冊但「審核通過後才能編輯」。
// 貼法：把整段貼進 js/main.js，放在 dbRef() 定義結束之後、
//       `let dataList = [];` 之前。不要另外存檔、不要改動其他程式。
// 寫法：Firebase v8 命名空間（firebase.auth()），與本專案現有風格一致，
//       全部用傳統 function，UI 文字用中文。
// 注意：這裡沒有任何金鑰或密碼，沿用 main.js 原有的 firebaseConfig。
//       本檔案用到的 escapeHtml() 是 main.js 原本就有的函式。
// =====================================================================

// 擁有者 UID 清單（可有多個帳號）。
// 用途：只有這些 UID 看得到審核清單、可以按「通過／拒絕」。
// 取得方式：先用任一方式登入一次 → Firebase Console → Authentication
// → Users → 找到你的帳號 → 複製 UID。
// database.rules.json 裡的擁有者 UID 也要同步換成這幾個 UID。
// [0] Hotmail Email：tda46@hotmail.com
// [1] Google：tdagold@gmail.com
var OWNER_UIDS = ['AsGEC9hIF0WqPxra2LNU2bk8UGr1', 'xRndJs1srOU1tLsGY4qAp6glnVD3'];

// ---- 登入狀態（全域，供其他函式讀取）----
var currentAuthUser = null; // firebase.User 或 null
var isApproved = false;     // 是否已通過審核（可編輯）
var isAuthReady = false;    // onAuthStateChanged 是否已跑過第一次
var _pendingRequestSent = false; // 本次連線是否已送出審核申請

var auth = firebase.auth();
var googleProvider = new firebase.auth.GoogleAuthProvider();

// ---- 登入除錯（暫時）：把跳轉登入的過程寫進登入卡片，方便在手機上看到真正原因 ----
// 訊息會先存到 localStorage 再顯示，跳轉回來重整頁面也不會不見
var AUTH_DEBUG_KEY = 'pikmin_auth_debug';
function authDebugLog(msg) {
    try {
        var time = new Date();
        var stamp = ('0' + time.getHours()).slice(-2) + ':' + ('0' + time.getMinutes()).slice(-2) + ':' + ('0' + time.getSeconds()).slice(-2);
        var lines = JSON.parse(localStorage.getItem(AUTH_DEBUG_KEY) || '[]');
        lines.push(stamp + ' ' + msg);
        while (lines.length > 30) lines.shift();
        localStorage.setItem(AUTH_DEBUG_KEY, JSON.stringify(lines));
        renderAuthDebug(lines);
    } catch (e) {}
    try { console.log('[auth-debug] ' + msg); } catch (e2) {}
}
function renderAuthDebug(lines) {
    try {
        var box = document.getElementById('auth-debug-box');
        if (!box) return;
        box.style.display = 'block';
        box.textContent = (lines && lines.length ? lines.join('\n') : '（目前沒有除錯訊息）');
    } catch (e) {}
}
(function() {
    try {
        var lines = JSON.parse(localStorage.getItem(AUTH_DEBUG_KEY) || '[]');
        renderAuthDebug(lines);
        authDebugLog('頁面載入，網址參數=' + (window.location.search || '(無)') + '，hash=' + (window.location.hash || '(無)'));
    } catch (e) {}
})();
window.addEventListener('error', function(e) {
    try { authDebugLog('頁面錯誤：' + (e.message || '') + ' @ ' + (e.filename || '') + ':' + (e.lineno || '')); } catch (_) {}
});

// 跳轉登入回來後取回結果；失敗時顯示原因（成功時由下方的 onAuthStateChanged 接手）
auth.getRedirectResult().then(function(result) {
    if (result && result.user) {
        authDebugLog('跳轉回來：成功，' + (result.user.email || result.user.uid));
    } else {
        authDebugLog('跳轉回來：無結果（一般載入或已處理）');
    }
}).catch(function(error) {
    authDebugLog('跳轉回來：失敗 ' + (error.code || '') + ' ' + (error.message || ''));
    alert('Google 登入失敗：' + authErrorMessage(error));
});

// ---- 工具：把 Firebase 錯誤碼翻成中文 ----
function authErrorMessage(error) {
    if (!error) return '未知錯誤';
    switch (error.code) {
        case 'auth/email-already-in-use': return '這個 Email 已經註冊過了，請直接用 Email 登入，或按「忘記密碼」重設。';
        case 'auth/invalid-email': return 'Email 格式不正確。';
        case 'auth/weak-password': return '密碼太弱，至少需要 6 個字元。';
        case 'auth/user-not-found': return '找不到這個帳號，請先註冊，或確認 Email 是否正確。';
        case 'auth/wrong-password': return '密碼錯誤，請再試一次。';
        case 'auth/too-many-requests': return '嘗試次數太多，請稍後再試。';
        case 'auth/operation-not-allowed': return '這個登入方式尚未開啟，請管理員先到 Firebase Console 啟用 Google／Email 登入。';
        case 'auth/popup-blocked': return '登入彈窗被瀏覽器擋住了，請允許彈出視窗後再試一次。';
        case 'auth/network-request-failed': return '網路連線失敗，請檢查網路後再試。';
        default: return error.message || '未知錯誤';
    }
}

// ---- 工具：從 user.providerData 判斷登入方式 ----
function getProviderLabel(user) {
    try {
        var pid = user.providerData && user.providerData[0] ? user.providerData[0].providerId : '';
        if (pid === 'google.com') return 'Google';
        if (pid === 'password') return 'Email';
        return pid || '';
    } catch (e) {
        return '';
    }
}

// ---- 工具：讀取登入卡片上的 Email／密碼欄位 ----
function _readAuthForm() {
    var emailEl = document.getElementById('auth-email');
    var pwEl = document.getElementById('auth-password');
    var email = emailEl ? emailEl.value.trim() : '';
    var password = pwEl ? pwEl.value : '';
    if (!email || email.indexOf('@') === -1) {
        alert('請輸入正確的 Email。');
        return null;
    }
    if (!password || password.length < 6) {
        alert('密碼至少需要 6 個字元。');
        return null;
    }
    return { email: email, password: password };
}

// ---- Google 登入（彈出視窗；跳轉流程在各瀏覽器上都會靜靜遺失結果，改用彈窗直接取回）----
function signInWithGoogle() {
    authDebugLog('Google 登入：開始彈窗');
    auth.signInWithPopup(googleProvider).then(function(result) {
        if (result && result.user) {
            authDebugLog('彈窗登入：成功，' + (result.user.email || result.user.uid));
        } else {
            authDebugLog('彈窗登入：無結果');
        }
    }).catch(function(error) {
        authDebugLog('彈窗登入失敗 ' + (error.code || '') + ' ' + (error.message || ''));
        alert('Google 登入失敗：' + authErrorMessage(error));
    });
}

// ---- Email 註冊（開放註冊；註冊成功只代表帳號建立，不代表可以編輯）----
function signUpWithEmail() {
    var form = _readAuthForm();
    if (!form) return;
    auth.createUserWithEmailAndPassword(form.email, form.password).then(function() {
        alert('註冊成功！\n\n已自動送出審核申請，請用 LINE 告訴管理員你的 Email，等他按「通過」後，重新整理頁面即可開始編輯。');
    }).catch(function(error) {
        alert('註冊失敗：' + authErrorMessage(error));
    });
}

// ---- Email 登入 ----
function signInWithEmail() {
    var form = _readAuthForm();
    if (!form) return;
    auth.signInWithEmailAndPassword(form.email, form.password).catch(function(error) {
        alert('登入失敗：' + authErrorMessage(error));
    });
}

// ---- 忘記密碼（寄重設密碼信到上方輸入的 Email）----
function resetPassword() {
    var emailEl = document.getElementById('auth-email');
    var email = emailEl ? emailEl.value.trim() : '';
    if (!email || email.indexOf('@') === -1) {
        alert('請先在上方輸入你的 Email，再按「忘記密碼」。');
        return;
    }
    auth.sendPasswordResetEmail(email).then(function() {
        alert('已寄出重設密碼信，請到信箱點連結設定新密碼。');
    }).catch(function(error) {
        alert('寄信失敗：' + authErrorMessage(error));
    });
}

// ---- 登出 ----
function signOutUser() {
    auth.signOut().catch(function(error) {
        console.log('登出失敗:', error);
    });
}

// ---- 目前登入者是不是擁有者 ----
function isOwner() {
    // 只有 OWNER_UIDS 清單裡的 UID 才是擁有者。
    return !!currentAuthUser && OWNER_UIDS.indexOf(currentAuthUser.uid) !== -1;
}

// ---- 查一次審核狀態（approvedUsers/<uid> 是不是 true）----
function checkApproval(user) {
    database.ref('approvedUsers/' + user.uid).once('value').then(function(snap) {
        isApproved = snap.val() === true;
        refreshWriteAccess();
        if (isApproved) {
            syncApprovedMemberProfile(user);
        } else {
            maybeWritePendingRequest(user);
        }
    }).catch(function(err) {
        // 讀不到審核狀態時一律當作「未通過」，先鎖起來最安全。
        // 常見原因：規則還沒發佈、網路不穩。不要彈窗擋使用者，只記 log。
        console.log('確認審核狀態失敗（先視為未通過）:', err);
        isApproved = false;
        refreshWriteAccess();
    });
}

// ---- 已通過審核的成員登入時，自動同步基本資料供管理員成員清單檢視 ----
function syncApprovedMemberProfile(user) {
    if (!user || !user.uid || !isApproved) return;
    var customName = '';
    try { customName = (localStorage.getItem('pikmin_custom_name') || '').trim(); } catch (e) {}
    var payload = {
        email: user.email || '',
        displayName: user.displayName || '',
        provider: getProviderLabel(user),
        lastLoginAt: firebase.database.ServerValue.TIMESTAMP
    };
    if (customName) payload.profileName = customName;
    database.ref('settings/memberProfiles/' + user.uid).update(payload).catch(function() {});
}

// ---- 使用者按「重新確認審核狀態」時呼叫（管理員剛通過後用）----
function refreshApprovalStatus() {
    if (!currentAuthUser) {
        alert('你尚未登入。');
        return;
    }
    checkApproval(currentAuthUser); // 完成後會自動更新畫面
}

// ---- 未通過審核時，幫使用者留一筆審核申請（只留一次）----
// 寫到 pendingUsers/<uid>，規則只允許本人寫自己的那一筆。
function maybeWritePendingRequest(user) {
    if (!user || isApproved || _pendingRequestSent) return;
    _pendingRequestSent = true;
    var ref = database.ref('pendingUsers/' + user.uid);
    ref.once('value').then(function(snap) {
        if (snap.exists()) return; // 已經申請過，不要覆蓋原本的申請時間
        return ref.set({
            email: user.email || '',
            displayName: user.displayName || '',
            provider: getProviderLabel(user),
            createdAt: firebase.database.ServerValue.TIMESTAMP
        });
    }).catch(function(err) {
        console.log('送出審核申請失敗:', err);
    });
}

// ---- 寫入入口的唯一檢查點：每個寫入函式第一行先呼叫它 ----
// 回傳 true 才能繼續寫，false 就擋下並提示原因。
function requireApproved(actionName) {
    var what = actionName || '編輯';
    if (!isAuthReady) {
        alert('登入狀態確認中，請稍候再試一次。');
        return false;
    }
    if (!currentAuthUser) {
        alert('請先登入才能' + what + '。\n\n登入方式：到「帳號與同步」的「登入與審核」卡片，用 Google 登入或 Email 登入／註冊。');
        return false;
    }
    if (!isApproved) {
        alert('你的帳號還在等待管理員審核，通過後才能' + what + '。\n\n請用 LINE 告訴管理員你的 Email（' + (currentAuthUser.email || '') + '），請他到審核清單按「通過」，再按「重新確認審核狀態」。');
        return false;
    }
    return true;
}

// ---- 背景寫入的檢查點：只有「已登入且已通過審核」才能做背景寫入 ----
// 未登入／未通過時，瀏覽次數、地圖用量、自動刪除、資料遷移一律跳過，
// 而且絕對不要丟出未捕捉的錯誤（不要讓 PERMISSION_DENIED 彈窗擋住頁面）。
function canWriteBackground() {
    return isAuthReady && !!currentAuthUser && isApproved === true;
}

// ---- 瀏覽次數：只有通過審核的人才計數（取代原本每次載入就 transaction 的寫法）----
function recordPageViewIfApproved() {
    if (!canWriteBackground()) return;
    database.ref('views').transaction(function(c) {
        return (c || 0) + 1;
    }).catch(function(err) {
        console.log('瀏覽次數寫入失敗（不影響瀏覽）:', err);
    });
}

// ---- 地圖用量計數：只有通過審核的人才計數，失敗也不擋地圖載入 ----
// 用法：把 checkAndLoadMap() 裡原本「先讀用量、再 set(count+1)，失敗就彈窗中止
// 載入地圖」那一段，改成先正常載入地圖，再呼叫這個函式計數。
function countMapUsageIfApproved() {
    if (!canWriteBackground()) return;
    var now = new Date();
    var ym = now.getFullYear() + '-' + ('0' + (now.getMonth() + 1)).slice(-2);
    var ref = database.ref('settings/mapUsage/' + ym + '/count');
    ref.once('value').then(function(snap) {
        var count = (snap.val() || 0) + 1;
        return ref.set(count);
    }).catch(function(err) {
        console.log('地圖用量計數寫入失敗（不影響地圖載入）:', err);
    });
}

// ---- 依登入／審核狀態刷新整個寫入 UI ----
function refreshWriteAccess() {
    var state = 'logged-out';
    if (currentAuthUser) state = isApproved ? 'approved' : 'pending';
    document.body.setAttribute('data-auth-state', state);

    var statusLine = document.getElementById('auth-status-line');
    var userLabel = document.getElementById('auth-user-label');
    var uidLine = document.getElementById('auth-uid-line');
    var badge = document.getElementById('auth-approval-badge');
    var btnLogout = document.getElementById('btn-logout');
    var btnGoogle = document.getElementById('btn-google-login');
    var btnEmailLogin = document.getElementById('btn-email-login');
    var btnSignup = document.getElementById('btn-email-signup');

    if (statusLine) {
        if (!currentAuthUser) {
            statusLine.textContent = '未登入：目前僅可瀏覽，登入後需等待審核通過才能編輯。';
        } else if (isApproved) {
            statusLine.textContent = '已登入且已通過審核：可以新增、認領、編輯與刪除。';
        } else {
            statusLine.textContent = '已登入，等待管理員審核：目前僅可瀏覽，通過後才能編輯。';
        }
    }
    if (userLabel) {
        userLabel.textContent = currentAuthUser
            ? ('👤 ' + (currentAuthUser.displayName || currentAuthUser.email || ''))
            : '👤 尚未登入';
    }
    if (uidLine) {
        uidLine.textContent = currentAuthUser ? ('UID：' + currentAuthUser.uid) : '';
    }
    if (badge) {
        badge.textContent = !currentAuthUser ? '未登入' : (isApproved ? '✅ 已審核可編輯' : '⏳ 等待審核');
        badge.style.background = !currentAuthUser ? '#f1f5f9' : (isApproved ? '#dcfce7' : '#fef3c7');
        badge.style.color = !currentAuthUser ? '#64748b' : (isApproved ? '#166534' : '#92400e');
    }

    // 登入／登出按鈕切換（元素不存在時不做任何事，避免報錯）
    var loggedIn = !!currentAuthUser;
    if (btnLogout) btnLogout.style.display = loggedIn ? '' : 'none';
    if (btnGoogle) btnGoogle.style.display = loggedIn ? 'none' : '';
    if (btnEmailLogin) btnEmailLogin.style.display = loggedIn ? 'none' : '';
    if (btnSignup) btnSignup.style.display = loggedIn ? 'none' : '';

    // 已登入時隱藏登入表單與註冊說明，讓卡片不要過長（登出後會再顯示）
    var loginForm = document.getElementById('auth-login-form');
    if (loginForm) loginForm.style.display = loggedIn ? 'none' : '';
    var loginNote = document.getElementById('auth-login-note');
    if (loginNote) loginNote.style.display = loggedIn ? 'none' : '';
    var forgotLink = document.getElementById('auth-forgot-link');
    if (forgotLink) forgotLink.style.display = loggedIn ? 'none' : '';

    // 新增按鈕（#main-fab）：未通過審核時隱藏。
    // 這只是讓畫面不要出現按了也不能用的按鈕，真正的防線是
    // requireApproved()＋資料庫規則，就算按鈕被繞過也寫不進去。
    var fab = document.getElementById('main-fab');
    if (fab) fab.style.display = isApproved ? '' : 'none';

    // 審核清單與成員清單：只有擁有者看得到
    var approvalBox = document.getElementById('approval-list-container');
    if (approvalBox) {
        if (isOwner()) {
            approvalBox.style.display = '';
            refreshApprovalList();
        } else {
            approvalBox.style.display = 'none';
        }
    }
    var memberBox = document.getElementById('member-list-container');
    if (memberBox) {
        if (isOwner()) {
            memberBox.style.display = '';
            refreshMemberList();
        } else {
            memberBox.style.display = 'none';
        }
    }
    if (typeof updateImgbbSyncStatusUI === 'function') updateImgbbSyncStatusUI();
    if (typeof updateCloudinarySyncStatusUI === 'function') updateCloudinarySyncStatusUI();
    if (typeof updateVisionSyncStatusUI === 'function') updateVisionSyncStatusUI();
    if (typeof repairShortUrlMushroomCoordsOnce === 'function' && typeof dataList !== 'undefined') repairShortUrlMushroomCoordsOnce(dataList);
}

// ---- 審核清單（只有擁有者可以讀取，見 database.rules.json）----
function refreshApprovalList() {
    var listEl = document.getElementById('approval-list');
    if (!listEl) return;
    if (!isOwner()) {
        listEl.innerHTML = '';
        return;
    }
    listEl.innerHTML = '<div style="font-size:12px;color:#64748b;">載入中…</div>';
    database.ref('pendingUsers').once('value').then(function(snap) {
        var val = snap.val() || {};
        var uids = Object.keys(val);
        if (uids.length === 0) {
            listEl.innerHTML = '<div style="font-size:12px;color:#64748b;">目前沒有等待審核的申請。</div>';
            return;
        }
        var html = '';
        uids.forEach(function(uid) {
            var p = val[uid] || {};
            var when = p.createdAt ? new Date(p.createdAt).toLocaleString('zh-TW') : '';
            html += '<div style="border:1px solid #e2e8f0;border-radius:10px;padding:8px 10px;margin-bottom:8px;">'
                + '<div style="font-size:13px;font-weight:700;">' + escapeHtml(p.displayName || p.email || uid) + '</div>'
                + '<div style="font-size:12px;color:#64748b;">' + escapeHtml(p.email || '') + ' · ' + escapeHtml(p.provider || '') + ' · ' + escapeHtml(when) + '</div>'
                + '<div style="font-size:11px;color:#94a3b8;word-break:break-all;">UID：' + escapeHtml(uid) + '</div>'
                + '<div style="margin-top:6px;display:flex;gap:6px;">'
                + '<button type="button" onclick="approveUser(\'' + uid + '\')" style="background:#16a34a;color:#fff;border:none;border-radius:8px;padding:5px 12px;font-size:12px;font-weight:700;cursor:pointer;">通過</button>'
                + '<button type="button" onclick="rejectUser(\'' + uid + '\')" style="background:#fff;border:1px solid #fecaca;color:#dc2626;border-radius:8px;padding:5px 12px;font-size:12px;font-weight:700;cursor:pointer;">拒絕</button>'
                + '</div></div>';
        });
        listEl.innerHTML = html;
    }).catch(function(err) {
        console.log('讀取審核清單失敗:', err);
        listEl.innerHTML = '<div style="font-size:12px;color:#dc2626;">讀取失敗，請按「重新整理」再試一次。</div>';
    });
}

// ---- 擁有者按「通過」：寫入 approvedUsers，同步成員資料，並從待審核清單移除 ----
function approveUser(uid) {
    if (!isOwner()) {
        alert('只有管理員可以審核。');
        return;
    }
    if (!uid) return;
    database.ref('pendingUsers/' + uid).once('value').catch(function() { return null; }).then(function(pendingSnap) {
        var p = pendingSnap && pendingSnap.val() ? pendingSnap.val() : null;
        return database.ref('approvedUsers/' + uid).set(true).then(function() {
            var meta = { approvedAt: firebase.database.ServerValue.TIMESTAMP };
            if (p) {
                if (p.email) meta.email = p.email;
                if (p.displayName) meta.displayName = p.displayName;
                if (p.provider) meta.provider = p.provider;
                if (p.createdAt) meta.createdAt = p.createdAt;
            }
            return database.ref('settings/memberProfiles/' + uid).update(meta).catch(function() {});
        }).then(function() {
            return database.ref('pendingUsers/' + uid).remove();
        });
    }).then(function() {
        alert('已通過審核，對方重新整理頁面（或按「重新確認審核狀態」）後即可編輯。');
        refreshApprovalList();
        refreshMemberList();
    }).catch(function(err) {
        alert('審核失敗：' + err.message);
    });
}

// ---- 擁有者按「拒絕」：從待審核清單移除（對方下次登入會自動重新送出申請）----
function rejectUser(uid) {
    if (!isOwner()) {
        alert('只有管理員可以審核。');
        return;
    }
    if (!uid || !confirm('確定要拒絕這位使用者的申請嗎？對方將維持僅可瀏覽，之後可再重新申請。')) return;
    database.ref('pendingUsers/' + uid).remove().then(function() {
        return database.ref('approvedUsers/' + uid).remove();
    }).then(function() {
        refreshApprovalList();
        refreshMemberList();
    }).catch(function(err) {
        alert('拒絕失敗：' + err.message);
    });
}

// ---- 成員清單（僅擁有者可見）：列出已通過審核的所有成員 ----
function refreshMemberList() {
    var listEl = document.getElementById('member-list');
    var countEl = document.getElementById('member-list-count');
    if (!listEl) return;
    if (!isOwner()) {
        listEl.innerHTML = '';
        if (countEl) countEl.textContent = '共 0 位成員';
        return;
    }
    listEl.innerHTML = '<div style="font-size:12px;color:#64748b;">載入中…</div>';
    Promise.all([
        database.ref('approvedUsers').once('value'),
        database.ref('settings/memberProfiles').once('value').catch(function() { return null; })
    ]).then(function(results) {
        var approvedMap = (results[0] && results[0].val()) || {};
        var profilesMap = (results[1] && results[1].val()) || {};
        var uids = Object.keys(approvedMap).filter(function(uid) {
            return approvedMap[uid] === true;
        });
        if (countEl) countEl.textContent = '共 ' + uids.length + ' 位成員';
        if (uids.length === 0) {
            listEl.innerHTML = '<div style="font-size:12px;color:#64748b;">目前尚無已審核成員。</div>';
            return;
        }
        uids.sort(function(a, b) {
            var aOwner = OWNER_UIDS.indexOf(a) !== -1 ? 1 : 0;
            var bOwner = OWNER_UIDS.indexOf(b) !== -1 ? 1 : 0;
            if (aOwner !== bOwner) return bOwner - aOwner;
            var pa = profilesMap[a] || {};
            var pb = profilesMap[b] || {};
            var ta = pa.lastLoginAt || pa.approvedAt || 0;
            var tb = pb.lastLoginAt || pb.approvedAt || 0;
            if (ta !== tb) return tb - ta;
            return a.localeCompare(b);
        });
        var html = '<div class="member-list-grid">';
        uids.forEach(function(uid) {
            var p = profilesMap[uid] || {};
            var isOwnerUid = OWNER_UIDS.indexOf(uid) !== -1;
            var isSelf = currentAuthUser && currentAuthUser.uid === uid;
            var primaryName = p.profileName || p.displayName || p.email || (isSelf && (currentAuthUser.displayName || currentAuthUser.email)) || '未記錄名稱';
            var subParts = [];
            if (p.profileName && p.displayName && p.profileName !== p.displayName) subParts.push(p.displayName);
            if (p.email) subParts.push(p.email);
            if (p.provider) subParts.push(p.provider);
            if (p.lastLoginAt) subParts.push('最後登入：' + new Date(p.lastLoginAt).toLocaleString('zh-TW'));
            else if (p.approvedAt) subParts.push('審核通過：' + new Date(p.approvedAt).toLocaleString('zh-TW'));
            var metaText = subParts.length > 0
                ? subParts.join(' · ')
                : '尚未同步帳號資訊（對方下次登入時自動補齊）';

            html += '<div class="member-item">'
                + '<div class="member-item-head">'
                + '<div class="member-item-name">' + escapeHtml(primaryName) + (isSelf ? ' <span class="member-self-tag">（你）</span>' : '') + '</div>'
                + '<span class="member-role-badge' + (isOwnerUid ? ' owner' : '') + '">' + (isOwnerUid ? '👑 管理員' : '✅ 已審核') + '</span>'
                + '</div>'
                + '<div class="member-item-meta">' + escapeHtml(metaText) + '</div>'
                + '<div class="member-item-uid">UID：' + escapeHtml(uid) + '</div>';
            if (!isOwnerUid) {
                html += '<div class="member-item-actions">'
                    + '<button type="button" class="settings-btn settings-btn-sm member-btn-revoke" onclick="revokeMember(\'' + escapeHtml(uid) + '\')">移除編輯權限</button>'
                    + '</div>';
            }
            html += '</div>';
        });
        html += '</div>';
        listEl.innerHTML = html;
    }).catch(function(err) {
        console.log('讀取成員清單失敗:', err);
        if (countEl) countEl.textContent = '讀取失敗';
        listEl.innerHTML = '<div style="font-size:12px;color:#dc2626;">讀取成員清單失敗，請確認 Firebase 規則允許管理員讀取 approvedUsers，或按「重新整理」再試一次。</div>';
    });
}

// ---- 擁有者移除成員編輯權限（從 approvedUsers 移除）----
function revokeMember(uid) {
    if (!isOwner()) {
        alert('只有管理員可以管理成員權限。');
        return;
    }
    if (!uid) return;
    if (OWNER_UIDS.indexOf(uid) !== -1) {
        alert('無法移除管理員帳號的權限。');
        return;
    }
    if (!confirm('確定要移除這位成員的編輯權限嗎？\n\n移除後對方將變為僅可瀏覽，下次登入需重新等待審核。')) return;
    database.ref('approvedUsers/' + uid).remove().then(function() {
        refreshMemberList();
        refreshApprovalList();
    }).catch(function(err) {
        alert('移除失敗：' + err.message);
    });
}

// ---- 登入狀態的唯一入口：登入、登出、重新整理頁面都會跑這裡 ----
auth.onAuthStateChanged(function(user) {
    currentAuthUser = user || null;
    isApproved = false;
    isAuthReady = true;
    _pendingRequestSent = false;
    authDebugLog('登入狀態：' + (user ? ('已登入 ' + (user.email || user.uid)) : '未登入'));
    refreshWriteAccess(); // 先更新畫面（登入／登出按鈕、狀態文字）
    if (user) {
        checkApproval(user); // 查審核狀態，查完會再更新一次畫面
    }
});


    let dataList = [];
    let postcardList = [];
    let landmarkList = []; 
    let currentMode = 'mushroom'; 
    let currentClaimingId = null;
    let currentEditingTimeId = null;
    let currentEditingType = 'mushroom'; 

    let currentSyncId = '';
    let cloudFavorites = [];
    let cloudPcFav = []; // 我的最愛（獨立於已收藏）
    let sgGroupNotes = {}; // 特殊金盆活動群組的獨立說明（settings/sgGroupNotes，key 為活動名稱）
    let favoritesListenerRef = null;
    let favPcListenerRef = null;
    let sgLastListenerRef = null;
    let calEventsListenerRef = null;
    
    let collapsedGroups = new Set();
    let knownPostcardGroups = new Set(); 
    let knownMushroomGroups = new Set();
    let knownLandmarkGroups = new Set();

    // 活動與期間資訊收折（已儲存的期間資訊預設收起，點擊標題列展開）
    window.toggleSgFieldsCollapse = function(prefix) {
        const body = document.getElementById(prefix + '-sg-fields-body');
        if (!body) return;
        setSgFieldsCollapsed(prefix, body.style.display !== 'none');
    };

    window.setSgFieldsCollapsed = function(prefix, collapsed) {
        const body = document.getElementById(prefix + '-sg-fields-body');
        const arrow = document.getElementById(prefix + '-sg-collapse-arrow');
        const summary = document.getElementById(prefix + '-sg-collapse-summary');
        if (body) body.style.display = collapsed ? 'none' : 'flex';
        if (arrow) arrow.textContent = collapsed ? '▶' : '▼';
        if (summary) summary.textContent = collapsed ? buildSgFieldsSummary(prefix) : '';
    };

    function buildSgFieldsSummary(prefix) {
        const val = (suffix) => { const el = document.getElementById(prefix + suffix); return el ? el.value.trim() : ''; };
        const parts = [];
        const act = val('-sg-activity');
        if (act) parts.push(act);
        const type = val('-sg-type');
        if (type === '期間') {
            const s = val('-sg-start').slice(0, 10);
            const e = val('-sg-end').slice(0, 10);
            parts.push((s || e) ? `${s || '?'} ~ ${e || '?'}` : '期間');
        } else if (type) {
            parts.push(type);
        }
        const cd = val('-sg-cooldown');
        const cdCustom = val('-sg-cooldown-custom');
        const cdLabels = { '1': '1天', '7': '7天', '14': '14天', '30': '一個月', 'yearly_jan1': '一年一次', 'once': '限領一次' };
        if (cd === 'custom' && cdCustom) parts.push(cdCustom + '天可領');
        else if (cdLabels[cd]) parts.push(cdLabels[cd]);
        return parts.join(' · ');
    }

    const PUSH_CHARS = '-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz';
    function getCreatedAt(id) {
        let time = 0;
        for (let i = 0; i < 8; i++) { time = time * 64 + PUSH_CHARS.indexOf(id.charAt(i)); }
        return time || Date.now();
    }

    function switchTab(tab) {
        currentMode = tab;
        localStorage.setItem('pikmin_active_tab', tab);
        window.scrollTo({ top: 0, behavior: 'smooth' });

        document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
        const navEl = document.getElementById('nav-' + tab);
        if (navEl) navEl.classList.add('active');

        document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));
        document.getElementById('view-' + tab).classList.add('active');
        document.body.classList.toggle('map-tab-active', tab === 'map');

        if(tab === 'settings' || tab === 'cloud' || tab === 'ocr' || tab === 'map' || tab === 'coco' || tab === 'family') {
            document.getElementById('main-fab').style.display = 'none';
        } else {
            // 未通過審核時不顯示新增按鈕（refreshWriteAccess() 同步控制）
            document.getElementById('main-fab').style.display = (typeof isApproved !== 'undefined' && isApproved) ? 'flex' : 'none';
        }
        if ((tab === 'cloud' || tab === 'ocr') && !navEl) {
            const setNav = document.getElementById('nav-settings');
            if (setNav) setNav.classList.add('active');
        }
        if (tab === 'coco') {
            const gbNav = document.getElementById('nav-goldbasin');
            if (gbNav) gbNav.classList.add('active');
            if (typeof window.renderCocoView === 'function') {
                window.renderCocoView();
            }
        }
        if (tab === 'family') {
            const gbNav = document.getElementById('nav-goldbasin');
            if (gbNav) gbNav.classList.add('active');
            if (typeof window.renderFamilyView === 'function') {
                window.renderFamilyView();
            }
        }
        if (tab === 'ocr' && typeof window.initOcrToolIfNeeded === 'function') {
            window.initOcrToolIfNeeded();
        }
        
        if (tab === 'map') {
            document.body.style.overflow = 'hidden'; // 防止地圖頁面滾動
            if (typeof checkAndLoadMap === 'function') {
                checkAndLoadMap();
            } else if (mapInstance && (postcardList.length > 0 || dataList.length > 0 || landmarkList.length > 0)) {
                updateMapMarkers();
            }
            if (window._mapMarkersDirty && mapInstance && typeof updateMapMarkers === 'function') {
                window._mapMarkersDirty = false;
                updateMapMarkers();
            }
        } else {
            document.body.style.overflow = ''; // 恢復滾動
        }
        if (tab === 'landmark' && typeof renderLandmarks === 'function') {
            renderLandmarks();
        }
        updateView();
    }


        window.toggleRoutePanel = function() {
        const panel = document.getElementById('route-panel');
        if (panel.style.display === 'none' || panel.style.display === '') {
            panel.style.display = 'block';
            
            panel.style.left = '0px';
            
            setTimeout(() => {
                const rect = panel.getBoundingClientRect();
                if (rect.right > window.innerWidth) {
                    const overflowRight = rect.right - window.innerWidth + 10;
                    panel.style.left = '-' + overflowRight + 'px';
                }
                
                const newRect = panel.getBoundingClientRect();
                if (newRect.left < 0) {
                    const overflowLeft = -newRect.left + 10;
                    panel.style.left = (parseFloat(panel.style.left) + overflowLeft) + 'px';
                }
            }, 0);
        } else {
            panel.style.display = 'none';
        }
    };

    window.toggleRouteDrawMode = function() {
        window.isRouteDrawMode = !window.isRouteDrawMode;
        updateRouteStatus();
    };

    window.clearCurrentRoute = function() {
        window.currentCloudRoute = null;
        if (routePolyline) {
            routePolyline.setMap(null);
            routePolyline = null;
        }
        if (typeof routeMarkers !== 'undefined') {
            routeMarkers.forEach(m => m.map = null);
            routeMarkers = [];
        }
        routeCoordinates = [];
        updateRouteStatus();
    };

    window.addPointToRoute = function(pt) {
        routeCoordinates.push(pt);
        updateRouteStatus();
    };

    function updateRouteStatus() {
        // UI updates
        const st = document.getElementById('current-route-status');
        if (st) {
            st.innerText = routeCoordinates.length === 0 ? (window.isRouteDrawMode ? '請點擊地圖連線' : '0 節點') : `${routeCoordinates.length} 節點`;
        }
        const titleEl = document.getElementById('current-route-title');
        if (titleEl) {
            if (window.currentCloudRoute) {
                titleEl.innerText = window.currentCloudRoute.name || '未命名';
            } else {
                titleEl.innerText = routeCoordinates.length > 0 ? '本機/未儲存' : '無';
            }
        }
        
        const btnRename = document.getElementById('btn-cloud-rename');
        const btnDelete = document.getElementById('btn-cloud-delete');
        const btnSave = document.getElementById('btn-cloud-save');
        const btnDownload = document.getElementById('btn-route-download');
        
        if (btnRename && btnDelete && btnSave && btnDownload) {
            const hasRoute = routeCoordinates.length > 0;
            btnDownload.disabled = !hasRoute;
            
            let canEdit = false;
            if (window.currentCloudRoute) {
                const myName = localStorage.getItem('pikmin_custom_name') || 'unknown';
                const r = window.currentCloudRoute;
                canEdit = (!r.uploaderId || r.uploaderId === 'unknown' || r.uploaderId === myName);
            }
            
            if (window.currentCloudRoute) {
                if (canEdit) {
                    btnRename.disabled = false;
                    btnDelete.disabled = false;
                    btnSave.disabled = false;
                    btnSave.innerText = '☁️ 更新至雲端';
                    btnSave.onclick = updateRouteToCloud;
                } else {
                    btnRename.disabled = true;
                    btnDelete.disabled = true;
                    btnSave.disabled = false;
                    btnSave.innerText = '☁️ 另存新分享';
                    btnSave.onclick = saveRouteToCloud;
                }
            } else {
                btnRename.disabled = true;
                btnDelete.disabled = true;
                if (hasRoute) {
                    btnSave.disabled = false;
                    btnSave.innerText = '☁️ 分享至雲端';
                    btnSave.onclick = saveRouteToCloud;
                } else {
                    btnSave.disabled = true;
                    btnSave.innerText = '☁️ 分享至雲端';
                }
            }
        }
        
        // draw mode button text
        const drawBtn = document.getElementById('route-draw-btn');
        if (drawBtn) {
            if (window.isRouteDrawMode) {
                drawBtn.innerHTML = '🖍️ 結束編輯<br><span style="font-size:10px;font-weight:normal;color:#64748b;">(停止連線)</span>';
                drawBtn.style.background = '#e0f2fe';
            } else {
                drawBtn.innerHTML = '🖍️ 開始在地圖上<br><span style="font-size:10px;font-weight:normal;color:#64748b;">點擊連線</span>';
                drawBtn.style.background = '#f8fafc';
            }
        }
        
        if (routePolyline) {
            routePolyline.setMap(null);
        }
        
        if (typeof routeMarkers !== 'undefined') {
            routeMarkers.forEach(m => m.map = null);
            routeMarkers = [];
        }
        
        if (routeCoordinates.length > 1 && mapInstance) {
            routePolyline = new google.maps.Polyline({
                path: routeCoordinates,
                geodesic: true,
                strokeColor: '#ec4899',
                strokeOpacity: 0.8,
                strokeWeight: 4,
                map: mapInstance
            });
        }
        
        if (routeCoordinates.length > 0 && mapInstance && google && google.maps && google.maps.marker) {
            routeCoordinates.forEach((pt, index) => {
                const num = index + 1;
                const div = document.createElement('div');
                div.style.background = '#ec4899';
                div.style.color = '#fff';
                div.style.borderRadius = '50%';
                div.style.width = '20px';
                div.style.height = '20px';
                div.style.display = 'flex';
                div.style.alignItems = 'center';
                div.style.justifyContent = 'center';
                div.style.fontSize = '11px';
                div.style.fontWeight = 'bold';
                div.style.border = '2px solid white';
                div.style.boxShadow = '0 1px 3px rgba(0,0,0,0.4)';
                div.style.cursor = 'default';
                div.innerText = num;
                
                const marker = new google.maps.marker.AdvancedMarkerElement({
                    map: mapInstance,
                    position: { lat: pt.lat, lng: pt.lng },
                    content: div,
                    title: pt.name || '節點 ' + num
                });
                
                routeMarkers.push(marker);
            });
        }
    }

    window.downloadCurrentRoute = function() {
        if (routeCoordinates.length === 0) return alert('沒有可下載的路徑點！請先上傳或在地圖上點擊建立。');
        const format = document.getElementById('route-export-format') ? document.getElementById('route-export-format').value : 'gpx';
        let filename = 'route';
        if (window.currentCloudRoute && window.currentCloudRoute.name) {
            filename = window.currentCloudRoute.name;
        } else if (routeCoordinates.length > 0 && routeCoordinates[0].name && routeCoordinates[0].name !== '節點') {
            filename = routeCoordinates[0].name;
        }
        exportRouteData(routeCoordinates, format, filename);
    };

    window.handleRouteUpload = function(event) {
        if (!requireApproved('分享')) return;
        clearCurrentRoute();
        const file = event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(e) {
            const content = e.target.result;
            const ext = file.name.split('.').pop().toLowerCase();
            let parsedCoords = [];
            
            if (ext === 'gpx' || ext === 'kml' || ext === 'xml') {
                const parser = new DOMParser();
                const doc = parser.parseFromString(content, 'text/xml');
                const isGpx = ext === 'gpx' || (ext === 'xml' && doc.querySelector('gpx') !== null);
                let pts = isGpx ? doc.querySelectorAll('trkpt') : doc.querySelectorAll('Point');
                if (isGpx && pts.length === 0) pts = doc.querySelectorAll('rtept');
                if (isGpx && pts.length === 0) pts = doc.querySelectorAll('wpt');
                pts.forEach(pt => {
                    if (isGpx) {
                        const lat = parseFloat(pt.getAttribute('lat'));
                        const lon = parseFloat(pt.getAttribute('lon'));
                        if (!isNaN(lat) && !isNaN(lon)) parsedCoords.push({ lat, lng: lon });
                    } else {
                        const coordsStr = pt.querySelector('coordinates');
                        if (coordsStr) {
                            const [lon, lat] = coordsStr.textContent.trim().split(',');
                            if (lon && lat) parsedCoords.push({ lat: parseFloat(lat), lng: parseFloat(lon) });
                        }
                    }
                });
            } else if (ext === 'json') {
                try {
                    const arr = JSON.parse(content);
                    if (Array.isArray(arr)) {
                        arr.forEach(item => {
                            if (item.lat && item.lng) parsedCoords.push({ lat: parseFloat(item.lat), lng: parseFloat(item.lng) });
                        });
                    }
                } catch(e) {}
            } else if (ext === 'csv' || ext === 'txt') {
                const lines = content.split('\n');
                lines.forEach(line => {
                    const match = line.match(/(-?\d+\.\d+)[\s,]+(-?\d+\.\d+)/);
                    if (match) {
                        let v1 = parseFloat(match[1]);
                        let v2 = parseFloat(match[2]);
                        if (v1 > -90 && v1 < 90 && v2 > -180 && v2 < 180) {
                            parsedCoords.push({ lat: v1, lng: v2 });
                        } else if (v2 > -90 && v2 < 90 && v1 > -180 && v1 < 180) {
                            parsedCoords.push({ lat: v2, lng: v1 });
                        }
                    }
                });
            }
            
            if (parsedCoords.length > 0) {
                routeCoordinates = parsedCoords;
                
                // Prompt for name and immediately upload!
                const defaultName = file.name.replace(/\.[^/.]+$/, "");
                const name = prompt('請為這條路線命名，以便立即上傳雲端：', defaultName);
                if (name !== null && name.trim() !== '') {
                    // Upload to Firebase
                    const gpxDataStr = window.generateGpxData ? window.generateGpxData() : ''; 
                    // Wait, we can manually generate minimal GPX if generateGpxData is not extracted:
                    let gpx = '<?xml version="1.0" encoding="UTF-8"?>\n';
                    gpx += '<gpx version="1.1" creator="Pikmin Tracker">\n';
                    gpx += `  <trk>\n    <name>${escapeHtml(name.trim())}</name>\n    <trkseg>\n`;
                    for (const pt of routeCoordinates) {
                        gpx += `      <trkpt lat="${pt.lat}" lon="${pt.lng}"></trkpt>\n`;
                    }
                    gpx += '    </trkseg>\n  </trk>\n</gpx>';

                    if (routesRef && typeof routesRef.push === 'function') {
                        const newRef = routesRef.push({
                            name: name.trim(),
                            gpxData: gpx,
                            nodeCount: routeCoordinates.length,
                            timestamp: Date.now(),
                            uploaderId: localStorage.getItem('pikmin_custom_name') || 'unknown'
                        });
                        window.currentCloudRoute = {
                            key: newRef.key,
                            name: name.trim(),
                            uploaderId: localStorage.getItem('pikmin_custom_name') || 'unknown'
                        };
                        alert('檔案已成功上傳至雲端！');
                    }
                } else {
                    alert('未命名，檔案僅在本機顯示，尚未上傳至雲端。');
                }
                
                updateRouteStatus();
                // move map
                if (mapInstance && routeCoordinates[0]) {
                    mapInstance.setCenter(routeCoordinates[0]);
                }
            } else {
                alert('無法從檔案中讀取有效的座標資料');
            }
        };
        reader.readAsText(file);
        event.target.value = '';
    };
 cloudRoutes = [];
    
    // Subscribe to cloud routes
    const routesRef = dbRef('routes');
    if (routesRef && typeof routesRef.on === 'function') {
        routesRef.on('value', snap => {
            cloudRoutes = [];
            snap.forEach(child => {
                const data = child.val();
                if (data && typeof data === 'object') {
                    cloudRoutes.push({ key: child.key, ...data });
                }
            });
            renderCloudRoutes();
        });
    }

    function renderCloudRoutes() {
        const select = document.getElementById('cloud-route-select');
        if (!select) return;
        
        if (cloudRoutes.length === 0) {
            select.innerHTML = '<option value="">-- 目前無雲端路線 --</option>';
            return;
        }
        
        cloudRoutes.sort((a,b) => (b.timestamp || 0) - (a.timestamp || 0));
        
        let html = '<option value="">-- 選擇雲端路線 --</option>';
        cloudRoutes.forEach(r => {
            let count = r.nodeCount;
            if (!count && r.gpxData) {
                const match = r.gpxData.match(/<trkpt/g);
                count = match ? match.length : 0;
            }
            const countStr = count ? ` (${count} 節點)` : '';
            const titleFull = (r.name || '未命名') + countStr;
            html += `<option value="${r.key}">${escapeHtml(titleFull)}</option>`;
        });
        select.innerHTML = html;
    }
    
    window.loadSelectedCloudRoute = function() {
        const select = document.getElementById('cloud-route-select');
        if (!select) return;
        const key = select.value;
        if (!key) {
            alert('請先在左側下拉選單選擇路線！');
            return;
        }
        loadCloudRoute(key);
    };
    
    window.startNewRoute = function() {
        clearCurrentRoute();
        window.isRouteDrawMode = true;
        const drawBtn = document.getElementById('route-draw-btn');
        if (drawBtn) {
            drawBtn.style.background = '#e0f2fe';
        }
        updateRouteStatus();
    };

    window.exportRouteData = function(coords, format, filename) {
        if (!coords || coords.length === 0) return alert('沒有可下載的路徑點！');
        let data = '';
        let mime = 'text/plain';
        
        if (format === 'gpx') {
            data = '<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Pikmin Tracker">\n  <trk>\n    <name>' + escapeHtml(filename) + '</name>\n    <trkseg>\n';
            for (const pt of coords) {
                data += `      <trkpt lat="${pt.lat}" lon="${pt.lng}">\n`;
                if (pt.name) data += `        <name>${escapeHtml(pt.name)}</name>\n`;
                data += `      </trkpt>\n`;
            }
            data += '    </trkseg>\n  </trk>\n</gpx>';
            mime = 'application/gpx+xml';
        } else if (format === 'kml') {
            data = '<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2">\n  <Document>\n    <name>' + escapeHtml(filename) + '</name>\n    <Placemark>\n      <name>Route</name>\n      <LineString>\n        <coordinates>\n';
            for (const pt of coords) {
                data += `${pt.lng},${pt.lat},0 `;
            }
            data += '\n        </coordinates>\n      </LineString>\n    </Placemark>\n  </Document>\n</kml>';
            mime = 'application/vnd.google-earth.kml+xml';
        } else if (format === 'json') {
            data = JSON.stringify(coords, null, 2);
            mime = 'application/json';
        } else if (format === 'csv') {
            data = 'lat,lng,name\n';
            for (const pt of coords) {
                data += `${pt.lat},${pt.lng},${pt.name || ''}\n`;
            }
            mime = 'text/csv';
        } else if (format === 'txt') {
            data = '';
            for (const pt of coords) {
                data += `${pt.lat}, ${pt.lng}\n`;
            }
            mime = 'text/plain';
        }
        
        const blob = new Blob([data], {type: mime});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename + '.' + format;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    
    window.updateRouteToCloud = function() {
        if (!requireApproved('分享')) return;
        if (routeCoordinates.length === 0) return alert('目前畫面沒有路線！');
        if (!window.currentCloudRoute) return;
        const key = window.currentCloudRoute.key;
        
        let gpx = '<?xml version="1.0" encoding="UTF-8"?>\n';
        gpx += '<gpx version="1.1" creator="Pikmin Tracker">\n';
        gpx += `  <trk>\n    <name>${escapeHtml(window.currentCloudRoute.name)}</name>\n    <trkseg>\n`;
        for (const pt of routeCoordinates) {
            gpx += `      <trkpt lat="${pt.lat}" lon="${pt.lng}">\n`;
            if (pt.name) gpx += `        <name>${escapeHtml(pt.name)}</name>\n`;
            gpx += `      </trkpt>\n`;
        }
        gpx += '    </trkseg>\n  </trk>\n</gpx>';
        
        dbRef('routes/' + key).update({
            gpxData: gpx,
            nodeCount: routeCoordinates.length,
            timestamp: Date.now()
        });
        alert('雲端路線已成功更新覆蓋！');
    };

    window.saveRouteToCloud = function() {
        if (!requireApproved('分享')) return;
        if (routeCoordinates.length === 0) return alert('目前畫面沒有路線！請先建立或上傳路線。');
        
        const name = prompt('請為這條路線命名以分享至雲端 (例如：台北車站種花路線)：');
        if (!name || name.trim() === '') return;
        
        let gpx = '<?xml version="1.0" encoding="UTF-8"?>\n';
        gpx += '<gpx version="1.1" creator="Pikmin Tracker">\n';
        gpx += `  <trk>\n    <name>${escapeHtml(name.trim())}</name>\n    <trkseg>\n`;
        for (const pt of routeCoordinates) {
            gpx += `      <trkpt lat="${pt.lat}" lon="${pt.lng}">\n`;
            if (pt.name) gpx += `        <name>${escapeHtml(pt.name)}</name>\n`;
            gpx += `      </trkpt>\n`;
        }
        gpx += '    </trkseg>\n  </trk>\n</gpx>';
        
        if (routesRef && typeof routesRef.push === 'function') {
            const newRef = routesRef.push({
                name: name.trim(),
                gpxData: gpx,
                nodeCount: routeCoordinates.length,
                timestamp: Date.now(),
                uploaderId: localStorage.getItem('pikmin_custom_name') || 'unknown'
            });
            window.currentCloudRoute = {
                key: newRef.key,
                name: name.trim(),
                uploaderId: localStorage.getItem('pikmin_custom_name') || 'unknown'
            };
            updateRouteStatus();
            alert('路線已成功分享至雲端！');
        }
    };

    window.loadCloudRoute = function(key) {
        const route = cloudRoutes.find(r => r.key === key);
        if (!route || !route.gpxData) return;
        clearCurrentRoute(); 
        window.currentCloudRoute = route;
        
        const parser = new DOMParser();
        const doc = parser.parseFromString(route.gpxData, 'text/xml');
        let coords = [];
        const trkpts = doc.querySelectorAll('trkpt, rtept, wpt');
        trkpts.forEach(pt => {
            const lat = parseFloat(pt.getAttribute('lat'));
            const lng = parseFloat(pt.getAttribute('lon'));
            if (!isNaN(lat) && !isNaN(lng)) {
                let name = '節點';
                const nameNode = pt.querySelector('name');
                if (nameNode) name = nameNode.textContent;
                coords.push({lat, lng, name});
            }
        });
        
        if (coords.length > 0) {
            // Do not call clearCurrentRoute here because it nullifies currentCloudRoute!
            if (routePolyline) routePolyline.setMap(null);
            if (typeof routeMarkers !== 'undefined') {
                routeMarkers.forEach(m => m.map = null);
                routeMarkers = [];
            }
            routeCoordinates = coords;
            updateRouteStatus();
            
            if (mapInstance && typeof google !== 'undefined') {
                const bounds = new google.maps.LatLngBounds();
                coords.forEach(c => bounds.extend(c));
                mapInstance.fitBounds(bounds);
            }
        }
    };

    window.downloadCloudRoute = function(key) {
        const route = cloudRoutes.find(r => r.key === key);
        if (!route || !route.gpxData) return;
        
        const parser = new DOMParser();
        const doc = parser.parseFromString(route.gpxData, 'text/xml');
        let coords = [];
        const trkpts = doc.querySelectorAll('trkpt, rtept, wpt');
        trkpts.forEach(pt => {
            const lat = parseFloat(pt.getAttribute('lat'));
            const lng = parseFloat(pt.getAttribute('lon'));
            if (!isNaN(lat) && !isNaN(lng)) {
                let name = '節點';
                const nameNode = pt.querySelector('name');
                if (nameNode) name = nameNode.textContent;
                coords.push({lat, lng, name});
            }
        });
        
        const format = document.getElementById('route-export-format') ? document.getElementById('route-export-format').value : 'gpx';
        exportRouteData(coords, format, route.name || 'route');
    };

    window.renameCloudRoute = function(key, currentName) {
        if (!requireApproved('編輯')) return;
        const newName = prompt('請輸入新的路線名稱：', currentName);
        if (newName !== null && newName.trim() !== '' && newName.trim() !== currentName) {
            dbRef('routes/' + key).update({ name: newName.trim() });
        }
    };

    
    window.renameCurrentCloudRoute = function() {
        if (!requireApproved('編輯')) return;
        if (!window.currentCloudRoute) return;
        const key = window.currentCloudRoute.key;
        const currentName = window.currentCloudRoute.name;
        const newName = prompt('請輸入新的路線名稱：', currentName);
        if (newName !== null && newName.trim() !== '' && newName.trim() !== currentName) {
            dbRef('routes/' + key).update({ name: newName.trim() });
            window.currentCloudRoute.name = newName.trim();
            updateRouteStatus();
        }
    };

    window.deleteCurrentCloudRoute = function() {
        if (!requireApproved('刪除')) return;
        if (!window.currentCloudRoute) return;
        const key = window.currentCloudRoute.key;
        if (confirm('確定要刪除這條分享的路線嗎？')) {
            dbRef('routes/' + key).remove();
            clearCurrentRoute();
        }
    };

    window.deleteCloudRoute = function(key) {
        if (!requireApproved('刪除')) return;
        if (confirm('確定要刪除這條分享的路線嗎？')) {
            dbRef('routes/' + key).remove();
        }
    };
    function goToMapCoords(coords) {
        const match = coords.match(/(-?\d+(?:\.\d+)?)(?:[\s,，]+)(-?\d+(?:\.\d+)?)/);
        if (!match) { alert('座標格式無法識別'); return; }
        const lat = parseFloat(match[1]);
        const lng = parseFloat(match[2]);
        switchTab('map');
        // 等地圖載入完成再移動視觓
        const waitAndGo = () => {
            if (mapInstance) {
                mapInstance.setCenter({ lat, lng });
                mapInstance.setZoom(15);
            } else {
                setTimeout(waitAndGo, 300);
            }
        };
        setTimeout(waitAndGo, 200);
    }

    function extractCoordsFromAnyText(raw) {
        let s = String(raw || '').trim();
        if (!s) return '';
        try {
            if (/%[0-9A-Fa-f]{2}/.test(s)) s = decodeURIComponent(s);
        } catch (e) {}
        // 支援 Google Maps URL 常見座標格式：!3dLAT!4dLNG、@LAT,LNG、q=LAT,LNG、ll=LAT,LNG
        const m3d = s.match(/!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/);
        if (m3d) return `${m3d[1]}, ${m3d[2]}`;
        const mAt = s.match(/@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/);
        if (mAt) return `${mAt[1]}, ${mAt[2]}`;
        const mQ = s.match(/[?&](?:q|ll|query|destination)=(-?\d{1,2}\.\d+)(?:%2C|,|\s|\+)+(-?\d{1,3}\.\d+)/i);
        if (mQ) return `${mQ[1]}, ${mQ[2]}`;
        // 支援度分秒格式（例如 24°24'08.2"N 104°18'51.7"W）
        const mDms = s.match(/(\d{1,2})°(\d{1,2})'(\d{1,2}(?:\.\d+)?)"?\s*([NS])[\s,]+(\d{1,3})°(\d{1,2})'(\d{1,2}(?:\.\d+)?)"?\s*([EW])/i);
        if (mDms) {
            let lat = parseFloat(mDms[1]) + parseFloat(mDms[2]) / 60 + parseFloat(mDms[3]) / 3600;
            if (mDms[4].toUpperCase() === 'S') lat = -lat;
            let lng = parseFloat(mDms[5]) + parseFloat(mDms[6]) / 60 + parseFloat(mDms[7]) / 3600;
            if (mDms[8].toUpperCase() === 'W') lng = -lng;
            if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
                return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
            }
        }
        // 純經緯度（限定合法範圍避免誤抓一般小數）
        const mPlain = s.match(/(-?\d{1,2}\.\d{3,})(?:[\s,，]+)(-?\d{1,3}\.\d{3,})/);
        if (mPlain) {
            const lat = parseFloat(mPlain[1]), lng = parseFloat(mPlain[2]);
            if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
                return `${mPlain[1]}, ${mPlain[2]}`;
            }
        }
        return '';
    }

    function isUnexpandedMapUrl(raw) {
        const s = String(raw || '').trim();
        if (!s) return false;
        return /^https?:\/\//i.test(s) && !extractCoordsFromAnyText(s);
    }

    function saveMushAutoSubmitPref(checked) {
        localStorage.setItem('pikmin_mush_auto_submit', checked ? 'yes' : 'no');
    }

    window.savePostAutoSubmitPref = function(checked) {
        localStorage.setItem('pikmin_post_auto_submit', checked ? 'yes' : 'no');
    };

    window._pcUploadingNow = false;
    function tryAutoSubmitPostcard(targetDiv) {
        const autoEl = document.getElementById('post-ocr-auto-submit');
        if (!autoEl || !autoEl.checked) return false;
        const modal = document.getElementById('add-modal');
        if (!modal || modal.style.display !== 'flex' || currentMode !== 'postcard') return false;
        if (window._pcUploadingNow || _isAddingPostcard) return false;
        const dupModal = document.getElementById('dup-modal');
        if (dupModal && dupModal.style.display === 'flex') return false;

        const coordsNow = document.getElementById('post-coords')?.value.trim() || '';
        const validCoordsNow = extractCoordsFromAnyText(coordsNow);
        const nameNow = document.getElementById('post-name')?.value.trim() || '';
        const imgNow = document.getElementById('post-image')?.value.trim() || '';
        if (!validCoordsNow || (!nameNow && !imgNow)) return false;

        const notice = '<div style="color:#0284c7; font-weight:800; font-size:12px; margin-bottom:2px;">⚡ 辨識完成且座標已填，即將自動送出...</div>';
        if (targetDiv) {
            targetDiv.innerHTML = notice + targetDiv.innerHTML;
        } else {
            const stEl = document.getElementById('post-upload-status');
            if (stEl && stEl.style.display !== 'none') {
                stEl.innerHTML = notice + stEl.innerHTML;
            }
        }
        setTimeout(() => {
            const m = document.getElementById('add-modal');
            const dm = document.getElementById('dup-modal');
            const ae = document.getElementById('post-ocr-auto-submit');
            const cNow = document.getElementById('post-coords')?.value.trim() || '';
            if (m && m.style.display === 'flex' && currentMode === 'postcard' && ae && ae.checked &&
                !window._pcUploadingNow && !_isAddingPostcard && !(dm && dm.style.display === 'flex') &&
                extractCoordsFromAnyText(cNow)) {
                addItem();
            }
        }, 650);
        return true;
    }

    function resetMushDupState() {
        window._mushUpdateTargetId = null;
        window._mushPendingDupChoice = false;
        window._mushInvalidShortUrl = false;
        const banner = document.getElementById('mush-dup-banner');
        if (banner) { banner.style.display = 'none'; banner.innerHTML = ''; }
    }

    function checkNearbyDuplicateMushroom(coordsStr) {
        const banner = document.getElementById('mush-dup-banner');
        if (!banner) return;
        const rawTrim = String(coordsStr || '').trim();
        if (isUnexpandedMapUrl(rawTrim)) {
            window._mushUpdateTargetId = null;
            window._mushPendingDupChoice = false;
            window._mushInvalidShortUrl = true;
            banner.style.display = 'flex';
            banner.style.flexDirection = 'column';
            banner.style.gap = '6px';
            banner.style.background = '#fef2f2';
            banner.style.border = '1.5px solid #ef4444';
            banner.style.borderRadius = '10px';
            banner.style.padding = '8px 10px';
            banner.innerHTML = `
                <div style="font-size:12px; font-weight:800; color:#b91c1c; line-height:1.45;">
                    ⛔ 偵測到未展開的地圖短網址，無法直接存為座標！請確認 iOS 捷徑在「展開 URL」前已加上「從輸入取得 URL」，或點下方開啟地圖手動複製經緯度。
                </div>
                <div style="display:flex; gap:6px;">
                    <a href="${escapeHtml(rawTrim)}" target="_blank" rel="noopener" style="flex:1; text-align:center; padding:6px 8px; border-radius:8px; background:#dc2626; color:white; font-size:12px; font-weight:800; text-decoration:none;">🗺️ 開啟此連結查看座標 ↗</a>
                    <button type="button" onclick="document.getElementById('coords').value=''; resetMushDupState(); updateMushroomAddBtnReady();" style="padding:6px 10px; border-radius:8px; border:1px solid #fca5a5; background:#ffffff; color:#b91c1c; font-size:12px; font-weight:700; cursor:pointer;">清空</button>
                </div>
            `;
            updateMushroomAddBtnReady();
            return;
        }
        window._mushInvalidShortUrl = false;
        const clean = extractCoordsFromAnyText(coordsStr) || normalizeCoords(coordsStr || '');
        const match = String(clean).match(/(-?\d+(?:\.\d+)?)(?:[\s,，]+)(-?\d+(?:\.\d+)?)/);
        if (!match) {
            resetMushDupState();
            updateMushroomAddBtnReady();
            return;
        }
        const lat = parseFloat(match[1]), lon = parseFloat(match[2]);
        let bestDup = null;
        let bestDistM = Infinity;
        (dataList || []).forEach(item => {
            if (!item || !item.coords) return;
            const im = String(item.coords).match(/(-?\d+(?:\.\d+)?)(?:[\s,，]+)(-?\d+(?:\.\d+)?)/);
            if (!im) return;
            const distKm = getDistanceFromLatLonInKm(lat, lon, parseFloat(im[1]), parseFloat(im[2]));
            const distM = Math.round(distKm * 1000);
            if (distM <= 100 && distM < bestDistM) {
                bestDistM = distM;
                bestDup = item;
            }
        });

        if (!bestDup) {
            resetMushDupState();
            updateMushroomAddBtnReady();
            return;
        }

        if (window._mushUpdateTargetId === bestDup.id) {
            // 已處於更新此筆模式
            return;
        }

        window._mushPendingDupChoice = true;
        const snStr = bestDup.sn ? `#${String(bestDup.sn).padStart(2, '0')} ` : '';
        const userStr = bestDup.user ? `認領：${escapeHtml(bestDup.user)}` : '待認領';
        banner.style.display = 'flex';
        banner.style.flexDirection = 'column';
        banner.style.gap = '6px';
        banner.style.background = '#fffbeb';
        banner.style.border = '1.5px solid #f59e0b';
        banner.style.borderRadius = '10px';
        banner.style.padding = '8px 10px';
        banner.innerHTML = `
            <div style="font-size:12px; font-weight:800; color:#92400e; line-height:1.4;">
                ⚠️ 附近 ${bestDistM}m 已有巨菇：${snStr}${escapeHtml(bestDup.name || '未命名')}（${userStr}）
            </div>
            <div style="display:flex; gap:6px;">
                <button type="button" onclick="switchMushAddToUpdateMode('${bestDup.id}')" style="flex:1; padding:6px 8px; border-radius:8px; border:none; background:#0284c7; color:white; font-size:12px; font-weight:800; cursor:pointer;">🔄 改為更新此筆</button>
                <button type="button" onclick="dismissMushDupWarning()" style="padding:6px 10px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#475569; font-size:12px; font-weight:700; cursor:pointer;">忽略</button>
            </div>
        `;
    }

    function switchMushAddToUpdateMode(id) {
        const dup = (dataList || []).find(i => i.id === id);
        if (!dup) return;
        window._mushUpdateTargetId = dup.id;
        window._mushPendingDupChoice = false;
        const nameEl = document.getElementById('name');
        const countryEl = document.getElementById('country');
        const cityEl = document.getElementById('city');
        const tagEl = document.getElementById('tag');
        const userEl = document.getElementById('user');
        if (nameEl && !nameEl.value.trim() && dup.name) nameEl.value = dup.name;
        if (countryEl && !countryEl.value.trim() && dup.country) countryEl.value = dup.country;
        if (cityEl && !cityEl.value.trim() && dup.city) cityEl.value = dup.city;
        if (tagEl && !tagEl.value.trim() && dup.tag) tagEl.value = dup.tag;
        if (userEl && !userEl.value.trim() && dup.user) userEl.value = dup.user;

        const banner = document.getElementById('mush-dup-banner');
        if (banner) {
            const snStr = dup.sn ? `#${String(dup.sn).padStart(2, '0')} ` : '';
            banner.style.background = '#e0f2fe';
            banner.style.border = '1.5px solid #0284c7';
            banner.innerHTML = `
                <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                    <span style="font-size:12px; font-weight:800; color:#0369a1;">🔄 更新模式：將直接覆蓋 ${snStr}${escapeHtml(dup.name || '未命名')}</span>
                    <button type="button" onclick="cancelMushUpdateMode()" style="padding:3px 8px; border-radius:6px; border:1px solid #7dd3fc; background:#ffffff; color:#0369a1; font-size:11px; font-weight:700; cursor:pointer; white-space:nowrap;">改回新增</button>
                </div>
            `;
        }
        updateMushroomAddBtnReady();
    }

    function dismissMushDupWarning() {
        window._mushPendingDupChoice = false;
        const banner = document.getElementById('mush-dup-banner');
        if (banner) { banner.style.display = 'none'; banner.innerHTML = ''; }
    }

    function cancelMushUpdateMode() {
        resetMushDupState();
        updateMushroomAddBtnReady();
    }

    async function pasteMushroomCoords() {
        try {
            const raw = await navigator.clipboard.readText();
            const extracted = extractCoordsFromAnyText(raw) || raw.trim();
            const coordsEl = document.getElementById('coords');
            if (coordsEl) {
                coordsEl.value = extracted;
                autoDetectCountry(extracted, 'country', 'tz-hint', 'city');
                checkNearbyDuplicateMushroom(extracted);
            }
        } catch (e) {
            alert('無法讀取剪貼簿，請手動貼上');
        }
    }

    function openAddModal(prefillCoords = '') {
        if (!requireApproved('新增')) return;
        const fMush = document.getElementById('form-mushroom');
        const fPost = document.getElementById('form-postcard');
        const fLand = document.getElementById('form-landmark');
        const fTime = document.getElementById('form-time');

        if (fMush) fMush.style.display = 'none';
        if (fPost) fPost.style.display = 'none';
        if (fLand) fLand.style.display = 'none';
        if (fTime) fTime.style.display = 'none';

        if (currentMode === 'mushroom') {
            const titleEl = document.getElementById('add-modal-title');
            if (titleEl) titleEl.innerText = '🍄 新增倒數巨菇';
            if (fMush) fMush.style.display = 'flex';
            if (fTime) fTime.style.display = 'flex';
            resetMushDupState();
            window._mushOcrDetectedSlots = null;
            const autoEl = document.getElementById('mush-ocr-auto-submit');
            if (autoEl) autoEl.checked = (localStorage.getItem('pikmin_mush_auto_submit') === 'yes');
            const coordsEl = document.getElementById('coords');
            if (prefillCoords && coordsEl) {
                const extracted = extractCoordsFromAnyText(prefillCoords) || prefillCoords.trim();
                coordsEl.value = extracted;
                autoDetectCountry(extracted, 'country', 'tz-hint', 'city');
                checkNearbyDuplicateMushroom(extracted);
            } else if (coordsEl && !coordsEl.value.trim() && navigator.clipboard && navigator.clipboard.readText) {
                // 點擊「+」當下順手偵測剪貼簿中的座標（權限未授權則靜默略過）
                navigator.clipboard.readText().then((clipText) => {
                    const extracted = extractCoordsFromAnyText(clipText);
                    if (extracted && !coordsEl.value.trim()) {
                        coordsEl.value = extracted;
                        autoDetectCountry(extracted, 'country', 'tz-hint', 'city');
                        checkNearbyDuplicateMushroom(extracted);
                    }
                }).catch(() => {});
            } else if (coordsEl && coordsEl.value.trim()) {
                checkNearbyDuplicateMushroom(coordsEl.value);
            }
        } else if (currentMode === 'postcard' || currentMode === 'goldbasin') {
            const titleEl = document.getElementById('add-modal-title');
            if (titleEl) titleEl.innerText = currentMode === 'goldbasin' ? '🏺 新增特殊金盆' : '🖼️ 新增明信片';
            if (fPost) fPost.style.display = 'flex';
            const postAutoEl = document.getElementById('post-ocr-auto-submit');
            if (postAutoEl) postAutoEl.checked = (localStorage.getItem('pikmin_post_auto_submit') === 'yes');
            const typeEl = document.getElementById('post-type');
            if (typeEl) {
                if (currentMode === 'goldbasin') {
                    typeEl.value = '特殊金盆';
                    typeEl.disabled = true;
                } else {
                    typeEl.disabled = false;
                    if (typeEl.value === '特殊金盆') {
                        typeEl.value = '菇';
                    }
                }
            }
            if (typeof togglePostcardSgFields === 'function') togglePostcardSgFields('post');
        } else if (currentMode === 'landmark') {
            const titleEl = document.getElementById('add-modal-title');
            if (titleEl) titleEl.innerText = '🚩 新增純點紀錄';
            if (fLand) fLand.style.display = 'flex';
        }

        const submitBtn = document.getElementById('add-submit-btn');
        if (submitBtn) {
            submitBtn.onclick = addItem;
            if (currentMode === 'mushroom') {
                submitBtn.style.background = 'linear-gradient(135deg, #16a34a, #15803d)';
                submitBtn.style.boxShadow = '0 4px 14px rgba(22, 163, 74, 0.35)';
                submitBtn.style.color = 'white';
                submitBtn.innerText = '➕ 新增巨菇';
            } else if (currentMode === 'goldbasin') {
                submitBtn.style.background = 'linear-gradient(135deg, #d97706, #b45309)';
                submitBtn.style.boxShadow = '0 4px 14px rgba(217, 119, 6, 0.35)';
                submitBtn.style.color = 'white';
                submitBtn.innerText = '➕ 新增特殊金盆';
            } else if (currentMode === 'postcard') {
                submitBtn.style.background = 'linear-gradient(135deg, #0284c7, #0369a1)';
                submitBtn.style.boxShadow = '0 4px 14px rgba(2, 132, 199, 0.35)';
                submitBtn.style.color = 'white';
                submitBtn.innerText = '➕ 新增明信片';
            } else if (currentMode === 'landmark') {
                submitBtn.style.background = 'linear-gradient(135deg, #4f46e5, #4338ca)';
                submitBtn.style.boxShadow = '0 4px 14px rgba(79, 70, 229, 0.35)';
                submitBtn.style.color = 'white';
                submitBtn.innerText = '➕ 新增純點';
            }
            updateMushroomAddBtnReady();
        }
        
        const addModal = document.getElementById('add-modal');
        if (addModal) addModal.style.display = 'flex';
    }
    
    // 巨菇／明信片新增頁：偵測核心欄位（含自動帶入／上傳）皆已填寫時，按鈕變色提示可新增
    function updateMushroomAddBtnReady() {
        const btn = document.getElementById('add-submit-btn');
        if (!btn) return;
        if (currentMode === 'mushroom') {
            const nameEl = document.getElementById('name');
            const coordsEl = document.getElementById('coords');
            const countryEl = document.getElementById('country');
            const cityEl = document.getElementById('city');
            const ready = !!(nameEl && coordsEl && countryEl && cityEl &&
                nameEl.value.trim() && extractCoordsFromAnyText(coordsEl.value) && countryEl.value.trim() && cityEl.value.trim());
            if (ready) {
                if (window._mushUpdateTargetId) {
                    btn.style.background = 'linear-gradient(135deg, #0284c7, #0369a1)';
                    btn.style.boxShadow = '0 0 0 3px rgba(14, 165, 233, 0.35), 0 4px 14px rgba(2, 132, 199, 0.45)';
                    btn.style.color = 'white';
                    btn.innerText = '🔄 更新現有巨菇';
                } else {
                    btn.style.background = 'linear-gradient(135deg, #16a34a, #15803d)';
                    btn.style.boxShadow = '0 0 0 3px rgba(34, 197, 94, 0.35), 0 4px 14px rgba(22, 163, 74, 0.5)';
                    btn.style.color = 'white';
                    btn.innerText = '✅ 新增巨菇';
                }
            } else {
                btn.style.background = '#cbd5e1';
                btn.style.boxShadow = 'none';
                btn.style.color = '#64748b';
                btn.innerText = window._mushUpdateTargetId ? '🔄 更新現有巨菇' : '➕ 新增巨菇';
            }
        } else if (currentMode === 'postcard') {
            const nameEl = document.getElementById('post-name');
            const coordsEl = document.getElementById('post-coords');
            const countryEl = document.getElementById('post-country');
            const cityEl = document.getElementById('post-city');
            const imageEl = document.getElementById('post-image');
            const ready = !!(nameEl && coordsEl && countryEl && cityEl && imageEl &&
                nameEl.value.trim() && extractCoordsFromAnyText(coordsEl.value) &&
                countryEl.value.trim() && cityEl.value.trim() && imageEl.value.trim());
            if (ready) {
                btn.style.background = 'linear-gradient(135deg, #16a34a, #15803d)';
                btn.style.boxShadow = '0 0 0 3px rgba(34, 197, 94, 0.35), 0 4px 14px rgba(22, 163, 74, 0.5)';
                btn.style.color = 'white';
                btn.innerText = '✅ 新增明信片';
            } else {
                btn.style.background = '#cbd5e1';
                btn.style.boxShadow = 'none';
                btn.style.color = '#64748b';
                btn.innerText = '➕ 新增明信片';
            }
        }
    }
    // 座標/名稱可能由 OCR、貼上或自動填入以程式方式寫入（不觸發 input 事件），故用輕量輪詢
    setInterval(() => {
        const m = document.getElementById('add-modal');
        if (m && m.style.display === 'flex') updateMushroomAddBtnReady();
    }, 300);

    function closeModal(id) {
        document.getElementById(id).style.display = 'none';
        if(id === 'claim-modal') currentClaimingId = null;
        if(id === 'time-modal') {
            currentEditingTimeId = null;
            const editSt = document.getElementById('edit-post-upload-status');
            if (editSt) { editSt.style.display = 'none'; editSt.innerHTML = ''; }
            if (window._pcPendingUpload) delete window._pcPendingUpload['edit-post'];
        }
        if(id === 'add-modal') {
            if (typeof clearPostcardBatchQueue === 'function') clearPostcardBatchQueue(true);
            const postSt = document.getElementById('post-upload-status');
            if (postSt) { postSt.style.display = 'none'; postSt.innerHTML = ''; }
            if (window._pcPendingUpload) delete window._pcPendingUpload['post'];
            resetMushDupState();
            window._mushOcrDetectedSlots = null;
        }
    }

    let globalTzMap = {
        "日本": 9, "韓國": 9, "南韓": 9, "大韓民國": 9, "首爾": 9, "東京": 9, "Japan": 9, "Korea": 9,
        "台灣": 8, "臺灣": 8, "台北": 8, "香港": 8, "澳門": 8, "北京": 8, "中國": 8, "中華人民共和國": 8, "中華民國": 8, "新加坡": 8, "馬來西亞": 8, "菲律賓": 8, "Taiwan": 8, "China": 8, "Hong Kong": 8, "Singapore": 8, "Malaysia": 8, "Philippines": 8,
        "泰國": 7, "越南": 7, "印尼": 7, "曼谷": 7, "雅加達": 7, "Thailand": 7, "Vietnam": 7, "Indonesia": 7,
        "印度": 5.5, "斯里蘭卡": 5.5,
        "模里西斯": 4, "阿聯酋": 4, "杜拜": 4, "阿拉伯聯合大公國": 4, "阿聯": 4,
        "土耳其": 3, "沙烏地阿拉伯": 3, "卡達": 3, "科威特": 3, "莫斯科": 3, "俄羅斯": 3,
        "愛沙尼亞": 2, "拉脫維亞": 2, "立陶宛": 2, "烏克蘭": 2, "芬蘭": 2, "法國": 2, "法蘭西": 2, "德國": 2, "德意志": 2, "義大利": 2, "西班牙": 2, "歐洲": 2, "希臘": 2, "南非": 2, "埃及": 2, "瑞士": 2, "瑞典": 2, "波蘭": 2, "荷蘭": 2,
        "葡萄牙": 1, "瑞典": 1, "挪威": 1, "丹麥": 1, "比利時": 1, "英國": 1, "倫敦": 1, "UK": 1, "大不列顛": 1,
        "澳洲": 10, "澳大利亞": 10, "雪梨": 10, "澳洲雪梨": 10, "關島": 10, "Australia": 10,
        "紐西蘭": 12, "奧克蘭": 12, "新西蘭": 12, "New Zealand": 12,
        "吉里巴斯": 14, "聖誕島": 14, "英屬聖誕島": 14,
        "委內瑞拉": -4, "巴西": -3, "阿根廷": -3, "智利": -4, "哥倫比亞": -5, "秘魯": -5,
        "美國美東": -4, "美東": -4, "紐約": -4, "加拿大東部": -4, "美國": -4, "美利堅": -4, "United States": -4, "USA": -4, "加拿大": -4, "Canada": -4, "多倫多": -4,
        "美國美中": -5, "美中": -5, "芝加哥": -5, "墨西哥": -6,
        "美國美西": -7, "美西": -7, "洛杉磯": -7, "舊金山": -7, "溫哥華": -7, "加州": -7,
        "夏威夷": -10, "Hawaii": -10
    };

    try {
        const learnedTz = JSON.parse(localStorage.getItem('pikmin_learned_tz') || '{}');
        Object.assign(globalTzMap, learnedTz);
    } catch(e) {}

    function getOffsetByCountry(countryStr) {
        if (!countryStr) return 8; 
        const keys = Object.keys(globalTzMap).sort((a, b) => b.length - a.length);
        for (let key of keys) {
            if (countryStr.includes(key)) return globalTzMap[key];
        }
        return 8; 
    }

        async function autoDetectCountry(coordsStr, countryInputId, hintId, cityInputId = null, districtInputId = null) {
        if(!coordsStr) return;
        if (String(coordsStr).includes('，')) {
            coordsStr = String(coordsStr).replace(/，/g, ',');
            const coordIdMap = {
                'country': 'coords',
                'post-country': 'post-coords',
                'edit-post-country': 'edit-post-coords',
                'lm-country': 'lm-coords',
                'edit-lm-country': 'edit-lm-coords',
                'edit-mushroom-country': 'edit-coords'
            };
            const targetCoordEl = document.getElementById(coordIdMap[countryInputId] || '');
            if (targetCoordEl && targetCoordEl.value.includes('，')) {
                targetCoordEl.value = targetCoordEl.value.replace(/，/g, ',');
            }
        }
        
                // 尋找附帶的標籤/名稱字串 (例如 "37.123, 140.456 大藍")
        const tagMatch = coordsStr.match(/(-?\d+(?:\.\d+)?)(?:[\s,，]+)(-?\d+(?:\.\d+)?)\s+(.+)/);
        if (tagMatch && tagMatch[3]) {
            const extractedTag = tagMatch[3].trim();
            // 自動帶入標籤欄位
            let targetTagId = null;
            if (countryInputId === 'country') targetTagId = 'tag';
            else if (countryInputId === 'edit-mushroom-country') targetTagId = 'edit-tag';
            
            if (targetTagId) {
                const tagEl = document.getElementById(targetTagId);
                if (tagEl && !tagEl.value) { // 只有當標籤是空的時候才覆蓋
                    tagEl.value = extractedTag;
                    
                    // 自動判斷是否為元素菇
                    let isElem = false;
                    if (extractedTag.includes('水晶')) isElem = true;
                    else if (extractedTag.includes('毒')) isElem = true;
                    else if (extractedTag.includes('大冰藍') || extractedTag.includes('冰')) isElem = true;
                    else if (extractedTag.includes('水') && !extractedTag.includes('水果')) isElem = true;
                    else if (extractedTag.includes('火') || extractedTag.includes('紅')) isElem = true;
                    else if (extractedTag.includes('電')) isElem = true;
                    else if (extractedTag.includes('大藍')) isElem = true;
                    else if (extractedTag.includes('大白')) isElem = true;
                    else if (extractedTag.includes('大紫')) isElem = true;
                    else if (extractedTag.includes('大黃') || extractedTag.includes('黃')) isElem = true;
                    else if (extractedTag.includes('大灰') || extractedTag.includes('灰')) isElem = true;

                    if (isElem) {
                        let targetKindId = (countryInputId === 'country') ? 'mushroom-kind' : (countryInputId === 'edit-mushroom-country' ? 'edit-mushroom-kind' : null);
                        if (targetKindId) {
                            const kindEl = document.getElementById(targetKindId);
                            if (kindEl) kindEl.value = '元素菇';
                        }
                    }
                }
            }
            
            // 將座標欄位的值清理乾淨
            let coordsId = null;
            if (countryInputId === 'country') coordsId = 'coords';
            else if (countryInputId === 'edit-mushroom-country') coordsId = 'edit-coords';
            
            if (coordsId) {
                const coordsEl = document.getElementById(coordsId);
                if (coordsEl && coordsEl.value === coordsStr) {
                    coordsEl.value = `${tagMatch[1]}, ${tagMatch[2]}`;
                }
            }
        }

        // 注意：重複座標檢查已移至 addItem，此處不再彈確認框（避免貼上時誤觸）

        const match = coordsStr.match(/(-?\d+(?:\.\d+)?)(?:[\s,，]+)(-?\d+(?:\.\d+)?)/);
        if(match) {
            const lat = match[1];
            const lon = match[2];
            // 新增明信片時：貼上或輸入座標即刻檢查是否已有 30m 內重複明信片
            if (countryInputId === 'post-country' && Array.isArray(postcardList)) {
                const candEl = document.getElementById('post-coords-candidates');
                const latNum = parseFloat(lat), lonNum = parseFloat(lon);
                const nearDups = postcardList.filter(pc => {
                    if (!pc || pc.discontinued || !pc.coords) return false;
                    const cObj = parseLatLonObj(pc.coords);
                    if (!cObj) return false;
                    return getDistanceFromLatLonInKm(latNum, lonNum, cObj.lat, cObj.lon) <= 0.03;
                });
                if (candEl) {
                    if (nearDups.length > 0) {
                        candEl.style.display = 'flex';
                        candEl.innerHTML = nearDups.map(d => {
                            const loc = [d.country, d.city].filter(Boolean).join(' · ');
                            const prov = d.provider ? ` (發表者：${escapeHtml(d.provider)})` : '';
                            return `<div style="background:#fef2f2; border:1.5px solid #f87171; color:#b91c1c; padding:6px 8px; border-radius:8px; font-size:11.5px; font-weight:800; line-height:1.4;">⚠️ 此座標 (30m內) 已存在明信片：【${escapeHtml(d.type || '菇')}】${escapeHtml(d.name || '未命名')}${prov} — 🌍 ${escapeHtml(loc || '未知')}</div>`;
                        }).join('');
                    } else if (candEl.innerHTML.includes('此座標 (30m內) 已存在明信片')) {
                        candEl.style.display = 'none';
                        candEl.innerHTML = '';
                    }
                }
            }
            try {
                let countryName = "";
                let offsetHours = null;

                // ① 主要：Nominatim
                let data = null;
                try {
                    const resOsm = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&accept-language=zh-TW`);
                    if (resOsm.ok) {
                        const osmData = await resOsm.json();
                        if (osmData && osmData.address) {
                            const addr = osmData.address;
                            // 地址層級對應說明：
                            // TW: city(直轄市) > town(區) > suburb(里) — city填城市、town填區
                            // JP: province(道/都/府/縣) > city(市/町/村) > suburb(丁目/大字) — province填城市、city填區
                            // KR: province(道/廣域市) > city(市/郡/區) — province填城市、city填區
                            // 通用原則：
                            //   cityLevel = 城市/地區欄位(較大範圍)
                            //   districtLevel = 區/鄉鎮欄位(較小範圍)，太細的 suburb/neighbourhood 不用
                            
                            const countryCode = (addr['ISO3166-2-lvl4'] || addr.country_code || '').toUpperCase();
                            const isTW = countryCode.startsWith('TW');
                            const isJPKR = countryCode.startsWith('JP') || countryCode.startsWith('KR');
                            
                            let cityLevel = '';
                            let districtLevel = '';
                            
                            if (isTW) {
                                // 台灣: city/county > town/city_district
                                cityLevel = addr.city || addr.county || '';
                                districtLevel = cityLevel
                                    ? (addr.town || addr.city_district || addr.district || addr.suburb || '')
                                    : (addr.town || addr.district || '');
                            } else if (isJPKR && (addr.province || addr.state)) {
                                // 日/韓: province(道/都/府/縣) > city(市/郡/區)
                                cityLevel = addr.province || addr.state || '';
                                districtLevel = addr.city || addr.county || addr.town || '';
                            } else {
                                // 歐美及其他國家：優先取市/城市名（如羅馬、巴黎），再退回省/州/大區
                                cityLevel = addr.city || addr.town || addr.municipality || addr.village || addr.county || addr.state || addr.province || '';
                                districtLevel = cityLevel
                                    ? (addr.city_district || addr.district || addr.borough || addr.suburb || addr.state || addr.province || '')
                                    : '';
                                if (districtLevel === cityLevel) districtLevel = '';
                            }
                            
                            const translatedCity = cityLevel ? await translateToTW(cityLevel) : '';
                            const translatedDistrict = districtLevel ? await translateToTW(districtLevel) : '';
                            data = {
                                countryName: addr.country,
                                city: translatedCity || cityLevel,
                                district: translatedDistrict || districtLevel,
                                principalSubdivision: addr.state || addr.province || ''
                            };
                        }
                    }
                } catch(e) {}

                // ② 備用：BigDataCloud（被封鎖時自動跳過，解封後自動生效）
                if (!data) {
                    try {
                        const resBdc = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=zh-TW`);
                        if (resBdc.ok) {
                            const bdcData = await resBdc.json();
                            if (bdcData && bdcData.countryName) {
                                data = bdcData;
                            }
                        }
                    } catch(e) {}
                }

                if(data && data.countryName) {
                        countryName = await translateToTW(data.countryName);
                        if (typeof countryName === 'string') {
                            if (countryName.includes("/")) countryName = countryName.split('/')[0].trim();
                            if (countryName.includes(";")) countryName = countryName.split(';')[0].trim();
                        }
                        if (countryName.includes("中華民國")) {
                            countryName = "台灣";
                        }
                        if (countryName.includes("大韓民國")) {
                            countryName = "南韓";
                        }
                        if (countryName.includes("澳大利亞")) {
                            countryName = countryName.replace(/澳大利亞/g, "澳洲");
                        }
                        const countryInput = document.getElementById(countryInputId);
                        if(countryInput) {
                            countryInput.value = countryName;
                        }
                        if(cityInputId) {
                            const subdivision = data.principalSubdivision || '';
                            const cityName = data.city || '';
                            const localityName = data.locality || '';
                            
                            // If city and locality are different, locality is likely the district
                            let districtName = data.district || '';
                            let mainCityName = cityName || localityName || subdivision || '';

                            if (cityName && localityName && cityName !== localityName) {
                                districtName = districtName || localityName;
                            }

                            let combined = cityName || localityName || subdivision || '';
                            if (!combined && data.localityInfo && data.localityInfo.administrative) {
                                const admins = data.localityInfo.administrative.sort((a,b) => b.adminLevel - a.adminLevel);
                                const localAdmin = admins.find(a => a.adminLevel > 3 && a.adminLevel < 10);
                                if (localAdmin) combined = localAdmin.name;
                            } else if (data.localityInfo && data.localityInfo.administrative && !districtName) {
                                const admins = data.localityInfo.administrative.sort((a,b) => b.adminLevel - a.adminLevel);
                                const distAdmin = admins.find(a => a.adminLevel >= 8 && a.adminLevel <= 10 && a.name !== mainCityName);
                                if (distAdmin) districtName = distAdmin.name;
                            }
                            
                            // BigDataCloud 僅在台灣/日韓時將 subdivision（直轄市/縣/都）置於主城市
                            if ((countryName === '台灣' || countryName === '日本' || countryName === '南韓') && subdivision && cityName && subdivision !== cityName) {
                                mainCityName = subdivision;
                                districtName = districtName || cityName;
                                combined = mainCityName;
                            }

                            combined = await translateToTW(combined);
                            if (typeof combined === 'string') {
                                if (combined.includes("/")) combined = combined.split('/')[0].trim();
                                if (combined.includes(";")) combined = combined.split(';')[0].trim();
                            }
                            
                            let distCombined = await translateToTW(districtName);
                            if (typeof distCombined === 'string') {
                                if (distCombined.includes("/")) distCombined = distCombined.split('/')[0].trim();
                                if (distCombined.includes(";")) distCombined = distCombined.split(';')[0].trim();
                            }

                            if (cityInputId === 'append') {
                                if (combined && countryInput) {
                                    countryInput.value = countryName + " " + combined;
                                }
                            } else {
                                const cityInput = document.getElementById(cityInputId);
                                if(cityInput) {
                                    cityInput.value = combined;
                                }
                                if (districtInputId) {
                                    const distInput = document.getElementById(districtInputId);
                                    if (distInput && distCombined) {
                                        distInput.value = distCombined;
                                    }
                                }

                                // 收集所有候選地名，讓用戶自行選擇
                                const candidatesEl = document.getElementById(cityInputId + '-candidates');
                                if (candidatesEl) {
                                    const seen = new Set();
                                    const candidates = [];
                                    const addCandidate = (name) => {
                                        if (!name) return;
                                        let n = toTW(name.trim());
                                        if (typeof n === 'string') {
                                            if (n.includes("/")) n = n.split('/')[0].trim();
                                            if (n.includes(";")) n = n.split(';')[0].trim();
                                        }
                                        if (n && !seen.has(n) && n !== countryName) {
                                            seen.add(n);
                                            candidates.push(n);
                                        }
                                    };

                                    // 依優先級收集各層地名
                                    addCandidate(data.city);
                                    addCandidate(data.district);
                                    addCandidate(data.locality);
                                    addCandidate(data.principalSubdivision);
                                    if (data.localityInfo && data.localityInfo.administrative) {
                                        const admins = [...data.localityInfo.administrative].sort((a, b) => b.adminLevel - a.adminLevel);
                                        admins.forEach(a => { if (a.adminLevel > 1) addCandidate(a.name); });
                                    }

                                    if (candidates.length > 0) {
                                        candidatesEl.innerHTML = '<span style="font-size:11px;color:var(--text-muted);margin-right:2px;">選擇：</span>' +
                                            candidates.map(c =>
                                                `<button type="button" onclick="document.getElementById('${cityInputId}').value='${c.replace(/'/g, "\\'")}'; this.parentElement.querySelectorAll('button').forEach(b=>b.style.background=''); this.style.background='#d1fae5';" style="font-size:12px;padding:2px 8px;border-radius:20px;border:1px solid var(--border);background:var(--card-bg);color:var(--text-main);cursor:pointer;transition:background 0.15s;">${c}</button>`
                                            ).join('');
                                        candidatesEl.style.display = 'flex';
                                    } else {
                                        candidatesEl.style.display = 'none';
                                        candidatesEl.innerHTML = '';
                                    }
                                }
                            }
                        }
                    }

                const resTz = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&timezone=auto&current_weather=true`);
                if(resTz.ok) {
                    const tzData = await resTz.json();
                    if(tzData && tzData.utc_offset_seconds !== undefined) {
                        offsetHours = tzData.utc_offset_seconds / 3600;
                        const diff = offsetHours - 8; 
                        const hintEl = document.getElementById(hintId);
                        if(hintEl) {
                            if (diff === 0) hintEl.innerText = '(精準定位: 無時差)';
                            else if (diff > 0) hintEl.innerText = `(精準定位: 快台灣 ${diff} 小時)`;
                            else hintEl.innerText = `(精準定位: 慢台灣 ${Math.abs(diff)} 小時)`;
                        }
                        
                        if (countryName) {
                            globalTzMap[countryName] = offsetHours;
                            try {
                                const learned = JSON.parse(localStorage.getItem('pikmin_learned_tz') || '{}');
                                learned[countryName] = offsetHours;
                                localStorage.setItem('pikmin_learned_tz', JSON.stringify(learned));
                            } catch(e){}
                            updateView(); 
                        }
                        return; 
                    }
                }
                if (countryName) showTimeDiff(countryName, hintId);
            } catch(e) { console.log(e); }
        }
    }

    function showTimeDiff(val, hintId) {
        const hintEl = document.getElementById(hintId);
        if (!hintEl) return;
        if (!val || typeof val !== 'string' || !val.trim()) { hintEl.innerText = ''; return; }
        let matchedOffset = null;
        const keys = Object.keys(globalTzMap).sort((a, b) => b.length - a.length);
        for (let key of keys) {
            if (val.includes(key)) { matchedOffset = globalTzMap[key]; break; }
        }
        if (matchedOffset !== null) {
            const diff = matchedOffset - 8; 
            if (diff === 0) hintEl.innerText = '(無時差)';
            else if (diff > 0) hintEl.innerText = `(快台灣 ${diff} 小時)`;
            else hintEl.innerText = `(慢台灣 ${Math.abs(diff)} 小時)`;
        } else { hintEl.innerText = ''; }
    }

    function getTimeDiffString(val) {
        if (!val || typeof val !== 'string') return '';
        const keys = Object.keys(globalTzMap).sort((a, b) => b.length - a.length);
        for (let key of keys) {
            if (val.includes(key)) {
                const diff = globalTzMap[key] - 8;
                if (diff === 0) return ''; 
                if (diff > 0) return `+${diff}h`;
                return `${diff}h`;
            }
        }
        return '';
    }



    function searchCoordsOnMap(inputId) {
        const val = document.getElementById(inputId).value.trim();
        const coordMatch = val.match(/(-?\d+(?:\.\d+)?)(?:[\s,，]+)(-?\d+(?:\.\d+)?)/);
        if (coordMatch) {
            const lat = coordMatch[1];
            const lon = coordMatch[2];
            window.open(`https://www.google.com/maps/search/?api=1&query=${lat},${lon}`, '_blank');
        } else if (val) {
            window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(val)}`, '_blank');
        } else {
            alert('請先在座標欄位輸入座標或地名！');
        }
    }

    async function translateToTW(text) {
        if (!text) return text;
        try {
            const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=zh-TW&dt=t&q=${encodeURIComponent(text)}`;
            const res = await fetch(url);
            if (res.ok) {
                const data = await res.json();
                if (data && data[0] && data[0][0] && data[0][0][0]) {
                    let result = data[0][0][0];
                    // 修正：地名中的「裡」應為行政里「里」
                    // 例如「富林裡」→「富林里」（出現在詞尾或被其他地名詞包圍時）
                    result = result.replace(/裡(?=[里區鄉鎮市縣村]|$)/g, '里')
                                   .replace(/([村里區鄉鎮市縣])裡/g, '$1里')
                                   .replace(/裡$/g, '里');
                    return result;
                }
            }
        } catch (e) {
            console.error("Translation API failed", e);
        }
        return toTW(text);
    }

    let _openccConverter = null;
    function toTW(str) {
        if (!str) return str;
        let s = String(str);
        if (typeof OpenCC !== 'undefined' && typeof OpenCC.Converter === 'function') {
            try {
                if (!_openccConverter) _openccConverter = OpenCC.Converter({ from: 'cn', to: 'tw' });
                s = _openccConverter(s);
            } catch (e) {}
        }
        return s.replace(/広/g, '廣').replace(/県/g, '縣').replace(/処/g, '處').replace(/浜/g, '濱')
            .replace(/転/g, '轉').replace(/団/g, '團').replace(/応/g, '應').replace(/両/g, '兩')
            .replace(/徳/g, '德').replace(/険/g, '險').replace(/収/g, '收').replace(/帯/g, '帶')
            .replace(/冲/g, '沖').replace(/绳/g, '繩').replace(/国/g, '國').replace(/兰/g, '蘭').replace(/亚/g, '亞')
            .replace(/韩/g, '韓').replace(/马/g, '馬').replace(/来/g, '來')
            .replace(/岛/g, '島').replace(/东/g, '東').replace(/罗/g, '羅')
            .replace(/爱/g, '愛').replace(/尔/g, '爾').replace(/纽/g, '紐')
            .replace(/苏/g, '蘇').replace(/华/g, '華').replace(/湾/g, '灣')
            .replace(/龙/g, '龍').replace(/门/g, '門').replace(/区/g, '區')
            .replace(/乌/g, '烏').replace(/鲁/g, '魯').replace(/乔/g, '喬')
            .replace(/达/g, '達').replace(/麦/g, '麥').replace(/卢/g, '盧')
            .replace(/萨/g, '薩').replace(/贝/g, '貝').replace(/维/g, '維')
            .replace(/叙/g, '敘').replace(/几/g, '幾')
            .replace(/广/g, '廣').replace(/宁/g, '寧').replace(/辽/g, '遼').replace(/陕/g, '陝').replace(/肃/g, '肅')
            .replace(/贵/g, '貴').replace(/云/g, '雲').replace(/乡/g, '鄉').replace(/镇/g, '鎮').replace(/县/g, '縣')
            .replace(/阳/g, '陽').replace(/阴/g, '陰').replace(/济/g, '濟').replace(/汉/g, '漢').replace(/郑/g, '鄭')
            .replace(/沧/g, '滄').replace(/宝/g, '寶').replace(/晋/g, '晉').replace(/齐/g, '齊').replace(/苏/g, '蘇')
            .replace(/沪/g, '滬').replace(/粤/g, '粵').replace(/琼/g, '瓊').replace(/陇/g, '隴').replace(/铁/g, '鐵')
            .replace(/连/g, '連').replace(/樱/g, '櫻').replace(/桥/g, '橋').replace(/机/g, '機').replace(/场/g, '場')
            .replace(/车/g, '車').replace(/站/g, '站').replace(/总/g, '總').replace(/线/g, '線').replace(/号/g, '號')
            .replace(/楼/g, '樓').replace(/头/g, '頭').replace(/海/g, '海').replace(/湾/g, '灣').replace(/园/g, '園')
            .replace(/宫/g, '宮').replace(/庙/g, '廟').replace(/观/g, '觀').replace(/台/g, '台').replace(/广/g, '廣')
            .replace(/西/g, '西').replace(/东/g, '東').replace(/南/g, '南').replace(/北/g, '北').replace(/中/g, '中')
            .replace(/长/g, '長').replace(/城/g, '城').replace(/市/g, '市').replace(/村/g, '村').replace(/里/g, '里')
            .replace(/关/g, '關').replace(/于/g, '於').replace(/这/g, '這').replace(/为/g, '為').replace(/会/g, '會')
            .replace(/产/g, '產').replace(/业/g, '業').replace(/发/g, '發').replace(/无/g, '無').replace(/当/g, '當')
            .replace(/从/g, '從').replace(/动/g, '動').replace(/进/g, '進').replace(/过/g, '過').replace(/对/g, '對')
            .replace(/点/g, '點').replace(/学/g, '學').replace(/与/g, '與').replace(/电/g, '電').replace(/双/g, '雙')
            .replace(/实/g, '實').replace(/条/g, '條').replace(/钱/g, '錢').replace(/图/g, '圖').replace(/务/g, '務')
            .replace(/设/g, '設').replace(/报/g, '報').replace(/导/g, '導').replace(/声/g, '聲').replace(/数/g, '數')
            .replace(/写/g, '寫').replace(/军/g, '軍').replace(/农/g, '農').replace(/单/g, '單').replace(/医/g, '醫')
            .replace(/旧/g, '舊').replace(/师/g, '師').replace(/类/g, '類').replace(/边/g, '邊').replace(/战/g, '戰')
            .replace(/风/g, '風').replace(/飞/g, '飛').replace(/标/g, '標').replace(/权/g, '權').replace(/网/g, '網')
            .replace(/应/g, '應').replace(/极/g, '極').replace(/伤/g, '傷').replace(/觉/g, '覺').replace(/认/g, '認')
            .replace(/际/g, '際').replace(/击/g, '擊').replace(/没/g, '沒').replace(/尔/g, '爾')
            .replace(/历/g, '歷').replace(/费/g, '費').replace(/莱/g, '萊').replace(/纳/g, '納');
    }

    function normalizeCountryAndCity(rawCountry, rawCity) {
        let c = toTW(String(rawCountry || '')).trim();
        let city = toTW(String(rawCity || '')).trim();

        // 1. 處理重複或雙語分號/斜線格式（例如 "法國;法國"、"France/法國"）
        if (c.includes(';') || c.includes('；') || c.includes('/') || c.includes('／')) {
            const parts = c.split(/[;；/／]/).map(s => s.trim()).filter(Boolean);
            const zhPart = parts.find(p => /[\u4e00-\u9fa5]/.test(p));
            c = zhPart || parts[0] || '';
        }
        if (city.includes(';') || city.includes('；') || city.includes('/') || city.includes('／')) {
            const parts = city.split(/[;；/／]/).map(s => s.trim()).filter(Boolean);
            const zhPart = parts.find(p => /[\u4e00-\u9fa5]/.test(p));
            city = zhPart || parts[0] || '';
        }

        // 2. 處理舊資料將「國家 ‧ 城市」或「國家 · 城市」合併在 country 欄位的情況
        const dotSepRegex = /\s*(?:[‧·・•｜|－—–]|(?:\s+-\s+))\s*/;
        if (dotSepRegex.test(c)) {
            const segs = c.split(dotSepRegex).map(s => s.trim()).filter(Boolean);
            if (segs.length >= 2) {
                c = segs[0];
                if (!city) city = segs.slice(1).join(' · ');
            } else if (segs.length === 1) {
                c = segs[0];
            }
        }

        // 3. 處理舊資料以空白分隔「國家 城市」（例如 "波多黎各 卡羅利納"、"日本 東京"）
        if (/^[\u4e00-\u9fa5]+\s+[\u4e00-\u9fa5]+/.test(c)) {
            const spParts = c.split(/\s+/).map(s => s.trim()).filter(Boolean);
            if (spParts.length >= 2) {
                c = spParts[0];
                if (!city) city = spParts.slice(1).join(' ');
            }
        }

        // 4. 清理 city 前後多餘分隔符號
        city = city.replace(/^[‧·・•｜|\-—–\s]+|[‧·・•｜|\-—–\s]+$/g, '').trim();

        // 5. 統一常見同義國名，避免同一國家出現多種名稱
        const countryAliases = {
            '中華民國': '台灣', '臺灣': '台灣', '台灣省': '台灣', '臺灣省': '台灣', 'Taiwan': '台灣',
            '大韓民國': '南韓', '韓國': '南韓', 'South Korea': '南韓', 'Korea': '南韓',
            '澳大利亞': '澳洲', 'Australia': '澳洲',
            '克羅地亞': '克羅埃西亞', 'Croatia': '克羅埃西亞',
            '阿拉伯聯合大公國': '阿聯酋', '阿拉伯聯合酋長國': '阿聯酋', '阿聯': '阿聯酋', 'UAE': '阿聯酋',
            '美利堅合眾國': '美國', '美利堅': '美國', 'USA': '美國', 'United States': '美國',
            '大不列顛': '英國', '聯合王國': '英國', 'UK': '英國', 'United Kingdom': '英國',
            '日本國': '日本', 'Japan': '日本',
            '法蘭西': '法國', 'France': '法國',
            '德意志': '德國', 'Germany': '德國',
            '意大利': '義大利', 'Italy': '義大利',
            '新西蘭': '紐西蘭', 'New Zealand': '紐西蘭',
            '中華人民共和國': '中國', '中國大陸': '中國', 'China': '中國',
            '香港特別行政區': '香港', '中國香港': '香港', 'Hong Kong': '香港',
            '澳門特別行政區': '澳門', '中國澳門': '澳門', 'Macau': '澳門', 'Macao': '澳門',
            '沙特阿拉伯': '沙烏地阿拉伯',
            '格魯吉亞': '喬治亞',
            '波斯尼亞和黑塞哥維那': '波士尼亞與赫塞哥維納', '波黑': '波士尼亞與赫塞哥維納',
            '斯洛文尼亞': '斯洛維尼亞',
            '塞浦路斯': '賽普勒斯',
            '馬爾代夫': '馬爾地夫',
            '毛里求斯': '模里西斯',
            '肯尼亞': '肯亞',
            '尼日利亞': '奈及利亞',
            '坦桑尼亞': '坦尚尼亞',
            '危地馬拉': '瓜地馬拉',
            '哥斯達黎加': '哥斯大黎加',
            '洪都拉斯': '宏都拉斯',
            '厄瓜多爾': '厄瓜多'
        };
        if (countryAliases[c]) c = countryAliases[c];
        else if (c.includes('中華民國')) c = '台灣';
        else if (c.includes('大韓民國')) c = '南韓';
        else if (c.includes('澳大利亞')) c = '澳洲';

        if (city === c) city = '';

        return { country: c, city };
    }

    // 名稱去重正規化：簡轉繁 + Unicode NFD 去除歐語重音符號 (如 Ç->C, ö->o, ü->u) + 忽略大小寫與標點空白
    function normalizeNameForDup(nameStr) {
        if (!nameStr) return '';
        let s = toTW(String(nameStr)).trim();
        if (!s || s === '未命名') return '';
        if (typeof s.normalize === 'function') {
            s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        }
        s = s.replace(/[łŁ]/g, 'l').replace(/[øØ]/g, 'o').replace(/[ß]/g, 'ss')
             .replace(/[æÆ]/g, 'ae').replace(/[œŒ]/g, 'oe').replace(/[đĐ]/g, 'd').replace(/[ı]/g, 'i');
        s = s.toLowerCase().replace(/[\s\-_.,，、。·‧・•'"`~!@#$%^&*()[\]{}:;<>?/\\|]+/g, '');
        return s;
    }

    function parseLatLonObj(coordsStr) {
        if (!coordsStr) return null;
        const m = String(coordsStr).match(/(-?\d+(?:\.\d+)?)(?:[\s,，]+)(-?\d+(?:\.\d+)?)/);
        if (!m) return null;
        const lat = parseFloat(m[1]), lon = parseFloat(m[2]);
        if (isNaN(lat) || isNaN(lon)) return null;
        return { lat, lon, norm: normalizeCoords(String(coordsStr)).toLowerCase() };
    }

    // ===== 明信片「左上角地標照片區」視覺指紋 (128-bit Dual dHash + 3-Zone RGB) =====
    const PC_IMG_HASH_STORAGE_KEY = 'pikmin_pc_img_hash_v2';
    let _pcImgHashCache = null;
    let _pcImgHashSaveTimer = null;
    const _pcImgHashInflight = new Map();
    let _pcBgScanRunning = false;

    function getPcImgHashCache() {
        if (_pcImgHashCache) return _pcImgHashCache;
        try {
            _pcImgHashCache = JSON.parse(localStorage.getItem(PC_IMG_HASH_STORAGE_KEY) || '{}') || {};
        } catch (e) {
            _pcImgHashCache = {};
        }
        return _pcImgHashCache;
    }

    function savePcImgHashCacheDebounced() {
        if (_pcImgHashSaveTimer) clearTimeout(_pcImgHashSaveTimer);
        _pcImgHashSaveTimer = setTimeout(() => {
            try {
                if (_pcImgHashCache) {
                    localStorage.setItem(PC_IMG_HASH_STORAGE_KEY, JSON.stringify(_pcImgHashCache));
                }
            } catch (e) {}
        }, 800);
    }

    function loadImageElementWithCors(src, timeoutMs = 7000) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            let timer = setTimeout(() => {
                img.src = '';
                reject(new Error('Image load timeout'));
            }, timeoutMs);
            if (!src.startsWith('data:') && !src.startsWith('blob:')) {
                img.crossOrigin = 'anonymous';
            }
            img.onload = () => {
                clearTimeout(timer);
                resolve(img);
            };
            img.onerror = (err) => {
                clearTimeout(timer);
                reject(err);
            };
            img.src = src;
        });
    }

    // 裁切皮克敏明信片「左上角地標照片核心區」（避開右半邊郵票、上方白色標題列、下方皮克敏隊伍）並計算 128-bit 雙向梯度雜湊 + 三段色彩特徵
    function computePoiFingerprintFromImg(img) {
        try {
            const w = img.naturalWidth || img.width;
            const h = img.naturalHeight || img.height;
            if (!w || !h || w < 32 || h < 32) return null;

            const aspect = w / h;
            let sx, sy, sw, sh;
            if (aspect >= 0.95) {
                // 橫式明信片裁切圖：左半邊 (X: 6%~56%)、中間偏上 (Y: 18%~64%) 為純地標照片區
                sx = Math.round(w * 0.06);
                sy = Math.round(h * 0.18);
                sw = Math.max(16, Math.round(w * 0.50));
                sh = Math.max(16, Math.round(h * 0.46));
            } else {
                // 直式手機完整截圖：明信片位於畫面中上段，地標照片位於左側 (X: 8%~56%, Y: 28%~52%)
                sx = Math.round(w * 0.08);
                sy = Math.round(h * 0.28);
                sw = Math.max(16, Math.round(w * 0.48));
                sh = Math.max(16, Math.round(h * 0.24));
            }

            const canvas = document.createElement('canvas');
            canvas.width = 9;
            canvas.height = 9;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 9, 9);
            const data = ctx.getImageData(0, 0, 9, 9).data;

            const gray = [];
            const bandsRgb = [
                [0, 0, 0, 0],
                [0, 0, 0, 0],
                [0, 0, 0, 0]
            ];
            let sumY = 0;
            let sumSqY = 0;

            for (let r = 0; r < 9; r++) {
                const row = [];
                const bIdx = r < 3 ? 0 : (r < 6 ? 1 : 2);
                for (let c = 0; c < 9; c++) {
                    const idx = (r * 9 + c) * 4;
                    const R = data[idx], G = data[idx + 1], B = data[idx + 2];
                    const Y = 0.299 * R + 0.587 * G + 0.114 * B;
                    row.push(Y);
                    sumY += Y;
                    sumSqY += Y * Y;
                    bandsRgb[bIdx][0] += R;
                    bandsRgb[bIdx][1] += G;
                    bandsRgb[bIdx][2] += B;
                    bandsRgb[bIdx][3] += 1;
                }
                gray.push(row);
            }

            const meanY = sumY / 81;
            const varianceY = (sumSqY / 81) - (meanY * meanY);
            if (varianceY < 36) return null; // 排除純色或空白佔位圖

            // 計算 64-bit 水平梯度 dHash (h) 與 64-bit 垂直梯度 dHash (v)
            let hBits = '';
            let vBits = '';
            for (let r = 0; r < 8; r++) {
                for (let c = 0; c < 8; c++) {
                    hBits += (gray[r][c] > gray[r][c + 1]) ? '1' : '0';
                    vBits += (gray[r][c] > gray[r + 1][c]) ? '1' : '0';
                }
            }
            const bitsToHex = (bits) => {
                let hex = '';
                for (let i = 0; i < 64; i += 4) {
                    hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
                }
                return hex;
            };

            const rgbArr = [];
            for (let b = 0; b < 3; b++) {
                const cnt = bandsRgb[b][3] || 1;
                rgbArr.push(
                    Math.round(bandsRgb[b][0] / cnt),
                    Math.round(bandsRgb[b][1] / cnt),
                    Math.round(bandsRgb[b][2] / cnt)
                );
            }

            return { h: bitsToHex(hBits), v: bitsToHex(vBits), c: rgbArr };
        } catch (e) {
            return null;
        }
    }

    async function getOrComputePoiFingerprint(imgSrc) {
        if (!imgSrc || imgSrc === '無圖片') return null;
        const isHttp = imgSrc.startsWith('http');
        const isData = imgSrc.startsWith('data:') || imgSrc.startsWith('blob:');
        if (!isHttp && !isData) return null;

        const cache = getPcImgHashCache();
        if (isHttp && cache[imgSrc]) {
            return cache[imgSrc].invalid ? null : cache[imgSrc];
        }
        if (_pcImgHashInflight.has(imgSrc)) {
            return _pcImgHashInflight.get(imgSrc);
        }

        const promise = (async () => {
            let fp = null;
            if (isData) {
                try {
                    const img = await loadImageElementWithCors(imgSrc, 6000);
                    fp = computePoiFingerprintFromImg(img);
                } catch (e) {}
            } else {
                // 1. 先嘗試直接以匿名 CORS 載入原圖
                try {
                    const img = await loadImageElementWithCors(imgSrc, 4500);
                    fp = computePoiFingerprintFromImg(img);
                } catch (e) {}
                // 2. 若圖床未開放 CORS (如 meee.com.tw 等)，自動透過 wsrv.nl 代理縮圖計算雜湊
                if (!fp) {
                    try {
                        const proxyUrl = `https://wsrv.nl/?url=${encodeURIComponent(imgSrc)}&w=240&output=jpg`;
                        const img2 = await loadImageElementWithCors(proxyUrl, 6500);
                        fp = computePoiFingerprintFromImg(img2);
                    } catch (e) {}
                }
                if (fp) {
                    cache[imgSrc] = fp;
                    savePcImgHashCacheDebounced();
                } else {
                    cache[imgSrc] = { invalid: 1 };
                    savePcImgHashCacheDebounced();
                }
            }
            _pcImgHashInflight.delete(imgSrc);
            return fp;
        })();

        _pcImgHashInflight.set(imgSrc, promise);
        return promise;
    }

    const _HEX_POPCOUNT = [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4];
    function hammingDistanceHex(hexA, hexB) {
        if (!hexA || !hexB || hexA.length !== 16 || hexB.length !== 16) return 64;
        let dist = 0;
        for (let i = 0; i < 16; i++) {
            const xor = parseInt(hexA[i], 16) ^ parseInt(hexB[i], 16);
            dist += _HEX_POPCOUNT[xor] || 0;
        }
        return dist;
    }

    function comparePoiFingerprints(fpA, fpB, isNearbyCoords = false) {
        if (!fpA || !fpB || !fpA.h || !fpB.h || !fpA.v || !fpB.v) {
            return { isMatch: false, similarity: 0, hamTotal: 128, rgbDiff: 255 };
        }
        const hamH = hammingDistanceHex(fpA.h, fpB.h);
        const hamV = hammingDistanceHex(fpA.v, fpB.v);
        const hamTotal = hamH + hamV; // 0 ~ 128

        let rgbDiff = 0;
        if (Array.isArray(fpA.c) && Array.isArray(fpB.c) && fpA.c.length === 9 && fpB.c.length === 9) {
            let sumDiff = 0;
            for (let i = 0; i < 9; i++) {
                sumDiff += Math.abs((fpA.c[i] || 0) - (fpB.c[i] || 0));
            }
            rgbDiff = sumDiff / 9;
        }

        const structSim = Math.max(0, 1 - (hamTotal / 64)); // 64 bit 隨機期望距離為 64/128
        const colorSim = Math.max(0, 1 - (rgbDiff / 110));
        const similarity = Math.round((structSim * 0.78 + colorSim * 0.22) * 100);

        // 若兩點座標在 50m 內，容許微幅裁切偏移 (hamTotal <= 20, rgbDiff <= 38)；否則採用嚴格門檻 (hamTotal <= 15, rgbDiff <= 30)
        const maxHam = isNearbyCoords ? 20 : 15;
        const maxRgb = isNearbyCoords ? 38 : 30;
        const minSim = isNearbyCoords ? 84 : 88;

        const isMatch = (hamTotal <= maxHam && rgbDiff <= maxRgb && similarity >= minSim);
        return { isMatch, similarity, hamTotal, rgbDiff };
    }

    // 背景批次計算候選明信片左上角地標指紋（優先計算鄰近座標或同名候選，避免阻塞畫面）
    async function schedulePostcardHashScan(list) {
        if (_pcBgScanRunning || !Array.isArray(list) || list.length === 0) return;
        const cache = getPcImgHashCache();

        // 找出優先需要視覺驗證的候選卡片（例如同座標/100m內但不同名、或同名但座標較遠）
        const priorityUrls = new Set();
        const otherUrls = [];
        const validItems = list.filter(it => it && !it.discontinued && it.image && it.image.startsWith('http'));

        // 預先計算座標/正規化名稱/類型，避免在 O(n²) 內圈重複運算
        const preInfo = validItems.map(it => ({
            c: parseLatLonObj(it.coords),
            n: normalizeNameForDup(it.name),
            t: String(it.type || '菇').trim()
        }));
        for (let i = 0; i < validItems.length; i++) {
            const a = validItems[i];
            const cA = preInfo[i].c;
            const nA = preInfo[i].n;
            for (let j = i + 1; j < validItems.length; j++) {
                const b = validItems[j];
                if (preInfo[i].t !== preInfo[j].t) continue;
                const cB = preInfo[j].c;
                const nB = preInfo[j].n;
                let isCandidate = false;
                if (cA && cB) {
                    const d = getDistanceFromLatLonInKm(cA.lat, cA.lon, cB.lat, cB.lon);
                    if (d <= 0.15) isCandidate = true;
                }
                if (!isCandidate && nA && nB && nA === nB) isCandidate = true;
                if (isCandidate) {
                    if (!cache[a.image]) priorityUrls.add(a.image);
                    if (!cache[b.image]) priorityUrls.add(b.image);
                }
            }
        }

        validItems.forEach(it => {
            if (!cache[it.image] && !priorityUrls.has(it.image)) {
                otherUrls.push(it.image);
            }
        });

        const queue = [...priorityUrls, ...otherUrls.slice(0, 60)];
        if (queue.length === 0) return;

        _pcBgScanRunning = true;
        let newlyHashedCount = 0;
        try {
            for (let i = 0; i < queue.length; i += 3) {
                const batch = queue.slice(i, i + 3);
                const results = await Promise.all(batch.map(u => getOrComputePoiFingerprint(u)));
                results.forEach(r => { if (r) newlyHashedCount++; });
                // 若優先候選算完且有新指紋，先觸發一次畫面更新
                if (i < priorityUrls.size && newlyHashedCount > 0 && (i + 3 >= priorityUrls.size)) {
                    newlyHashedCount = 0;
                    if (currentMode === 'postcard' || currentMode === 'goldbasin') updateView();
                }
                await new Promise(r => setTimeout(r, 120));
            }
        } finally {
            _pcBgScanRunning = false;
            if (newlyHashedCount > 0 && (currentMode === 'postcard' || currentMode === 'goldbasin')) {
                updateView();
            }
        }
    }

    // 手動標記「非重複」配對儲存（本機 localStorage + 隨同步代號雲端同步）
    function getPcDupIgnoreMap() {
        try {
            const raw = JSON.parse(localStorage.getItem('pikmin_pc_dup_ignore_map') || '{}');
            return (raw && typeof raw === 'object') ? raw : {};
        } catch (e) {
            return {};
        }
    }
    function makePcDupPairKey(idA, idB) {
        const clean = (v) => String(v || '').replace(/[.#$\[\]\/]/g, '_');
        return [clean(idA), clean(idB)].sort().join('__');
    }
    window.ignorePostcardDupPair = function(idA, partnerIdsCsv, event) {
        if (!requireApproved('編輯')) return;
        if (event) event.stopPropagation();
        const partnerIds = String(partnerIdsCsv || '').split(',').filter(Boolean);
        if (!idA || partnerIds.length === 0) return;
        const map = getPcDupIgnoreMap();
        const changed = {};
        const ts = Date.now();
        partnerIds.forEach(pid => {
            const k = makePcDupPairKey(idA, pid);
            map[k] = ts;
            changed[k] = ts;
        });
        try {
            localStorage.setItem('pikmin_pc_dup_ignore_map', JSON.stringify(map));
            if (typeof currentSyncId !== 'undefined' && currentSyncId) {
                dbRef('user_pc_dup_ignore/' + currentSyncId).update(changed);
            }
        } catch (e) {}
        _pcDupMemo.clear();
        updateView();
    };

    // 重複偵測結果快取：點擊群組展開/折疊時資料並未改變，避免每次重跑 O(n²) 比對造成卡頓
    const _pcDupMemo = new Map();
    function _pcDupSignature(list, cache) {
        const ignoreKeys = Object.keys(getPcDupIgnoreMap()).sort().join(',');
        let sig = list.length + '#' + Object.keys(cache).length + '#' + ignoreKeys + '#';
        for (let i = 0; i < list.length; i++) {
            const it = list[i];
            if (!it) continue;
            sig += it.id + '|' + (it.name || '') + '|' + (it.coords || '') + '|' + (it.image || '') + '|' + (it.type || '') + '|' + (it.country || '') + '|' + (it.city || '') + '|' + (it.district || '') + '|' + (it.sgActivity || '') + '|' + (it.discontinued ? 1 : 0) + ';';
        }
        return sig;
    }

    function buildPostcardDupPartners(list) {
        if (!Array.isArray(list) || list.length === 0) return new Map();
        const memoSig = _pcDupSignature(list, getPcImgHashCache());
        if (_pcDupMemo.has(memoSig)) return _pcDupMemo.get(memoSig);
        const result = _buildPostcardDupPartnersRaw(list);
        if (_pcDupMemo.size >= 3) _pcDupMemo.delete(_pcDupMemo.keys().next().value);
        _pcDupMemo.set(memoSig, result);
        return result;
    }

    function _buildPostcardDupPartnersRaw(list) {
        const partnersMap = new Map();
        if (!Array.isArray(list) || list.length === 0) return partnersMap;
        const cache = getPcImgHashCache();
        const ignoreMap = getPcDupIgnoreMap();
        const prepared = [];
        list.forEach(item => {
            if (!item || item.discontinued) return;
            const typeKey = String(item.type || '菇').trim().toLowerCase();
            const nameNorm = normalizeNameForDup(item.name);
            const locNorm = normalizeCountryAndCity(item.country, item.city);
            const countryNorm = String(locNorm.country || '').trim().toLowerCase();
            const cityNorm = String(locNorm.city || '').trim().toLowerCase();
            const distNorm = toTW(String(item.district || '')).trim().toLowerCase();
            const coordObj = parseLatLonObj(item.coords);
            const actNorm = String(item.sgActivity || '').trim().toLowerCase();
            const imgUrl = (item.image && item.image !== '無圖片' && item.image.startsWith('http')) ? item.image.trim() : '';
            const fp = (imgUrl && cache[imgUrl] && !cache[imgUrl].invalid) ? cache[imgUrl] : null;
            prepared.push({ item, typeKey, nameNorm, countryNorm, cityNorm, distNorm, coordObj, actNorm, imgUrl, fp });
        });

        for (let i = 0; i < prepared.length; i++) {
            const a = prepared[i];
            for (let j = i + 1; j < prepared.length; j++) {
                const b = prepared[j];
                if (a.typeKey !== b.typeKey) continue;
                if (ignoreMap[makePcDupPairKey(a.item.id, b.item.id)]) continue;

                // 特殊金盆若不同活動名稱，且名稱也不同，不視為重複
                if (a.typeKey === '特殊金盆' && a.actNorm && b.actNorm && a.actNorm !== b.actNorm && a.nameNorm !== b.nameNorm) {
                    continue;
                }

                let distKm = null;
                let distM = null;
                if (a.coordObj && b.coordObj) {
                    if (a.coordObj.norm && a.coordObj.norm === b.coordObj.norm) {
                        distKm = 0;
                        distM = 0;
                    } else {
                        distKm = getDistanceFromLatLonInKm(a.coordObj.lat, a.coordObj.lon, b.coordObj.lat, b.coordObj.lon);
                        distM = Math.round(distKm * 1000);
                    }
                }

                let reason = null;

                // 規則 1：圖片網址完全相同
                if (a.imgUrl && b.imgUrl && a.imgUrl === b.imgUrl) {
                    reason = '同圖片網址';
                }

                // 規則 2：去重音名稱相同「且 (AND)」位於同一地點（徹底消除同座標不同名、或同名但不同座標的誤判！）
                if (!reason && a.nameNorm && b.nameNorm && a.nameNorm === b.nameNorm) {
                    if (distKm !== null) {
                        // 兩張都有座標：必須距離在 100m 內；若名稱較長(>=6字，非通用短名)且同國同城同行政區，放寬至 1km 內（特殊金盆不放寬，只判 100m 內）
                        if (distKm <= 0.1) {
                            reason = distM === 0 ? '同名+同座標' : `同名+座標差${distM}m`;
                        } else if (
                            distKm <= 1.0 &&
                            a.typeKey !== '特殊金盆' &&
                            a.nameNorm.length >= 6 &&
                            a.countryNorm && a.countryNorm === b.countryNorm &&
                            a.cityNorm && a.cityNorm === b.cityNorm &&
                            (!a.distNorm || !b.distNorm || a.distNorm === b.distNorm)
                        ) {
                            reason = '同名+同行政區';
                        }
                    } else if (a.typeKey !== '特殊金盆') {
                        // 其中一張尚未填寫座標：需同國家且同城市（若皆無城市則名稱需 >= 4 字）；特殊金盆只判 100m 內，缺座標不判
                        const sameCountry = a.countryNorm && b.countryNorm && a.countryNorm === b.countryNorm;
                        if (sameCountry) {
                            if (a.cityNorm && b.cityNorm) {
                                if (a.cityNorm === b.cityNorm && (!a.distNorm || !b.distNorm || a.distNorm === b.distNorm)) {
                                    reason = '同名+同城市';
                                }
                            } else if (a.nameNorm.length >= 4) {
                                reason = '同名+同國(缺座標)';
                            }
                        }
                    }

                    // 視覺反向排除：若僅因「同名+同地點」觸發，但兩張有不同圖片且地標指紋相似度明顯偏低 (<60%)，
                    // 視為同地標的不同版明信片，不判為重複
                    if (reason && a.imgUrl && b.imgUrl && a.imgUrl !== b.imgUrl && a.fp && b.fp) {
                        const visualCheck = comparePoiFingerprints(a.fp, b.fp, true);
                        if (visualCheck.similarity < 60) {
                            reason = null;
                        }
                    }
                }

                // 規則 3：明信片「左上角地標照片區」視覺比對 (dHash + 色彩特徵)
                // 針對座標相近 (50m 內) 但名稱不同（如不同語言/錯字），或同國家內同照片的明信片進行視覺判定
                if (!reason && a.fp && b.fp) {
                    const isNearby = (distKm !== null && distKm <= 0.05);
                    const canCompareVisual = isNearby ||
                        (distKm === null && (!a.countryNorm || !b.countryNorm || a.countryNorm === b.countryNorm)) ||
                        (distKm !== null && distKm <= 2.0 && (!a.countryNorm || !b.countryNorm || a.countryNorm === b.countryNorm));
                    if (canCompareVisual) {
                        const cmp = comparePoiFingerprints(a.fp, b.fp, isNearby);
                        if (cmp.isMatch) {
                            reason = `圖片相似${cmp.similarity}%`;
                        }
                    }
                }

                if (reason) {
                    if (!partnersMap.has(a.item.id)) partnersMap.set(a.item.id, []);
                    if (!partnersMap.has(b.item.id)) partnersMap.set(b.item.id, []);
                    partnersMap.get(a.item.id).push({ id: b.item.id, name: b.item.name || '未命名', provider: b.item.provider || '', reason });
                    partnersMap.get(b.item.id).push({ id: a.item.id, name: a.item.name || '未命名', provider: a.item.provider || '', reason });
                }
            }
        }

        // 觸發背景指紋掃描（非阻塞）
        setTimeout(() => schedulePostcardHashScan(list), 60);

        return partnersMap;
    }

    function applySyncId() {
        const inputId = document.getElementById('sync-user-id').value.trim();
        const statusEl = document.getElementById('sync-status');
        const indicator = document.getElementById('sync-status-indicator');
        localStorage.setItem('pikmin_sync_id', inputId);
        currentSyncId = inputId;
        if (favoritesListenerRef) { favoritesListenerRef.off(); favoritesListenerRef = null; }
        if (favPcListenerRef) { favPcListenerRef.off(); favPcListenerRef = null; }
        if (sgLastListenerRef) { sgLastListenerRef.off(); sgLastListenerRef = null; }
        if (window._cocoLastListenerRef) { window._cocoLastListenerRef.off(); window._cocoLastListenerRef = null; }
        if (window._familyLastListenerRef) { window._familyLastListenerRef.off(); window._familyLastListenerRef = null; }
        if (window._dupIgnoreListenerRef) { window._dupIgnoreListenerRef.off(); window._dupIgnoreListenerRef = null; }
        if (calEventsListenerRef) { calEventsListenerRef.off(); calEventsListenerRef = null; }
        if (inputId) {
            statusEl.innerText = '已連線🟢'; statusEl.classList.add('active');
            if(indicator) indicator.innerText = '🟢 已連線';
            // 監聽雲端「非重複」標記（跨裝置同步）
            window._dupIgnoreListenerRef = dbRef('user_pc_dup_ignore/' + inputId);
            window._dupIgnoreListenerRef.on('value', (snapshot) => {
                const data = snapshot.val();
                if (data && typeof data === 'object') {
                    try {
                        const local = getPcDupIgnoreMap();
                        let pushBack = {};
                        Object.keys(data).forEach(k => {
                            if (data[k] && !local[k]) local[k] = data[k];
                        });
                        Object.keys(local).forEach(k => {
                            if (local[k] && !data[k]) pushBack[k] = local[k];
                        });
                        localStorage.setItem('pikmin_pc_dup_ignore_map', JSON.stringify(local));
                        if (canWriteBackground() && Object.keys(pushBack).length > 0) dbRef('user_pc_dup_ignore/' + inputId).update(pushBack);
                        _pcDupMemo.clear();
                        updateView();
                    } catch (e) {}
                } else {
                    try {
                        const local = getPcDupIgnoreMap();
                        if (canWriteBackground() && Object.keys(local).length > 0) dbRef('user_pc_dup_ignore/' + inputId).update(local);
                    } catch (e) {}
                }
            });
            favoritesListenerRef = dbRef('user_favorites/' + inputId);
            favoritesListenerRef.on('value', (snapshot) => { 
                const data = snapshot.val();
                cloudFavorites = Array.isArray(data) ? data : (data ? Object.values(data) : []); 
                updateView(); 
            });
            favPcListenerRef = dbRef('user_pc_fav/' + inputId);
            favPcListenerRef.on('value', (snapshot) => {
                const data = snapshot.val();
                cloudPcFav = Array.isArray(data) ? data : (data ? Object.values(data) : []);
                updateView();
            });
            // 監聽雲端自訂活動同步
            calEventsListenerRef = dbRef('user_calendar_events/' + inputId);
            calEventsListenerRef.on('value', (snapshot) => {
                const data = snapshot.val();
                if (data && typeof data === 'object') {
                    const events = Array.isArray(data) ? data : Object.values(data);
                    localStorage.setItem('pikmin_custom_calendar_events', JSON.stringify(events));
                    if (currentMode === 'goldbasin' && gbViewMode === 'calendar') {
                        renderGbCalendar();
                    }
                }
            });
            // 即時監聽雲端個人特殊金盆領取記錄，合併到 localStorage 與目前列表（跨裝置同步）
            sgLastListenerRef = dbRef('user_sg_last/' + inputId);
            sgLastListenerRef.on('value', (snapshot) => {
                const data = snapshot.val();
                if (data && typeof data === 'object') {
                    try {
                        let local = JSON.parse(localStorage.getItem('pikmin_sgLast_map') || '{}');
                        const clearedMap = window._sgLastClearedAt || {};
                        const nowTs = Date.now();
                        let pushBack = {};
                        // 合併：取每個 key 的較新日期（忽略剛在本機清除的項目）
                        Object.keys(data).forEach(k => {
                            if (clearedMap[k] && (nowTs - clearedMap[k] < 10000)) return;
                            if (!local[k] || data[k] > local[k]) local[k] = data[k];
                        });
                        // 本機較新的記錄補回雲端
                        Object.keys(local).forEach(k => {
                            if (!data[k] || local[k] > data[k]) pushBack[k] = local[k];
                        });
                        localStorage.setItem('pikmin_sgLast_map', JSON.stringify(local));
                        postcardList.forEach(item => {
                            if (local[item.id]) {
                                if (!item.sgLast || local[item.id] > item.sgLast) item.sgLast = local[item.id];
                            } else if (!(clearedMap[item.id] && (nowTs - clearedMap[item.id] < 10000))) {
                                item.sgLast = "";
                            }
                        });
                        if (canWriteBackground() && Object.keys(pushBack).length > 0) dbRef('user_sg_last/' + inputId).update(pushBack);
                        updateView();
                    } catch(e) {}
                } else {
                    // 雲端尚無資料：把本機既有記錄上傳
                    try {
                        const local = JSON.parse(localStorage.getItem('pikmin_sgLast_map') || '{}');
                        if (canWriteBackground() && Object.keys(local).length > 0) dbRef('user_sg_last/' + inputId).update(local);
                    } catch(e) {}
                }
            });
            // 即時監聽雲端個人 CoCo 聯名活動領取記錄 (跨裝置同步)
            window._cocoLastListenerRef = dbRef('user_coco_last/' + inputId);
            window._cocoLastListenerRef.on('value', (snapshot) => {
                const data = snapshot.val();
                if (data && typeof data === 'object') {
                    try {
                        let local = JSON.parse(localStorage.getItem('pikmin_coco_last_map') || '{}');
                        let pushBack = {};
                        Object.keys(data).forEach(k => {
                            if (!local[k] || data[k] > local[k]) local[k] = data[k];
                        });
                        Object.keys(local).forEach(k => {
                            if (!data[k] || local[k] > data[k]) pushBack[k] = local[k];
                        });
                        localStorage.setItem('pikmin_coco_last_map', JSON.stringify(local));
                        if (canWriteBackground() && Object.keys(pushBack).length > 0) dbRef('user_coco_last/' + inputId).update(pushBack);
                        if (currentMode === 'coco' && typeof window.renderCocoView === 'function') {
                            window.renderCocoView();
                        }
                    } catch(e) {}
                } else {
                    try {
                        const local = JSON.parse(localStorage.getItem('pikmin_coco_last_map') || '{}');
                        if (canWriteBackground() && Object.keys(local).length > 0) dbRef('user_coco_last/' + inputId).update(local);
                    } catch(e) {}
                }
            });
            // 即時監聽雲端個人 全家聯名活動 領取記錄 (跨裝置同步)
            window._familyLastListenerRef = dbRef('user_family_last/' + inputId);
            window._familyLastListenerRef.on('value', (snapshot) => {
                const data = snapshot.val();
                if (data && typeof data === 'object') {
                    try {
                        let local = JSON.parse(localStorage.getItem('pikmin_family_last_map') || '{}');
                        let pushBack = {};
                        Object.keys(data).forEach(k => {
                            if (!local[k] || data[k] > local[k]) local[k] = data[k];
                        });
                        Object.keys(local).forEach(k => {
                            if (!data[k] || local[k] > data[k]) pushBack[k] = local[k];
                        });
                        localStorage.setItem('pikmin_family_last_map', JSON.stringify(local));
                        if (canWriteBackground() && Object.keys(pushBack).length > 0) dbRef('user_family_last/' + inputId).update(pushBack);
                        if (currentMode === 'family' && typeof window.renderFamilyView === 'function') {
                            window.renderFamilyView();
                        }
                    } catch(e) {}
                } else {
                    try {
                        const local = JSON.parse(localStorage.getItem('pikmin_family_last_map') || '{}');
                        if (canWriteBackground() && Object.keys(local).length > 0) dbRef('user_family_last/' + inputId).update(local);
                    } catch(e) {}
                }
            });
        } else {
            statusEl.innerText = '未啟用'; statusEl.classList.remove('active');
            if(indicator) indicator.innerText = '⚪ 未連線';
            cloudFavorites = []; cloudPcFav = []; updateView();
        }
    }

    function toggleCollectPostcard(id) {
        if (!requireApproved('收藏')) return;
        if (!currentSyncId) { alert('請先切換到「設定」頁面輸入您的「同步代號」，才能啟用跨裝置收藏功能喔！'); switchTab('settings'); document.getElementById('sync-user-id').focus(); return; }
        let updatedFavorites = [...cloudFavorites];
        if (updatedFavorites.includes(id)) updatedFavorites = updatedFavorites.filter(item => item !== id);
        else updatedFavorites.push(id);
        dbRef('user_favorites/' + currentSyncId).set(updatedFavorites);
    }

    function togglePcFav(id) {
        if (!requireApproved('收藏')) return;
        if (!currentSyncId) { alert('請先切換到「設定」頁面輸入您的「同步代號」，才能啟用我的最愛功能喔！'); switchTab('settings'); document.getElementById('sync-user-id').focus(); return; }
        let updated = [...cloudPcFav];
        if (updated.includes(id)) updated = updated.filter(x => x !== id);
        else updated.push(id);
        dbRef('user_pc_fav/' + currentSyncId).set(updated);
    }

    function markPostcardClaimedToday(id, e) {
        if (!requireApproved('記錄領取')) return;
        if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        const todayStr = `${y}-${m}-${d}`;
        
        try {
            let personal = JSON.parse(localStorage.getItem('pikmin_sgLast_map') || '{}');
            personal[id] = todayStr;
            localStorage.setItem('pikmin_sgLast_map', JSON.stringify(personal));
            if (typeof currentSyncId !== 'undefined' && currentSyncId) {
                dbRef('user_sg_last/' + currentSyncId).update({ [id]: todayStr });
            }
        } catch(err){}
        
        const foundPc = postcardList.find(x => x.id === id);
        if (foundPc) foundPc.sgLast = todayStr;
        
        updateView();
    }

    function getPostcardActInfo(item) {
        if (!item) return { mainAct: '未分類', subAct: '' };
        const rawAct = (item.sgActivity || item.tag || '未分類').trim();
        let mainAct = rawAct;
        let subAct = (item.sgSubActivity || '').trim();
        if (!subAct) {
            const sepMatch = rawAct.match(/\s*(?:[-/＞>]|——|=>|->)\s*/);
            if (sepMatch) {
                const sepIdx = rawAct.indexOf(sepMatch[0]);
                mainAct = rawAct.substring(0, sepIdx).trim();
                subAct = rawAct.substring(sepIdx + sepMatch[0].length).trim();
            }
        }
        return { mainAct, subAct };
    }

    // 群組說明以活動名稱為 key（Firebase key 不可含 . # $ [ ] /，以底線取代）
    function sgGroupNoteKey(mainAct) {
        return String(mainAct || '').replace(/[.#$\[\]\/]/g, '_');
    }

    // 編輯活動群組的獨立說明（與個別金盆的說明分開存放）
    window.editSgGroupNote = function(mainAct, e) {
        if (e) e.stopPropagation();
        if (!requireApproved('編輯')) return;
        const key = sgGroupNoteKey(mainAct);
        const current = sgGroupNotes[key] || '';
        const input = prompt(`群組說明（${mainAct}）：\n留空並按確定可清除說明。`, current);
        if (input === null) return;
        const val = input.trim();
        if (val === current) return;
        if (val) {
            sgGroupNotes[key] = val;
            dbRef('settings/sgGroupNotes/' + key).set(val);
        } else {
            delete sgGroupNotes[key];
            dbRef('settings/sgGroupNotes/' + key).remove();
        }
        updateView();
    };

    function markGroupClaimedToday(mainAct, subAct, e) {
        if (!requireApproved('記錄領取')) return;
        if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        const todayStr = `${y}-${m}-${d}`;
        
        let personal = {};
        try {
            personal = JSON.parse(localStorage.getItem('pikmin_sgLast_map') || '{}');
        } catch(err){}

        let count = 0;
        const changed = {};
        postcardList.forEach(item => {
            if (item.type === '特殊金盆') {
                const info = getPostcardActInfo(item);
                if (info.mainAct === mainAct) {
                    if (subAct === '__ALL__' || info.subAct === subAct) {
                        item.sgLast = todayStr;
                        personal[item.id] = todayStr;
                        changed[item.id] = todayStr;
                        count++;
                    }
                }
            }
        });

        try {
            localStorage.setItem('pikmin_sgLast_map', JSON.stringify(personal));
            if (typeof currentSyncId !== 'undefined' && currentSyncId) {
                if (Object.keys(changed).length > 0) dbRef('user_sg_last/' + currentSyncId).update(changed);
            }
        } catch(err){}

        updateView();
    }

    function setTodayDate(inputId) {
        const el = document.getElementById(inputId);
        if (!el) return;
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        el.value = `${y}-${m}-${d}`;
    }

    function clearInputDate(inputId) {
        const el = document.getElementById(inputId);
        if (el) el.value = '';
    }

    function initSg24hTimeSelects() {
        document.querySelectorAll('.sg-24h-hour').forEach(sel => {
            if (sel.options.length > 0) return;
            if (sel.dataset.optional === '1') {
                const emptyOpt = document.createElement('option');
                emptyOpt.value = '';
                emptyOpt.textContent = '--';
                sel.appendChild(emptyOpt);
            }
            for (let h = 0; h < 24; h++) {
                const val = String(h).padStart(2, '0');
                const opt = document.createElement('option');
                opt.value = val;
                opt.textContent = val;
                sel.appendChild(opt);
            }
            sel.value = sel.dataset.optional === '1' ? '' : (sel.dataset.default || '00');
        });
        document.querySelectorAll('.sg-24h-min').forEach(sel => {
            if (sel.options.length > 0) return;
            if (sel.dataset.optional === '1') {
                const emptyOpt = document.createElement('option');
                emptyOpt.value = '';
                emptyOpt.textContent = '--';
                sel.appendChild(emptyOpt);
            }
            for (let m = 0; m < 60; m++) {
                const val = String(m).padStart(2, '0');
                const opt = document.createElement('option');
                opt.value = val;
                opt.textContent = val;
                sel.appendChild(opt);
            }
            sel.value = sel.dataset.optional === '1' ? '' : (sel.dataset.default || '00');
        });
    }

    function updateSgTimeOnlyValue(baseId) {
        const hiddenEl = document.getElementById(baseId);
        const hourEl = document.getElementById(baseId + '-hour');
        const minEl = document.getElementById(baseId + '-min');
        if (!hiddenEl || !hourEl || !minEl) return;
        if (hourEl.value && !minEl.value) minEl.value = '00';
        if (!hourEl.value || !minEl.value) {
            hiddenEl.value = '';
            return;
        }
        hiddenEl.value = `${hourEl.value}:${minEl.value}`;
    }

    function syncSgTimeOnlyUI(baseId) {
        initSg24hTimeSelects();
        const hiddenEl = document.getElementById(baseId);
        const hourEl = document.getElementById(baseId + '-hour');
        const minEl = document.getElementById(baseId + '-min');
        if (!hiddenEl || !hourEl || !minEl) return;
        const val = (hiddenEl.value || '').trim();
        if (!val || !val.includes(':')) {
            hourEl.value = '';
            minEl.value = '';
            return;
        }
        const [hh, mm] = val.split(':');
        hourEl.value = hh.padStart(2, '0');
        minEl.value = mm.slice(0, 2).padStart(2, '0');
    }

    window.clearSgDailyWindow = function(prefix) {
        ['-start', '-end'].forEach(suffix => {
            const h = document.getElementById(prefix + suffix);
            if (h) h.value = '';
            syncSgTimeOnlyUI(prefix + suffix);
        });
    };

    function updateSgDateTimeValue(baseId) {
        const hiddenEl = document.getElementById(baseId);
        const dateEl = document.getElementById(baseId + '-date');
        const hourEl = document.getElementById(baseId + '-hour');
        const minEl = document.getElementById(baseId + '-min');
        if (!hiddenEl || !dateEl) return;
        if (!dateEl.value) {
            hiddenEl.value = '';
            return;
        }
        const hh = (hourEl && hourEl.value) ? hourEl.value : (hourEl?.dataset?.default || '00');
        const mm = (minEl && minEl.value) ? minEl.value : (minEl?.dataset?.default || '00');
        hiddenEl.value = `${dateEl.value}T${hh}:${mm}`;
    }

    function syncSgDateTimeUI(baseId) {
        initSg24hTimeSelects();
        const hiddenEl = document.getElementById(baseId);
        const dateEl = document.getElementById(baseId + '-date');
        const hourEl = document.getElementById(baseId + '-hour');
        const minEl = document.getElementById(baseId + '-min');
        if (!hiddenEl || !dateEl || !hourEl || !minEl) return;
        const val = hiddenEl.value || '';
        if (!val) {
            dateEl.value = '';
            hourEl.value = hourEl.dataset.default || '00';
            minEl.value = minEl.dataset.default || '00';
            return;
        }
        dateEl.value = val.slice(0, 10);
        if (val.includes('T') && val.length >= 16) {
            hourEl.value = val.slice(11, 13);
            minEl.value = val.slice(14, 16);
        } else {
            hourEl.value = hourEl.dataset.default || '00';
            minEl.value = minEl.dataset.default || '00';
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initSg24hTimeSelects);
    } else {
        initSg24hTimeSelects();
    }


    dbRef('user_profiles').on('value', (snapshot) => {
        userProfiles = snapshot.val() || {};
        renderPlayerRoster();
        renderPostcardQuickSearch();
        if (typeof updateView === 'function') updateView();
    });

    // 舊版 mushrooms 轉移腳本已移除，避免刪除到空的時候又從舊資料庫自動恢復

    let _didRepairShortUrlMushCoords = false;
    function repairShortUrlMushroomCoordsOnce(list) {
        if (_didRepairShortUrlMushCoords || !Array.isArray(list) || list.length === 0) return;
        if (!canWriteBackground()) return;
        const fixMap = {
            '-P8keL7H40AfzOa2yxr0': { coords: '23.9927520, -104.6744850', country: '墨西哥', city: '杜蘭戈' },
            '-P8kebbpA88PRhVihOhq': { coords: '31.4169150, -109.8784020', country: '美國', city: 'Bisbee' },
            '-P8kfKl7iNnKMZnyH4iJ': { coords: '31.4188600, -109.8858690', country: '美國', city: 'Bisbee' },
            '-P8kgDnCXRFUwxVxirnh': { coords: '31.4359780, -109.8997820', country: '美國', city: 'Bisbee' },
            '-P8khCiQn49i2cLWQmqs': { coords: '-21.1271360, -49.0174520', country: '巴西', city: 'Catanduva' },
            '-P8kihuJjG5pVHpbVBFF': { coords: '-21.1206460, -49.0385740', country: '巴西', city: 'Catanduva' },
            '-P8kjEF3dNJ_MniccLOx': { coords: '-21.1763020, -48.8947460', country: '巴西', city: 'Pindorama' },
            '-P8kjQN52Ims-Sq9qgHI': { coords: '-21.1923100, -48.8980020', country: '巴西', city: 'Pindorama' },
            '-P8kjbab_rmvKaFAG93D': { coords: '-21.1902730, -48.9015840', country: '巴西', city: 'Pindorama' },
            '-P8klr7b6BfoMIC0Oiq0': { coords: '24.4022680, -104.3143680', country: '墨西哥', city: 'Francisco I. Madero' },
            '-P8kmJ0j658Q4IRKPvoP': { coords: '24.4481350, -104.1123660', country: '墨西哥', city: 'Guadalupe Victoria' }
        };
        _didRepairShortUrlMushCoords = true;
        list.forEach((item) => {
            const fix = fixMap[item.id];
            if (!fix) return;
            const cur = String(item.coords || '').trim();
            if (!/^https?:\/\//i.test(cur)) return;
            const updates = { coords: normalizeCoords(fix.coords) };
            if (!item.country) updates.country = fix.country;
            if (!item.city) updates.city = fix.city;
            dbRef('mushrooms_v2/' + item.id).update(updates);
        });
    }

    let _didMigrateClaimerSlot0 = false;
    function migrateClaimerSlot0Once(list) {
        if (_didMigrateClaimerSlot0 || !Array.isArray(list) || list.length === 0) return;
        if (!canWriteBackground()) return;
        _didMigrateClaimerSlot0 = true;
        list.forEach((item) => {
            const claimer = (item.user || '').trim();
            if (!claimer) return;
            const slots = Array.isArray(item.slots) ? [...item.slots] : ['', '', '', '', ''];
            while (slots.length < 5) slots.push('');
            if (slots[0] !== '✔️') return;
            const lower = claimer.toLowerCase();
            const existsInOther = slots.slice(1, 5).some(s => (s || '').trim().toLowerCase() === lower);
            if (existsInOther) return;
            slots[0] = claimer;
            dbRef('mushrooms_v2/' + item.id + '/slots').set(slots.slice(0, 5));
        });
    }

    dbRef('mushrooms_v2').on('value', (snapshot) => {
        const cloudData = snapshot.val();
        dataList = [];
        const seenMushSnap = new Set();
        const now = Date.now();
        if (cloudData) {
            Object.keys(cloudData).forEach((key) => {
                const item = cloudData[key];
                if (isAutoDeleteOn && canWriteBackground() && item.targetTime != null && (now - item.targetTime >= 7200000)) {
                    dbRef('mushrooms_v2/' + key).remove();
                } else {
                    const normCoord = normalizeCoords(item.coords || '').toLowerCase();
                    if (normCoord) {
                        const sig = `${item.sn ?? ''}|${normCoord}|${(item.user || '').trim()}|${item.targetTime ?? ''}`;
                        if (seenMushSnap.has(sig)) return;
                        seenMushSnap.add(sig);
                    }
                    const locNorm = normalizeCountryAndCity(item.country || "", item.city || "");
                    dataList.push({
                        id: key, sn: item.sn, user: item.user || "",
                        country: locNorm.country, city: locNorm.city, name: item.name || "未命名",
                        coords: item.coords || "", tag: item.tag || "", targetTime: item.targetTime != null ? item.targetTime : null,
                        slots: item.slots || ['', '', '', '', ''], kind: item.kind === '普通菇' ? '元素菇' : (item.kind || null) 
                    });
                }
            });
        }
        migrateClaimerSlot0Once(dataList);
        repairShortUrlMushroomCoordsOnce(dataList);
        updateView();
    });

    // ===== 重點標記 Firebase 即時監聽 =====
    database.ref('mushroom_pins').on('value', (snapshot) => {
        const data = snapshot.val() || {};
        pinnedMushroomsSet = new Set(Object.keys(data).filter(k => data[k]));
        updateView();
    });

    dbRef('postcards').on('value', (snapshot) => {
        const cloudData = snapshot.val();
        postcardList = [];
        if (cloudData) {
            Object.keys(cloudData).forEach((key) => {
                const typeVal = cloudData[key].type;
                const locNorm = normalizeCountryAndCity(cloudData[key].country || "", cloudData[key].city || "");
                postcardList.push({
                    id: key, type: toTW(String(typeVal || "菇")), name: (cloudData[key].name && cloudData[key].name !== "未命名") ? cloudData[key].name : "", 
                    subname: cloudData[key].subname || "",
                    country: locNorm.country, city: locNorm.city,
                    district: toTW(cloudData[key].district || ""),
                    coords: cloudData[key].coords || "",
                    tag: cloudData[key].tag || "", image: cloudData[key].image || "無圖片",
                    auth: cloudData[key].auth || "",
                    note: cloudData[key].note || "",
                    targetTime: cloudData[key].targetTime, 
                    provider: cloudData[key].provider || cloudData[key].user || cloudData[key].userName || cloudData[key].author || cloudData[key].creator || cloudData[key].syncId || "",
                    discontinued: cloudData[key].discontinued === true,
                    sgType: cloudData[key].sgType || '常駐',
                    sgStart: cloudData[key].sgStart || null,
                    sgEnd: cloudData[key].sgEnd || null,
                    sgDailyStart: cloudData[key].sgDailyStart || null,
                    sgDailyEnd: cloudData[key].sgDailyEnd || null,
                    sgActivity: cloudData[key].sgActivity || "",
                    sgSubActivity: cloudData[key].sgSubActivity || "",
                    sgOpenDate: cloudData[key].sgOpenDate || "",
                    sgCooldown: cloudData[key].sgCooldown || "",
                    sgLast: "" // sgLast 屬個人記錄，不從共享資料庫讀取，由下方 localStorage 合併
                });
            });
        }
        // 合併個人領取記錄（localStorage 優先於雲端，避免 Firebase 事件觸發時蓋掉本機剛儲存的記錄）
        try {
            const personalSgLast = JSON.parse(localStorage.getItem('pikmin_sgLast_map') || '{}');
            if (Object.keys(personalSgLast).length > 0) {
                postcardList.forEach(item => {
                    if (personalSgLast[item.id]) {
                        // 取較新的日期（字串比較 YYYY-MM-DD 格式可直接比較大小）
                        if (!item.sgLast || personalSgLast[item.id] > item.sgLast) {
                            item.sgLast = personalSgLast[item.id];
                        }
                    }
                });
            }
        } catch(err) {}
        updateView();
        if (!window._todayNoticeTriggered) {
            window._todayNoticeTriggered = true;
            setTimeout(() => {
                if (typeof checkAndShowTodayNotice === 'function') {
                    checkAndShowTodayNotice(false);
                }
            }, 300);
        }
    });

    recordPageViewIfApproved();
    dbRef('views').on('value', snap => { document.getElementById('view-counter-text').innerText = `雲端總瀏覽次數：${snap.val() || 0} 次`; });

    const nowMonth = new Date().getFullYear() + '-' + String(new Date().getMonth() + 1).padStart(2, '0');
    dbRef('settings/mapUsage/' + nowMonth + '/count').on('value', snap => {
        const count = snap.val() || 0;
        const el = document.getElementById('map-usage-count');
        const bar = document.getElementById('map-usage-bar');
        if (el) el.innerText = count;
        if (bar) {
            const pct = Math.min(100, Math.round(count / 28000 * 100));
            bar.style.width = pct + '%';
            bar.style.background = pct >= 90 ? 'linear-gradient(90deg,#f97316,#ef4444)' : 'linear-gradient(90deg,#0ea5e9,#6366f1)';
        }
    });

    // 全域自動刪除開關（從 Firebase 同步）
    dbRef('settings/autoDelete').on('value', snap => {
        isAutoDeleteOn = snap.val() === true;
        const cb = document.getElementById('auto-delete-toggle');
        const slider = document.getElementById('auto-delete-slider');
        const status = document.getElementById('auto-delete-status');
        if (cb) cb.checked = isAutoDeleteOn;
        if (slider) slider.style.background = isAutoDeleteOn ? '#22c55e' : '#ccc';
        if (status) {
            status.textContent = isAutoDeleteOn ? '✅ 自動清理已啟用（全域生效）' : '⛔ 目前已關閉自動清理';
            status.style.color = isAutoDeleteOn ? '#15803d' : '#dc2626';
        }
        // 同步首頁巨菇分頁的狀態小標籤
        const homePill = document.getElementById('cleanup-home-status');
        if (homePill) {
            if (isAutoDeleteOn) {
                homePill.textContent = '✅ 已啟用';
                homePill.className = 'cleanup-status-pill on';
            } else {
                homePill.textContent = '⛔ 已關閉';
                homePill.className = 'cleanup-status-pill off';
            }
        }
    });

    // 特殊金盆活動群組說明（獨立於個別金盆的說明）
    dbRef('settings/sgGroupNotes').on('value', snap => {
        sgGroupNotes = snap.val() || {};
        if (currentMode === 'goldbasin' || currentMode === 'postcard') updateView();
    });

    // 全域共用 ImgBB API 金鑰（由管理員設定並同步給團員）
    let cloudImgbbApiKey = '';
    dbRef('settings/imgbbApiKey').on('value', snap => {
        cloudImgbbApiKey = typeof snap.val() === 'string' ? snap.val().trim() : '';
        if (typeof updateImgbbSyncStatusUI === 'function') updateImgbbSyncStatusUI();
    });

    // 全域共用 Google Cloud Vision API 金鑰（由管理員設定並同步給已登入審核團員）
    let cloudVisionApiKey = '';
    let _visionCloudLoaded = false;
    dbRef('settings/visionApiKey').on('value', snap => {
        cloudVisionApiKey = typeof snap.val() === 'string' ? snap.val().trim() : '';
        _visionCloudLoaded = true;
        if (typeof updateVisionSyncStatusUI === 'function') updateVisionSyncStatusUI();
    });

    // 全域共用 Cloudinary 圖床設定（由管理員設定並同步給團員，主力圖床）
    let cloudCloudinaryConfig = { cloudName: '', uploadPreset: '' };
    dbRef('settings/cloudinaryConfig').on('value', snap => {
        const val = snap.val() || {};
        cloudCloudinaryConfig = {
            cloudName: typeof val.cloudName === 'string' ? val.cloudName.trim() : '',
            uploadPreset: typeof val.uploadPreset === 'string' ? val.uploadPreset.trim() : ''
        };
        if (typeof updateCloudinarySyncStatusUI === 'function') updateCloudinarySyncStatusUI();
    });

    // 純點監聽器
    dbRef('landmarks').on('value', (snapshot) => {
        const cloudData = snapshot.val();
        landmarkList = [];
        if (cloudData) {
            Object.keys(cloudData).forEach((key) => {
                let typeVal = cloudData[key].type || '';
                let subtypeVal = cloudData[key].subtype || '';
                if (typeVal === '行李標籤' || typeVal === '行李吊牌') {
                    typeVal = '機場';
                    subtypeVal = '機場行李吊牌';
                    // 自動回寫資料庫修正舊資料（只有通過審核的人才寫入）
                    if (canWriteBackground()) dbRef('landmarks/' + key).update({ type: '機場', subtype: '機場行李吊牌' });
                }
                if (typeVal === '機場' && !subtypeVal) {
                    subtypeVal = '飛機玩具';
                    if (canWriteBackground()) dbRef('landmarks/' + key).update({ subtype: '飛機玩具' });
                }
                const locNorm = normalizeCountryAndCity(cloudData[key].country || '', cloudData[key].city || '');
                landmarkList.push({
                    id: key,
                    type: typeVal,
                    subtype: subtypeVal,
                    coords: cloudData[key].coords || '',
                    note: cloudData[key].note || '',
                    country: locNorm.country,
                    city: locNorm.city,
                    district: toTW(cloudData[key].district || ''),
                    confirmed: cloudData[key].confirmed || false,
                    timestamp: cloudData[key].timestamp || 0
                });
            });
            landmarkList.sort((a, b) => b.timestamp - a.timestamp);
        }
        renderLandmarks();
    });

    function getDistanceFromLatLonInKm(lat1, lon1, lat2, lon2) {
        const R = 6371; 
        const dLat = (lat2 - lat1) * (Math.PI / 180);
        const dLon = (lon2 - lon1) * (Math.PI / 180);
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    // ===== 純點種類標準定義（原創5大色系方卡圖示 + 完整別名相容） =====
    // 色系：nature(自然翠綠)、food(美食暖橘)、shop(購物粉紫)、transit(交通天藍)、culture(文化靛藍)
    const LM_THEME_PALETTES = {
        nature:  { bg: '#dcfce7', border: '#86efac' },
        food:    { bg: '#ffedd5', border: '#fdba74' },
        shop:    { bg: '#fae8ff', border: '#f0abfc' },
        transit: { bg: '#e0f2fe', border: '#7dd3fc' },
        culture: { bg: '#e0e7ff', border: '#a5b4fc' }
    };

    const LM_STANDARD_CATEGORIES = [
        { label: '大學&學院',       icon: '🏛️', theme: 'culture', aliases: ['大學&學院', '大學＆學院', '大學', '學院', '大學和學院'] },
        { label: '山丘',            icon: '🏔️', theme: 'nature',  aliases: ['山丘', '山岳景觀', '山'] },
        { label: '五金行',          icon: '🛠️', theme: 'shop',    aliases: ['五金行', '五金工具', '五金店'] },
        { label: '公車站',          icon: '🚏', theme: 'transit', aliases: ['公車站', '公車站牌', '巴士站', '公車'] },
        { label: '公園',            icon: '🍀', theme: 'nature',  aliases: ['公園', '公園綠地'] },
        { label: '化妝品',          icon: '💅', theme: 'shop',    aliases: ['化妝品', '美妝百貨', '化妝品商店', '美妝', '美妝店', '化妝品店'] },
        { label: '文具店',          icon: '📐', theme: 'culture', aliases: ['文具店', '文具書坊', '文具'] },
        { label: '水邊',            icon: '💧', theme: 'nature',  aliases: ['水邊', '親水水岸', '河邊', '湖邊', '運河', '水岸'] },
        { label: '主題樂園',        icon: '🎠', theme: 'culture', aliases: ['主題樂園', '遊樂園區', '遊樂園'] },
        { label: '自助洗衣店&乾洗', icon: '🫧', theme: 'shop',    aliases: ['自助洗衣店&乾洗', '自助洗衣店&乾洗店', '自助洗衣店＆乾洗店', '洗衣＆乾洗', '自助洗衣店和乾洗店', '自助洗衣店', '洗衣店', '乾洗', '乾洗店'] },
        { label: '車站',            icon: '🚆', theme: 'transit', aliases: ['車站', '鐵道車站', '火車站', '捷運站', '地鐵站', '電車站'] },
        { label: '咖哩',            icon: '🥘', theme: 'food',    aliases: ['咖哩', '濃香咖哩', '咖哩店', '咖哩餐廳'] },
        { label: '咖啡杯',          icon: '🧋', theme: 'food',    aliases: ['咖啡杯', '咖啡茶飲', '咖啡廳', '咖啡店', '咖啡'] },
        { label: '拉麵店',          icon: '🍥', theme: 'food',    aliases: ['拉麵店', '日式拉麵', '拉麵'] },
        { label: '服裝店',          icon: '🧥', theme: 'shop',    aliases: ['服裝店', '時尚服飾', '服飾店'] },
        { label: '便利店',          icon: '🏪', theme: 'shop',    aliases: ['便利店', '超商便利店', '便利商店', '超商'] },
        { label: '美容院',          icon: '💇', theme: 'shop',    aliases: ['美容院', '沙龍美髮', '美髮店', '理髮店', '髮廊'] },
        { label: '美術館',          icon: '🎨', theme: 'culture', aliases: ['美術館', '藝廊美術館', '畫廊'] },
        { label: '海灘',            icon: '🐚', theme: 'nature',  aliases: ['海灘', '陽光海灘', '沙灘', '海邊'] },
        { label: '神社和寺廟',      icon: '🏮', theme: 'culture', aliases: ['神社和寺廟', '神社與寺院', '神社', '寺廟'] },
        { label: '動物園',          icon: '🦁', theme: 'nature',  aliases: ['動物園', '生態動物園'] },
        { label: '甜點店',          icon: '🧁', theme: 'food',    aliases: ['甜點店', '法式甜點', '馬卡龍', '甜甜圈', '蛋糕店', '甜點'] },
        { label: '森林',            icon: '🌿', theme: 'nature',  aliases: ['森林', '森林步道'] },
        { label: '超市',            icon: '🧺', theme: 'shop',    aliases: ['超市', '生鮮超市', '超級市場'] },
        { label: '郵局',            icon: '✉️', theme: 'transit', aliases: ['郵局', '郵政局所'] },
        { label: '飯店',            icon: '🛎️', theme: 'transit', aliases: ['飯店', '渡假飯店', '旅館', '酒店'] },
        { label: '義式餐廳',        icon: '🍕', theme: 'food',    aliases: ['義式餐廳', '義式披薩', '披薩', '義大利麵', '義式料理'] },
        { label: '路邊',            icon: '🪧', theme: 'transit', aliases: ['路邊', '街角路邊'] },
        { label: '電影院',          icon: '🍿', theme: 'culture', aliases: ['電影院', '影城戲院', '戲院'] },
        { label: '電器行',          icon: '🔋', theme: 'shop',    aliases: ['電器行', '3C電器行', '電池', '電器店'] },
        { label: '圖書館',          icon: '📖', theme: 'culture', aliases: ['圖書館', '圖書閱覽館', '書店'] },
        { label: '壽司',            icon: '🍱', theme: 'food',    aliases: ['壽司', '握壽司店', '壽司店', '壽司餐廳'] },
        { label: '漢堡',            icon: '🍟', theme: 'food',    aliases: ['漢堡', '美式漢堡', '漢堡店'] },
        { label: '墨西哥餐廳',      icon: '🌯', theme: 'food',    aliases: ['墨西哥餐廳', '墨式塔可', '塔可'] },
        { label: '橋樑',            icon: '🌁', theme: 'transit', aliases: ['橋樑', '景觀橋樑', '橋'] },
        { label: '機場',            icon: '🛫', theme: 'transit', aliases: ['機場', '國際機場'] },
        { label: '餐廳',            icon: '🍽️', theme: 'food',    aliases: ['餐廳', '主廚餐廳'] },
        { label: '韓國餐廳',        icon: '🍲', theme: 'food',    aliases: ['韓國餐廳', '韓式料理', '韓式餐廳'] },
        { label: '藥局',            icon: '🩺', theme: 'shop',    aliases: ['藥局', '健保藥局', '藥妝店'] },
        { label: '麵包店',          icon: '🥖', theme: 'food',    aliases: ['麵包店', '烘焙麵包坊', '烘焙坊'] },
        { label: '體育館',          icon: '🏅', theme: 'culture', aliases: ['體育館', '運動體育館', '體育場', '運動場'] },
        { label: '下雪',            icon: '☃️', theme: 'nature',  aliases: ['下雪', '降雪限定', '雪', '雪天'] }
    ];

    const LM_EXTRA_ICONS = {
        '下雪': '☃️',
        '雨天': '☔',
        '下雨': '☔',
        '植物園': '🪴',
        '博物館': '🏺',
        '展覽': '🎭',
        '景點': '🔭'
    };

    let selectedLmTypes = new Set();
    let lmConfirmFilter = 'all'; // 'all' | 'confirmed' | 'unconfirmed'
    let lmShowOnlyAvailable = false;
    let lmForceShowAllCards = false;
    let currentFilteredLandmarks = [];

    function getLmCategoryIcon(typeStr) {
        const t = (typeStr || '').trim();
        for (const cat of LM_STANDARD_CATEGORIES) {
            if (cat.label === t || cat.aliases.includes(t)) return cat.icon;
        }
        return LM_EXTRA_ICONS[t] || '📍';
    }

    function getLmStandardLabel(typeStr) {
        const t = (typeStr || '').trim();
        for (const cat of LM_STANDARD_CATEGORIES) {
            if (cat.label === t || cat.aliases.includes(t)) return cat.label;
        }
        return t || '純點';
    }

    function doesItemMatchCategory(itemType, catObj) {
        const t = (itemType || '').trim();
        if (!t) return false;
        return catObj.label === t || (catObj.aliases && catObj.aliases.includes(t));
    }

    window.onLmLocationFilterChange = function(level) {
        const cityEl = document.getElementById('lm-city-filter');
        const distEl = document.getElementById('lm-district-filter');
        if (level === 'country') {
            if (cityEl) cityEl.value = '';
            if (distEl) distEl.value = '';
        } else if (level === 'city') {
            if (distEl) distEl.value = '';
        }
        lmForceShowAllCards = false;
        renderLandmarks();
    };

    window.toggleLmCategoryFilter = function(catLabel) {
        if (selectedLmTypes.has(catLabel)) {
            selectedLmTypes.delete(catLabel);
        } else {
            selectedLmTypes.add(catLabel);
        }
        lmForceShowAllCards = false;
        renderLandmarks();
    };

    window.clearLmCategoryFilter = function() {
        selectedLmTypes.clear();
        lmForceShowAllCards = false;
        renderLandmarks();
    };

    window.setLmConfirmFilter = function(mode) {
        lmConfirmFilter = mode || 'all';
        renderLandmarks();
    };

    window.toggleLandmarkConfirmedQuick = function(id, currentConfirmed, event) {
        if (!requireApproved('編輯')) return;
        if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
        dbRef('landmarks/' + id).update({ confirmed: !currentConfirmed });
    };

    window.toggleLmShowOnlyAvailable = function() {
        lmShowOnlyAvailable = !lmShowOnlyAvailable;
        renderLandmarks();
    };

    window.toggleLmForceShowAll = function(val) {
        lmForceShowAllCards = !!val;
        renderLandmarks();
    };

    window.copyFilteredLmCoords = function(btn, subsetMode) {
        let sourceList = currentFilteredLandmarks || [];
        if (subsetMode === 'confirmed') {
            sourceList = sourceList.filter(i => !!i.confirmed);
        } else if (subsetMode === 'unconfirmed') {
            sourceList = sourceList.filter(i => !i.confirmed);
        }
        if (sourceList.length === 0) {
            alert('目前沒有可複製的純點座標！');
            return;
        }
        const os = typeof detectOS === 'function' ? detectOS() : 'unknown';
        const seen = new Set();
        const lines = [];
        sourceList.forEach(item => {
            if (!item.coords) return;
            const normalized = normalizeCoords(String(item.coords));
            if (!normalized || seen.has(normalized)) return;
            seen.add(normalized);
            lines.push((os === 'ios' || os === 'macos' || os === 'windows') ? normalized.replace(/,/g, ' ') : normalized);
        });
        if (lines.length === 0) {
            alert('目前篩選結果中沒有有效座標！');
            return;
        }
        const text = lines.join('\n');
        const origHtml = btn ? btn.innerHTML : '';
        const onSuccess = () => {
            if (btn) {
                btn.innerHTML = `✅ 已複製 ${lines.length} 筆！`;
                setTimeout(() => { btn.innerHTML = origHtml; }, 1800);
            }
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(onSuccess).catch(() => {
                alert('複製失敗，請手動複製。');
            });
        } else {
            alert('複製失敗，請手動複製。');
        }
    };

    function renderLandmarks() {
        const container = document.getElementById('landmark-list');
        const emptyEl = document.getElementById('landmark-empty');
        const totalHeaderEl = document.getElementById('lm-total-header');
        const countryEl = document.getElementById('lm-country-filter');
        const cityEl = document.getElementById('lm-city-filter');
        const distEl = document.getElementById('lm-district-filter');
        const pillsContainer = document.getElementById('lm-category-pills');
        const actionsContainer = document.getElementById('lm-cat-actions');
        const statusFilterBar = document.getElementById('lm-status-filter-bar');
        const searchVal = (document.getElementById('lm-search')?.value || '').trim();
        if (!container) return;

        // 預先計算重複判斷：座標距離 100m 以內視為重複，並記錄重複對象供卡片顯示
        const dupPartners = new Map(); // id → [{type, subtype, note, dist_m}]
        const parsedItems = landmarkList.map(item => {
            const m = (item.coords || '').match(/(-?\d+(?:\.\d+)?)(?:[\s,，]+)(-?\d+(?:\.\d+)?)/);
            return { id: item.id, type: getLmStandardLabel(item.type), rawType: item.type || '純點', subtype: item.subtype || '', note: item.note || '',
                     lat: m ? parseFloat(m[1]) : null, lon: m ? parseFloat(m[2]) : null };
        });
        for (let i = 0; i < parsedItems.length; i++) {
            for (let j = i + 1; j < parsedItems.length; j++) {
                const a = parsedItems[i], b = parsedItems[j];
                if (a.lat === null || b.lat === null) continue;
                const distM = Math.round(getDistanceFromLatLonInKm(a.lat, a.lon, b.lat, b.lon) * 1000);
                if (distM <= 100 && a.type === b.type) {
                    if (!dupPartners.has(a.id)) dupPartners.set(a.id, []);
                    if (!dupPartners.has(b.id)) dupPartners.set(b.id, []);
                    dupPartners.get(a.id).push({ type: b.rawType, subtype: b.subtype, note: b.note, distM });
                    dupPartners.get(b.id).push({ type: a.rawType, subtype: a.subtype, note: a.note, distM });
                }
            }
        }
        const checkLmDuplicate = (item) => dupPartners.has(item.id);

        // 1. 國家下拉選單更新
        let selectedCountry = countryEl ? countryEl.value : '';
        if (countryEl) {
            const countries = [...new Set(landmarkList.map(i => (i.country || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'zh-Hant'));
            if (selectedCountry && !countries.includes(selectedCountry)) selectedCountry = '';
            countryEl.innerHTML = '<option value="">全部國家</option>' +
                countries.map(c => `<option value="${escapeHtml(c)}" ${selectedCountry === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('');
        }

        let locFiltered = selectedCountry
            ? landmarkList.filter(i => (i.country || '').trim() === selectedCountry)
            : [...landmarkList];

        // 2. 縣市下拉選單更新（依所選國家連動）
        let selectedCity = cityEl ? cityEl.value : '';
        if (cityEl) {
            const cities = [...new Set(locFiltered.map(i => (i.city || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'zh-Hant'));
            if (selectedCity && !cities.includes(selectedCity)) selectedCity = '';
            cityEl.innerHTML = '<option value="">全部縣市</option>' +
                cities.map(c => `<option value="${escapeHtml(c)}" ${selectedCity === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('');
        }

        if (selectedCity) {
            locFiltered = locFiltered.filter(i => (i.city || '').trim() === selectedCity);
        }

        // 3. 行政區下拉選單更新（依所選國家 + 縣市連動）
        let selectedDistrict = distEl ? distEl.value : '';
        if (distEl) {
            const districts = [...new Set(locFiltered.map(i => (i.district || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'zh-Hant'));
            if (selectedDistrict && !districts.includes(selectedDistrict)) selectedDistrict = '';
            distEl.innerHTML = '<option value="">全部行政區</option>' +
                districts.map(d => `<option value="${escapeHtml(d)}" ${selectedDistrict === d ? 'selected' : ''}>${escapeHtml(d)}</option>`).join('');
        }

        if (selectedDistrict) {
            locFiltered = locFiltered.filter(i => (i.district || '').trim() === selectedDistrict);
        }

        // 4. 依確認狀態過濾前的統計（供狀態切換按鈕顯示數量）
        // 整理所有純點種類（標準分類 + 資料庫中未涵蓋的自訂種類）
        const allCategories = [...LM_STANDARD_CATEGORIES];
        const existingTypes = [...new Set(landmarkList.map(i => (i.type || '').trim()).filter(Boolean))];
        existingTypes.forEach(t => {
            const alreadyCovered = allCategories.some(cat => cat.label === t || (cat.aliases && cat.aliases.includes(t)));
            if (!alreadyCovered) {
                allCategories.push({
                    label: t,
                    icon: getLmCategoryIcon(t),
                    aliases: [t]
                });
            }
        });

        // 依確認狀態過濾做準備
        const locAndStatusPool = lmConfirmFilter === 'confirmed'
            ? locFiltered.filter(i => !!i.confirmed)
            : lmConfirmFilter === 'unconfirmed'
                ? locFiltered.filter(i => !i.confirmed)
                : locFiltered;

        // 計算各種類在目前地區(&狀態)篩選下的筆數
        const catCounts = new Map();
        let availableCatCount = 0;
        allCategories.forEach(cat => {
            const cnt = locAndStatusPool.filter(item => doesItemMatchCategory(item.type, cat)).length;
            catCounts.set(cat.label, cnt);
            if (cnt > 0) availableCatCount++;
        });

        // 渲染純點種類右上角操作按鈕
        if (actionsContainer) {
            const btns = [];
            if (selectedLmTypes.size > 0) {
                btns.push(`<button type="button" class="lm-cat-action-btn clear" onclick="clearLmCategoryFilter()">✕ 清除已選 (${selectedLmTypes.size})</button>`);
            }
            btns.push(`<button type="button" class="lm-cat-action-btn" onclick="toggleLmShowOnlyAvailable()">${lmShowOnlyAvailable ? '👁️ 顯示全部種類 (' + allCategories.length + ')' : '🔍 只看有資料種類 (' + availableCatCount + ')'}</button>`);
            actionsContainer.innerHTML = btns.join('');
        }

        // 渲染純點種類膠囊按鈕網格（做法B：有資料的分類排前面，0筆的分類變暗並排在最後）
        if (pillsContainer) {
            const baseCategories = lmShowOnlyAvailable
                ? allCategories.filter(cat => (catCounts.get(cat.label) || 0) > 0 || selectedLmTypes.has(cat.label))
                : allCategories;

            const withData = baseCategories.filter(cat => (catCounts.get(cat.label) || 0) > 0);
            const withoutData = baseCategories.filter(cat => (catCounts.get(cat.label) || 0) === 0);
            const displayCategories = [...withData, ...withoutData];

            pillsContainer.innerHTML = displayCategories.map(cat => {
                const isActive = selectedLmTypes.has(cat.label);
                const cnt = catCounts.get(cat.label) || 0;
                const isEmptyCat = cnt === 0 && !isActive;
                const countBadge = cnt > 0
                    ? `<span class="lm-pill-count">${cnt}</span>`
                    : `<span class="lm-pill-count zero">0</span>`;
                const safeLabel = escapeHtml(cat.label).replace(/'/g, "\\'");
                const pal = LM_THEME_PALETTES[cat.theme] || { bg: '#f1f5f9', border: '#e2e8f0' };
                return `<button type="button" class="lm-cat-pill${isActive ? ' active' : ''}${isEmptyCat ? ' lm-empty-cat' : ''}" style="--chip-bg:${pal.bg}; --chip-border:${pal.border};" onclick="toggleLmCategoryFilter('${safeLabel}')" title="${escapeHtml(cat.label)} (${cnt} 筆)">
                    <span class="lm-chip-icon">${cat.icon}</span>
                    <span class="lm-chip-label">${escapeHtml(cat.label)}</span>
                    ${countBadge}
                </button>`;
            }).join('');
        }

        // 5. 依選取的純點種類（可多選）過濾
        let preStatusFiltered = [...locFiltered];
        if (selectedLmTypes.size > 0) {
            const activeCatObjs = allCategories.filter(cat => selectedLmTypes.has(cat.label));
            preStatusFiltered = preStatusFiltered.filter(item => activeCatObjs.some(cat => doesItemMatchCategory(item.type, cat)));
        }

        // 6. 關鍵字或座標搜尋過濾
        let searchCoords = null;
        const coordMatch = searchVal.match(/(-?\d+(?:\.\d+)?)(?:[\s,，]+)(-?\d+(?:\.\d+)?)/);
        if (coordMatch) {
            searchCoords = { lat: parseFloat(coordMatch[1]), lon: parseFloat(coordMatch[2]) };
            preStatusFiltered.forEach(item => {
                const ic = (item.coords || '').match(/(-?\d+(?:\.\d+)?)(?:[\s,，]+)(-?\d+(?:\.\d+)?)/);
                item._dist = ic ? getDistanceFromLatLonInKm(searchCoords.lat, searchCoords.lon, parseFloat(ic[1]), parseFloat(ic[2])) : 99999;
            });
            preStatusFiltered = preStatusFiltered.filter(i => i._dist <= 1);
        } else if (searchVal) {
            const terms = searchVal.toLowerCase().split(/\s+/).filter(Boolean);
            preStatusFiltered = preStatusFiltered.filter(item => {
                const isDup = checkLmDuplicate(item);
                const dupText = isDup ? '重複 重複座標 重複純點' : '';
                const confirmText = item.confirmed ? '已確認' : '未確認 待確認';
                const stdType = getLmStandardLabel(item.type);
                const textToSearch = [item.country, item.city, item.district, item.type, stdType, item.subtype, item.note, dupText, confirmText].filter(Boolean).join(' ').toLowerCase();
                return terms.every(t => textToSearch.includes(t));
            });
        }

        // 統計目前條件下的「已確認」與「未確認」筆數，並渲染狀態切換膠囊
        const confirmedTotalInPool = preStatusFiltered.filter(i => !!i.confirmed).length;
        const unconfirmedTotalInPool = preStatusFiltered.length - confirmedTotalInPool;

        if (statusFilterBar) {
            statusFilterBar.innerHTML = `
                <button type="button" class="lm-status-filter-pill ${lmConfirmFilter === 'all' ? 'active-all' : ''}" onclick="setLmConfirmFilter('all')">
                    全部 (${preStatusFiltered.length})
                </button>
                <button type="button" class="lm-status-filter-pill ${lmConfirmFilter === 'confirmed' ? 'active-confirmed' : ''}" onclick="setLmConfirmFilter('confirmed')">
                    ✅ 已確認 (${confirmedTotalInPool})
                </button>
                <button type="button" class="lm-status-filter-pill ${lmConfirmFilter === 'unconfirmed' ? 'active-unconfirmed' : ''}" onclick="setLmConfirmFilter('unconfirmed')">
                    ⏳ 未確認 (${unconfirmedTotalInPool})
                </button>
            `;
        }

        let filtered = lmConfirmFilter === 'confirmed'
            ? preStatusFiltered.filter(i => !!i.confirmed)
            : lmConfirmFilter === 'unconfirmed'
                ? preStatusFiltered.filter(i => !i.confirmed)
                : [...preStatusFiltered];

        // 判斷是否已設定任何篩選條件
        const hasActiveFilter = Boolean(
            selectedCountry ||
            selectedCity ||
            selectedDistrict ||
            selectedLmTypes.size > 0 ||
            lmConfirmFilter !== 'all' ||
            searchVal ||
            lmForceShowAllCards
        );

        // 排序篩選結果
        const sortFn = (a, b) => {
            if (searchCoords) return a._dist - b._dist;
            const tA = getLmStandardLabel(a.type), tB = getLmStandardLabel(b.type);
            if (tA !== tB) return tA.localeCompare(tB, 'zh-Hant');
            const sA = a.subtype || '', sB = b.subtype || '';
            if (sA !== sB) return sA.localeCompare(sB, 'zh-Hant');
            const cA = a.country || '', cB = b.country || '';
            if (cA !== cB) return cA.localeCompare(cB, 'zh-Hant');
            const latA = parseFloat((a.coords || '').split(/[\s,，]+/)[0]) || 0;
            const latB = parseFloat((b.coords || '').split(/[\s,，]+/)[0]) || 0;
            return latB - latA;
        };
        filtered.sort(sortFn);

        currentFilteredLandmarks = filtered;

        // 7. 更新頂部總數、重複提示與「一鍵複製篩選座標」按鈕
        const dupCount = filtered.filter(checkLmDuplicate).length;
        const dupInfo = dupCount > 0
            ? ` <span style="color:#ef4444; font-size:12px; font-weight:700; background:#fee2e2; padding:3px 9px; border-radius:999px; border:1px solid #fca5a5; cursor:pointer;" onclick="document.getElementById('lm-search').value='重複'; renderLandmarks()">⚠️ 重複 ${dupCount} 筆</span>`
            : '';
        const batchCopyBtn = (hasActiveFilter && filtered.length > 0)
            ? ` <button type="button" class="lm-batch-copy-btn" onclick="copyFilteredLmCoords(this)" title="一鍵複製目前篩選出的所有純點座標">📋 複製篩選座標 (${filtered.length})</button>`
            : '';
        if (totalHeaderEl) {
            const countLabel = (filtered.length !== landmarkList.length)
                ? `篩選出 ${filtered.length} 個純點（共 ${landmarkList.length} 個）`
                : `共 ${landmarkList.length} 個純點`;
            totalHeaderEl.innerHTML = `<span>${countLabel}</span>${dupInfo}${batchCopyBtn}`;
        }

        // 若尚未點選任何「種類」、「地區」、「狀態」或輸入搜尋，預設保持下方乾淨
        if (!hasActiveFilter) {
            if (emptyEl) emptyEl.style.display = 'none';
            container.innerHTML = `
                <div class="lm-idle-hint">
                    <div>👆 請點選上方任一「純點種類」、「確認狀態」或選擇「國家 / 縣市」以展開對應純點卡片</div>
                    <button type="button" class="lm-cat-action-btn" onclick="toggleLmForceShowAll(true)" style="padding:5px 14px; font-size:12px;">👀 直接展開全部純點 (${landmarkList.length} 筆)</button>
                </div>
            `;
            return;
        }

        if (filtered.length === 0) {
            container.innerHTML = '';
            if (emptyEl) emptyEl.style.display = 'block';
            return;
        }
        if (emptyEl) emptyEl.style.display = 'none';
        container.innerHTML = '';

        // 建立導航卡片的通用函數
        function makeLmCard(item, extraBadge) {
            const isDuplicate = checkLmDuplicate(item);
            const isConfirmed = !!item.confirmed;
            const location = [escapeHtml(item.country), escapeHtml(item.city), escapeHtml(item.district)].filter(Boolean).join(' · ');
            const card = document.createElement('div');
            card.className = 'lm-nav-card ' + (isConfirmed ? 'lm-is-confirmed' : 'lm-is-unconfirmed') + (isDuplicate ? ' lm-dup' : '');

            const statusBadge = isConfirmed
                ? `<span class="lm-status-badge confirmed" onclick="toggleLandmarkConfirmedQuick('${item.id}', true, event)" title="點擊可切換為未確認">✅ 已確認</span>`
                : `<span class="lm-status-badge unconfirmed" onclick="toggleLandmarkConfirmedQuick('${item.id}', false, event)" title="點擊可標記為已確認">⏳ 未確認</span>`;

            const typeIcon = getLmCategoryIcon(item.type);
            const displayType = getLmStandardLabel(item.type);
            const headerBadges = [
                `<span class="lm-type-pill"><span>${typeIcon}</span><span>${escapeHtml(displayType)}</span></span>`,
                item.subtype ? `<span class="lm-subtype-pill">${escapeHtml(item.subtype)}</span>` : '',
                isDuplicate ? `<span class="lm-dup-pill">⚠️ 重複</span>` : '',
                extraBadge || '',
                statusBadge
            ].filter(Boolean).join('');

            // 重複對象資訊
            const partners = dupPartners.get(item.id) || [];
            const partnerHtml = isDuplicate && partners.length > 0
                ? partners.map(p => {
                    const label = [p.type, p.subtype].filter(Boolean).join(' › ');
                    const notePart = p.note ? `「${escapeHtml(p.note)}」` : '(無備註)';
                    return `<div style="margin-top:4px; font-size:10px; color:#b45309; background:#fef3c7; padding:3px 7px; border-radius:5px; border:1px dashed #f59e0b;">⚠️ 與【${escapeHtml(label)}】${notePart} 重複 · ${p.distM}m</div>`;
                }).join('')
                : '';

            card.innerHTML = `
                <div class="lm-nav-card-header">${headerBadges}</div>
                <div class="lm-nav-body">
                    <div class="lm-nav-title">📍 ${location || '(未填地點)'}</div>
                    ${item.note ? `<div class="lm-nav-note">${linkifyHtml(item.note)}</div>` : ''}
                    ${partnerHtml}
                </div>
                <div class="lm-nav-actions">
                    <button class="lm-copy-btn" onclick="copyCoords('${escapeHtml(item.coords).replace(/'/g, "\\'")}', this)">📍 複製座標</button>
                    <button class="lm-icon-btn map" onclick="goToMapCoords('${escapeHtml(item.coords).replace(/'/g, "\\'")}')" title="開啟地圖">🗺️</button>
                    <button class="lm-icon-btn edit" onclick="editLandmark('${item.id}')" title="修改">✏️</button>
                </div>
            `;
            return card;
        }

        // 將卡片明確分為「✅ 已確認純點」與「⏳ 未確認純點」兩大區塊顯示
        const confirmedItems = filtered.filter(i => !!i.confirmed);
        const unconfirmedItems = filtered.filter(i => !i.confirmed);

        function renderStatusSection(title, itemsList, modeClass, subsetKey) {
            if (itemsList.length === 0) return;
            const secHeader = document.createElement('div');
            secHeader.className = 'lm-status-section-header ' + modeClass;
            secHeader.innerHTML = `
                <div style="display:flex; align-items:center; gap:6px;">
                    <span>${title}</span>
                    <span style="font-size:12px; padding:2px 8px; border-radius:999px; background:rgba(255,255,255,0.7);">${itemsList.length} 筆</span>
                </div>
                <button type="button" class="lm-batch-copy-btn" style="${modeClass === 'unconfirmed' ? 'background:linear-gradient(135deg,#f59e0b,#d97706); box-shadow:0 2px 6px rgba(245,158,11,0.28);' : ''}" onclick="copyFilteredLmCoords(this, '${subsetKey}')">
                    📋 複製此區座標 (${itemsList.length})
                </button>
            `;
            container.appendChild(secHeader);

            const grid = document.createElement('div');
            grid.className = 'lm-nav-grid';
            itemsList.forEach(item => {
                let extraBadge = '';
                if (searchCoords && typeof item._dist === 'number') {
                    const distText = item._dist < 1 ? (item._dist * 1000).toFixed(0) + ' m' : item._dist.toFixed(1) + ' km';
                    extraBadge = `<span class="lm-dist-badge">📏 ${distText}</span>`;
                }
                grid.appendChild(makeLmCard(item, extraBadge));
            });
            container.appendChild(grid);
        }

        renderStatusSection('✅ 已確認純點（實測正確）', confirmedItems, 'confirmed', 'confirmed');
        renderStatusSection('⏳ 未確認純點（待實測驗證）', unconfirmedItems, 'unconfirmed', 'unconfirmed');
    }

    function editLandmark(id) {
        openTimeModalById(id, 'landmark');
    }

    function deleteLandmark(id) {
        if (!requireApproved('刪除')) return;
        if (confirm('確定要刪除這筆純點資料嗎？')) {
            dbRef('landmarks/' + id).remove();
        }
    }

    function getEffectiveVisionApiKey() {
        let key = (localStorage.getItem('pikmin_vision_api_key') || '').trim();
        if (!key) {
            const el = document.getElementById('vision-api-key');
            const domVal = el ? el.value.trim() : '';
            if (domVal) {
                key = domVal;
                localStorage.setItem('pikmin_vision_api_key', key);
            }
        }
        if (!key && canWriteBackground() && typeof cloudVisionApiKey === 'string' && cloudVisionApiKey.trim()) {
            return cloudVisionApiKey.trim();
        }
        return key;
    }

    function updateVisionSyncStatusUI() {
        const statusEl = document.getElementById('vision-sync-status');
        const inputEl = document.getElementById('vision-api-key');
        const localKey = (localStorage.getItem('pikmin_vision_api_key') || '').trim();
        const cloudKey = (typeof cloudVisionApiKey === 'string' ? cloudVisionApiKey.trim() : '');
        const ownerMode = typeof isOwner === 'function' && isOwner();
        const approvedMode = typeof canWriteBackground === 'function' && canWriteBackground();

        // 管理員若本機已有舊金鑰且雲端尚未設定，自動同步一次到雲端
        if (ownerMode && _visionCloudLoaded && localKey && !cloudKey && !window._didAutoPushVisionKey) {
            window._didAutoPushVisionKey = true;
            dbRef('settings/visionApiKey').set(localKey).catch(() => {});
        }
        if (ownerMode && cloudKey && inputEl && !inputEl.value && document.activeElement !== inputEl) {
            inputEl.value = cloudKey;
        }
        if (!statusEl) return;
        if (ownerMode) {
            if (cloudKey) {
                statusEl.textContent = '☁️ 已同步至 Firebase，已登入審核團員免填即可截圖辨識（管理員修改會即時同步）';
                statusEl.style.color = '#15803d';
            } else {
                statusEl.textContent = '⚪ 雲端尚未設定 Vision API 金鑰';
                statusEl.style.color = '#64748b';
            }
        } else if (localKey) {
            statusEl.textContent = '🔑 目前使用您本機填寫的個人 Vision API 金鑰';
            statusEl.style.color = '#0369a1';
        } else if (cloudKey && approvedMode) {
            statusEl.textContent = '☁️ 已自動套用管理員同步的 Vision API 金鑰（免填即可截圖辨識）';
            statusEl.style.color = '#15803d';
        } else if (cloudKey) {
            statusEl.textContent = '🔒 登入並通過審核後將自動套用雲端 Vision API 金鑰';
            statusEl.style.color = '#b45309';
        } else {
            statusEl.textContent = '⚪ 尚未設定 Vision API 金鑰';
            statusEl.style.color = '#64748b';
        }
    }

    function saveVisionApiKey() {
        const el = document.getElementById('vision-api-key');
        const key = el ? el.value.trim() : '';
        localStorage.setItem('pikmin_vision_api_key', key);
        if (typeof isOwner === 'function' && isOwner()) {
            const req = key
                ? dbRef('settings/visionApiKey').set(key)
                : dbRef('settings/visionApiKey').remove();
            req.then(() => {
                cloudVisionApiKey = key;
                updateVisionSyncStatusUI();
            }).catch(err => {
                const statusEl = document.getElementById('vision-sync-status');
                if (statusEl) {
                    statusEl.textContent = '⚠️ 已存於本機，但雲端同步失敗：' + (err && err.message ? err.message : '權限不足');
                    statusEl.style.color = '#b45309';
                }
            });
        } else {
            updateVisionSyncStatusUI();
        }
    }

    function getEffectiveCloudinaryConfig() {
        const localName = (localStorage.getItem('pikmin_cloudinary_cloud_name') || '').trim();
        const localPreset = (localStorage.getItem('pikmin_cloudinary_upload_preset') || '').trim();
        if (localName && localPreset) return { cloudName: localName, uploadPreset: localPreset };
        const cn = (cloudCloudinaryConfig && cloudCloudinaryConfig.cloudName) ? cloudCloudinaryConfig.cloudName.trim() : '';
        const up = (cloudCloudinaryConfig && cloudCloudinaryConfig.uploadPreset) ? cloudCloudinaryConfig.uploadPreset.trim() : '';
        if (cn && up) return { cloudName: cn, uploadPreset: up };
        return null;
    }

    function updateCloudinarySyncStatusUI() {
        const statusEl = document.getElementById('cloudinary-sync-status');
        const cnEl = document.getElementById('cloudinary-cloud-name');
        const upEl = document.getElementById('cloudinary-upload-preset');
        const localName = (localStorage.getItem('pikmin_cloudinary_cloud_name') || '').trim();
        const localPreset = (localStorage.getItem('pikmin_cloudinary_upload_preset') || '').trim();
        const cnCloud = (cloudCloudinaryConfig && cloudCloudinaryConfig.cloudName) ? cloudCloudinaryConfig.cloudName.trim() : '';
        const upCloud = (cloudCloudinaryConfig && cloudCloudinaryConfig.uploadPreset) ? cloudCloudinaryConfig.uploadPreset.trim() : '';
        const hasCloud = !!(cnCloud && upCloud);
        const ownerMode = typeof isOwner === 'function' && isOwner();

        if (ownerMode && hasCloud) {
            if (cnEl && !cnEl.value && document.activeElement !== cnEl) cnEl.value = cnCloud;
            if (upEl && !upEl.value && document.activeElement !== upEl) upEl.value = upCloud;
        }
        if (!statusEl) return;
        if (ownerMode) {
            if (hasCloud) {
                statusEl.textContent = '☁️ 已同步至 Firebase，全體團員免填即可直傳 Cloudinary（管理員修改會即時同步）';
                statusEl.style.color = '#15803d';
            } else {
                statusEl.textContent = '⚪ 雲端尚未設定 Cloudinary（請同時填入 Cloud Name 與 Unsigned Upload Preset）';
                statusEl.style.color = '#64748b';
            }
        } else if (localName && localPreset) {
            statusEl.textContent = '🔑 目前使用您本機填寫的個人 Cloudinary 設定';
            statusEl.style.color = '#0369a1';
        } else if (hasCloud) {
            statusEl.textContent = '☁️ 已自動套用管理員同步的 Cloudinary 全球 CDN 圖床（免填即可直傳）';
            statusEl.style.color = '#15803d';
        } else {
            statusEl.textContent = '⚪ 尚未設定 Cloudinary（未設定時將自動改用 ImgBB 或 Meee 備援）';
            statusEl.style.color = '#64748b';
        }
    }

    window.saveCloudinaryConfig = function() {
        const cnEl = document.getElementById('cloudinary-cloud-name');
        const upEl = document.getElementById('cloudinary-upload-preset');
        const cloudName = cnEl ? cnEl.value.trim() : '';
        const uploadPreset = upEl ? upEl.value.trim() : '';
        localStorage.setItem('pikmin_cloudinary_cloud_name', cloudName);
        localStorage.setItem('pikmin_cloudinary_upload_preset', uploadPreset);
        if (typeof isOwner === 'function' && isOwner()) {
            const req = (cloudName && uploadPreset)
                ? dbRef('settings/cloudinaryConfig').set({ cloudName, uploadPreset })
                : (!cloudName && !uploadPreset ? dbRef('settings/cloudinaryConfig').remove() : Promise.resolve());
            req.then(() => {
                if (cloudName && uploadPreset) cloudCloudinaryConfig = { cloudName, uploadPreset };
                else if (!cloudName && !uploadPreset) cloudCloudinaryConfig = { cloudName: '', uploadPreset: '' };
                updateCloudinarySyncStatusUI();
            }).catch(err => {
                const statusEl = document.getElementById('cloudinary-sync-status');
                if (statusEl) {
                    statusEl.textContent = '⚠️ 已存於本機，但雲端同步失敗：' + (err && err.message ? err.message : '權限不足');
                    statusEl.style.color = '#b45309';
                }
            });
        } else {
            updateCloudinarySyncStatusUI();
        }
    };

    function getEffectiveImgbbApiKey() {
        const localKey = (localStorage.getItem('pikmin_imgbb_api_key') || '').trim();
        if (localKey) return localKey;
        return (typeof cloudImgbbApiKey === 'string' ? cloudImgbbApiKey.trim() : '');
    }

    function updateImgbbSyncStatusUI() {
        const statusEl = document.getElementById('imgbb-sync-status');
        const inputEl = document.getElementById('imgbb-api-key');
        const localKey = (localStorage.getItem('pikmin_imgbb_api_key') || '').trim();
        const cloudKey = (typeof cloudImgbbApiKey === 'string' ? cloudImgbbApiKey.trim() : '');
        const ownerMode = typeof isOwner === 'function' && isOwner();

        // 管理員本機為空但雲端已有金鑰時，自動帶入方便檢視或更新（一般團員不顯示明文）
        if (ownerMode && inputEl && !inputEl.value && cloudKey && document.activeElement !== inputEl) {
            inputEl.value = cloudKey;
        }
        if (!statusEl) return;
        if (ownerMode) {
            if (cloudKey) {
                statusEl.textContent = '☁️ 已同步至 Firebase，全體團員免填即可直接使用（管理員修改會即時同步）';
                statusEl.style.color = '#15803d';
            } else {
                statusEl.textContent = '⚪ 雲端尚未設定共用金鑰（管理員填入後會自動同步給全體團員）';
                statusEl.style.color = '#64748b';
            }
        } else if (localKey) {
            statusEl.textContent = '🔑 目前使用您本機填寫的個人 ImgBB 金鑰';
            statusEl.style.color = '#0369a1';
        } else if (cloudKey) {
            statusEl.textContent = '☁️ 已自動套用管理員同步的共用 ImgBB 金鑰（免填即可站內直傳）';
            statusEl.style.color = '#15803d';
        } else {
            statusEl.textContent = '⚪ 尚未設定 ImgBB 金鑰（可等待管理員同步，或自行填入個人金鑰）';
            statusEl.style.color = '#64748b';
        }
    }

    window.saveImgbbApiKey = function() {
        const el = document.getElementById('imgbb-api-key');
        const key = el ? el.value.trim() : '';
        localStorage.setItem('pikmin_imgbb_api_key', key);
        if (typeof isOwner === 'function' && isOwner()) {
            const req = key ? dbRef('settings/imgbbApiKey').set(key) : dbRef('settings/imgbbApiKey').remove();
            req.then(() => {
                cloudImgbbApiKey = key;
                updateImgbbSyncStatusUI();
            }).catch(err => {
                const statusEl = document.getElementById('imgbb-sync-status');
                if (statusEl) {
                    statusEl.textContent = '⚠️ 已存於本機，但雲端同步失敗：' + (err && err.message ? err.message : '權限不足');
                    statusEl.style.color = '#b45309';
                }
            });
        } else {
            updateImgbbSyncStatusUI();
        }
    };

    function saveAutoDeletePref() {
        if (!requireApproved('更改設定')) return;
        const cb = document.getElementById('auto-delete-toggle');
        if (!cb) return;
        // 寫入 Firebase，全域生效
        dbRef('settings/autoDelete').set(cb.checked);
    }

    function loadAutoDeletePref() {
        // UI 狀態已由 Firebase 監聽器自動更新，此處不需要做任何事
    }

    function getCurrentMonth() {
        const now = new Date();
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    }

    function listenVisionUsage() {
        const month = getCurrentMonth();
        const ref = dbRef('vision_usage/' + month);
        
        // 一次性遷移：把 localStorage 的舊計數搬到 Firebase
        const oldUsage = JSON.parse(localStorage.getItem('pikmin_vision_usage') || '{"month":"","count":0}');
        if (oldUsage.month === month && oldUsage.count > 0 && canWriteBackground()) {
            ref.transaction((curr) => {
                const firebaseCount = curr || 0;
                const localCount = oldUsage.count;
                return Math.max(firebaseCount, localCount);
            }, (error, committed) => {
                // 只有成功寫入後才清除 localStorage
                if (!error && committed) {
                    localStorage.removeItem('pikmin_vision_usage');
                }
            });
        }
        
        ref.on('value', (snap) => {
            let count = snap.val() || 0;
            // 2026-07 特例：至少從 5 開始
            if (month === '2026-07' && count < 5) count = 5;
            const display = document.getElementById('vision-usage-display');
            if (display) {
                display.innerText = `本月 API 使用量 (${month})：${count} / 999 次`;
                if (count >= 999) {
                    display.style.color = '#ef4444';
                } else {
                    display.style.color = 'var(--text-muted)';
                }
            }
        });
    }

    function getVisionUsage() {
        // 改為從 Firebase 同步，此函式僅供「讀取當前快取顯示值」用
        const display = document.getElementById('vision-usage-display');
        if (display) {
            const match = display.innerText.match(/：(\d+)\s*\//);
            const count = match ? parseInt(match[1]) : 0;
            return { month: getCurrentMonth(), count };
        }
        return { month: getCurrentMonth(), count: 0 };
    }

    function incrementVisionUsage() {
        if (!canWriteBackground()) return;
        const month = getCurrentMonth();
        dbRef('vision_usage/' + month).transaction((curr) => {
            const next = (curr || 0) + 1;
            // 2026-07 特例：至少從 5 開始
            return month === '2026-07' ? Math.max(next, 5) : next;
        });
    }

    function updateVisionUsageDisplay() {
        // 由 listenVisionUsage 即時監聽更新，此函式保留為空以兼容舊呼叫
    }

    function extractCoordsFromUrl(url) {
        if (!url) return null;
        
        // Pattern 1: @lat,lon (e.g. Google Maps style @22.252961,114.166483)
        let m = url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
        if (m) return `${parseFloat(m[1]).toFixed(6)},${parseFloat(m[2]).toFixed(6)}`;
        
        // Pattern 2: ll=lat,lon or pll=lat,lon
        m = url.match(/[p]?ll=(-?\d+\.\d+),(-?\d+\.\d+)/);
        if (m) return `${parseFloat(m[1]).toFixed(6)},${parseFloat(m[2]).toFixed(6)}`;
        
        // Pattern 3: lat=...&lng=... or lat=...&lon=...
        const latM = url.match(/lat(?:itude)?=(-?\d+\.\d+)/i);
        const lonM = url.match(/l(?:on|ng)(?:gitude)?=(-?\d+\.\d+)/i);
        if (latM && lonM) {
            return `${parseFloat(latM[1]).toFixed(6)},${parseFloat(lonM[1]).toFixed(6)}`;
        }
        
        // Pattern 4: any pair of coords in URL path like /22.252961/114.166483 or /22.252961,114.166483
        m = url.match(/\/(-?\d{1,3}\.\d+)[,\/](-?\d{1,3}\.\d+)/);
        if (m) {
            const lat = parseFloat(m[1]);
            const lon = parseFloat(m[2]);
            if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
                return `${lat.toFixed(6)},${lon.toFixed(6)}`;
            }
        }
        
        return null;
    }

    // 自動分析明信片右半部：1. 出現大花朵為「花」、2. 出現幾顆星或蘑菇結算為「菇」、3. 什麼都沒有為「隱藏」
    async function detectPostcardTypeFromRightSide(imgSrc, rightSideOcrText) {
        // 1. 先檢驗右半部 OCR 文字訊號 (蘑菇結算資訊：蘑菇種類、CLEARED!、星號或分數)
        const cleanOcr = (rightSideOcrText || '').toLowerCase().replace(/[\s\-_]+/g, '');
        const hasMushroomText = cleanOcr.includes('蘑菇') ||
                                cleanOcr.includes('mushroom') ||
                                cleanOcr.includes('cleared') ||
                                (cleanOcr.includes('菇') && (cleanOcr.includes('點') || cleanOcr.includes('pts'))) ||
                                cleanOcr.includes('★') ||
                                cleanOcr.includes('⭐');

        // 2. 透過 Canvas 取樣分析明信片右半部 (X: 64%~98%, Y: 32%~88%)
        let starYellowPct = 0;
        let lowerYellowPct = 0;
        let stickerWhitePct = 0;
        let vibrantPetalPct = 0;
        let stickerWhiteCount = 0;
        let flowerRoiNeutralPct = 0;
        let bgRoiNeutralPct = 0;
        let pixelAnalyzed = false;

        const srcCandidates = [];
        if (imgSrc) {
            srcCandidates.push(imgSrc);
            if (!imgSrc.startsWith('data:') && !imgSrc.startsWith('blob:')) {
                srcCandidates.push('https://wsrv.nl/?url=' + encodeURIComponent(imgSrc) + '&w=1024&output=png');
            }
        }
        for (const candSrc of srcCandidates) {
            if (pixelAnalyzed) break;
            try {
                const img = await loadImageElementWithCors(candSrc, 4000);
                if (img) {
                    const w = img.naturalWidth || img.width || 0;
                    const h = img.naturalHeight || img.height || 0;
                    if (w > 20 && h > 20) {
                        const sx = Math.round(w * 0.64);
                        const sy = Math.round(h * 0.32);
                        const sw = Math.max(10, Math.round(w * 0.34));
                        const sh = Math.max(10, Math.round(h * 0.56));

                        const canvas = document.createElement('canvas');
                        canvas.width = sw;
                        canvas.height = sh;
                        const ctx = canvas.getContext('2d', { willReadFrequently: true });
                        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
                        const imgData = ctx.getImageData(0, 0, sw, sh);
                        const data = imgData.data;
                        const totalPixels = sw * sh;

                        let starYellowCount = 0;
                        let lowerYellowCount = 0;
                        let lowerTotalPixels = 0;
                        let vibrantPetalCount = 0;
                        const lowerStartY = Math.round(sh * 0.57); // 約對應全圖 Y >= 64%（避開 48~60% 蘑菇星星帶）

                        for (let i = 0; i < data.length; i += 4) {
                            const pxIdx = i >> 2;
                            const py = Math.floor(pxIdx / sw);
                            const isLower = py >= lowerStartY;
                            if (isLower) lowerTotalPixels++;

                            const r = data[i];
                            const g = data[i + 1];
                            const b = data[i + 2];

                            // 蘑菇星星金色/黃色特徵 (高 R、高 G、低 B)
                            if (r > 215 && g > 165 && b < 105 && (r - b > 115) && (g - b > 75)) {
                                starYellowCount++;
                                if (isLower) lowerYellowCount++;
                            }

                            // 大花貼紙的純白刀模外框 (靠近 255 的實心純白)
                            if (r >= 248 && g >= 248 && b >= 248) {
                                stickerWhiteCount++;
                            }

                            // 花朵鮮豔花瓣色彩 (粉紅、洋紅、緋紅、紫、明亮橙花瓣)
                            const max = Math.max(r, g, b);
                            const min = Math.min(r, g, b);
                            const diff = max - min;
                            if (diff > 55) {
                                // 粉紅 / 櫻花 / 洋紅
                                if (r > 185 && b > 125 && r > g + 30) {
                                    vibrantPetalCount++;
                                }
                                // 鮮紅 / 橘紅
                                else if (r > 205 && g < 130 && b < 130) {
                                    vibrantPetalCount++;
                                }
                                // 紫花 / 藍花
                                else if (b > 180 && r > 120 && g < 160 && b > g + 35) {
                                    vibrantPetalCount++;
                                }
                                // 亮黃/金黃花瓣
                                else if (r > 225 && g > 195 && b < 80 && (r - b <= 115 || g - b <= 75)) {
                                    vibrantPetalCount++;
                                }
                            }
                        }

                        starYellowPct = (starYellowCount / totalPixels) * 100;
                        lowerYellowPct = lowerTotalPixels > 0 ? (lowerYellowCount / lowerTotalPixels) * 100 : 0;
                        stickerWhitePct = (stickerWhiteCount / totalPixels) * 100;
                        vibrantPetalPct = (vibrantPetalCount / totalPixels) * 100;

                        // 花貼紙固定落在右下區 (白/灰花如鬱金香，色彩門檻無法命中)：以「低飽和高亮度」像素比例判斷，並以同圖上方純背景區作基準
                        const neutralPct = (rx0, ry0, rx1, ry1) => {
                            const px = Math.round(w * rx0), py = Math.round(h * ry0);
                            const pw = Math.max(4, Math.round(w * (rx1 - rx0))), ph = Math.max(4, Math.round(h * (ry1 - ry0)));
                            const c2 = document.createElement('canvas');
                            c2.width = pw; c2.height = ph;
                            const x2 = c2.getContext('2d', { willReadFrequently: true });
                            x2.drawImage(img, px, py, pw, ph, 0, 0, pw, ph);
                            const dd = x2.getImageData(0, 0, pw, ph).data;
                            let cnt = 0;
                            for (let k = 0; k < dd.length; k += 4) {
                                const mx = Math.max(dd[k], dd[k + 1], dd[k + 2]);
                                const mn = Math.min(dd[k], dd[k + 1], dd[k + 2]);
                                if (mx - mn <= 14 && mn >= 222) cnt++;
                            }
                            return (cnt / (pw * ph)) * 100;
                        };
                        flowerRoiNeutralPct = neutralPct(0.70, 0.52, 0.95, 0.88);
                        bgRoiNeutralPct = neutralPct(0.67, 0.32, 0.78, 0.50);
                        pixelAnalyzed = true;
                    }
                }
            } catch (e) {
                // 影像取樣失敗時降級依靠 OCR 檢驗
            }
        }

        // 規則判定：
        // 1. 出現蘑菇結算文字，或出現星星黃色且下半部沒有大塊黃色花朵，就是菇
        if (hasMushroomText || (starYellowPct >= 0.35 && lowerYellowPct < 3.0)) {
            return '菇';
        }

        // 2. 出現大花朵 (黃/橙花鋪滿右下區、白/灰花佔滿右下區、或純白貼紙外框 + 鮮豔花瓣) 就是花
        if (pixelAnalyzed && !hasMushroomText && lowerYellowPct >= 8.0) {
            return '花';
        }
        if (pixelAnalyzed && flowerRoiNeutralPct >= 45 && flowerRoiNeutralPct >= bgRoiNeutralPct * 2.5) {
            return '花';
        }
        if ((stickerWhitePct >= 0.8 && (vibrantPetalPct >= 1.5 || stickerWhiteCount >= 400)) || (vibrantPetalPct >= 4.5 && stickerWhitePct >= 0.2)) {
            return '花';
        }

        // 3. 影像無法取樣 (CORS / 載入失敗) 時不武斷判為隱藏，交由使用者手動選擇
        if (!pixelAnalyzed) return null;

        // 4. 什麼都沒有就是隱藏
        return '隱藏';
    }

    async function processVisionOcr(resultDivId, imagePayload) {
        const apiKey = getEffectiveVisionApiKey();
        const resDiv = document.getElementById(resultDivId);
        
        if (!apiKey) {
            alert('請先到「設定」分頁填寫 Google Cloud Vision API 金鑰！');
            switchTab('settings');
            closeModal('add-modal');
            closeModal('time-modal');
            return;
        }
        
        const usage = getVisionUsage();
        if (usage.count >= 999) {
            resDiv.style.display = 'block';
            resDiv.innerText = '❌ 為了避免產生費用，本月的免費辨識額度 (999次) 已用盡。請下個月再來使用！';
            return;
        }

        resDiv.style.display = 'block';
        resDiv.innerText = '🔄 圖片辨識中，請稍候...';
        
        try {
            const isMushOnlyReq = resultDivId.includes('mush-ocr-result');
            const ocrFeatures = isMushOnlyReq
                ? [{ type: "TEXT_DETECTION" }]
                : [{ type: "TEXT_DETECTION" }, { type: "WEB_DETECTION" }];
            const response = await fetch(`https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    requests: [
                        {
                            image: imagePayload,
                            features: ocrFeatures
                        }
                    ]
                })
            });

            const data = await response.json();
            
            if (data.error) {
                resDiv.innerText = `❌ API 錯誤: ${data.error.message}`;
                return;
            }
            
            incrementVisionUsage();

            if (data.responses && data.responses[0] && data.responses[0].textAnnotations && data.responses[0].textAnnotations.length > 0) {
                const isPostcard = resultDivId.includes('post-ocr-result');
                const isMushroom = resultDivId.includes('mush-ocr-result');

                const page = data.responses[0].fullTextAnnotation && data.responses[0].fullTextAnnotation.pages ? data.responses[0].fullTextAnnotation.pages[0] : null;
                const allXs = data.responses[0].textAnnotations.slice(1).flatMap(ann => ann.boundingPoly && ann.boundingPoly.vertices ? ann.boundingPoly.vertices.map(v => v.x || 0) : []);
                const allYs = data.responses[0].textAnnotations.slice(1).flatMap(ann => ann.boundingPoly && ann.boundingPoly.vertices ? ann.boundingPoly.vertices.map(v => v.y || 0) : []);
                const maxX = Math.max(...allXs, 1);
                const maxY = Math.max(...allYs, 1);
                let imgW = (page && page.width) ? page.width : maxX;
                let imgH = (page && page.height) ? page.height : maxY;
                if (imgH < imgW * 0.5) imgH = Math.max(imgH, Math.round(imgW * 0.67));

                let extractedLines = [];

                if (isPostcard) {
                    // ===== 明信片專屬：嚴格只辨識「左上角」地標照片標題區，徹底排除右側郵票、Pikmin Bloom 商標與下方皮克敏 =====
                    // 皮克敏明信片版型：左側地標照片約佔 0~60% 寬度，標題與下行名稱必定座落於左上角 (X <= 58% 寬度、Y <= 45% 高度)
                    const isJunkPostcardText = (str) => {
                        const clean = (str || '').replace(/[\s\-_]+/g, '').toLowerCase();
                        return clean.includes('pikmin') || clean.includes('bloom') || clean.includes('niantic');
                    };

                    const candidateLines = [];

                    if (page && page.blocks) {
                        // 逐 word 過濾左半部左上角 (X <= 65.5%, Y <= 45%)，避免長標題與右側 PIKMIN BLOOM 合併成同段落而被整行誤殺
                        const leftWords = [];
                        for (const block of page.blocks) {
                            for (const paragraph of block.paragraphs) {
                                for (const word of (paragraph.words || [])) {
                                    const wBox = word.boundingBox;
                                    if (!wBox || !wBox.vertices || wBox.vertices.length === 0) continue;
                                    const wMinX = Math.min(...wBox.vertices.map(v => v.x || 0));
                                    const wMaxX = Math.max(...wBox.vertices.map(v => v.x || 0));
                                    const wMinY = Math.min(...wBox.vertices.map(v => v.y || 0));
                                    const wMaxY = Math.max(...wBox.vertices.map(v => v.y || 0));
                                    const wCenterX = (wMinX + wMaxX) / 2;
                                    const wCenterY = (wMinY + wMaxY) / 2;
                                    if (wCenterX > imgW * 0.655 || wMinX > imgW * 0.635 || wCenterY > imgH * 0.45 || wMinY > imgH * 0.40) continue;

                                    let wText = "";
                                    let trailingBreak = "";
                                    for (const symbol of (word.symbols || [])) {
                                        wText += symbol.text;
                                        if (symbol.property && symbol.property.detectedBreak) {
                                            const bType = symbol.property.detectedBreak.type;
                                            if (bType === "SPACE" || bType === "SURE_SPACE") trailingBreak = " ";
                                            else if (bType === "LINE_BREAK" || bType === "EOL_SURE_SPACE") trailingBreak = "\n";
                                        }
                                    }
                                    if (!wText.trim() || isJunkPostcardText(wText)) continue;
                                    leftWords.push({
                                        text: wText,
                                        spaceAfter: trailingBreak === " ",
                                        x: wMinX,
                                        y: wMinY,
                                        h: Math.max(8, wMaxY - wMinY)
                                    });
                                }
                            }
                        }

                        // 依 Y 軸將同一行的 word 分組（容許高度一半以內的垂直偏差）
                        leftWords.sort((a, b) => a.y - b.y || a.x - b.x);
                        const paraLineGroups = [];
                        for (const w of leftWords) {
                            const tol = Math.max(14, Math.round(w.h * 0.6));
                            let grp = paraLineGroups.find(g => Math.abs(g.y - w.y) <= tol);
                            if (!grp) {
                                grp = { y: w.y, words: [] };
                                paraLineGroups.push(grp);
                            }
                            grp.words.push(w);
                        }
                        paraLineGroups.sort((a, b) => a.y - b.y);
                        for (const grp of paraLineGroups) {
                            grp.words.sort((a, b) => a.x - b.x);
                            let lineStr = "";
                            for (let wi = 0; wi < grp.words.length; wi++) {
                                const cw = grp.words[wi];
                                lineStr += cw.text;
                                if (wi < grp.words.length - 1 && cw.spaceAfter) lineStr += " ";
                            }
                            const cleanL = lineStr.trim();
                            if (cleanL && !isJunkPostcardText(cleanL)) {
                                candidateLines.push({ text: cleanL, y: grp.y });
                            }
                        }
                    }

                    // 若 paragraph 層級未取得，退回由個別單詞 (textAnnotations) 精確由左上角拼合
                    if (candidateLines.length === 0) {
                        const wordAnnotations = data.responses[0].textAnnotations.slice(1).filter(ann => {
                            const v = ann.boundingPoly && ann.boundingPoly.vertices ? ann.boundingPoly.vertices : [];
                            if (v.length === 0) return false;
                            const minX = Math.min(...v.map(pt => pt.x || 0));
                            const minY = Math.min(...v.map(pt => pt.y || 0));
                            const maxX = Math.max(...v.map(pt => pt.x || 0));
                            const maxY = Math.max(...v.map(pt => pt.y || 0));
                            const cX = (minX + maxX) / 2;
                            const cY = (minY + maxY) / 2;
                            const desc = ann.description || '';
                            if (isJunkPostcardText(desc)) return false;
                            return (cX <= imgW * 0.655 && cY <= imgH * 0.45 && minX <= imgW * 0.635 && minY <= imgH * 0.40);
                        });

                        const lineGroups = [];
                        wordAnnotations.forEach(wAnn => {
                            const y = Math.min(...wAnn.boundingPoly.vertices.map(pt => pt.y || 0));
                            const x = Math.min(...wAnn.boundingPoly.vertices.map(pt => pt.x || 0));
                            let targetGroup = lineGroups.find(g => Math.abs(g.y - y) <= 20);
                            if (!targetGroup) {
                                targetGroup = { y, words: [] };
                                lineGroups.push(targetGroup);
                            }
                            targetGroup.words.push({ x, text: wAnn.description });
                        });

                        lineGroups.sort((a, b) => a.y - b.y);
                        lineGroups.forEach(g => {
                            g.words.sort((a, b) => a.x - b.x);
                            const lStr = g.words.map(w => w.text).join(' ').trim();
                            if (lStr && !isJunkPostcardText(lStr)) {
                                candidateLines.push({ text: lStr, y: g.y });
                            }
                        });
                    }

                    // 依垂直 Y 座標由上至下排序，第一行＝主名稱，第二行＝下行名稱
                    candidateLines.sort((a, b) => a.y - b.y);
                    const seen = new Set();
                    candidateLines.forEach(item => {
                        if (!seen.has(item.text)) {
                            seen.add(item.text);
                            extractedLines.push(item.text);
                        }
                    });
                } else {
                    if (data.responses[0].fullTextAnnotation && data.responses[0].fullTextAnnotation.pages) {
                        for (const block of data.responses[0].fullTextAnnotation.pages[0].blocks) {
                            const box = block.boundingBox;
                            if (box && box.vertices) {
                                const minX = Math.min(...box.vertices.map(v => v.x || 0));
                                if (minX < maxX * 0.6) { 
                                    let blockText = "";
                                    for (const paragraph of block.paragraphs) {
                                        for (const word of paragraph.words) {
                                            for (const symbol of word.symbols) {
                                                blockText += symbol.text;
                                                if (symbol.property && symbol.property.detectedBreak) {
                                                    const bType = symbol.property.detectedBreak.type;
                                                    if (bType === "SPACE" || bType === "SURE_SPACE") blockText += " ";
                                                    if (bType === "LINE_BREAK" || bType === "EOL_SURE_SPACE") blockText += "\n";
                                                }
                                            }
                                        }
                                        blockText += "\n";
                                    }
                                    blockText.split('\n').forEach(l => {
                                        if(l.trim()) extractedLines.push(l.trim());
                                    });
                                }
                            }
                        }
                    } else {
                        const text = data.responses[0].textAnnotations[0].description;
                        extractedLines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
                    }
                }
                
                const lines = extractedLines;
                const text = lines.join('\n');
                let limitedText = text;
                
                if (isPostcard) {
                    limitedText = lines.slice(0, 2).join('\n');
                } else if (isMushroom) {
                    let cutIndex = lines.findIndex(l => l.includes('蘑菇'));
                    if (cutIndex !== -1) {
                        limitedText = lines.slice(0, cutIndex + 1).join('\n');
                    }
                }
                
                let displayHtml = isMushroom
                    ? `<details style="margin-top:4px; font-size:11px; color:#64748b;"><summary style="cursor:pointer; font-weight:700; user-select:none;">檢視辨識原文</summary><div style="margin-top:4px; user-select:text; white-space:pre-wrap;">${escapeHtml(limitedText)}</div></details>`
                    : `<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px; font-weight:bold;"><span>✅ 辨識成功：</span><button class="btn-sm btn-default" style="padding:2px 6px; font-size:10px;" onclick="navigator.clipboard.writeText(this.parentElement.nextSibling.innerText); const o=this.innerText; this.innerText='已複製'; setTimeout(()=>{this.innerText=o},2000)">複製全部</button></div><div style="user-select:text;">${escapeHtml(limitedText)}</div>`;
                
                let autoFilled = [];
                let nameField = null;
                let coordsField = null;
                let tagField = null;
                
                if (isPostcard) {
                    nameField = document.getElementById(resultDivId === 'post-ocr-result' ? 'post-name' : 'edit-post-name');
                    const subnameField = document.getElementById(resultDivId === 'post-ocr-result' ? 'post-subname' : 'edit-post-subname');
                    coordsField = document.getElementById(resultDivId === 'post-ocr-result' ? 'post-coords' : 'edit-post-coords');
                    tagField = document.getElementById(resultDivId === 'post-ocr-result' ? 'post-tag' : 'edit-post-tag');
                    const typeField = document.getElementById(resultDivId === 'post-ocr-result' ? 'post-type' : 'edit-post-type');

                    let ocrImgSrc = '';
                    if (imagePayload.content) {
                        let mime = 'image/jpeg';
                        if (imagePayload.content.startsWith('iVBORw0KGgo')) mime = 'image/png';
                        else if (imagePayload.content.startsWith('R0lGOD')) mime = 'image/gif';
                        else if (imagePayload.content.startsWith('UklGR')) mime = 'image/webp';
                        ocrImgSrc = `data:${mime};base64,${imagePayload.content}`;
                    } else if (imagePayload.source && imagePayload.source.imageUri) {
                        ocrImgSrc = imagePayload.source.imageUri;
                    }

                    // 收集右半邊 OCR 文字以輔助種類判斷
                    let rightSideOcrText = "";
                    if (data.responses[0].textAnnotations && data.responses[0].textAnnotations.length > 1) {
                        const rightWords = [];
                        for (let i = 1; i < data.responses[0].textAnnotations.length; i++) {
                            const ann = data.responses[0].textAnnotations[i];
                            const v = ann.boundingPoly && ann.boundingPoly.vertices ? ann.boundingPoly.vertices : [];
                            if (v.length > 0) {
                                const minX = Math.min(...v.map(pt => pt.x || 0));
                                const minY = Math.min(...v.map(pt => pt.y || 0));
                                if (minX > imgW * 0.55 && minY > imgH * 0.25) {
                                    if (ann.description) rightWords.push(ann.description);
                                }
                            }
                        }
                        rightSideOcrText = rightWords.join(' ');
                    }

                    if (typeField) {
                        const detectedType = await detectPostcardTypeFromRightSide(ocrImgSrc, rightSideOcrText);
                        if (detectedType) {
                            typeField.value = detectedType;
                            typeField.dispatchEvent(new Event('change'));
                            autoFilled.push(`種類(${detectedType})`);
                        }
                    }
                    
                    if (lines.length > 0) {
                        if (nameField && (!nameField.value || nameField.value.trim() === '')) {
                            nameField.value = lines[0];
                            autoFilled.push('名稱');
                        }
                        
                        if (lines.length > 1) {
                            const secondLine = lines[1];
                            const coordRegex = /[-+]?\d{1,3}\.\d+,\s*[-+]?\d{1,3}\.\d+/;
                            if (coordRegex.test(secondLine)) {
                                if (coordsField && (!coordsField.value || coordsField.value.trim() === '')) {
                                    coordsField.value = secondLine.match(coordRegex)[0];
                                    autoFilled.push('OCR座標');
                                    coordsField.dispatchEvent(new Event('blur')); // 觸發自動抓國家
                                }
                            } else {
                                if (subnameField && (!subnameField.value || subnameField.value.trim() === '')) {
                                    subnameField.value = secondLine;
                                    autoFilled.push('下行名稱');
                                }
                            }
                        }
                    }
                } else if (isMushroom) {
                    tagField = document.getElementById('tag');
                    
                    const regexType = /(小|普通|大|巨大)\s*([\u4e00-\u9fa5]{1,4}?)\s*色?\s*蘑菇/;
                    let foundType = '';
                    for (const line of lines) {
                        const match = regexType.exec(line);
                        if (match) {
                            foundType = `${match[1]}${match[2]}`;
                            break;
                        }
                    }
                    
                    if (foundType && tagField && (!tagField.value || tagField.value.trim() === '')) {
                        tagField.value = foundType;
                        autoFilled.push('標籤');
                        
                        // 自動判斷是否為元素菇
                        let isElem = false;
                        if (foundType.includes('水晶')) isElem = true;
                        else if (foundType.includes('毒')) isElem = true;
                        else if (foundType.includes('大冰藍') || foundType.includes('冰')) isElem = true;
                        else if (foundType.includes('水') && !foundType.includes('水果')) isElem = true;
                        else if (foundType.includes('火') || foundType.includes('紅')) isElem = true;
                        else if (foundType.includes('電')) isElem = true;
                        else if (foundType.includes('大藍')) isElem = true;
                        else if (foundType.includes('大白')) isElem = true;
                        else if (foundType.includes('大紫')) isElem = true;
                        else if (foundType.includes('大黃') || foundType.includes('黃')) isElem = true;
                        else if (foundType.includes('大灰') || foundType.includes('灰')) isElem = true;

                        if (isElem) {
                            const kindField = document.getElementById('mushroom-kind');
                            if (kindField && kindField.value !== '元素菇') {
                                kindField.value = '元素菇';
                                autoFilled.push('元素菇分類');
                            }
                        }
                    }
                    
                    if (autoFilled.length > 0) {
                        displayHtml += `<div style="color:#059669; font-size:11px; margin-top:4px;">✨ 已自動帶入：${autoFilled.join('、')}</div>`;
                    }
                }

                if (isPostcard) {
                    // 2. 利用 Google Vision Web Detection 比對網路資料庫中的明信片與 Ingress 資訊
                    const webAnn = data.responses[0].webDetection;
                    let webCoords = null;
                    let webGeoContext = '';
                    
                    if (webAnn) {
                        const urlsToParse = [];
                        if (webAnn.pagesWithMatchingImages) {
                            webAnn.pagesWithMatchingImages.forEach(p => { if (p.url) urlsToParse.push(p.url); });
                        }
                        if (webAnn.visuallySimilarImages) {
                            webAnn.visuallySimilarImages.forEach(img => { if (img.url) urlsToParse.push(img.url); });
                        }
                        
                        for (const url of urlsToParse) {
                            const parsed = extractCoordsFromUrl(url);
                            if (parsed) {
                                webCoords = parsed;
                                break;
                            }
                        }
                        
                        if (webAnn.webEntities) {
                            const ignoreWords = ['pikmin', 'postcard', 'product', 'image', 'photo', 'graphic', 'art', 'drawing', 'illustration', 'toy', 'water', 'sky', 'tree', 'building', 'sign', 'nature', 'outdoor', 'indoor', 'design'];
                            const geoEntities = webAnn.webEntities
                                .filter(e => e.description && !ignoreWords.includes(e.description.toLowerCase()) && e.score > 0.5)
                                .map(e => e.description);
                            if (geoEntities.length > 0) {
                                webGeoContext = geoEntities.slice(0, 2).join(' ');
                            }
                        }
                    }

                    // 優先填寫透過圖片網頁比對出來的真實座標
                    if (webCoords) {
                        if (coordsField && (!coordsField.value || coordsField.value.trim() === '')) {
                            coordsField.value = webCoords;
                            autoFilled.push('網頁圖片比對座標');
                            coordsField.dispatchEvent(new Event('blur')); // 觸發自動偵測國家與時區
                        }
                    }

                    // 標籤欄位保持獨立由使用者填寫，不再由網頁辨識特徵(如遊戲實體名稱)干擾填入

                    if (autoFilled.length > 0) {
                        displayHtml = `<div style="color:#0f766e; font-weight:bold; margin-bottom:5px; font-size:12px;">✨ 已自動填寫：${autoFilled.join('、')}</div>` + displayHtml;
                    }

                    // 3. 同時以「左上角地標照片區 dHash」比對現有明信片資料庫，提醒是否已有重複收藏
                    try {
                        const ocrPrefix = resultDivId === 'post-ocr-result' ? 'post' : 'edit-post';
                        if (ocrImgSrc) {
                            const simHtml = await buildVisualMatchBannerHtml(ocrImgSrc, ocrPrefix);
                            if (simHtml) {
                                displayHtml = simHtml + displayHtml;
                            }
                        }
                    } catch (e) {}

                    // 展示配對到的相關網頁連結，讓玩家可以手動點擊比對
                    if (webAnn && webAnn.pagesWithMatchingImages && webAnn.pagesWithMatchingImages.length > 0) {
                        const matchingUrls = webAnn.pagesWithMatchingImages.slice(0, 3).map(p => {
                            const title = p.pageTitle || p.url;
                            return `<a href="${p.url}" target="_blank" style="display:block; font-size:10px; color:#2563eb; text-decoration:underline; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; margin-bottom:2px;">🔗 ${escapeHtml(title)}</a>`;
                        }).join('');
                        displayHtml += `<div style="margin-top:6px; border-top:1px dashed var(--border); padding-top:6px;"><span style="font-size:11px; font-weight:bold; color:var(--text-muted); display:block; margin-bottom:3px;">🌐 網路上皮克敏/地標社群比對網頁：</span>${matchingUrls}</div>`;
                    }
                }
                
                if (isMushroom) {
                    let autoFilled = [];
                    const nameField = document.getElementById(resultDivId === 'mush-ocr-result' ? 'name' : 'edit-name');
                    const userField = document.getElementById(resultDivId === 'mush-ocr-result' ? 'user' : 'edit-user');
                    const kindField = resultDivId === 'mush-ocr-result' ? document.getElementById('mushroom-kind') : null;
                    const daysField = document.getElementById(resultDivId === 'mush-ocr-result' ? 'days' : null);
                    const hoursField = document.getElementById(resultDivId === 'mush-ocr-result' ? 'hours' : null);
                    const minutesField = document.getElementById(resultDivId === 'mush-ocr-result' ? 'minutes' : null);
                    const fullRawText = (data.responses[0].textAnnotations && data.responses[0].textAnnotations[0] && data.responses[0].textAnnotations[0].description) ? data.responses[0].textAnnotations[0].description : text;
                    const allScanLines = [...lines, ...fullRawText.split('\n').map(s => s.trim()).filter(Boolean)];
                    
                    let nameFound = false;
                    let timeFound = false;
                    for (let i = 0; i < lines.length; i++) {
                        let l = lines[i];
                        
                        if (!nameFound && nameField && (!nameField.value || nameField.value.trim() === '')) {
                            if (l.includes('>')) {
                                nameField.value = l.replace('>', '').trim();
                                autoFilled.push('名稱');
                                nameFound = true;
                            }
                        }
                        
                        if (l.includes('蘑菇') && kindField) {
                            if (l.includes('巨大')) {
                                kindField.value = '巨菇';
                                autoFilled.push('種類(巨菇)');
                            }
                        }
                    }

                    for (let i = 0; i < allScanLines.length; i++) {
                        if (timeFound) break;
                        const l = allScanLines[i];
                        // 支援「剩下 16日0小時44分11秒」和「剩下 2天3小時5分」兩種格式
                        const timeMatch = l.match(/剩[下餘]?\s*(?:(\d+)\s*[天日])?\s*(?:(\d+)\s*小?時)?\s*(?:(\d+)\s*分)?/);
                        if (timeMatch && (timeMatch[1] || timeMatch[2] || timeMatch[3])) {
                            let d = timeMatch[1] ? parseInt(timeMatch[1], 10) : 0;
                            let h = timeMatch[2] ? parseInt(timeMatch[2], 10) : 0;
                            let m = timeMatch[3] ? parseInt(timeMatch[3], 10) : 0;
                            if (d === 0 && h >= 24) {
                                d = Math.floor(h / 24);
                                h = h % 24;
                            }
                            if (daysField) daysField.value = d;
                            if (hoursField) hoursField.value = h;
                            if (minutesField) minutesField.value = m;
                            autoFilled.push('時間');
                            timeFound = true;
                        }
                    }
                    
                    if (!nameFound && nameField && (!nameField.value || nameField.value.trim() === '')) {
                        for (let i = 0; i < Math.min(5, lines.length); i++) {
                            let l = lines[i];
                            if (l.length > 3 && !/^\d{1,2}:\d{2}/.test(l) && !/5G|4G|LTE|Wi-Fi|%/.test(l) && !/剩下/.test(l)) {
                                nameField.value = l.trim();
                                autoFilled.push('名稱');
                                break;
                            }
                        }
                    }

                    // 偵測圖片中是否已經有人加入戰鬥（例如有倒數時間「剩下...」、免費參加名額 < 5、參戰人數 1/5~5/5、底部玩家頭像或戰鬥中字樣）
                    const freeSlotMatch = fullRawText.match(/還有\s*(\d+)\s*個免費參加名額/);
                    const participantFracMatch = fullRawText.match(/(?:^|[^\d\/])([1-5])\s*\/\s*5(?!\d)/);

                    // 解析截圖底部玩家頭像名稱（位於圖片最下方 Y >= 86% 區域）
                    const rosterNames = (typeof getRosterPlayerNames === 'function') ? getRosterPlayerNames() : [];
                    const bottomTokens = [];
                    const bottomIgnoreRe = /^(前往這裡|前往|參加|大聲公|呼叫|取消|免費|剩餘|剩下|巨菇|蘑菇|活動|獎勵|<|>|‹|›|\d+[:：]\d+|\d+%?)$/;
                    if (data.responses[0].textAnnotations && data.responses[0].textAnnotations.length > 1) {
                        for (let bi = 1; bi < data.responses[0].textAnnotations.length; bi++) {
                            const ann = data.responses[0].textAnnotations[bi];
                            const v = ann.boundingPoly && ann.boundingPoly.vertices ? ann.boundingPoly.vertices : [];
                            if (v.length === 0) continue;
                            const minX = Math.min(...v.map(pt => pt.x || 0));
                            const maxX = Math.max(...v.map(pt => pt.x || 0));
                            const minY = Math.min(...v.map(pt => pt.y || 0));
                            const maxY = Math.max(...v.map(pt => pt.y || 0));
                            const cY = (minY + maxY) / 2;
                            const desc = (ann.description || '').trim();
                            if (!desc || cY < imgH * 0.87 || cY > imgH * 0.99) continue;
                            if (bottomIgnoreRe.test(desc) || /^[\W_]+$/.test(desc)) continue;
                            bottomTokens.push({ text: desc, minX, maxX, cX: (minX + maxX) / 2, cY });
                        }
                    }
                    // 依 X 軸分組為底部各玩家的名稱標籤（單一頭像寬度約佔畫面 15~18%）
                    bottomTokens.sort((a, b) => a.minX - b.minX);
                    const bottomNameGroups = [];
                    for (const tk of bottomTokens) {
                        const prev = bottomNameGroups[bottomNameGroups.length - 1];
                        if (prev && (tk.minX - prev.maxX) < imgW * 0.045) {
                            prev.text += tk.text;
                            prev.maxX = Math.max(prev.maxX, tk.maxX);
                        } else {
                            bottomNameGroups.push({ text: tk.text, minX: tk.minX, maxX: tk.maxX });
                        }
                    }
                    const cleanedBottomLabels = bottomNameGroups
                        .map(g => g.text.trim())
                        .filter(t => t.length >= 1 && !bottomIgnoreRe.test(t) && !/前往|參加|蘑菇|活動/.test(t))
                        .slice(0, 5);

                    const matchedRosterPlayers = [];
                    const matchedLowerSet = new Set();
                    for (const rawLbl of cleanedBottomLabels) {
                        const base = rawLbl.replace(/(\.\.\.|…)+$/g, '').trim().toLowerCase();
                        if (!base) continue;
                        const found = rosterNames.find(rn => {
                            const rLow = rn.toLowerCase();
                            if (rLow === base) return true;
                            if (rawLbl.includes('...') || rawLbl.includes('…')) {
                                return base.length >= 2 && rLow.startsWith(base);
                            }
                            return false;
                        });
                        if (found && !matchedLowerSet.has(found.toLowerCase())) {
                            matchedLowerSet.add(found.toLowerCase());
                            matchedRosterPlayers.push(found);
                        }
                    }

                    let detectedParticipantCount = 0;
                    if (freeSlotMatch) {
                        const freeCnt = parseInt(freeSlotMatch[1], 10);
                        if (!isNaN(freeCnt) && freeCnt >= 0 && freeCnt <= 5) {
                            detectedParticipantCount = Math.max(detectedParticipantCount, 5 - freeCnt);
                        }
                    }
                    if (participantFracMatch) {
                        detectedParticipantCount = Math.max(detectedParticipantCount, parseInt(participantFracMatch[1], 10));
                    }
                    if (cleanedBottomLabels.length > 0) {
                        detectedParticipantCount = Math.max(detectedParticipantCount, Math.min(5, cleanedBottomLabels.length));
                    }

                    const someoneJoined = Boolean(
                        timeFound ||
                        detectedParticipantCount > 0 ||
                        /剩[下餘]\s*\d+\s*(?:[天日]|小?時|分|秒)/.test(fullRawText) ||
                        /戰鬥中|參加中|大聲公/.test(fullRawText)
                    );
                    if (someoneJoined && userField && (!userField.value || userField.value.trim() === '')) {
                        userField.value = matchedRosterPlayers[0] || '路人';
                        autoFilled.push(`認領人(${userField.value})`);
                    }

                    // 暫存偵測到的空位（供 addItem 直接帶入 5 格參戰狀態）
                    window._mushOcrDetectedSlots = null;
                    if (resultDivId === 'mush-ocr-result' && (detectedParticipantCount > 0 || matchedRosterPlayers.length > 0)) {
                        const finalSlots = ['', '', '', '', ''];
                        const claimerVal = (userField && userField.value.trim()) ? userField.value.trim() : '';
                        let ptr = 0;
                        const usedLower = new Set();
                        if (claimerVal) {
                            finalSlots[ptr++] = claimerVal;
                            usedLower.add(claimerVal.toLowerCase());
                        }
                        for (const mp of matchedRosterPlayers) {
                            if (ptr >= 5) break;
                            if (!usedLower.has(mp.toLowerCase())) {
                                finalSlots[ptr++] = mp;
                                usedLower.add(mp.toLowerCase());
                            }
                        }
                        const targetCount = Math.min(5, Math.max(ptr, detectedParticipantCount));
                        while (ptr < targetCount) {
                            finalSlots[ptr++] = '✔️';
                        }
                        window._mushOcrDetectedSlots = finalSlots;
                        const rosterHint = matchedRosterPlayers.length > 0 ? `・名單：${matchedRosterPlayers.join('、')}` : '';
                        autoFilled.push(`參戰(${targetCount}/5${rosterHint})`);
                    }

                    if (autoFilled.length > 0) {
                        displayHtml = `<div style="color:#059669; font-weight:800; font-size:12px;">✨ 已自動填寫：${[...new Set(autoFilled)].join('、')}</div>` + displayHtml;
                    }

                    // 若開啟「辨識完成且座標已填時自動送出」，自動執行新增／更新
                    if (resultDivId === 'mush-ocr-result') {
                        const autoSubmitEl = document.getElementById('mush-ocr-auto-submit');
                        const coordsNow = document.getElementById('coords')?.value.trim() || '';
                        const validCoordsNow = extractCoordsFromAnyText(coordsNow);
                        const nameNow = document.getElementById('name')?.value.trim() || '';
                        if (autoSubmitEl && autoSubmitEl.checked && validCoordsNow && nameNow && !window._mushPendingDupChoice && !window._mushInvalidShortUrl) {
                            displayHtml = `<div style="color:#0284c7; font-weight:800; font-size:12px; margin-bottom:2px;">⚡ 資料齊全，即將自動送出...</div>` + displayHtml;
                            setTimeout(() => {
                                const modal = document.getElementById('add-modal');
                                if (modal && modal.style.display === 'flex' && currentMode === 'mushroom' && !window._mushPendingDupChoice && !window._mushInvalidShortUrl) {
                                    addItem();
                                }
                            }, 650);
                        }
                    }
                }
                
                resDiv.innerHTML = displayHtml;
                if (resultDivId === 'post-ocr-result' && !window._pcUploadingNow) {
                    tryAutoSubmitPostcard(resDiv);
                }
            } else {
                resDiv.innerText = '⚠️ 圖片中沒有辨識到任何文字。';
            }
        } catch (error) {
            resDiv.innerText = `❌ 連線發生錯誤：${error.message}`;
        }
    }

    async function searchCoordsByName(nameId, cityId, countryId, coordsId, tagId = null) {
        const nameVal = document.getElementById(nameId).value.trim();
        const cityVal = document.getElementById(cityId).value.trim();
        const countryVal = document.getElementById(countryId).value.trim();
        const tagVal = tagId ? document.getElementById(tagId).value.trim() : '';
        const candidatesEl = document.getElementById(coordsId + '-candidates');
        
        if (!nameVal && !tagVal) {
            alert('請先填寫「名稱」或「標籤」欄位！');
            return;
        }
        
        candidatesEl.style.display = 'block';
        candidatesEl.innerHTML = '<span style="font-size:11px; color:var(--text-muted);">🔄 正在搜尋地圖...</span>';
        
        // 收集多個可能的研究語句
        const queries = [];
        
        // 1. 基於名稱與當前填寫區域的搜尋 (例如: 哥倫比亞 考卡省 totoro)
        if (nameVal) {
            let q1 = '';
            if (countryVal && countryVal !== '台灣') q1 += countryVal + ' ';
            if (cityVal) q1 += cityVal + ' ';
            q1 += nameVal;
            queries.push(q1.trim());
            
            // 如果有填地區，也加一個只搜名稱的 fallback
            if (cityVal || countryVal) {
                queries.push(nameVal);
            }
        }
        
        // 2. 基於標籤 (Tag) 的搜尋 (例如: Popular Sta Teresa Tlalpan)
        if (tagVal) {
            queries.push(tagVal);
            // 也可以組合地區與標籤
            if (cityVal || countryVal) {
                let qTag = '';
                if (countryVal && countryVal !== '台灣') qTag += countryVal + ' ';
                if (cityVal) qTag += cityVal + ' ';
                qTag += tagVal;
                queries.push(qTag.trim());
            }
        }
        
        // 去重
        const uniqueQueries = [...new Set(queries.filter(Boolean))];
        
        try {
            // 平行發送所有搜尋請求
            const searchPromises = uniqueQueries.map(q => 
                fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&accept-language=zh-TW&limit=4`, {
                    headers: { 'User-Agent': 'PikminTrackerWeb/1.0' }
                })
                .then(res => res.json())
                .catch(() => [])
            );
            
            const resultsArray = await Promise.all(searchPromises);
            
            // 合併所有搜尋結果並依 place_id 去重
            const mergedResults = [];
            const seenPlaceIds = new Set();
            
            resultsArray.forEach(list => {
                if (Array.isArray(list)) {
                    list.forEach(item => {
                        if (item && item.place_id && !seenPlaceIds.has(item.place_id)) {
                            seenPlaceIds.add(item.place_id);
                            mergedResults.push(item);
                        }
                    });
                }
            });
            
            if (mergedResults.length > 0) {
                candidatesEl.innerHTML = '<span style="font-size:11px; color:var(--text-muted); margin-bottom:2px;">點擊以填入座標（系統將同步更新地區）：</span>' +
                    mergedResults.map(item => {
                        const displayName = item.display_name.split(',')[0] || item.type;
                        const addressName = item.display_name.split(',').slice(1, 4).join(',').trim() || '';
                        const coords = `${parseFloat(item.lat).toFixed(6)},${parseFloat(item.lon).toFixed(6)}`;
                        return `<button type="button" onclick="document.getElementById('${coordsId}').value='${coords}'; document.getElementById('${coordsId}').dispatchEvent(new Event('blur')); this.parentElement.style.display='none'; this.parentElement.innerHTML='';" style="font-size:12px; padding:6px 8px; border-radius:6px; border:1px solid var(--border); background:var(--card-bg); color:var(--text-main); cursor:pointer; text-align:left; line-height:1.2; width:100%; display:block; margin-bottom:2px; transition:background 0.15s;">` +
                            `<strong>🗺️ ${escapeHtml(displayName)}</strong><br>` +
                            `<span style="font-size:10px; color:var(--text-muted); font-weight:normal;">${escapeHtml(addressName)} (${coords})</span>` +
                            `</button>`;
                    }).join('');
            } else {
                candidatesEl.innerHTML = '<span style="font-size:11px; color:#ef4444;">❌ 找不到對應的地理座標，請嘗試修改名稱/標籤或改為手動貼上。</span>';
            }
        } catch (err) {
            candidatesEl.innerHTML = '<span style="font-size:11px; color:#ef4444;">❌ 搜尋失敗，請檢查網路連線。</span>';
        }
    }

    function moveTagToSubname(prefix) {
        const tagEl = document.getElementById(prefix + '-tag');
        const subEl = document.getElementById(prefix + '-subname');
        if (!tagEl || !subEl) return;
        const rawTag = tagEl.value || '';
        if (!rawTag.trim()) return;

        // 若使用者在標籤欄位有反白選取文字，優先將反白文字移入下行名稱
        if (typeof tagEl.selectionStart === 'number' && typeof tagEl.selectionEnd === 'number' && tagEl.selectionEnd > tagEl.selectionStart) {
            const selected = rawTag.slice(tagEl.selectionStart, tagEl.selectionEnd).trim();
            if (selected) {
                const remain = (rawTag.slice(0, tagEl.selectionStart) + ' ' + rawTag.slice(tagEl.selectionEnd)).replace(/\s+/g, ' ').trim();
                subEl.value = (subEl.value.trim() ? subEl.value.trim() + ' ' : '') + selected;
                tagEl.value = remain;
                return;
            }
        }

        // 否則每次點擊將標籤最前面的第一個詞移入下行名稱（例如點兩次即可把「仙台市 松陵2」移入，留下「中秋節 月亮」）
        const trimmed = rawTag.trim();
        const firstSpaceIdx = trimmed.search(/\s+/);
        if (firstSpaceIdx === -1) {
            subEl.value = (subEl.value.trim() ? subEl.value.trim() + ' ' : '') + trimmed;
            tagEl.value = '';
        } else {
            const firstWord = trimmed.slice(0, firstSpaceIdx).trim();
            const rest = trimmed.slice(firstSpaceIdx).trim();
            subEl.value = (subEl.value.trim() ? subEl.value.trim() + ' ' : '') + firstWord;
            tagEl.value = rest;
        }
    }

    function applyMatchedPostcardToForm(pcId, prefix) {
        if (typeof postcardList === 'undefined') return;
        const match = postcardList.find(pc => pc && pc.id === pcId);
        if (!match) return;
        const coordsEl = document.getElementById(prefix + '-coords');
        const nameEl = document.getElementById(prefix + '-name');
        const subnameEl = document.getElementById(prefix + '-subname');
        const cityEl = document.getElementById(prefix + '-city');
        const countryEl = document.getElementById(prefix + '-country');
        const distEl = document.getElementById(prefix + '-district');
        const tagEl = document.getElementById(prefix + '-tag');

        if (coordsEl && match.coords) coordsEl.value = match.coords;
        if (nameEl && (!nameEl.value.trim() || nameEl.value.trim() === '未命名') && match.name) nameEl.value = match.name;
        if (subnameEl && !subnameEl.value.trim() && match.subname) subnameEl.value = match.subname;
        if (cityEl && match.city) cityEl.value = match.city;
        if (countryEl && match.country) countryEl.value = match.country;
        if (distEl && match.district) distEl.value = match.district;
        if (tagEl && !tagEl.value.trim() && match.tag) tagEl.value = match.tag;

        if (match.coords) {
            autoDetectCountry(match.coords, prefix + '-country', prefix + '-tz-hint', prefix + '-city', prefix + '-district');
        }
    }

    async function findVisuallySimilarPostcards(imgSrc, prefix, opts = {}) {
        if (!imgSrc || imgSrc === '無圖片' || typeof postcardList === 'undefined' || postcardList.length === 0) return [];
        const targetFp = await getOrComputePoiFingerprint(imgSrc);
        if (!targetFp) return [];

        const excludeId = (prefix === 'edit-post' && typeof currentEditingTimeId !== 'undefined') ? currentEditingTimeId : null;
        const rawType = (opts && opts.expectedType) ? opts.expectedType : (document.getElementById(prefix + '-type')?.value || '');
        const targetTypeKey = rawType ? toTW(String(rawType)).trim().toLowerCase() : '';
        const countryVal = toTW(document.getElementById(prefix + '-country')?.value || '').trim().toLowerCase();
        const coordsVal = document.getElementById(prefix + '-coords')?.value || '';
        const inputCoordObj = parseLatLonObj(coordsVal);

        // 若有填國家或座標，優先為同國家的未快取明信片計算指紋（最多補算前 18 筆，確保即時回饋）
        const cache = getPcImgHashCache();
        const uncachedSameRegion = postcardList.filter(pc => {
            if (!pc || pc.discontinued || pc.id === excludeId) return false;
            if (targetTypeKey && toTW(String(pc.type || '菇')).trim().toLowerCase() !== targetTypeKey) return false;
            if (!pc.image || !pc.image.startsWith('http') || cache[pc.image]) return false;
            if (countryVal) {
                const pcC = toTW(String(pc.country || '')).trim().toLowerCase();
                return pcC === countryVal;
            }
            return false;
        }).slice(0, 18);

        if (uncachedSameRegion.length > 0) {
            await Promise.all(uncachedSameRegion.map(pc => getOrComputePoiFingerprint(pc.image)));
        }

        const matches = [];
        for (const pc of postcardList) {
            if (!pc || pc.discontinued || pc.id === excludeId) continue;
            if (targetTypeKey && toTW(String(pc.type || '菇')).trim().toLowerCase() !== targetTypeKey) continue;
            if (!pc.image || !pc.image.startsWith('http')) continue;
            const pcFp = cache[pc.image];
            if (!pcFp || pcFp.invalid) continue;

            let isNearby = false;
            if (inputCoordObj) {
                const pcCoord = parseLatLonObj(pc.coords);
                if (pcCoord && getDistanceFromLatLonInKm(inputCoordObj.lat, inputCoordObj.lon, pcCoord.lat, pcCoord.lon) <= 0.1) {
                    isNearby = true;
                }
            }
            const cmp = comparePoiFingerprints(targetFp, pcFp, isNearby);
            if (cmp.isMatch) {
                matches.push({ pc, similarity: cmp.similarity, hamTotal: cmp.hamTotal });
            }
        }
        matches.sort((a, b) => b.similarity - a.similarity || a.hamTotal - b.hamTotal);
        return matches.slice(0, 3);
    }

    async function buildVisualMatchBannerHtml(imgSrc, prefix) {
        const matches = await findVisuallySimilarPostcards(imgSrc, prefix);
        if (!matches || matches.length === 0) return '';
        const top = matches[0];
        const pc = top.pc;
        const locText = [toTW(pc.country || ''), toTW(pc.city || ''), toTW(pc.district || '')].filter(Boolean).join(' · ') || '未填地區';
        const provText = pc.provider ? `（發表者：${escapeHtml(pc.provider)}）` : '';
        const safeImg = (pc.image && pc.image.startsWith('http')) ? escapeHtml(pc.image) : '';
        return `<div style="background:#fffbeb; border:1.5px solid #f59e0b; border-radius:8px; padding:7px 9px; margin-bottom:6px; color:#92400e; font-size:11.5px; line-height:1.45;">
            <div style="font-weight:800; color:#b45309; margin-bottom:4px;">🖼️ 左上角地標視覺比對：發現高度相似明信片（相似度 ${top.similarity}%）！</div>
            <div style="display:flex; gap:8px; align-items:center;">
                ${safeImg ? `<img src="${safeImg}" style="width:52px; height:40px; object-fit:cover; border-radius:6px; border:1px solid #fcd34d; flex-shrink:0;" onclick="openImageLightbox(this.src)">` : ''}
                <div style="flex:1; min-width:0;">
                    <div style="font-weight:800; color:#78350f; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(pc.name || '未命名')} ${provText}</div>
                    <div style="font-size:10.5px; color:#92400e;">📍 ${escapeHtml(locText)} ${pc.coords ? `(${escapeHtml(pc.coords)})` : ''}</div>
                </div>
                ${pc.coords ? `<button type="button" onclick="applyMatchedPostcardToForm('${pc.id}', '${prefix}')" style="background:#f59e0b; color:#fff; border:none; border-radius:6px; padding:4px 8px; font-size:11px; font-weight:800; cursor:pointer; white-space:nowrap; flex-shrink:0;">📥 套用資料</button>` : ''}
            </div>
        </div>`;
    }

    let _visualInputCheckTimer = null;
    function checkDatabaseForImage(imageUrl, prefix) {
        const cleanUrl = (imageUrl || '').trim();
        if (!cleanUrl || cleanUrl === '無圖片' || !cleanUrl.startsWith('http')) return false;
        if (typeof postcardList === 'undefined' || postcardList.length === 0) return false;
        
        const excludeId = (prefix === 'edit-post' && typeof currentEditingTimeId !== 'undefined') ? currentEditingTimeId : null;
        // 1. 先找完全相同圖片網址且有座標的明信片
        const match = postcardList.find(pc => pc && pc.id !== excludeId && pc.image && pc.image.trim() === cleanUrl && pc.coords);
        if (match) {
            applyMatchedPostcardToForm(match.id, prefix);
            const resDiv = document.getElementById(prefix + '-ocr-result');
            if (resDiv) {
                resDiv.style.display = 'block';
                resDiv.innerHTML = `<div style="color:#0f766e; font-weight:bold; padding:8px; border:1px solid #10b981; background:#f0fdf4; border-radius:8px; font-size:12px; line-height:1.4;">✨ 歷史資料庫比對成功（相同圖片網址）！已自動填入座標與名稱。</div>`;
            }
            return true;
        }

        // 2. 若圖片網址不同，延遲 450ms 啟動「左上角地標照片區 dHash」視覺比對
        if (_visualInputCheckTimer) clearTimeout(_visualInputCheckTimer);
        _visualInputCheckTimer = setTimeout(async () => {
            const bannerHtml = await buildVisualMatchBannerHtml(cleanUrl, prefix);
            if (bannerHtml) {
                const resDiv = document.getElementById(prefix + '-ocr-result');
                if (resDiv) {
                    resDiv.style.display = 'block';
                    resDiv.innerHTML = bannerHtml;
                }
            }
        }, 450);
        return false;
    }

    function openGoogleLensSearch(imageInputId, coordsInputId) {
        const imageInput = document.getElementById(imageInputId);
        const url = imageInput ? imageInput.value.trim() : '';
        if (!url || !url.startsWith('http')) {
            alert('請先填寫或貼上有效的圖片網址！');
            return;
        }
        const coordsInput = document.getElementById(coordsInputId);
        const coordsStr = coordsInput ? coordsInput.value.trim() : '';
        const queryText = coordsStr ? coordsStr : '座標';
        const lensUrl = 'https://lens.google.com/uploadbyurl?url=' + encodeURIComponent(url)
                      + '&q=' + encodeURIComponent(queryText)
                      + '&lns_mode=mu';
        window.open(lensUrl, '_blank');
    }

    async function searchImageOnGoogle(inputId) {
        const input = document.getElementById(inputId);
        const url = input ? input.value.trim() : '';
        if (!url || !url.startsWith('http')) return;

        // 根據 inputId 判斷前綴（用於操作對應表單欄位）
        const prefix = inputId.includes('edit-post') ? 'edit-post' : 'post';
        const resDiv = document.getElementById(prefix + '-ocr-result');
        const coordsInput = document.getElementById(prefix + '-coords');
        const coordsStr = coordsInput ? coordsInput.value.trim() : '';
        const copyText = coordsStr ? coordsStr : '座標';
        const fallbackUrl = 'https://lens.google.com/uploadbyurl?url=' + encodeURIComponent(url) + '&q=' + encodeURIComponent(copyText) + '&lns_mode=mu';

        // 若未設定 Vision API 金鑰，直接開啟 Google AI 搜尋
        const apiKey = getEffectiveVisionApiKey();
        if (!apiKey) {
            if (resDiv) {
                resDiv.style.display = 'block';
                resDiv.innerHTML = `<div style="color:#92400e; padding:8px; background:#fffbeb; border:1px solid #fcd34d; border-radius:8px; font-size:12px; line-height:1.6;">
                    ⚠️ 尚未設定 Vision API 金鑰，無法自動辨識。<br>
                    <a href="${fallbackUrl}" target="_blank" style="color:#0369a1; font-weight:bold; text-decoration:none;">🔗 點此改用 Google AI 模式搜尋（已帶入「${copyText}」合併圖片搜尋）→</a>
                </div>`;
            } else {
                window.open(fallbackUrl, '_blank');
            }
            return;
        }

        // 顯示載入中
        if (resDiv) {
            resDiv.style.display = 'block';
            resDiv.innerHTML = `<div style="color:#0369a1; padding:8px; background:#eff6ff; border:1px solid #bfdbfe; border-radius:8px; font-size:12px;">
                ⏳ AI 正在辨識圖片地標與座標，請稍候...
            </div>`;
        }

        try {
            // 從座標欄位提取座標以作為搜尋限制 (latLongRect)
            let imageContext = undefined;
            if (coordsStr) {
                const match = coordsStr.match(/(-?\d+(?:\.\d+)?)(?:[\s,，]+)(-?\d+(?:\.\d+)?)/);
                if (match) {
                    const lat = parseFloat(match[1]);
                    const lon = parseFloat(match[2]);
                    imageContext = {
                        latLongRect: {
                            minLatLng: { latitude: lat - 0.05, longitude: lon - 0.05 },
                            maxLatLng: { latitude: lat + 0.05, longitude: lon + 0.05 }
                        }
                    };
                }
            }

            // 嘗試先把圖片轉成 base64（避免 CORS 導致 Vision API 無法抓取圖片）
            let imagePayload;
            try {
                const imgResp = await fetch(url);
                if (imgResp.ok) {
                    const blob = await imgResp.blob();
                    const base64 = await new Promise((resolve, reject) => {
                        const reader = new FileReader();
                        reader.onload = () => resolve(reader.result.split(',')[1]);
                        reader.onerror = reject;
                        reader.readAsDataURL(blob);
                    });
                    imagePayload = { content: base64 };
                } else {
                    imagePayload = { source: { imageUri: url } };
                }
            } catch (e) {
                // 若圖片本身有 CORS 限制，退回直接用 imageUri
                imagePayload = { source: { imageUri: url } };
            }

            // 呼叫 Vision API：LANDMARK_DETECTION 可直接回傳地標 GPS 座標
            const visionUrl = `https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`;
            const resp = await fetch(visionUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    requests: [{
                        image: imagePayload,
                        features: [
                            { type: 'LANDMARK_DETECTION', maxResults: 5 }
                        ],
                        imageContext: imageContext
                    }]
                })
            });


            const data = await resp.json();
            const annotations = data.responses?.[0]?.landmarkAnnotations;

            if (annotations && annotations.length > 0) {
                // 取信心度最高的地標
                const best = annotations[0];
                const latLng = best.locations?.[0]?.latLng;

                if (latLng && latLng.latitude != null && latLng.longitude != null) {
                    const coords = `${parseFloat(latLng.latitude).toFixed(6)},${parseFloat(latLng.longitude).toFixed(6)}`;

                    // 自動填入座標欄，直接呼叫 autoDetectCountry 確保國家/城市正確帶入
                    const coordsField = document.getElementById(prefix + '-coords');
                    if (coordsField) coordsField.value = coords;
                    autoDetectCountry(coords, prefix + '-country', prefix + '-tz-hint', prefix + '-city', prefix + '-district');

                    // 若名稱欄位為空，自動填入地標名稱
                    const nameField = document.getElementById(prefix + '-name');
                    if (nameField && !nameField.value.trim()) {
                        nameField.value = best.description || '';
                    }

                    // 顯示多個候選地標供參考（候選按鈕也直接呼叫 autoDetectCountry）
                    const candidateHtml = annotations.map((lm, i) => {
                        const ll = lm.locations?.[0]?.latLng;
                        if (!ll) return '';
                        const c = `${parseFloat(ll.latitude).toFixed(6)},${parseFloat(ll.longitude).toFixed(6)}`;
                        return `<div style="display:flex; gap:4px; margin-top:4px;">
                            <button type="button" onclick="
                                document.getElementById('${prefix}-coords').value='${c}';
                                autoDetectCountry('${c}', '${prefix}-country', '${prefix}-tz-hint', '${prefix}-city', '${prefix}-district');
                            " style="flex:1; font-size:11px; padding:4px 8px; border-radius:6px; border:1px solid #10b981; background:${i===0?'#d1fae5':'#f0fdf4'}; color:#065f46; cursor:pointer; text-align:left; line-height:1.4;">
                                ${i===0?'✅':'📍'} ${escapeHtml(lm.description)} <span style="color:#6b7280;">(${c}) — ${(lm.score*100).toFixed(0)}%</span>
                            </button>
                            <button type="button" onclick="window.open('https://www.google.com/maps/search/?api=1&query=${c}', '_blank')" style="display:flex; align-items:center; justify-content:center; padding:0 8px; border-radius:6px; background:#e0f2fe; color:#0369a1; text-decoration:none; font-size:11px; border:1px solid #7dd3fc; cursor:pointer; white-space:nowrap;" title="在地圖上查看">
                                🗺️ 查看
                            </button>
                        </div>`;
                    }).join('');

                    if (resDiv) {
                        resDiv.style.display = 'block';
                        resDiv.innerHTML = `<div style="color:#0f766e; padding:8px; background:#f0fdf4; border:1px solid #10b981; border-radius:8px; font-size:12px; line-height:1.6;">
                            ✅ <strong>AI 地標辨識成功！座標已自動填入。</strong><br>
                            ${candidateHtml}
                            <div style="margin-top:6px; font-size:11px; color:#6b7280;">如結果不正確，可點擊上方其他候選地標替換，或改用 <a href="${fallbackUrl}" target="_blank" style="color:#0369a1;">Google AI 模式搜尋</a>。</div>
                        </div>`;
                    }
                    return;
                }
            }

            // 找不到地標：退回 Google AI 搜尋
            if (resDiv) {
                resDiv.style.display = 'block';
                resDiv.innerHTML = `<div style="color:#92400e; padding:8px; background:#fffbeb; border:1px solid #fcd34d; border-radius:8px; font-size:12px; line-height:1.6;">
                    ⚠️ AI 無法從此圖片辨識已知地標。<br>
                    <a href="${fallbackUrl}" target="_blank" style="color:#0369a1; font-weight:bold; text-decoration:none;">🔗 點此用 Google AI 模式搜尋座標（可手動複製）→</a>
                </div>`;
            } else {
                window.open(fallbackUrl, '_blank');
            }

        } catch (err) {
            if (resDiv) {
                resDiv.style.display = 'block';
                resDiv.innerHTML = `<div style="color:#dc2626; padding:8px; background:#fef2f2; border:1px solid #f87171; border-radius:8px; font-size:12px; line-height:1.6;">
                    ❌ 呼叫 Vision API 失敗：${escapeHtml(err.message)}<br>
                    <a href="${fallbackUrl}" target="_blank" style="color:#0369a1; font-weight:bold; text-decoration:none;">🔗 改用 Google AI 模式搜尋 →</a>
                </div>`;
            }
        }
    }

    async function triggerOCR(textInputId, fileInputId, resultDivId) {
        const textInput = textInputId ? document.getElementById(textInputId) : null;
        const imgUrl = textInput ? textInput.value.trim() : '';

        const prefix = textInputId.includes('edit') ? 'edit-post' : 'post';
        if (checkDatabaseForImage(imgUrl, prefix)) {
            return; // 匹配成功，直接帶入，不用再跑 OCR
        }

        if (imgUrl && imgUrl.startsWith('http')) {
            await processVisionOcr(resultDivId, { source: { imageUri: imgUrl } });
        } else {
            document.getElementById(fileInputId).click();
        }
    }

    const _pcUploadSeq = { 'post': 0, 'edit-post': 0 };
    window._pcPendingUpload = {};
    window._pcBatchQueue = [];
    window._pcBatchIndex = -1;
    window._pcBatchAddedCount = 0;

    function readFileAsDataUrl(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.onerror = () => reject(new Error('讀取檔案失敗'));
            reader.readAsDataURL(file);
        });
    }

    async function compressImageFile(file, maxWidth = 1024, quality = 0.85) {
        const rawDataUrl = await readFileAsDataUrl(file);
        try {
            const img = await new Promise((resolve, reject) => {
                const el = new Image();
                el.onload = () => resolve(el);
                el.onerror = () => reject(new Error('圖片解碼失敗'));
                el.src = rawDataUrl;
            });
            const origW = img.naturalWidth || img.width || 0;
            const origH = img.naturalHeight || img.height || 0;
            if (origW > 0 && origH > 0) {
                const scale = origW > maxWidth ? (maxWidth / origW) : 1;
                const w = Math.max(1, Math.round(origW * scale));
                const h = Math.max(1, Math.round(origH * scale));
                const canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, w, h);
                ctx.drawImage(img, 0, 0, w, h);
                const jpegUrl = canvas.toDataURL('image/jpeg', quality);
                const base64 = jpegUrl.split(',')[1] || '';
                const sizeKB = Math.round((base64.length * 3) / 4 / 1024);
                return { dataUrl: jpegUrl, base64, width: w, height: h, sizeKB };
            }
        } catch (e) {}
        const fallbackB64 = String(rawDataUrl || '').split(',')[1] || '';
        return {
            dataUrl: rawDataUrl,
            base64: fallbackB64,
            width: 0,
            height: 0,
            sizeKB: Math.round((fallbackB64.length * 3) / 4 / 1024)
        };
    }

    async function uploadImageToCloudinary(dataUrl, fileName) {
        const cfg = getEffectiveCloudinaryConfig();
        if (!cfg) return { ok: false, reason: 'NO_KEY' };
        const fd = new FormData();
        fd.append('file', dataUrl);
        fd.append('upload_preset', cfg.uploadPreset);
        fd.append('folder', 'pikmin_postcards');
        try {
            const resp = await fetch('https://api.cloudinary.com/v1_1/' + encodeURIComponent(cfg.cloudName) + '/image/upload', {
                method: 'POST',
                body: fd
            });
            const json = await resp.json();
            if (json && json.secure_url) {
                return { ok: true, url: json.secure_url, host: 'Cloudinary' };
            }
            const errMsg = (json && json.error && json.error.message) ? json.error.message : ('HTTP ' + resp.status);
            return { ok: false, reason: 'Cloudinary: ' + errMsg };
        } catch (err) {
            return { ok: false, reason: 'Cloudinary: ' + (err && err.message ? err.message : '網路連線失敗') };
        }
    }

    async function uploadPostcardImageAuto(compressed, fileName) {
        const hasCloud = !!getEffectiveCloudinaryConfig();
        const hasImgbb = !!getEffectiveImgbbApiKey();
        if (!hasCloud && !hasImgbb) return { ok: false, reason: 'NO_KEY' };

        let lastErr = '';
        if (hasCloud) {
            const cRes = await uploadImageToCloudinary(compressed.dataUrl, fileName);
            if (cRes.ok) return cRes;
            lastErr = cRes.reason || 'Cloudinary 上傳失敗';
        }
        if (hasImgbb) {
            const iRes = await uploadBase64ToImgbb(compressed.base64, fileName);
            if (iRes.ok) return { ok: true, url: iRes.url, host: hasCloud ? 'ImgBB (備援)' : 'ImgBB' };
            lastErr = lastErr ? (lastErr + '；ImgBB: ' + (iRes.reason || '失敗')) : (iRes.reason || 'ImgBB 上傳失敗');
        }
        return { ok: false, reason: lastErr || '上傳失敗' };
    }

    async function uploadBase64ToImgbb(base64, fileName) {
        const apiKey = getEffectiveImgbbApiKey();
        if (!apiKey) return { ok: false, reason: 'NO_KEY' };
        const cleanName = String(fileName || 'postcard').replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 40) || ('pc_' + Date.now());
        const fd = new FormData();
        fd.append('image', base64);
        fd.append('name', cleanName);
        try {
            const resp = await fetch('https://api.imgbb.com/1/upload?key=' + encodeURIComponent(apiKey), {
                method: 'POST',
                body: fd
            });
            const json = await resp.json();
            if (json && json.success && json.data && (json.data.url || json.data.display_url)) {
                return { ok: true, url: json.data.url || json.data.display_url };
            }
            const errMsg = (json && json.error && json.error.message) ? json.error.message : ('HTTP ' + resp.status);
            return { ok: false, reason: errMsg };
        } catch (err) {
            return { ok: false, reason: err && err.message ? err.message : '網路連線失敗' };
        }
    }

    function setPcUploadStatus(prefix, html, tone = '') {
        const el = document.getElementById(prefix + '-upload-status');
        if (!el) return;
        if (!html) {
            el.style.display = 'none';
            el.innerHTML = '';
            el.className = 'pc-upload-status';
            return;
        }
        el.className = 'pc-upload-status' + (tone ? ' is-' + tone : '');
        el.innerHTML = html;
        el.style.display = 'block';
    }

    window.updatePostMoreBadge = function() {
        const badge = document.getElementById('post-more-badge');
        if (!badge) return;
        const fields = [
            { id: 'post-subname', label: '下行' },
            { id: 'post-auth', label: '授權' },
            { id: 'post-note', label: '說明' },
            { id: 'post-image', label: '網址' }
        ];
        const filled = fields.filter(f => {
            const el = document.getElementById(f.id);
            return el && el.value && el.value.trim().length > 0;
        });
        if (filled.length > 0) {
            badge.textContent = '已填 ' + filled.length + ' 項';
            badge.style.display = 'inline-block';
        } else {
            badge.textContent = '';
            badge.style.display = 'none';
        }
    };

    window.updateEditPostMoreBadge = function() {
        const badge = document.getElementById('edit-post-more-badge');
        if (!badge) return;
        const ids = ['edit-post-subname', 'edit-post-auth', 'edit-post-note', 'edit-post-image'];
        const count = ids.filter(id => {
            const el = document.getElementById(id);
            return el && el.value && el.value.trim().length > 0;
        }).length;
        if (count > 0) {
            badge.textContent = '已填 ' + count + ' 項';
            badge.style.display = 'inline-block';
        } else {
            badge.textContent = '';
            badge.style.display = 'none';
        }
    };

    function resetPostcardAddFormFields() {
        const ids = ['post-country', 'post-city', 'post-district', 'post-name', 'post-subname', 'post-coords', 'post-tag', 'post-image', 'post-auth', 'post-note'];
        ids.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });
        const tzHint = document.getElementById('post-tz-hint');
        if (tzHint) tzHint.innerText = '';
        const cityCand = document.getElementById('post-city-candidates');
        if (cityCand) { cityCand.innerHTML = ''; cityCand.style.display = 'none'; }
        const ocrRes = document.getElementById('post-ocr-result');
        if (ocrRes) { ocrRes.style.display = 'none'; ocrRes.innerHTML = ''; }
        const moreDet = document.getElementById('post-more-details');
        if (moreDet) moreDet.open = false;
        updatePostMoreBadge();
    }

    function renderPostcardBatchQueue() {
        const bar = document.getElementById('post-batch-queue-bar');
        if (!bar) return;
        const q = window._pcBatchQueue || [];
        if (q.length <= 1) {
            bar.style.display = 'none';
            bar.innerHTML = '';
            return;
        }
        const remaining = q.filter(item => item.status === 'pending' || item.status === 'processing' || item.status === 'ready' || item.status === 'dup').length;
        const curNum = window._pcBatchIndex >= 0 ? (window._pcBatchIndex + 1) : 1;
        const badgeMap = { pending: '⏳', processing: '🔄', ready: '✏️', dup: '⚠️', done: '✅', skipped: '⏭️' };
        const thumbsHtml = q.map((item, idx) => {
            const cls = [
                'pc-batch-thumb-item',
                idx === window._pcBatchIndex ? 'is-active' : '',
                item.status === 'done' ? 'is-done' : '',
                item.status === 'skipped' ? 'is-skipped' : ''
            ].filter(Boolean).join(' ');
            const b = badgeMap[item.status] || '⏳';
            return `<div class="${cls}" onclick="jumpToBatchPostcard(${idx})" title="第 ${idx + 1} 張：${escapeHtml(item.name || '')}">
                <img src="${item.previewUrl}" alt="">
                <span class="pc-batch-thumb-badge">${b}</span>
            </div>`;
        }).join('');
        bar.style.display = 'flex';
        bar.innerHTML = `
            <div class="pc-batch-header">
                <span>📦 批次佇列：第 ${curNum} / ${q.length} 張（剩餘 ${remaining} 張）</span>
                <div class="pc-batch-header-btns">
                    <button type="button" class="pc-upload-mini-btn" onclick="skipCurrentBatchPostcard()">⏭️ 跳過</button>
                    <button type="button" class="pc-upload-mini-btn" onclick="clearPostcardBatchQueue()">✕ 結束</button>
                </div>
            </div>
            <div class="pc-batch-thumbs">${thumbsHtml}</div>
        `;
    }

    window.clearPostcardBatchQueue = function(silent = false) {
        const q = window._pcBatchQueue || [];
        q.forEach(item => {
            if (item && item.previewUrl) {
                try { URL.revokeObjectURL(item.previewUrl); } catch (e) {}
            }
        });
        window._pcBatchQueue = [];
        window._pcBatchIndex = -1;
        window._pcBatchAddedCount = 0;
        if (!silent) renderPostcardBatchQueue();
        else {
            const bar = document.getElementById('post-batch-queue-bar');
            if (bar) { bar.style.display = 'none'; bar.innerHTML = ''; }
        }
    };

    async function loadBatchPostcardAt(idx) {
        const q = window._pcBatchQueue || [];
        if (idx < 0 || idx >= q.length) return;
        window._pcBatchIndex = idx;
        q[idx].status = 'processing';
        resetPostcardAddFormFields();
        renderPostcardBatchQueue();
        await processPostcardImageFile(q[idx].file, 'post', { batchIndex: idx });
    }

    window.jumpToBatchPostcard = function(idx) {
        const q = window._pcBatchQueue || [];
        if (idx < 0 || idx >= q.length) return;
        if (q[idx].status === 'done') return;
        loadBatchPostcardAt(idx);
    };

    window.skipCurrentBatchPostcard = function() {
        const q = window._pcBatchQueue || [];
        const cur = window._pcBatchIndex;
        if (cur >= 0 && cur < q.length) {
            q[cur].status = 'skipped';
        }
        const nextIdx = q.findIndex((it, i) => i > cur && it.status !== 'done' && it.status !== 'skipped');
        const fallbackIdx = nextIdx !== -1 ? nextIdx : q.findIndex(it => it.status !== 'done' && it.status !== 'skipped');
        if (fallbackIdx !== -1) {
            loadBatchPostcardAt(fallbackIdx);
        } else {
            const added = window._pcBatchAddedCount || 0;
            clearPostcardBatchQueue();
            setPcUploadStatus('post', `✅ 批次佇列已處理完畢（共新增 ${added} 張明信片）`, 'success');
        }
    };

    async function processPostcardImageFile(file, prefix, opts = {}) {
        if (!file) return;
        const seq = ++_pcUploadSeq[prefix];
        const imgInput = document.getElementById(prefix + '-image');
        const ocrDivId = prefix + '-ocr-result';
        const batchIdx = typeof opts.batchIndex === 'number' ? opts.batchIndex : -1;
        const setBatchStatus = (st) => {
            if (prefix === 'post' && batchIdx >= 0 && window._pcBatchQueue[batchIdx]) {
                window._pcBatchQueue[batchIdx].status = st;
                renderPostcardBatchQueue();
            }
        };

        setPcUploadStatus(prefix, '⏳ 正在壓縮圖片並預檢是否重複…');
        const compressed = opts.preCompressed || await compressImageFile(file, 1024, 0.85);
        if (_pcUploadSeq[prefix] !== seq) return;

        // 1. 上傳前重複預檢（使用既有左上角地標照片指紋，先以像素預判種類，避免不同種類誤判重複）
        if (!opts.skipDupCheck && typeof findVisuallySimilarPostcards === 'function') {
            try {
                const preDetectedType = (typeof detectPostcardTypeFromRightSide === 'function')
                    ? await detectPostcardTypeFromRightSide(compressed.dataUrl, '')
                    : null;
                if (_pcUploadSeq[prefix] !== seq) return;
                const matches = await findVisuallySimilarPostcards(compressed.dataUrl, prefix, preDetectedType ? { expectedType: preDetectedType } : {});
                if (_pcUploadSeq[prefix] !== seq) return;
                if (matches && matches.length > 0) {
                    const top = matches[0];
                    const pc = top.pc;
                    window._pcPendingUpload[prefix] = { file, compressed, batchIndex: batchIdx };
                    setBatchStatus('dup');
                    const locText = [toTW(pc.country || ''), toTW(pc.city || ''), toTW(pc.district || '')].filter(Boolean).join(' · ') || '未填地區';
                    const safeOldImg = (pc.image && pc.image.startsWith('http')) ? escapeHtml(pc.image) : '';
                    setPcUploadStatus(prefix, `
                        <div class="pc-upload-status-row">
                            <img class="pc-upload-thumb" src="${compressed.dataUrl}" onclick="openImageLightbox(this.src)" title="待上傳圖片">
                            ${safeOldImg ? `<img class="pc-upload-thumb" src="${safeOldImg}" onclick="openImageLightbox(this.src)" title="資料庫已有圖片">` : ''}
                            <div style="flex:1; min-width:0;">
                                <div style="font-weight:800;">⚠️ 上傳前預檢：疑似重複明信片（相似度 ${top.similarity}%）</div>
                                <div style="font-size:11px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(pc.name || '未命名')} · ${escapeHtml(locText)}</div>
                            </div>
                        </div>
                        <div class="pc-upload-actions">
                            ${pc.coords ? `<button type="button" class="pc-upload-mini-btn warn" onclick="applyMatchedPostcardToForm('${pc.id}', '${prefix}')">📥 套用既有資料</button>` : ''}
                            <button type="button" class="pc-upload-mini-btn primary" onclick="continuePendingPostcardUpload('${prefix}')">⬆️ 仍要上傳＋辨識</button>
                            ${prefix === 'post' && (window._pcBatchQueue || []).length > 1 ? `<button type="button" class="pc-upload-mini-btn" onclick="skipCurrentBatchPostcard()">⏭️ 跳過這張</button>` : ''}
                        </div>
                    `, 'warn');
                    return;
                }
            } catch (e) {}
        }

        const hasCloudCfg = !!getEffectiveCloudinaryConfig();
        const hasImgbbKey = !!getEffectiveImgbbApiKey();
        const hasAnyHost = hasCloudCfg || hasImgbbKey;
        const primaryHostLabel = hasCloudCfg ? 'Cloudinary' : 'ImgBB';
        const hasVisionKey = !!getEffectiveVisionApiKey();
        const sizeInfo = compressed.sizeKB ? `（已壓縮 ${compressed.sizeKB} KB）` : '';

        setPcUploadStatus(prefix, `
            <div class="pc-upload-status-row">
                <img class="pc-upload-thumb" src="${compressed.dataUrl}" onclick="openImageLightbox(this.src)">
                <div style="flex:1; min-width:0;">
                    <div style="font-weight:800;">🔄 ${hasAnyHost ? ('站內上傳 ' + primaryHostLabel) : '略過上傳（未設圖床）'}${hasVisionKey ? ' ＋ 同步辨識中…' : '…'}</div>
                    <div style="font-size:10.5px; opacity:0.85;">${escapeHtml(file.name || '已選圖片')} ${sizeInfo}</div>
                </div>
            </div>
        `);

        // 2. 上傳圖床 (Cloudinary 主力 / ImgBB 備援) 與 Vision OCR 並行執行
        window._pcUploadingNow = true;
        let uploadRes = null;
        try {
            const uploadPromise = hasAnyHost
                ? uploadPostcardImageAuto(compressed, file.name)
                : Promise.resolve({ ok: false, reason: 'NO_KEY' });
            const ocrPromise = hasVisionKey
                ? processVisionOcr(ocrDivId, { content: compressed.base64 })
                : Promise.resolve();

            [uploadRes] = await Promise.all([uploadPromise, ocrPromise]);
        } finally {
            window._pcUploadingNow = false;
        }
        if (_pcUploadSeq[prefix] !== seq) return;

        window._pcPendingUpload[prefix] = { file, compressed, batchIndex: batchIdx };

        if (uploadRes && uploadRes.ok) {
            if (imgInput) imgInput.value = uploadRes.url;
            if (prefix === 'post' && typeof updatePostMoreBadge === 'function') updatePostMoreBadge();
            if (prefix === 'edit-post' && typeof updateEditPostMoreBadge === 'function') updateEditPostMoreBadge();
            setBatchStatus('ready');
            const hostName = escapeHtml(uploadRes.host || primaryHostLabel);
            const ocrNote = hasVisionKey ? '並已完成辨識' : '（尚未設定 Vision 金鑰，未自動辨識文字）';
            setPcUploadStatus(prefix, `
                <div class="pc-upload-status-row">
                    <img class="pc-upload-thumb" src="${compressed.dataUrl}" onclick="openImageLightbox(this.src)">
                    <div style="flex:1; min-width:0;">
                        <div style="font-weight:800;">✅ 已上傳至 ${hostName} ${ocrNote}</div>
                        <div style="font-size:10.5px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(uploadRes.url)}</div>
                    </div>
                </div>
            `, 'success');
            if (prefix === 'post') {
                tryAutoSubmitPostcard();
            }
        } else if (uploadRes && uploadRes.reason === 'NO_KEY') {
            if (prefix === 'post' && typeof updatePostMoreBadge === 'function') updatePostMoreBadge();
            if (prefix === 'edit-post' && typeof updateEditPostMoreBadge === 'function') updateEditPostMoreBadge();
            setBatchStatus('ready');
            setPcUploadStatus(prefix, `
                <div class="pc-upload-status-row">
                    <img class="pc-upload-thumb" src="${compressed.dataUrl}" onclick="openImageLightbox(this.src)">
                    <div style="flex:1; min-width:0;">
                        <div style="font-weight:800;">⚠️ 尚未設定站內圖床${hasVisionKey ? '（已先完成辨識）' : ''}</div>
                        <div style="font-size:10.5px;">請至「設定」填寫 Cloudinary（推薦）或 ImgBB 以啟用一鍵直傳，或使用 Meee 備援。</div>
                    </div>
                </div>
                <div class="pc-upload-actions">
                    <button type="button" class="pc-upload-mini-btn primary" onclick="closeModal('${prefix === 'post' ? 'add-modal' : 'time-modal'}'); switchTab('settings');">⚙️ 前往設定</button>
                    <a class="pc-upload-mini-btn" href="https://meee.com.tw/" target="_blank">🖼️ 改用 Meee 備援 ↗</a>
                </div>
            `, 'warn');
        } else {
            setBatchStatus('ready');
            const reasonText = escapeHtml((uploadRes && uploadRes.reason) || '未知錯誤');
            setPcUploadStatus(prefix, `
                <div class="pc-upload-status-row">
                    <img class="pc-upload-thumb" src="${compressed.dataUrl}" onclick="openImageLightbox(this.src)">
                    <div style="flex:1; min-width:0;">
                        <div style="font-weight:800;">❌ 圖床上傳失敗（${reasonText}）</div>
                        <div style="font-size:10.5px;">${hasVisionKey ? '已保留辨識結果，可重試上傳或改用 Meee 備援貼上網址。' : '可重試上傳或改用 Meee 備援貼上網址。'}</div>
                    </div>
                </div>
                <div class="pc-upload-actions">
                    <button type="button" class="pc-upload-mini-btn primary" onclick="retryPendingPostcardUpload('${prefix}')">🔁 重試上傳</button>
                    <a class="pc-upload-mini-btn" href="https://meee.com.tw/" target="_blank">🖼️ 改用 Meee 備援 ↗</a>
                </div>
            `, 'error');
        }
    }

    window.continuePendingPostcardUpload = function(prefix) {
        const pending = window._pcPendingUpload && window._pcPendingUpload[prefix];
        if (!pending) return;
        processPostcardImageFile(pending.file, prefix, {
            skipDupCheck: true,
            preCompressed: pending.compressed,
            batchIndex: pending.batchIndex
        });
    };

    window.retryPendingPostcardUpload = async function(prefix) {
        const pending = window._pcPendingUpload && window._pcPendingUpload[prefix];
        if (!pending || !pending.compressed) return;
        setPcUploadStatus(prefix, '🔄 重新上傳圖床中…');
        const res = await uploadPostcardImageAuto(pending.compressed, pending.file && pending.file.name);
        if (res.ok) {
            const imgInput = document.getElementById(prefix + '-image');
            if (imgInput) imgInput.value = res.url;
            if (prefix === 'post' && typeof updatePostMoreBadge === 'function') updatePostMoreBadge();
            if (prefix === 'edit-post' && typeof updateEditPostMoreBadge === 'function') updateEditPostMoreBadge();
            setPcUploadStatus(prefix, `
                <div class="pc-upload-status-row">
                    <img class="pc-upload-thumb" src="${pending.compressed.dataUrl}" onclick="openImageLightbox(this.src)">
                    <div style="flex:1; min-width:0;">
                        <div style="font-weight:800;">✅ 重新上傳成功（${escapeHtml(res.host || '圖床')}）</div>
                        <div style="font-size:10.5px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(res.url)}</div>
                    </div>
                </div>
            `, 'success');
        } else {
            setPcUploadStatus(prefix, `
                <div style="font-weight:800;">❌ 重試失敗（${escapeHtml(res.reason || '未知錯誤')}）</div>
                <div class="pc-upload-actions">
                    <button type="button" class="pc-upload-mini-btn primary" onclick="retryPendingPostcardUpload('${prefix}')">🔁 再次重試</button>
                    <a class="pc-upload-mini-btn" href="https://meee.com.tw/" target="_blank">🖼️ 改用 Meee 備援 ↗</a>
                </div>
            `, 'error');
        }
    };

    window.handlePostcardFilePick = async function(event, prefix) {
        const files = Array.from((event.target && event.target.files) || []);
        if (event.target) event.target.value = '';
        if (files.length === 0) return;

        if (prefix === 'post' && files.length > 1) {
            clearPostcardBatchQueue(true);
            window._pcBatchQueue = files.map(f => ({
                file: f,
                name: f.name || '',
                previewUrl: URL.createObjectURL(f),
                status: 'pending'
            }));
            window._pcBatchIndex = 0;
            window._pcBatchAddedCount = 0;
            renderPostcardBatchQueue();
            await loadBatchPostcardAt(0);
        } else {
            if (prefix === 'post') clearPostcardBatchQueue();
            await processPostcardImageFile(files[0], prefix);
        }
    };

    async function compressImageForVisionOcr(file, maxWidth = 960, quality = 0.78) {
        return new Promise((resolve) => {
            const fallbackRead = () => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result ? reader.result.split(',')[1] : '');
                reader.readAsDataURL(file);
            };
            try {
                const reader = new FileReader();
                reader.onload = (ev) => {
                    const img = new Image();
                    img.onload = () => {
                        try {
                            let w = img.naturalWidth || img.width;
                            let h = img.naturalHeight || img.height;
                            if (w > maxWidth) {
                                h = Math.round(h * (maxWidth / w));
                                w = maxWidth;
                            }
                            const canvas = document.createElement('canvas');
                            canvas.width = w;
                            canvas.height = h;
                            const ctx = canvas.getContext('2d');
                            ctx.drawImage(img, 0, 0, w, h);
                            const dataUrl = canvas.toDataURL('image/jpeg', quality);
                            resolve(dataUrl.split(',')[1]);
                        } catch (e) {
                            resolve(ev.target.result.split(',')[1]);
                        }
                    };
                    img.onerror = fallbackRead;
                    img.src = ev.target.result;
                };
                reader.onerror = fallbackRead;
                reader.readAsDataURL(file);
            } catch (e) {
                fallbackRead();
            }
        });
    }

    async function pasteFromClipboard(resultDivId) {
        const resDiv = document.getElementById(resultDivId);
        if (!navigator.clipboard || !navigator.clipboard.read) {
            resDiv.style.display = 'block';
            resDiv.innerText = '⚠️ 您的瀏覽器不支援從剪貼簿直接讀取圖片。請改用「上傳截圖辨識」按鈕。';
            return;
        }
        try {
            const items = await navigator.clipboard.read();
            let imageFile = null;
            for (const item of items) {
                const imageType = item.types.find(t => t.startsWith('image/'));
                if (imageType) {
                    imageFile = await item.getType(imageType);
                    break;
                }
            }
            if (!imageFile) {
                resDiv.style.display = 'block';
                resDiv.innerText = '⚠️ 剪貼簿中沒有圖片，請先複製一張圖片再試。';
                return;
            }
            if (resultDivId === 'post-ocr-result' || resultDivId === 'edit-post-ocr-result') {
                const prefix = resultDivId.startsWith('edit-') ? 'edit-post' : 'post';
                await processPostcardImageFile(imageFile, prefix);
                return;
            }
            resDiv.style.display = 'block';
            resDiv.innerText = '🔄 圖片壓縮與辨識中...';
            const base64data = await compressImageForVisionOcr(imageFile);
            await processVisionOcr(resultDivId, { content: base64data });
        } catch (err) {
            resDiv.style.display = 'block';
            if (err.name === 'NotAllowedError') {
                resDiv.innerText = '⚠️ 請允許瀏覽器存取剪貼簿的權限，才能使用此功能。';
            } else {
                resDiv.innerText = `⚠️ 無法讀取剪貼簿：${err.message}`;
            }
        }
    }

    async function handleVisionOcrUpload(event, resultDivId) {
        const file = event.target.files[0];
        if (!file) return;
        event.target.value = ''; 
        const resDiv = document.getElementById(resultDivId);
        if (resDiv) {
            resDiv.style.display = 'block';
            resDiv.innerText = '🔄 圖片壓縮與辨識中...';
        }
        const base64data = await compressImageForVisionOcr(file);
        await processVisionOcr(resultDivId, { content: base64data });
    }

    function updateVersionTag() {
        document.getElementById('header-version-tag').textContent = "v" + CURRENT_APP_VERSION;
    }

    window.addEventListener('DOMContentLoaded', () => {
        const savedTab = localStorage.getItem('pikmin_active_tab');
        if (savedTab) {
            switchTab(savedTab);
        }
        updateVersionTag();
        const savedSyncId = localStorage.getItem('pikmin_sync_id');
        if (savedSyncId) { document.getElementById('sync-user-id').value = savedSyncId; applySyncId(); }
        
        const savedVisionKey = localStorage.getItem('pikmin_vision_api_key');
        if (savedVisionKey) { document.getElementById('vision-api-key').value = savedVisionKey; }
        const savedImgbbKey = localStorage.getItem('pikmin_imgbb_api_key');
        const imgbbKeyEl = document.getElementById('imgbb-api-key');
        if (savedImgbbKey && imgbbKeyEl) { imgbbKeyEl.value = savedImgbbKey; }
        const savedCn = localStorage.getItem('pikmin_cloudinary_cloud_name');
        const savedUp = localStorage.getItem('pikmin_cloudinary_upload_preset');
        const cnEl = document.getElementById('cloudinary-cloud-name');
        const upEl = document.getElementById('cloudinary-upload-preset');
        if (savedCn && cnEl) cnEl.value = savedCn;
        if (savedUp && upEl) upEl.value = savedUp;
        listenVisionUsage();
        loadAutoDeletePref();

        const tzVal = localStorage.getItem('pikmin_tz_area_1');
        if(tzVal) document.getElementById('tz-select-1').value = tzVal;

        const savedGroupMode = localStorage.getItem('pikmin_mushroom_group');
        if (savedGroupMode) {
            const el = document.getElementById('mushroom-group-logic');
            if (el) el.value = savedGroupMode;
        }

        const savedTimeSetter = localStorage.getItem('pikmin_show_time_setter');
        if (savedTimeSetter) {
            const toggleEl = document.getElementById('toggle-time-setter');
            if (toggleEl) toggleEl.checked = (savedTimeSetter === 'yes');
        } else {
            const toggleEl = document.getElementById('toggle-time-setter');
            if (toggleEl) toggleEl.checked = false; // default off
        }

        const todayNoticeToggle = document.getElementById('today-notice-enable-toggle');
        if (todayNoticeToggle) {
            todayNoticeToggle.checked = (localStorage.getItem('pikmin_enable_today_notice') !== 'false');
        }

        setTimeout(() => {
            if (!window._todayNoticeTriggered) {
                window._todayNoticeTriggered = true;
                if (typeof checkAndShowTodayNotice === 'function') {
                    checkAndShowTodayNotice(false);
                }
            }
        }, 1500);

        updateClocks();

        // URL 參數預填（供 iOS 捷徑使用）：?action=add&coords=41.949035,12.588395 或 ?action=add&url=...
        try {
            const urlParams = new URLSearchParams(window.location.search);
            const actionParam = (urlParams.get('action') || '').toLowerCase();
            const rawCoordsParam = urlParams.get('coords') || urlParams.get('url') || urlParams.get('q') || '';
            if (actionParam === 'add' || rawCoordsParam) {
                const extracted = extractCoordsFromAnyText(rawCoordsParam);
                const prefillVal = extracted || rawCoordsParam;
                switchTab('mushroom');
                // 清除網址參數，避免重新整理重複觸發
                if (window.history && window.history.replaceState) {
                    window.history.replaceState({}, document.title, window.location.pathname + window.location.hash);
                }
                // 等待 Firebase Auth 登入狀態與審核狀態確認完成後再自動彈出新增視窗，避免剛開頁就被 requireApproved 誤判未登入
                let waitAttempts = 0;
                const waitAuthAndOpen = () => {
                    waitAttempts++;
                    if (canWriteBackground()) {
                        openAddModal(prefillVal);
                        if (extracted) {
                            setTimeout(() => checkNearbyDuplicateMushroom(extracted), 1200);
                        }
                        return;
                    }
                    // 若 Auth 已就緒但確實未登入（例如首次在 Chrome 開啟），等待使用者登入後不直接彈錯誤窗；若仍在讀取就繼續等（最多 8 秒）
                    if (isAuthReady && !currentAuthUser && waitAttempts >= 10) {
                        return;
                    }
                    if (waitAttempts < 40) {
                        setTimeout(waitAuthAndOpen, 200);
                    }
                };
                setTimeout(waitAuthAndOpen, 200);
            }
        } catch (e) {}
    });

    document.addEventListener('paste', async (event) => {
        const items = (event.clipboardData || event.originalEvent.clipboardData).items;
        let imageFile = null;
        for (let i = 0; i < items.length; i++) {
            let item = items[i];
            if (item.kind === 'file' && item.type.startsWith('image/')) {
                imageFile = item.getAsFile();
                break;
            }
        }
        
        if (imageFile) {
            const addModal = document.getElementById('add-modal');
            const editModal = document.getElementById('time-modal');
            
            let targetDivId = null;
            if (currentMode === 'landmark') return;
            if (addModal && addModal.style.display === 'flex') {
                targetDivId = currentMode === 'mushroom' ? 'mush-ocr-result' : 'post-ocr-result';
            } else if (editModal && editModal.style.display === 'flex') {
                targetDivId = currentMode === 'mushroom' ? null : 'edit-post-ocr-result';
            }
            
            if (targetDivId) {
                event.preventDefault();
                if (targetDivId === 'post-ocr-result' || targetDivId === 'edit-post-ocr-result') {
                    const prefix = targetDivId.startsWith('edit-') ? 'edit-post' : 'post';
                    await processPostcardImageFile(imageFile, prefix);
                    return;
                }
                const reader = new FileReader();
                reader.onloadend = async function() {
                    const base64data = reader.result.split(',')[1];
                    await processVisionOcr(targetDivId, { content: base64data });
                };
                reader.readAsDataURL(imageFile);
            }
        }
    });

    function saveTimezonePref() {
        localStorage.setItem('pikmin_tz_area_1', document.getElementById('tz-select-1').value);
        updateClocks();
    }

    function updateClocks() {
        const now = new Date();
        const utcMs = now.getTime() + (now.getTimezoneOffset() * 60000);
        document.getElementById('clock-taipei').innerText = formatTimeStr(utcMs, 8, true);
        const sel1 = document.getElementById('tz-select-1');
        if(sel1) document.getElementById('clock-custom-1').innerText = formatTimeStr(utcMs, parseFloat(sel1.value)||0, false);
    }
    
    function formatTimeStr(utcTimeMs, offsetHours, includeSeconds = false) {
        const d = new Date(utcTimeMs + (3600000 * offsetHours));
        const pad = n => String(n).padStart(2, '0');
        return pad(d.getHours()) + ':' + pad(d.getMinutes()) + (includeSeconds ? ':' + pad(d.getSeconds()) : '');
    }
    
    const removingIds = new Set(); // 防止重複送出 remove

    setInterval(() => {
        updateClocks();
        const now = Date.now();
        let needsViewUpdate = false;

        dataList.forEach(item => {
            if (removingIds.has(item.id)) return;

            let shouldRemove = false;

            if (item.targetTime != null && (now - item.targetTime >= 7200000)) {
                shouldRemove = true;
            }

            if (!shouldRemove && item.user === "") {
                const midnightUTC = getUnclaimedMidnightUTC(item);
                if (now >= midnightUTC + 3600000) shouldRemove = true;
            }

            // 動態檢查自動刪除開關（只有通過審核的人才會真的刪除）
            if (isAutoDeleteOn && canWriteBackground() && shouldRemove) {
                removingIds.add(item.id);
                dbRef('mushrooms_v2/' + item.id).remove();
            }
        });

        document.querySelectorAll('.live-timer').forEach(el => {
            const type = el.getAttribute('data-type');
            const target = parseFloat(el.getAttribute('data-target'));
            const rem = target - now;

            if (type === 'mushroom-unclaimed') {
                if (rem <= 0) { el.innerText = '已換日過期'; el.classList.remove('live-timer'); needsViewUpdate = true; }
                else el.innerText = '換日 ' + getRemainingText(target, now);
            } else if (type === 'mushroom-claimed') {
                if (rem <= 0) { el.innerText = '已過期/可開打！'; el.classList.remove('live-timer'); needsViewUpdate = true; }
                else el.innerText = getRemainingText(target, now);
            } else if (type === 'postcard-timer') {
                if (rem <= 0) { el.innerText = `[可開打!]`; el.classList.remove('live-timer'); needsViewUpdate = true; }
                else el.innerText = `[${getShortRemainingText(target, now)}]`;
            }
        });

        if (needsViewUpdate) updateView();
    }, 1000);

    let _isAddingMushroom = false;
    let _isAddingPostcard = false;
    const _recentMushCoords = new Map();
    async function addItem() {
        if (!requireApproved('新增')) return;
        if (currentMode === 'mushroom') {
            if (_isAddingMushroom) return;
            _isAddingMushroom = true;
            try {
                const userEl = document.getElementById('user'), countryEl = document.getElementById('country');
                const nameEl = document.getElementById('name'), coordsEl = document.getElementById('coords'), tagEl = document.getElementById('tag');
                const dVal = document.getElementById('days').value, hVal = document.getElementById('hours').value, mVal = document.getElementById('minutes').value;

                if (!nameEl.value.trim() || !coordsEl.value.trim()) { alert('請填寫名稱與座標欄位！'); return; }
                const extractedValidCoords = extractCoordsFromAnyText(coordsEl.value);
                if (!extractedValidCoords) {
                    alert('⛔ 座標格式不正確（不可為未展開的地圖短網址）！\n\n請確認 iOS 捷徑在「展開 URL」前面已加上「從輸入取得 URL」，或先在 Google Maps 複製經緯度再貼上。');
                    return;
                }
                coordsEl.value = extractedValidCoords;

                const d = parseInt(dVal, 10) || 0, h = parseInt(hVal, 10) || 0, m = parseInt(mVal, 10) || 0;
                let targetTime = null;
                if (d > 0 || h > 0 || m > 0) targetTime = Date.now() + (((d * 24 * 60) + (h * 60) + m) * 60 * 1000);

                const processedUser = userEl ? userEl.value.trim() : "";
                let processedCountry = countryEl ? toTW(countryEl.value.trim()) : "";
                const cityEl = document.getElementById('city');
                let processedCity = cityEl ? toTW(cityEl.value.trim()) : "";
                
                if (processedCountry.includes("中華民國")) {
                    processedCountry = "台灣";
                }
                
                let initSlots = ['', '', '', '', ''];
                if (Array.isArray(window._mushOcrDetectedSlots)) {
                    initSlots = window._mushOcrDetectedSlots.slice(0, 5);
                    while (initSlots.length < 5) initSlots.push('');
                    if (processedUser !== "") {
                        const lowerU = processedUser.toLowerCase();
                        initSlots = initSlots.map(s => ((s || '').trim().toLowerCase() === lowerU ? '' : s));
                        initSlots[0] = processedUser;
                    }
                } else if (processedUser !== "") {
                    initSlots[0] = processedUser;
                }

                let nextSn = 1;
                if (dataList.length > 0) nextSn = Math.max(...dataList.map(i => i.sn || 0)) + 1;

                const kindEl = document.getElementById('mushroom-kind');
                let mushKind = kindEl ? kindEl.value : '巨菇';
                
                // 自動升級種類：如果名稱或標籤含有元素關鍵字，強制將分類改為元素菇
                const nLower = nameEl.value.trim().toLowerCase();
                const tLower = tagEl ? tagEl.value.trim().toLowerCase() : '';
                const chk = nLower + " " + tLower;
                if (chk.includes('水晶') || chk.includes('毒') || (chk.includes('水') && !chk.includes('水果')) || chk.includes('火') || chk.includes('紅') || chk.includes('電')) {
                    mushKind = '元素菇';
                }

                // 若處於「更新現有巨菇」模式，直接覆蓋更新該筆資料
                if (window._mushUpdateTargetId) {
                    const targetId = window._mushUpdateTargetId;
                    const existing = (dataList || []).find(i => i.id === targetId);
                    let mergedSlots = initSlots;
                    if (!Array.isArray(window._mushOcrDetectedSlots) && existing && Array.isArray(existing.slots)) {
                        mergedSlots = existing.slots.slice(0, 5);
                        while (mergedSlots.length < 5) mergedSlots.push('');
                        if (processedUser !== "") {
                            const lowerU = processedUser.toLowerCase();
                            mergedSlots = mergedSlots.map(s => ((s || '').trim().toLowerCase() === lowerU ? '' : s));
                            mergedSlots[0] = processedUser;
                        }
                    }
                    const updates = {
                        user: processedUser,
                        country: processedCountry || (existing ? existing.country : ''),
                        city: processedCity || (existing ? existing.city : ''),
                        name: nameEl.value.trim(),
                        coords: normalizeCoords(coordsEl.value),
                        tag: tagEl.value.trim(),
                        targetTime: targetTime,
                        slots: mergedSlots,
                        kind: mushKind
                    };
                    await dbRef('mushrooms_v2/' + targetId).update(updates);
                    userEl.value = ''; countryEl.value = ''; if (cityEl) cityEl.value = ''; nameEl.value = ''; coordsEl.value = ''; tagEl.value = '';
                    document.getElementById('tz-hint').innerText = '';
                    const cCand = document.getElementById('city-candidates'); if (cCand) cCand.style.display = 'none';
                    const ocrRes = document.getElementById('mush-ocr-result'); if (ocrRes) { ocrRes.style.display = 'none'; ocrRes.innerHTML = ''; }
                    document.getElementById('days').value = '0'; document.getElementById('hours').value = '0'; document.getElementById('minutes').value = '0';
                    if (kindEl) kindEl.value = '巨菇';
                    resetMushDupState();
                    window._mushOcrDetectedSlots = null;
                    closeModal('add-modal');
                    return;
                }

                const mCoordsStr = normalizeCoords(coordsEl.value).toLowerCase();
                if (mCoordsStr) {
                    const lastTs = _recentMushCoords.get(mCoordsStr) || 0;
                    if (Date.now() - lastTs < 5000) return;
                }
                const mCoordMatch = mCoordsStr.match(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
                const mLat = mCoordMatch ? parseFloat(mCoordMatch[1]) : null;
                const mLon = mCoordMatch ? parseFloat(mCoordMatch[2]) : null;
                if (mCoordsStr) {
                    const dupItem = dataList.find(item => {
                        const icStr = normalizeCoords(item.coords || '').toLowerCase();
                        if (icStr === mCoordsStr) return true;
                        if (mLat !== null && mLon !== null) {
                            const im = icStr.match(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
                            if (im) {
                                const iLat = parseFloat(im[1]), iLon = parseFloat(im[2]);
                                if (Math.abs(mLat - iLat) < 0.00001 && Math.abs(mLon - iLon) < 0.00001) return true;
                            }
                        }
                        return false;
                    });
                    if (dupItem) {
                        const dupLoc = [dupItem.country, dupItem.city].filter(Boolean).join(' · ');
                        const dupUser = dupItem.user ? `（認領人：${dupItem.user}）` : '（未認領）';
                        alert(`⛔ 禁止重複新增！\n\n此座標已有相同的巨菇/元素菇紀錄：\n🍄 名稱：${dupItem.name || '未命名'} ${dupUser}\n📍 地點：${dupLoc || '未知'}\n🧭 座標：${dupItem.coords}`);
                        return;
                    }
                    _recentMushCoords.set(mCoordsStr, Date.now());
                }

                await dbRef('mushrooms_v2').push({
                    sn: nextSn, user: processedUser, country: processedCountry, city: processedCity,
                    name: nameEl.value.trim(), coords: normalizeCoords(coordsEl.value), tag: tagEl.value.trim(), 
                    targetTime: targetTime, slots: initSlots, kind: mushKind
                });
                
                userEl.value = ''; countryEl.value = ''; if (cityEl) cityEl.value = ''; nameEl.value = ''; coordsEl.value = ''; tagEl.value = '';
                document.getElementById('tz-hint').innerText = '';
                const cCand = document.getElementById('city-candidates'); if (cCand) cCand.style.display = 'none';
                const ocrRes = document.getElementById('mush-ocr-result'); if (ocrRes) { ocrRes.style.display = 'none'; ocrRes.innerHTML = ''; }
                document.getElementById('days').value = '0'; document.getElementById('hours').value = '0'; document.getElementById('minutes').value = '0';
                if (kindEl) kindEl.value = '巨菇';
                resetMushDupState();
                window._mushOcrDetectedSlots = null;
                closeModal('add-modal');
            } finally {
                _isAddingMushroom = false;
            }
        } else if (currentMode === 'postcard' || currentMode === 'goldbasin') {
            if (_isAddingPostcard) return;
            const typeEl = document.getElementById('post-type'), countryEl = document.getElementById('post-country');
            const nameEl = document.getElementById('post-name'), coordsEl = document.getElementById('post-coords');
            const tagEl = document.getElementById('post-tag'), imageEl = document.getElementById('post-image');
            const cityEl = document.getElementById('post-city');

            // 檢查：明信片無任何資料不可新增
            const rawImgVal = (imageEl ? imageEl.value : '').trim();
            const hasAnyPostcardInput = !!(
                (nameEl && nameEl.value.trim()) ||
                (document.getElementById('post-subname')?.value.trim()) ||
                (coordsEl && coordsEl.value.trim()) ||
                (countryEl && countryEl.value.trim()) ||
                (cityEl && cityEl.value.trim()) ||
                (document.getElementById('post-district')?.value.trim()) ||
                (tagEl && tagEl.value.trim()) ||
                (document.getElementById('post-note')?.value.trim()) ||
                (rawImgVal && rawImgVal !== '無圖片') ||
                (document.getElementById('post-sg-activity')?.value.trim())
            );
            if (!hasAnyPostcardInput) {
                alert('請至少填寫一項資料（例如名稱、座標或圖片）後再新增！');
                return;
            }

            _isAddingPostcard = true;
            try {

            const addLocNorm = normalizeCountryAndCity(countryEl ? countryEl.value : "", cityEl ? cityEl.value : "");
            let processedCountry = addLocNorm.country;
            let processedCity = addLocNorm.city;

            const nNorm = normalizeNameForDup(nameEl.value);
            const cStr = processedCountry.toLowerCase();
            const cityStr = processedCity.toLowerCase();
            const distStr = toTW(document.getElementById('post-district')?.value || '').trim().toLowerCase();
            const newCoordObj = parseLatLonObj(coordsEl.value);
            const newImgUrl = (imageEl.value || '').trim();
            const newTypeKey = toTW(typeEl ? typeEl.value : '菇').trim().toLowerCase();

            let matchedDup = null;
            let dupReasonText = '';

            // 1. 檢查圖片網址完全相同（同種類才判重複）
            if (newImgUrl && newImgUrl !== '無圖片' && newImgUrl.startsWith('http')) {
                matchedDup = postcardList.find(item => item && !item.discontinued && toTW(String(item.type || '菇')).trim().toLowerCase() === newTypeKey && item.image && item.image.trim() === newImgUrl);
                if (matchedDup) dupReasonText = '圖片網址與已收藏的同種類明信片完全相同';
            }

            // 2. 檢查「去重音名稱相同」且「同地點（座標 100m 內，或同國家+同城市）」
            if (!matchedDup && nNorm) {
                matchedDup = postcardList.find(item => {
                    if (!item || item.discontinued) return false;
                    if (String(item.type || '菇').trim().toLowerCase() !== newTypeKey) return false;
                    const inNorm = normalizeNameForDup(item.name);
                    if (!inNorm || inNorm !== nNorm) return false;

                    const icObj = parseLatLonObj(item.coords);
                    if (newCoordObj && icObj) {
                        const distKm = getDistanceFromLatLonInKm(newCoordObj.lat, newCoordObj.lon, icObj.lat, icObj.lon);
                        if (distKm <= 0.1) return true;
                        const itemLoc = normalizeCountryAndCity(item.country, item.city);
                        const icStr = String(itemLoc.country || '').toLowerCase();
                        const iCityStr = String(itemLoc.city || '').toLowerCase();
                        const iDistStr = toTW(String(item.district || '')).trim().toLowerCase();
                        if (distKm <= 1.0 && nNorm.length >= 6 && cStr && cStr === icStr && cityStr && cityStr === iCityStr && (!distStr || !iDistStr || distStr === iDistStr)) {
                            return true;
                        }
                        return false;
                    } else {
                        const itemLoc = normalizeCountryAndCity(item.country, item.city);
                        const icStr = String(itemLoc.country || '').toLowerCase();
                        const iCityStr = String(itemLoc.city || '').toLowerCase();
                        if (!cStr || !icStr || cStr !== icStr) return false;
                        if (cityStr && iCityStr) return cityStr === iCityStr;
                        return nNorm.length >= 4;
                    }
                });
                if (matchedDup) dupReasonText = '名稱（含去重音比對）與地點座標 與已收藏的明信片相同';
            }

            // 3. 檢查「左上角地標照片區 dHash」視覺相似度
            if (!matchedDup && newImgUrl && newImgUrl !== '無圖片' && newImgUrl.startsWith('http')) {
                try {
                    const visualMatches = await findVisuallySimilarPostcards(newImgUrl, 'post');
                    if (visualMatches && visualMatches.length > 0) {
                        matchedDup = visualMatches[0].pc;
                        dupReasonText = `明信片左上角地標照片視覺高度相似（相似度 ${visualMatches[0].similarity}%）`;
                    }
                } catch (e) {}
            }

            if (matchedDup) {
                const dup = matchedDup;
                const newImg = newImgUrl;
                const newText = (nameEl.value.trim() || '未命名') + ' - ' + ([processedCountry, processedCity].filter(Boolean).join(' · ') || '未知');
                const oldImg = dup.image;
                const oldProv = dup.provider ? ` [${dup.provider}]` : '';
                const oldText = (dup.name || '未命名') + ' - ' + ([dup.country, dup.city].filter(Boolean).join(' · ') || '未知') + oldProv;
                
                const proceed = await new Promise(resolve => {
                    document.getElementById('dup-reason').innerText = dupReasonText;
                    document.getElementById('dup-new-img').src = newImg && newImg !== "無圖片" ? newImg : 'https://placehold.co/400x300?text=No+Image';
                    document.getElementById('dup-old-img').src = oldImg && oldImg !== "無圖片" ? oldImg : 'https://placehold.co/400x300?text=No+Image';
                    document.getElementById('dup-new-text').innerText = newText;
                    document.getElementById('dup-old-text').innerText = oldText;
                    window._dupResolve = resolve;
                    document.getElementById('dup-modal').style.display = 'flex';
                });
                
                if (!proceed) return;
            }

            let pushData = {
                type: toTW(document.getElementById('post-type').value), country: processedCountry, city: processedCity,
                district: (document.getElementById('post-district')?.value || '').trim(),
                name: nameEl.value.trim(),
                subname: (document.getElementById('post-subname')?.value || '').trim(),
                coords: normalizeCoords(coordsEl.value), tag: tagEl.value.trim() || "", image: imageEl.value.trim() || "無圖片",
                auth: (document.getElementById('post-auth')?.value || '').trim(),
                note: (document.getElementById('post-note')?.value || '').trim(),
                provider: currentSyncId || ""
            };
            if (pushData.type === '特殊金盆') {
                const sgTypeEl = document.getElementById('post-sg-type');
                pushData.sgType = sgTypeEl ? sgTypeEl.value : '常駐';
                const sgActivityEl = document.getElementById('post-sg-activity');
                pushData.sgActivity = sgActivityEl ? sgActivityEl.value.trim() : '';
                const sgSubEl = document.getElementById('post-sg-sub');
                if (sgSubEl && sgSubEl.value.trim()) pushData.sgSubActivity = sgSubEl.value.trim();
                const sgOpenEl = document.getElementById('post-sg-open');
                if (pushData.sgType !== '期間' && sgOpenEl && sgOpenEl.value) pushData.sgOpenDate = sgOpenEl.value;
                if (pushData.sgType === '期間') {
                    pushData.sgStart = document.getElementById('post-sg-start').value || '';
                    pushData.sgEnd = document.getElementById('post-sg-end').value || '';
                    pushData.sgDailyStart = document.getElementById('post-sg-daily-start').value || '';
                    pushData.sgDailyEnd = document.getElementById('post-sg-daily-end').value || '';
                }
                // 常駐與期間皆可設定幾天可領取
                const cdEl = document.getElementById('post-sg-cooldown');
                const cdCustomEl = document.getElementById('post-sg-cooldown-custom');
                pushData.sgCooldown = (cdEl && cdEl.value === 'custom') ? (cdCustomEl && cdCustomEl.value ? String(parseInt(cdCustomEl.value, 10)) : '') : (cdEl ? cdEl.value : '');
                // sgLast 不寫入共享資料庫，由個人記錄管理
            }
            const newRef = dbRef('postcards').push(pushData);
            const postLastEl = document.getElementById('post-sg-last');
            const postLastVal = postLastEl ? postLastEl.value.trim() : '';
            if (newRef && newRef.key && postLastVal) {
                try {
                    let personal = JSON.parse(localStorage.getItem('pikmin_sgLast_map') || '{}');
                    personal[newRef.key] = postLastVal;
                    localStorage.setItem('pikmin_sgLast_map', JSON.stringify(personal));
                    if (typeof currentSyncId !== 'undefined' && currentSyncId) {
                        dbRef('user_sg_last/' + currentSyncId).update({ [newRef.key]: postLastVal });
                    }
                } catch(e) {}
            }
            if (postLastEl) postLastEl.value = '';
            resetPostcardAddFormFields();
            const q = window._pcBatchQueue || [];
            if (currentMode === 'postcard' && q.length > 1 && window._pcBatchIndex >= 0 && window._pcBatchIndex < q.length) {
                q[window._pcBatchIndex].status = 'done';
                window._pcBatchAddedCount = (window._pcBatchAddedCount || 0) + 1;
                const nextIdx = q.findIndex((it, i) => i > window._pcBatchIndex && it.status !== 'done' && it.status !== 'skipped');
                const fallbackIdx = nextIdx !== -1 ? nextIdx : q.findIndex(it => it.status !== 'done' && it.status !== 'skipped');
                if (fallbackIdx !== -1) {
                    await loadBatchPostcardAt(fallbackIdx);
                } else {
                    const totalAdded = window._pcBatchAddedCount;
                    clearPostcardBatchQueue(true);
                    closeModal('add-modal');
                    alert(`✅ 批次新增完成！共新增 ${totalAdded} 張明信片。`);
                }
            } else {
                closeModal('add-modal');
            }
            } finally {
                _isAddingPostcard = false;
            }
        } else if (currentMode === 'landmark') {
            const lmType = document.getElementById('lm-type').value.trim();
            const lmSubtype = document.getElementById('lm-subtype').value.trim();
            const lmCoords = document.getElementById('lm-coords').value.trim();
            const lmNote = document.getElementById('lm-note').value.trim();
            let lmCountry = toTW(document.getElementById('lm-country').value.trim());
            if (lmCountry.includes("中華民國")) lmCountry = "台灣";
            const lmCity = toTW(document.getElementById('lm-city').value.trim());
            const lmDistrict = toTW(document.getElementById('lm-district').value.trim());
            const confEl = document.getElementById('lm-confirmed');
            const lmConfirmed = confEl ? confEl.checked : false;

            if(!lmType || !lmCoords) { alert('種類與座標為必填！'); return; }

            const lmData = {
                type: lmType,
                subtype: lmSubtype,
                coords: normalizeCoords(lmCoords),
                note: lmNote,
                country: lmCountry,
                city: lmCity,
                district: lmDistrict,
                confirmed: lmConfirmed,
                timestamp: Date.now()
            };

            // 重複判斷：座標完全相同視為重複
            const lmCoordsNorm = normalizeCoords(lmCoords).toLowerCase();
            const isDup = landmarkList.some(item => {
                return normalizeCoords(item.coords || '').toLowerCase() === lmCoordsNorm;
            });
            if (isDup) {
                if (!confirm('⚠️ 偵測到重複！\n此座標已有相同的純點紀錄。\n\n確定要繼續新增嗎？')) return;
            }
            dbRef('landmarks').push(lmData);

            document.getElementById('lm-type').value = '';
            document.getElementById('lm-subtype').value = '';
            document.getElementById('lm-coords').value = '';
            document.getElementById('lm-country').value = '';
            document.getElementById('lm-city').value = '';
            document.getElementById('lm-district').value = '';
            document.getElementById('lm-note').value = '';
            if (confEl) confEl.checked = false;
            document.getElementById('lm-tz-hint').innerText = '';
            closeModal('add-modal');
        }
    }

    function deleteItem(id, mode = 'mushroom') {
        if (!requireApproved('刪除')) return;
        if (mode === 'postcard') {
            const pwd = prompt("⚠️ 刪除明信片需要同意。\n請輸入刪除密碼：");
            if (pwd !== "1215") { if (pwd !== null) alert("❌ 密碼錯誤，無法刪除！"); return; }
        }
        if (confirm(`確定要刪除這筆${mode === 'mushroom' ? '巨菇' : '明信片'}資料嗎？`)) {
            dbRef((mode === 'mushroom' ? 'mushrooms_v2/' : 'postcards/') + id).remove();
        }
    }

    function duplicatePostcard(id) {
        if (!requireApproved('複製')) return;
        const item = postcardList.find(p => p.id === id);
        if (!item) return;
        if (!confirm(`📋 確定要複製「${item.name}」這張明信片嗎？\n（將新增一份完全相同的資料）`)) return;
        dbRef('postcards').push({
            type: item.type,
            country: item.country || '',
            city: item.city || '',
            district: item.district || '',
            name: item.name || '',
            subname: item.subname || '',
            coords: item.coords || '',
            tag: item.tag || '',
            image: item.image || '無圖片',
            provider: currentSyncId || '',
            sgType: item.sgType || null,
            sgActivity: item.sgActivity || null,
            sgStart: item.sgStart || null,
            sgEnd: item.sgEnd || null,
            sgCooldown: item.sgCooldown || null,
            sgLast: item.sgLast || null
        }).then(() => {
            // 短暫提示
            const btn = document.querySelector(`[onclick="duplicatePostcard('${id}')"]`);
            if (btn) { const orig = btn.textContent; btn.textContent = '✅'; setTimeout(() => { btn.textContent = orig; }, 1200); }
        });
    }

    function openClaimModalById(id) {
        if (!requireApproved('認領')) return;
        const item = dataList.find(i => i.id === id);
        if (!item) return;
        currentClaimingId = id;
        document.getElementById('modal-title').innerText = `🙋‍♂️ 認領 - ${item.name}`;
        document.getElementById('modal-username').value = '';
        document.getElementById('modal-days').value = '0'; document.getElementById('modal-hours').value = '0'; document.getElementById('modal-minutes').value = '0';
        const mSub = document.getElementById('modal-submit-btn'); if (mSub) mSub.onclick = submitClaim;
        document.getElementById('claim-modal').style.display = 'flex';
    }

    function submitClaim() {
        if (!requireApproved('認領')) return;
        const usernameInput = document.getElementById('modal-username').value.trim();
        if (!usernameInput) { alert('請輸入認領人的名字！'); return; }
        const d = parseInt(document.getElementById('modal-days').value, 10) || 0, h = parseInt(document.getElementById('modal-hours').value, 10) || 0, m = parseInt(document.getElementById('modal-minutes').value, 10) || 0;
        let updates = { user: usernameInput };
        if (d > 0 || h > 0 || m > 0) updates.targetTime = Date.now() + (((d * 24 * 60) + (h * 60) + m) * 60 * 1000);
        
        const item = dataList.find(i => i.id === currentClaimingId);
        if (item) {
            let currentSlots = item.slots ? [...item.slots] : ['', '', '', '', ''];
            while (currentSlots.length < 5) currentSlots.push('');
            const lowerUser = usernameInput.toLowerCase();
            currentSlots = currentSlots.slice(0, 5).map(s => ((s || '').trim().toLowerCase() === lowerUser ? '' : s));
            currentSlots[0] = usernameInput;
            updates.slots = currentSlots;
        }
        dbRef('mushrooms_v2/' + currentClaimingId).update(updates);
        closeModal('claim-modal');
    }

    function openTimeModalById(id, mode) {
        if (!requireApproved('編輯')) return;
        let item;
        if (mode === 'mushroom') {
            item = dataList.find(i => i.id === id);
        } else if (mode === 'landmark') {
            item = landmarkList.find(i => i.id === id);
        } else {
            item = postcardList.find(i => i.id === id);
        }
        if (!item) return;
        currentEditingTimeId = item.id;
        currentEditingType = mode;

        document.getElementById('edit-group-mushroom').style.display = 'none';
        document.getElementById('edit-group-postcard').style.display = 'none';
        const egLand = document.getElementById('edit-group-landmark');
        if (egLand) egLand.style.display = 'none';
        
        if (mode === 'mushroom') {
            document.getElementById('edit-group-mushroom').style.display = 'flex';
            document.getElementById('time-modal-title').innerText = '✏️ 修改巨菇資料';
            document.getElementById('edit-user').value = item.user || '';
            document.getElementById('edit-mushroom-country').value = item.country || '';
            document.getElementById('edit-mushroom-city').value = item.city || '';
            document.getElementById('edit-name').value = item.name || '';
            document.getElementById('edit-coords').value = item.coords || '';
            document.getElementById('edit-tag').value = item.tag || '';
            const editKindEl = document.getElementById('edit-mushroom-kind');
            if (editKindEl) editKindEl.value = item.kind || '巨菇';
            showTimeDiff(item.country || '', 'edit-tz-hint');
            
            if (item.coords) {
                autoDetectCountry(item.coords, 'edit-mushroom-country', 'edit-tz-hint', 'edit-mushroom-city');
            }
            
            let d = 0, h = 0, m = 0;
            const t = Number(item.targetTime);
            if (!isNaN(t) && t - Date.now() > 0) {
                let totalMins = Math.floor((t - Date.now()) / 60000);
                d = Math.floor(totalMins / 1440); h = Math.floor((totalMins % 1440) / 60); m = totalMins % 60;
            }
            document.getElementById('edit-days').value = d; document.getElementById('edit-hours').value = h; document.getElementById('edit-minutes').value = m;
        } else if (mode === 'landmark') {
            if (egLand) egLand.style.display = 'flex';
            document.getElementById('time-modal-title').innerText = '✏️ 修改純點資料';
            document.getElementById('edit-lm-type').value = item.type || '';
            document.getElementById('edit-lm-subtype').value = item.subtype || '';
            document.getElementById('edit-lm-note').value = item.note || '';
            document.getElementById('edit-lm-coords').value = item.coords || '';
            document.getElementById('edit-lm-country').value = item.country || '';
            document.getElementById('edit-lm-city').value = item.city || '';
            document.getElementById('edit-lm-district').value = item.district || '';
            const confEl = document.getElementById('edit-lm-confirmed');
            if (confEl) confEl.checked = !!item.confirmed;
            showTimeDiff(item.country || '', 'edit-lm-tz-hint');
            if (item.coords) {
                autoDetectCountry(item.coords, 'edit-lm-country', 'edit-lm-tz-hint', 'edit-lm-city', 'edit-lm-district');
            }
        } else {
            document.getElementById('edit-group-postcard').style.display = 'flex';
            document.getElementById('time-modal-title').innerText = item.type === '特殊金盆' ? '✏️ 修改金盆資料' : '✏️ 修改明信片資料';
            document.getElementById('edit-post-type').value = item.type || '菇'; 
            
            if (item.type === '特殊金盆') {
                document.getElementById('edit-post-sg-fields').style.display = 'flex';
                document.getElementById('edit-post-sg-type').value = item.sgType || '常駐';
                document.getElementById('edit-post-sg-activity').value = item.sgActivity || item.tag || '';
                const subEl = document.getElementById('edit-post-sg-sub');
                if (subEl) subEl.value = item.sgSubActivity || '';
                if (item.sgType === '期間') {
                    document.getElementById('edit-post-sg-dates').style.display = 'flex';
                    document.getElementById('edit-post-sg-start').value = item.sgStart ? (item.sgStart.includes('T') ? item.sgStart.slice(0, 16) : item.sgStart + 'T00:00') : '';
                    document.getElementById('edit-post-sg-end').value = item.sgEnd ? (item.sgEnd.includes('T') ? item.sgEnd.slice(0, 16) : item.sgEnd + 'T23:59') : '';
                    document.getElementById('edit-post-sg-daily-start').value = item.sgDailyStart || '';
                    document.getElementById('edit-post-sg-daily-end').value = item.sgDailyEnd || '';
                } else {
                    document.getElementById('edit-post-sg-dates').style.display = 'none';
                    document.getElementById('edit-post-sg-start').value = '';
                    document.getElementById('edit-post-sg-end').value = '';
                    document.getElementById('edit-post-sg-daily-start').value = '';
                    document.getElementById('edit-post-sg-daily-end').value = '';
                }
                syncSgDateTimeUI('edit-post-sg-start');
                syncSgDateTimeUI('edit-post-sg-end');
                syncSgTimeOnlyUI('edit-post-sg-daily-start');
                syncSgTimeOnlyUI('edit-post-sg-daily-end');
                // 常駐與期間皆可設定幾天可領取：若 sgCooldown 不在預設選項中，選「自訂」並填入數字
                (function() {
                    const cdVal = item.sgCooldown || '';
                    const cdSel = document.getElementById('edit-post-sg-cooldown');
                    const cdCustom = document.getElementById('edit-post-sg-cooldown-custom');
                    const presets = ['', '1', '7', '14', '30', 'yearly_jan1', 'once'];
                    if (cdVal && !presets.includes(cdVal)) {
                        cdSel.value = 'custom';
                        cdCustom.value = cdVal;
                        cdCustom.style.display = 'block';
                    } else {
                        cdSel.value = cdVal;
                        cdCustom.style.display = 'none';
                        cdCustom.value = '';
                    }
                })();
                document.getElementById('edit-post-sg-last').value = item.sgLast ? item.sgLast.slice(0, 10) : '';
                const editOpenEl = document.getElementById('edit-post-sg-open');
                if (editOpenEl) { editOpenEl.value = item.sgOpenDate || ''; syncSgDateTimeUI('edit-post-sg-open'); }
                const editOpenBox = document.getElementById('edit-post-sg-open-container');
                if (editOpenBox) editOpenBox.style.display = item.sgType === '期間' ? 'none' : 'block';
            } else {
                document.getElementById('edit-post-sg-fields').style.display = 'none';
            }
            if(typeof togglePostcardSgFields === 'function') togglePostcardSgFields('edit-post');
            // 已儲存的活動與期間資訊預設收折，點擊標題列可展開修改
            if (item.type === '特殊金盆' && typeof setSgFieldsCollapsed === 'function') setSgFieldsCollapsed('edit-post', true);
            
            // 顯示建立日期
            const editDateEl = document.getElementById('edit-post-created-date');
            if (editDateEl) {
                const cd = new Date(getCreatedAt(item.id));
                editDateEl.textContent = `📅 建立日期：${cd.getFullYear()}/${String(cd.getMonth()+1).padStart(2,'0')}/${String(cd.getDate()).padStart(2,'0')}`;
            }
            document.getElementById('edit-post-country').value = item.country || '';  
            document.getElementById('edit-post-city').value = item.city || '';  
            const editPostDistEl = document.getElementById('edit-post-district');
            if (editPostDistEl) editPostDistEl.value = item.district || '';
            document.getElementById('edit-post-name').value = (item.name && item.name !== '未命名') ? item.name : ''; 
            const editPostSubnameEl = document.getElementById('edit-post-subname');
            if (editPostSubnameEl) editPostSubnameEl.value = item.subname || '';
            document.getElementById('edit-post-tag').value = item.tag || '';
            const editAuthEl = document.getElementById('edit-post-auth'); if(editAuthEl) editAuthEl.value = item.auth || '';
            const editNoteEl = document.getElementById('edit-post-note'); if (editNoteEl) editNoteEl.value = item.note || '';
            document.getElementById('edit-post-coords').value = item.coords || ''; 
            const imgUrl = (item.image === "無圖片" ? "" : item.image) || '';
            document.getElementById('edit-post-image').value = imgUrl; 
            
            if (item.coords) {
                autoDetectCountry(item.coords, 'edit-post-country', 'edit-post-tz-hint', 'edit-post-city', 'edit-post-district');
            } 
            
            // 初始化絕版按鈕狀態
            window._editDiscontinued = item.discontinued === true;
            const discBtn = document.getElementById('edit-post-discontinued-btn');
            if (discBtn) {
                discBtn.innerHTML = window._editDiscontinued ? '📦 絕版 ✓' : '📦 絕版';
                discBtn.style.background = window._editDiscontinued ? '#fef2f2' : '';
                discBtn.style.color = window._editDiscontinued ? '#dc2626' : '';
                discBtn.style.borderColor = window._editDiscontinued ? '#f87171' : '';
            }
            
            // 如果這張明信片目前沒有座標，但有圖片網址，開啟表單時自動比對本機資料庫
            if (!item.coords && imgUrl) {
                checkDatabaseForImage(imgUrl, 'edit-post');
            }
            
            showTimeDiff(item.country || '', 'edit-post-tz-hint');
            
            let pd = 0, ph = 0, pm = 0;
            const pt = Number(item.targetTime);
            if (!isNaN(pt) && pt - Date.now() > 0) {
                let totalMins = Math.floor((pt - Date.now()) / 60000);
                pd = Math.floor(totalMins / 1440); ph = Math.floor((totalMins % 1440) / 60); pm = totalMins % 60;
            }
            document.getElementById('edit-post-days').value = pd; document.getElementById('edit-post-hours').value = ph; document.getElementById('edit-post-minutes').value = pm;
            togglePostcardTimeEdit();
        }
        document.getElementById('time-modal-submit-btn').onclick = submitDataEdit;
        document.getElementById('time-modal').style.display = 'flex';
    }

    window.togglePostcardSgFields = function(prefix) {
        const typeEl = document.getElementById(prefix + '-type');
        const typeContainer = document.getElementById(prefix + '-type-container');
        const sgFields = document.getElementById(prefix + '-sg-fields');
        const ocrButtons = document.getElementById(prefix + '-image-ocr-buttons');
        const ocrBtn = document.getElementById(prefix + '-ocr-btn');
        const tagContainer = document.getElementById(prefix + '-tag-container');
        const subContainer = document.getElementById(prefix + '-sg-sub-container');
        const subnameContainer = document.getElementById(prefix + '-subname-container');
        const authContainer = document.getElementById(prefix + '-auth-container');
        const nameLabel = document.getElementById(prefix + '-name-label');
        const nameInput = document.getElementById(prefix + '-name');
        if (typeEl) {
            const isSg = typeEl.value === '特殊金盆';
            if (typeContainer) typeContainer.style.display = isSg ? 'none' : 'flex';
            if (sgFields) sgFields.style.display = isSg ? 'flex' : 'none';
            if (ocrButtons) ocrButtons.style.display = isSg ? 'none' : 'flex';
            if (ocrBtn) ocrBtn.style.display = isSg ? 'none' : 'inline-flex';
            if (tagContainer) tagContainer.style.display = isSg ? 'none' : 'flex';
            if (subContainer) subContainer.style.display = isSg ? 'flex' : 'none';
            if (subnameContainer) subnameContainer.style.display = isSg ? 'none' : 'flex';
            if (authContainer) authContainer.style.display = isSg ? 'none' : 'flex';
            if (nameLabel) nameLabel.textContent = isSg ? '金盆名稱 / 地標名稱' : '名稱 (上行)';
            if (nameInput) nameInput.placeholder = isSg ? '例如：IKEA 新莊店 / 任天堂東京' : '例如：三日月ボートうさぎ';
            if (prefix === 'post') {
                const quickBox = document.getElementById('post-quick-upload-box');
                if (quickBox) quickBox.style.display = isSg ? 'none' : 'flex';
                const moreDet = document.getElementById('post-more-details');
                if (moreDet) moreDet.open = isSg;
                if (typeof updatePostMoreBadge === 'function') updatePostMoreBadge();
            } else if (prefix === 'edit-post') {
                const quickBox = document.getElementById('edit-post-quick-upload-box');
                if (quickBox) quickBox.style.display = isSg ? 'none' : 'flex';
                const moreDet = document.getElementById('edit-post-more-details');
                if (moreDet) moreDet.open = isSg;
                if (typeof updateEditPostMoreBadge === 'function') updateEditPostMoreBadge();
            }
        }
    };
    window.togglePostcardSgDates = function(prefix) {
        const sgType = document.getElementById(prefix + '-sg-type');
        const datesEl = document.getElementById(prefix + '-sg-dates');
        if (sgType && datesEl) {
            datesEl.style.display = sgType.value === '期間' ? 'flex' : 'none';
        }
        const openBox = document.getElementById(prefix + '-sg-open-container');
        if (sgType && openBox) openBox.style.display = sgType.value === '期間' ? 'none' : 'block';
    };

    function togglePostcardTimeEdit() {
        const typeEl = document.getElementById('edit-post-type');
        const container = document.getElementById('edit-post-time-container');
        if (typeEl && container) {
            container.style.display = typeEl.value === '菇' ? 'block' : 'none';
        }
    }

    function submitDataEdit() {
        if (!requireApproved('編輯')) return;
        if (currentEditingType === 'mushroom') {
            const newUser = document.getElementById('edit-user').value.trim();
            const d = parseInt(document.getElementById('edit-days').value, 10) || 0, h = parseInt(document.getElementById('edit-hours').value, 10) || 0, m = parseInt(document.getElementById('edit-minutes').value, 10) || 0;
            let targetTime = null;
            if (d > 0 || h > 0 || m > 0) targetTime = Date.now() + (((d * 24 * 60) + (h * 60) + m) * 60 * 1000);

            let processedCountry = toTW(document.getElementById('edit-mushroom-country').value.trim());
            if (processedCountry.includes("中華民國")) {
                processedCountry = "台灣";
            }

            let editedKind = document.getElementById('edit-mushroom-kind') ? document.getElementById('edit-mushroom-kind').value : '巨菇';
            const editNameVal = document.getElementById('edit-name').value.trim();
            const editTagVal = document.getElementById('edit-tag').value.trim();
            
            // 自動升級種類：如果名稱或標籤含有元素關鍵字，強制將分類改為元素菇
            const nLower = editNameVal.toLowerCase();
            const tLower = editTagVal.toLowerCase();
            const chk = nLower + " " + tLower;
            if (chk.includes('水晶') || chk.includes('毒') || (chk.includes('水') && !chk.includes('水果')) || chk.includes('火') || chk.includes('紅') || chk.includes('電')) {
                editedKind = '元素菇';
            }

            const editCityEl = document.getElementById('edit-mushroom-city');
            const processedCity = editCityEl ? toTW(editCityEl.value.trim()) : "";
            let updates = { 
                user: newUser, country: processedCountry, city: processedCity,
                name: editNameVal, coords: normalizeCoords(document.getElementById('edit-coords').value),
                tag: editTagVal, targetTime: targetTime, kind: editedKind
            };
            const item = dataList.find(i => i.id === currentEditingTimeId);
            if (item) {
                let currentSlots = item.slots ? [...item.slots] : ['', '', '', '', ''];
                while (currentSlots.length < 5) currentSlots.push('');
                currentSlots = currentSlots.slice(0, 5);
                const oldUser = (item.user || '').trim();
                const trimmedNew = (newUser || '').trim();
                if (trimmedNew !== "" && oldUser === "") {
                    const lowerNew = trimmedNew.toLowerCase();
                    currentSlots = currentSlots.map(s => ((s || '').trim().toLowerCase() === lowerNew ? '' : s));
                    currentSlots[0] = trimmedNew;
                    updates.slots = currentSlots;
                } else if (trimmedNew !== "" && oldUser !== "" && trimmedNew.toLowerCase() !== oldUser.toLowerCase()) {
                    const slot0 = (currentSlots[0] || '').trim();
                    if (slot0 === '' || slot0 === '✔️' || slot0.toLowerCase() === oldUser.toLowerCase()) {
                        const lowerNew = trimmedNew.toLowerCase();
                        currentSlots = currentSlots.map(s => ((s || '').trim().toLowerCase() === lowerNew ? '' : s));
                        currentSlots[0] = trimmedNew;
                        updates.slots = currentSlots;
                    }
                } else if (trimmedNew === "" && oldUser !== "") {
                    if ((currentSlots[0] || '').trim().toLowerCase() === oldUser.toLowerCase()) {
                        currentSlots[0] = '';
                        updates.slots = currentSlots;
                    }
                }
            }
            dbRef('mushrooms_v2/' + currentEditingTimeId).update(updates);
        } else if (currentEditingType === 'landmark') {
            const lmType = document.getElementById('edit-lm-type').value.trim();
            const lmSubtype = document.getElementById('edit-lm-subtype').value.trim();
            const lmCoords = document.getElementById('edit-lm-coords').value.trim();
            const lmNote = document.getElementById('edit-lm-note').value.trim();
            let lmCountry = toTW(document.getElementById('edit-lm-country').value.trim());
            if (lmCountry.includes("中華民國")) lmCountry = "台灣";
            const lmCity = toTW(document.getElementById('edit-lm-city').value.trim());
            const lmDistrict = toTW(document.getElementById('edit-lm-district').value.trim());
            const confEl = document.getElementById('edit-lm-confirmed');
            const lmConfirmed = confEl ? confEl.checked : false;

            if (!lmType || !lmCoords) { alert('種類與座標為必填！'); return; }

            const updates = {
                type: lmType,
                subtype: lmSubtype,
                coords: normalizeCoords(lmCoords),
                note: lmNote,
                country: lmCountry,
                city: lmCity,
                district: lmDistrict,
                confirmed: lmConfirmed
            };
            dbRef('landmarks/' + currentEditingTimeId).update(updates);
        } else {
            let processedCountry = toTW(document.getElementById('edit-post-country').value.trim());
            if (processedCountry.includes("中華民國")) {
                processedCountry = "台灣";
            }
            
            const pType = toTW(document.getElementById('edit-post-type').value);
            let targetTime = null;
            if (pType === '菇') {
                const d = parseInt(document.getElementById('edit-post-days').value, 10) || 0, h = parseInt(document.getElementById('edit-post-hours').value, 10) || 0, m = parseInt(document.getElementById('edit-post-minutes').value, 10) || 0;
                if (d > 0 || h > 0 || m > 0) targetTime = Date.now() + (((d * 24 * 60) + (h * 60) + m) * 60 * 1000);
            }

            let updates = {
                type: pType, country: processedCountry,
                city: document.getElementById('edit-post-city').value.trim(),
                district: (document.getElementById('edit-post-district')?.value || '').trim(),
                name: document.getElementById('edit-post-name').value.trim(),
                subname: (document.getElementById('edit-post-subname')?.value || '').trim(),
                tag: document.getElementById('edit-post-tag').value.trim(),
                auth: (document.getElementById('edit-post-auth')?.value || '').trim(),
                note: (document.getElementById('edit-post-note')?.value || '').trim(),
                coords: normalizeCoords(document.getElementById('edit-post-coords').value), image: document.getElementById('edit-post-image').value.trim() || "無圖片",
                targetTime: targetTime,
                discontinued: window._editDiscontinued === true
            };
            if (pType === '特殊金盆') {
                updates.sgType = document.getElementById('edit-post-sg-type').value || '常駐';
                updates.sgActivity = document.getElementById('edit-post-sg-activity').value.trim();
                const sgSubVal = document.getElementById('edit-post-sg-sub').value.trim();
                if (sgSubVal) updates.sgSubActivity = sgSubVal;
                else updates.sgSubActivity = null;
                const editOpenVal = (document.getElementById('edit-post-sg-open')?.value || '').trim();
                updates.sgOpenDate = (updates.sgType !== '期間' && editOpenVal) ? editOpenVal : null;
                if (updates.sgType === '期間') {
                    updates.sgStart = document.getElementById('edit-post-sg-start').value || '';
                    updates.sgEnd = document.getElementById('edit-post-sg-end').value || '';
                    updates.sgDailyStart = document.getElementById('edit-post-sg-daily-start').value || null;
                    updates.sgDailyEnd = document.getElementById('edit-post-sg-daily-end').value || null;
                } else {
                    updates.sgStart = null;
                    updates.sgEnd = null;
                    updates.sgDailyStart = null;
                    updates.sgDailyEnd = null;
                    updates.sgLast = null; // 清除舊有共享資料庫中的 sgLast
                }
                // 常駐與期間皆可設定幾天可領取
                const ecdEl = document.getElementById('edit-post-sg-cooldown');
                const ecdCustomEl = document.getElementById('edit-post-sg-cooldown-custom');
                updates.sgCooldown = (ecdEl && ecdEl.value === 'custom') ? (ecdCustomEl && ecdCustomEl.value ? String(parseInt(ecdCustomEl.value, 10)) : '') : (ecdEl ? ecdEl.value : '');
                // sgLast 不寫入共享資料庫，由個人記錄管理
                const editLastEl = document.getElementById('edit-post-sg-last');
                const editLastVal = editLastEl ? editLastEl.value.trim() : '';
                try {
                    let personal = JSON.parse(localStorage.getItem('pikmin_sgLast_map') || '{}');
                    window._sgLastClearedAt = window._sgLastClearedAt || {};
                    if (editLastVal) {
                        delete window._sgLastClearedAt[currentEditingTimeId];
                        personal[currentEditingTimeId] = editLastVal;
                        if (typeof currentSyncId !== 'undefined' && currentSyncId) {
                            dbRef('user_sg_last/' + currentSyncId).update({ [currentEditingTimeId]: editLastVal });
                        }
                    } else {
                        window._sgLastClearedAt[currentEditingTimeId] = Date.now();
                        delete personal[currentEditingTimeId];
                        if (typeof currentSyncId !== 'undefined' && currentSyncId) {
                            dbRef('user_sg_last/' + currentSyncId + '/' + currentEditingTimeId).remove();
                        }
                    }
                    localStorage.setItem('pikmin_sgLast_map', JSON.stringify(personal));
                } catch(e) {}
                const editedItem = postcardList.find(x => x.id === currentEditingTimeId);
                if (editedItem) editedItem.sgLast = editLastVal;
            } else {
                updates.sgType = null;
                updates.sgActivity = null;
                updates.sgSubActivity = null;
                updates.sgOpenDate = null;
                updates.sgStart = null;
                updates.sgEnd = null;
                updates.sgDailyStart = null;
                updates.sgDailyEnd = null;
                updates.sgCooldown = null;
                updates.sgLast = null; // 清除舊有共享資料庫中的 sgLast
            }
            dbRef('postcards/' + currentEditingTimeId).update(updates);
            window._editDiscontinued = false;
        }
        closeModal('time-modal');
    }

    function detectOS() {
        const ua = navigator.userAgent;
        const platform = navigator.platform || '';
        // iPad OS 13+ 偽裝成 macOS，需用 maxTouchPoints 判斷
        if (/Mac/.test(platform) && navigator.maxTouchPoints > 1) return 'ios';
        if (/iPad|iPhone|iPod/.test(ua)) return 'ios';
        if (/Android/.test(ua)) return 'android';
        if (/Mac/.test(platform) || /Macintosh/.test(ua)) return 'macos';
        if (/Win/.test(platform) || /Windows/.test(ua)) return 'windows';
        if (/Linux/.test(platform)) return 'linux';
        return 'unknown';
    }

    function normalizeCoords(str) {
        if (!str) return '';
        let s = String(str).replace(/，/g, ',').trim();
        // 1. 偵測有無逗號
        if (!s.includes(',')) {
            // 2. 無逗號：將兩個數字之間的空白替換為逗號
            s = s.replace(/(-?\d+\.?\d*)\s+(-?\d+\.?\d*)/, '$1,$2');
        }
        // 3. 移除所有空格，並清理多餘逗號
        s = s.replace(/\s+/g, '').replace(/,+/g, ',').replace(/^,|,$/g, '');
        return s;
    }

    // 所有座標輸入框輸入或貼上全形逗號「，」時即時自動轉成半形「,」
    const COORD_INPUT_IDS = new Set(['coords', 'post-coords', 'edit-post-coords', 'lm-coords', 'edit-lm-coords', 'edit-coords', 'so-coords']);
    document.addEventListener('input', (e) => {
        const el = e.target;
        if (!el || !COORD_INPUT_IDS.has(el.id)) return;
        if (typeof el.value === 'string' && el.value.includes('，')) {
            const start = el.selectionStart;
            const end = el.selectionEnd;
            el.value = el.value.replace(/，/g, ',');
            if (typeof start === 'number' && typeof end === 'number') {
                try { el.setSelectionRange(start, end); } catch (err) {}
            }
        }
    });

    // 一鍵複製群組內所有座標（每行一筆，格式同 copyCoords）
    function copyGroupCoords(mainAct, subAct, e) {
        if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
        const btn = e && (e.currentTarget || e.target);
        const os = detectOS();
        const lines = [];
        postcardList.forEach(item => {
            if (item.type === '特殊金盆' && item.coords) {
                const info = getPostcardActInfo(item);
                if (info.mainAct === mainAct) {
                    if (subAct === '__ALL__' || info.subAct === subAct) {
                        const normalized = normalizeCoords(String(item.coords));
                        lines.push(normalized);
                    }
                }
            }
        });
        if (lines.length === 0) { alert('此群組沒有座標可複製'); return; }
        navigator.clipboard.writeText(lines.join('\n')).then(() => {
            if (btn) {
                const originalHTML = btn.innerHTML;
                btn.innerHTML = '✅ 已複製 ' + lines.length + ' 筆';
                setTimeout(() => { btn.innerHTML = originalHTML; }, 1500);
            }
        }).catch(err => alert('複製失敗，請手動複製。'));
    }

    function copyCoords(text, buttonElement, isInline = false) {
        const os = detectOS();
        const normalized = normalizeCoords(String(text));
        // iOS / macOS / Windows：用空格替代逗號（地圖 App 直接貼上更順暢）
        // Android / Linux：維持逗號分隔
        const copyText = (os === 'ios' || os === 'macos' || os === 'windows')
            ? normalized.replace(/,/g, ' ')
            : normalized;
        navigator.clipboard.writeText(copyText).then(() => {
            if (buttonElement) {
                const originalHTML = buttonElement.innerHTML;
                if (isInline) {
                    buttonElement.innerHTML = '✅';
                    buttonElement.style.background = '#dcfce7';
                    buttonElement.style.color = '#166534';
                    buttonElement.style.borderColor = '#bbf7d0';
                } else {
                    buttonElement.innerHTML = '<div style="display:flex; flex-direction:column; align-items:center; justify-content:center; gap:2px;"><span style="font-size:13px; line-height:1;">✅</span><span style="font-size:10px; line-height:1;">成功</span></div>';
                    buttonElement.style.background = '#e5e7eb';
                    buttonElement.style.color = '#374151';
                }
                setTimeout(() => { 
                    buttonElement.innerHTML = originalHTML; 
                    buttonElement.style.background = ''; 
                    buttonElement.style.color = '';
                    if (isInline) buttonElement.style.borderColor = '';
                }, 1200);
            }
        }).catch(err => alert('複製失敗，請手動複製。'));
    }

    function openImageLightbox(src) {
        if(!src || src.includes('無圖片')) return;
        document.getElementById('lightbox-img').src = src; 
        document.getElementById('lightbox').style.display = 'flex';
    }

    function fillAllSlots(id) {
        if (!requireApproved('編輯')) return;
        const item = dataList.find(i => i.id === id);
        if (!item) return;
        let currentSlots = item.slots ? [...item.slots] : ['', '', '', '', ''];
        while (currentSlots.length < 5) currentSlots.push('');
        const nextSlots = currentSlots.slice(0, 5).map(s => (s && s !== '' ? s : '✔️'));
        dbRef('mushrooms_v2/' + id + '/slots').set(nextSlots);
    }

    function setSlotUser(id, index, name) {
        if (!requireApproved('編輯')) return;
        if (index < 0 || index >= 5) return;
        const item = dataList.find(i => i.id === id);
        if (!item) return;
        let currentSlots = item.slots ? [...item.slots] : ['', '', '', '', ''];
        while (currentSlots.length < 5) currentSlots.push('');
        currentSlots = currentSlots.slice(0, 5);

        const cleanName = (name || '').trim();
        if (cleanName === '') {
            currentSlots[index] = '';
        } else if (cleanName === '✔️') {
            currentSlots[index] = '✔️';
        } else {
            const lower = cleanName.toLowerCase();
            for (let i = 0; i < 5; i++) {
                if (i !== index && (currentSlots[i] || '').trim().toLowerCase() === lower) {
                    currentSlots[i] = '';
                }
            }
            currentSlots[index] = cleanName;
        }
        dbRef('mushrooms_v2/' + id + '/slots').set(currentSlots);
    }

    function toggleSlot(id, index, evt) {
        if (!requireApproved('編輯')) return;
        if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
            openSlotPicker(id, index, evt);
            return;
        }
        const item = dataList.find(i => i.id === id);
        if (!item) return;
        let currentSlots = item.slots ? [...item.slots] : ['', '', '', '', ''];
        while (currentSlots.length < 5) currentSlots.push('');
        currentSlots = currentSlots.slice(0, 5);
        currentSlots[index] = currentSlots[index] ? '' : '✔️';
        dbRef('mushrooms_v2/' + id + '/slots').set(currentSlots);
    }

    let _draggingRosterUser = '';
    function handleRosterDragStart(e, name) {
        if (window._rosterDeleteMode) {
            e.preventDefault();
            return;
        }
        _draggingRosterUser = name || '';
        if (e.dataTransfer) {
            e.dataTransfer.setData('text/plain', _draggingRosterUser);
            e.dataTransfer.effectAllowed = 'copyMove';
        }
        if (e.currentTarget) e.currentTarget.classList.add('roster-dragging');
    }

    function handleRosterDragEnd(e) {
        _draggingRosterUser = '';
        if (e && e.currentTarget) e.currentTarget.classList.remove('roster-dragging');
        document.querySelectorAll('.slot-btn.drag-over').forEach(el => el.classList.remove('drag-over'));
    }

    function handleSlotDragOver(e) {
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
        if (e.currentTarget) e.currentTarget.classList.add('drag-over');
    }

    function handleSlotDragLeave(e) {
        if (e.currentTarget) e.currentTarget.classList.remove('drag-over');
    }

    function handleSlotDrop(e, id, index) {
        e.preventDefault();
        if (e.currentTarget) e.currentTarget.classList.remove('drag-over');
        const draggedName = ((e.dataTransfer && e.dataTransfer.getData('text/plain')) || _draggingRosterUser || '').trim();
        _draggingRosterUser = '';
        if (!draggedName) return;
        setSlotUser(id, index, draggedName);
    }

    function closeSlotPicker() {
        const el = document.getElementById('slot-picker-overlay');
        if (el) el.remove();
    }

    function openSlotPicker(id, index) {
        closeSlotPicker();
        const item = dataList.find(i => i.id === id);
        if (!item) return;
        const currentSlots = item.slots ? [...item.slots] : ['', '', '', '', ''];
        while (currentSlots.length < 5) currentSlots.push('');
        const curVal = (currentSlots[index] || '').trim();
        const otherPlayersLower = new Set(
            currentSlots
                .map((s, idx) => (idx !== index && s && s !== '✔️' ? s.trim().toLowerCase() : ''))
                .filter(Boolean)
        );
        const allUsers = getRosterPlayerNames();

        const overlay = document.createElement('div');
        overlay.id = 'slot-picker-overlay';
        overlay.className = 'slot-picker-overlay';
        overlay.onclick = (e) => { if (e.target === overlay) closeSlotPicker(); };

        const playersHtml = allUsers.map(name => {
            const theme = getUserColorTheme(name);
            const avatarStyle = theme.bgImg
                ? `background-image:${theme.bgImg}; background-size:${theme.bgSize||'cover'}; background-position:${theme.bgPos||'center'}; background-color:transparent;`
                : `background:${theme.bg}; color:${theme.color};`;
            const borderColor = (theme.border && theme.border !== 'transparent') ? theme.border : '#cbd5e1';
            const initials = theme.bgImg ? '' : escapeHtml(name.slice(0, 2));
            const lower = name.toLowerCase();
            const isTakenElsewhere = otherPlayersLower.has(lower);
            const isCurrent = curVal !== '' && curVal !== '✔️' && curVal.toLowerCase() === lower;
            const safeNameAttr = escapeHtml(name).replace(/'/g, "\\'");
            const disabledAttr = isTakenElsewhere ? 'disabled' : '';
            const stateClass = isCurrent ? 'is-current' : (isTakenElsewhere ? 'is-taken' : '');
            const subLabel = isCurrent ? '目前' : (isTakenElsewhere ? '已參戰' : escapeHtml(name));
            return `<button type="button" class="slot-picker-user ${stateClass}" ${disabledAttr} onclick="setSlotUser('${id}', ${index}, '${safeNameAttr}'); closeSlotPicker();">
                <span class="slot-picker-avatar" style="${avatarStyle} border:2px solid ${borderColor};">${initials}</span>
                <span class="slot-picker-name">${subLabel}</span>
            </button>`;
        }).join('');

        overlay.innerHTML = `
            <div class="slot-picker-sheet" onclick="event.stopPropagation()">
                <div class="slot-picker-header">
                    <span>選擇第 ${index + 1} 格參戰者</span>
                    <button type="button" class="slot-picker-close" onclick="closeSlotPicker()">✕</button>
                </div>
                <div class="slot-picker-actions">
                    <button type="button" class="slot-picker-action anon ${curVal === '✔️' ? 'is-current' : ''}" onclick="setSlotUser('${id}', ${index}, '✔️'); closeSlotPicker();">✓ 無記名佔位</button>
                    ${curVal ? `<button type="button" class="slot-picker-action clear" onclick="setSlotUser('${id}', ${index}, ''); closeSlotPicker();">🗑️ 清空此格</button>` : ''}
                </div>
                <div class="slot-picker-grid">${playersHtml || '<div class="slot-picker-empty">尚無玩家頭像</div>'}</div>
            </div>
        `;
        document.body.appendChild(overlay);
    }

    function getShortRemainingText(targetTime, now) {
        if (targetTime == null) return "未設";
        const rem = targetTime - now;
        if (rem <= 0) return "可開打!";
        const t = Math.floor(rem / 1000), m = Math.floor(t / 60), h = Math.floor(m / 60), d = Math.floor(h / 24);
        if (d > 0) return `${d}天${h%24}時${m%60}分`;
        if (h > 0) return `${h}時${m%60}分`;
        return `${m}分${t%60}秒`;
    }

    async function shareToLineWindow() {
        if (dataList.length === 0) { alert('目前沒有任何資訊可以分享喔！'); return; }
        const btn = document.getElementById('line-share-btn');
        let originalHtml = '';
        if (btn) {
            originalHtml = btn.innerHTML;
            btn.innerHTML = '<span>⏳</span> 處理中...'; 
            btn.disabled = true;
        }

        const now = Date.now();
        const finalShareUrl = "https://tdagold-leo.github.io/Pikmin/";

        let activeItems = [];
        let unclaimedItems = [];
        
        dataList.forEach(item => {
                        if (item.user === "") {
                item.midnightUTC = getUnclaimedMidnightUTC(item);
                unclaimedItems.push(item);
            } else {
                activeItems.push(item);
            }
        });

        activeItems.sort((a, b) => {
            if (a.targetTime == null && b.targetTime == null) return 0;
            if (a.targetTime == null) return 1; if (b.targetTime == null) return -1;
            return a.targetTime - b.targetTime;
        });

        unclaimedItems.sort((a, b) => a.midnightUTC - b.midnightUTC);

        // ── 格式輔助 ──────────────────────────────
        const kindEmoji = (kind) => kind === '元素菇' ? '🌿' : '🍄';
        const kindLabel = (kind) => kind === '元素菇' ? '元素' : '巨';

                const formatLineText = (i, isUnclaimed) => {
            const currentSlots = i.slots || ['', '', '', '', ''];
            const filledCount = currentSlots.filter(s => s !== '').length;
            const emptyCount = 5 - filledCount;
            const slotIcon = emptyCount === 0 ? '🈵額滿' : `🈳空${emptyCount}位`;

            const sn = String(i.sn || '?').padStart(2, '0');
            const userName = isUnclaimed ? '待認領' : (i.user || '?').substring(0, 6);
            
            const tagStr = i.tag ? ` 🏷️${i.tag.trim()}` : '';

            let timeStr;
            if (isUnclaimed) {
                timeStr = now >= i.midnightUTC ? '⚠️ 已換日' : `🌙 ${getShortRemainingText(i.midnightUTC, now)}`;
            } else {
                const rem = getShortRemainingText(i.targetTime, now);
                const isExp = i.targetTime != null && i.targetTime - now <= 0;
                timeStr = isExp ? '🔥可開打！' : (i.targetTime == null ? '⏳未設定' : `⏱ ${rem}`);
            }

            const ke = kindEmoji(i.kind);
            const kl = kindLabel(i.kind);
            return `${ke} #${sn}[${kl}]${tagStr}｜${slotIcon}｜👤${userName}｜${timeStr}`;
        };

        // ── 組合輸出 ──────────────────────────────
        let out = `🍄 巨菇追蹤 🍄\n🔗 ${finalShareUrl}\n`;

        if (activeItems.length > 0) {
            out += `\n【🟢 追蹤中 ${activeItems.length} 筆】\n`;
            activeItems.forEach(i => { out += '\n' + formatLineText(i, false) + '\n'; });
        }
        if (unclaimedItems.length > 0) {
            out += `\n【🟡 待認領 ${unclaimedItems.length} 筆】\n`;
            unclaimedItems.forEach(i => { out += '\n' + formatLineText(i, true) + '\n'; });
        }

        out = out.trim();
        
        navigator.clipboard.writeText(out).catch(e => console.log(e));
        if (btn) {
            btn.innerHTML = '<span>✅</span> 開啟 LINE...';
            setTimeout(() => { btn.innerHTML = originalHtml; btn.disabled = false; }, 2500);
        }
        window.location.href = "https://line.me/R/msg/text/?" + encodeURIComponent(out);
    }

    function renderMGroup(container, cards, groupId, title, defaultCollapsed, groupMode = 'grouped') {
        if (cards.length === 0) return;
        if (groupMode === 'flat') {
            cards.forEach(c => container.appendChild(c));
            return;
        }
        if (!knownMushroomGroups.has(groupId)) { knownMushroomGroups.add(groupId); if (defaultCollapsed) collapsedGroups.add(groupId); }
        const isCol = collapsedGroups.has(groupId);
        const arrow = isCol ? '▶' : '▼';
        const gHead = document.createElement('div');
        gHead.className = 'group-header';
        gHead.style.background = 'transparent';
        gHead.style.boxShadow = 'none';
        gHead.style.justifyContent = 'flex-start';
        gHead.style.padding = '4px 0';
        gHead.style.marginTop = '16px';
        gHead.innerHTML = `
            <div style="background:#ecfdf5; border:1px solid #a7f3d0; color:#065f46; padding:6px 14px; border-radius:16px; display:inline-flex; align-items:center; gap:10px; font-size:16px; font-weight:bold; box-shadow:0 1px 2px rgba(0,0,0,0.05);">
                <span>${arrow} 📂 ${escapeHtml(title)}</span>
                <span style="background:rgba(255,255,255,0.8); padding:2px 8px; border-radius:12px; font-size:13px; font-weight:900;">${cards.length} 筆</span>
            </div>
        `;
        gHead.addEventListener('click', () => toggleGroup(groupId));
        container.appendChild(gHead);
        if (!isCol) cards.forEach(c => container.appendChild(c));
    }

    // 計算待認領菇換日 UTC 時間（提取到外層供 updateView 與 setInterval 共用）
        function getUnclaimedMidnightUTC(item) {
        const createdUTC = getCreatedAt(item.id);
        const offset = getOffsetByCountry(item.country);
        const createdLocal = new Date(createdUTC + offset * 3600000);
        const midnightLocal = new Date(createdLocal);
        // 當地時間 00:00 換日（建立日的隔天零點）
        midnightLocal.setUTCDate(midnightLocal.getUTCDate() + 1);
        midnightLocal.setUTCHours(0, 0, 0, 0);
        return midnightLocal.getTime() - offset * 3600000;
    }

    function getRemainingText(targetTime, now) {
        if (targetTime == null) return "尚未設定";
        const rem = targetTime - now;
        if (rem <= 0) return "已過期/可開打！";
        const t = Math.floor(rem / 1000), m = Math.floor(t / 60), h = Math.floor(m / 60), d = Math.floor(h / 24);
        if (d > 0) return `${d}天${h%24}時${m%60}分`;
        if (h > 0) return `${h}時${m%60}分${t%60}秒`;
        return `${m}分${t%60}秒`;
    }

    function formatMushTargetClock(targetTime, now) {
        if (targetTime == null || targetTime - now <= 0) return '';
        const d = new Date(targetTime);
        const nowD = new Date(now);
        const hh = String(d.getHours()).padStart(2, '0');
        const mm = String(d.getMinutes()).padStart(2, '0');
        const todayStart = new Date(nowD.getFullYear(), nowD.getMonth(), nowD.getDate()).getTime();
        const targetStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
        const diffDays = Math.round((targetStart - todayStart) / 86400000);
        if (diffDays === 0) return `(今日 ${hh}:${mm})`;
        if (diffDays === 1) return `(明日 ${hh}:${mm})`;
        if (diffDays === 2) return `(後日 ${hh}:${mm})`;
        return `(${d.getMonth() + 1}/${d.getDate()} ${hh}:${mm})`;
    }

    function isMushroomElemental(item) {
        if (!item) return false;
        if (item.kind === '元素菇' || item.type === '元素菇') return true;
        const checkStr = ((item.tag || '') + ' ' + (item.name || '')).toLowerCase();
        return Boolean(
            checkStr.includes('水晶') ||
            checkStr.includes('毒') ||
            checkStr.includes('大冰藍') ||
            checkStr.includes('冰') ||
            (checkStr.includes('水') && !checkStr.includes('水果')) ||
            checkStr.includes('火') ||
            checkStr.includes('紅') ||
            checkStr.includes('電') ||
            checkStr.includes('大藍') ||
            checkStr.includes('大白') ||
            checkStr.includes('大紫') ||
            checkStr.includes('大黃') ||
            checkStr.includes('黃') ||
            checkStr.includes('大灰') ||
            checkStr.includes('灰')
        );
    }

    function toggleGroup(groupId) {
        const isFolding = !collapsedGroups.has(groupId);
        if (isFolding) collapsedGroups.add(groupId);
        else collapsedGroups.delete(groupId);
        updateView();
        if (isFolding && String(groupId).startsWith('post-')) {
            setTimeout(() => {
                const el = document.querySelector(`[data-group-id="${CSS.escape(groupId)}"]`);
                if (el) {
                    const rect = el.getBoundingClientRect();
                    if (rect.top < 52 || rect.bottom > window.innerHeight) {
                        window.scrollTo({ top: Math.max(0, window.scrollY + rect.top - 58), behavior: 'smooth' });
                    }
                }
            }, 65);
        }
    }
    window.toggleGroup = toggleGroup;

    let pcFilterDrawerCollapsed = true;

    function syncPcLayoutAndDrawerUI() {
        const isWall = localStorage.getItem('pikmin_pc_layout') === 'wall';
        const isDrawerCol = pcFilterDrawerCollapsed;
        const pcContainer = document.getElementById('postcard-container');
        const layoutBtn = document.getElementById('pc-layout-toggle-btn');
        const drawerEl = document.getElementById('pc-filter-drawer');
        const drawerBtn = document.getElementById('pc-drawer-toggle-btn');
        if (pcContainer) pcContainer.classList.toggle('pc-wall-mode', isWall);
        if (layoutBtn) {
            layoutBtn.innerHTML = isWall ? '⊞ 雙欄' : '▦ 圖牆';
            layoutBtn.style.background = isWall ? 'linear-gradient(135deg,#0284c7,#2563eb)' : '#f0f9ff';
            layoutBtn.style.color = isWall ? '#ffffff' : '#0369a1';
            layoutBtn.style.borderColor = isWall ? '#0284c7' : '#bae6fd';
        }
        if (drawerEl) drawerEl.classList.toggle('collapsed', isDrawerCol);
        if (drawerBtn) {
            drawerBtn.innerHTML = isDrawerCol ? '🔽 篩選' : '🔼 收合';
            drawerBtn.style.background = isDrawerCol ? '#eff6ff' : '#f8fafc';
            drawerBtn.style.color = isDrawerCol ? '#1d4ed8' : '#475569';
            drawerBtn.style.borderColor = isDrawerCol ? '#93c5fd' : '#cbd5e1';
        }
    }

    window.togglePcViewLayout = function() {
        const cur = localStorage.getItem('pikmin_pc_layout') === 'wall';
        localStorage.setItem('pikmin_pc_layout', cur ? 'card' : 'wall');
        syncPcLayoutAndDrawerUI();
    };

    window.togglePcFilterDrawer = function() {
        pcFilterDrawerCollapsed = !pcFilterDrawerCollapsed;
        syncPcLayoutAndDrawerUI();
    };

    let currentFilteredPostcards = [];

    function collapseAllPostcardGroups() {
        // 把所有已知的明信片群組全部加回折疊狀態，斷開不必要的圖片請求
        knownPostcardGroups.forEach(id => {
            if (id.startsWith('post-')) collapsedGroups.add(id);
        });
        postcardList.forEach(item => {
            const t = item && item.type ? String(item.type).trim() : '未分類';
            const gid = 'post-' + t;
            knownPostcardGroups.add(gid);
            collapsedGroups.add(gid);
        });
        updateView();
    }
    window.collapseAllPostcardGroups = collapseAllPostcardGroups;

    window.expandAllPostcardGroups = function() {
        postcardList.forEach(item => {
            const t = item && item.type ? String(item.type).trim() : '未分類';
            knownPostcardGroups.add('post-' + t);
        });
        knownPostcardGroups.forEach(id => {
            if (id.startsWith('post-')) collapsedGroups.delete(id);
        });
        updateView();
    };

    window.onPostcardCountryChange = function() {
        const cityEl = document.getElementById('postcard-city-filter');
        if (cityEl) cityEl.value = '';
        updateView();
    };

    function parseLocalDateBoundary(dateStr, isEnd) {
        if (!dateStr) return null;
        const parts = String(dateStr).split('-').map(Number);
        if (parts.length !== 3 || parts.some(n => !Number.isFinite(n))) return null;
        const [y, m, d] = parts;
        return isEnd
            ? new Date(y, m - 1, d, 23, 59, 59, 999).getTime()
            : new Date(y, m - 1, d, 0, 0, 0, 0).getTime();
    }

    function syncPcCustomTimeRowsUI() {
        const rEl = document.getElementById('postcard-recent-filter');
        const daysRow = document.getElementById('postcard-custom-days-row');
        const dateRow = document.getElementById('postcard-custom-date-row');
        if (!rEl) return;
        const val = rEl.value;
        if (daysRow) daysRow.style.display = (val === 'custom_days') ? 'flex' : 'none';
        if (dateRow) dateRow.style.display = (val === 'custom_range') ? 'flex' : 'none';
    }

    window.onPostcardRecentFilterChange = function() {
        syncPcCustomTimeRowsUI();
        const rEl = document.getElementById('postcard-recent-filter');
        if (rEl && rEl.value === 'custom_days') {
            const daysInput = document.getElementById('postcard-custom-days');
            if (daysInput && !daysInput.value) daysInput.focus();
        }
        updateView();
    };

    window.clearPostcardCustomTime = function() {
        const rEl = document.getElementById('postcard-recent-filter');
        const val = rEl ? rEl.value : '';
        if (val === 'custom_days') {
            const daysInput = document.getElementById('postcard-custom-days');
            if (daysInput) daysInput.value = '';
        } else if (val === 'custom_range') {
            const startInput = document.getElementById('postcard-date-start');
            const endInput = document.getElementById('postcard-date-end');
            if (startInput) startInput.value = '';
            if (endInput) endInput.value = '';
        }
        updateView();
    };

    window.setPcStatQuickFilter = function(mode) {
        const fEl = document.getElementById('postcard-filter');
        const rEl = document.getElementById('postcard-recent-filter');
        if (!fEl || !rEl) return;
        if (mode === 'all') {
            fEl.value = 'all';
            rEl.value = 'all';
            const daysInput = document.getElementById('postcard-custom-days');
            const startInput = document.getElementById('postcard-date-start');
            const endInput = document.getElementById('postcard-date-end');
            if (daysInput) daysInput.value = '';
            if (startInput) startInput.value = '';
            if (endInput) endInput.value = '';
            syncPcCustomTimeRowsUI();
        } else if (mode === 'collected') {
            fEl.value = (fEl.value === 'collected') ? 'all' : 'collected';
        } else if (mode === 'uncollected') {
            fEl.value = (fEl.value === 'uncollected') ? 'all' : 'uncollected';
        } else if (mode === 'fav') {
            fEl.value = (fEl.value === 'fav') ? 'all' : 'fav';
        } else if (mode === 'recent3') {
            rEl.value = (rEl.value === '3') ? '1' : (rEl.value === '1' ? 'all' : '3');
            syncPcCustomTimeRowsUI();
        }
        updateView();
    };

    window.copyPostcardCoordsList = function(items, btn, emptyMsg = '沒有可複製的座標！') {
        const seen = new Set();
        const lines = [];
        (items || []).forEach(item => {
            if (!item || !item.coords) return;
            const normalized = normalizeCoords(String(item.coords));
            if (!normalized || seen.has(normalized)) return;
            seen.add(normalized);
            lines.push(normalized);
        });
        if (lines.length === 0) {
            alert(emptyMsg);
            return;
        }
        const origHtml = btn ? btn.innerHTML : '';
        navigator.clipboard.writeText(lines.join('\n')).then(() => {
            if (btn) {
                btn.innerHTML = `✅ 已複製 ${lines.length} 筆`;
                setTimeout(() => { btn.innerHTML = origHtml; }, 1600);
            }
        }).catch(() => alert('複製失敗，請手動複製。'));
    };

    window.copyFilteredPostcardCoords = function(btn) {
        window.copyPostcardCoordsList(currentFilteredPostcards, btn, '目前篩選條件下沒有可複製的明信片座標！');
    };

    window.copyPostcardTypeCoords = function(type, e) {
        if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
        const btn = e && (e.currentTarget || e.target);
        const list = (currentFilteredPostcards || []).filter(i => (i.type ? String(i.type).trim() : '未分類') === type);
        window.copyPostcardCoordsList(list, btn, '此分類下沒有可複製的座標！');
    };

    window.copyCountdownPostcardCoords = function(btn) {
        const nowMs = Date.now();
        const list = (currentFilteredPostcards || []).filter(i => i.type === '菇' && i.targetTime != null && (i.targetTime - nowMs > -300000));
        window.copyPostcardCoordsList(list, btn, '目前沒有倒數中的明信片座標！');
    };

    // ===== 特殊金盆冷卻計算與篩選狀態管理 =====
    let gbCategoryTab = 'all'; // 'all' | 'limited' | 'permanent' | 'discontinued'
    let gbStatusFilter = 'all'; // 'all' | 'claimable' | 'cooling' | 'missing'
    let currentClaimableGbList = [];

    function resolveSgCooldown(item) {
        if (!item) return '';
        let cdVal = item.sgCooldown;
        if (!cdVal && item.tag) {
            if (item.tag.includes('一年一次') || item.tag.includes('每年')) cdVal = 'yearly_jan1';
            else if (item.tag.includes('30天') || item.tag.includes('30 天') || item.tag.includes('一個月') || item.tag.includes('30 days')) cdVal = '30';
        }
        if (!cdVal && (item.sgType === '期間' || item.sgType === '常駐')) {
            cdVal = '30';
        }
        return cdVal || '';
    }

    function calcSgNextDate(lastStr, cdVal) {
        if (!lastStr || !cdVal) return null;
        const lastDate = new Date(lastStr.slice(0, 10) + 'T00:00:00');
        if (isNaN(lastDate.getTime())) return null;
        if (cdVal === 'once') return new Date(8.64e15);
        if (cdVal === 'yearly_jan1') {
            return new Date(lastDate.getFullYear() + 1, 0, 1, 0, 0, 0, 0);
        }
        const n = parseInt(cdVal, 10);
        if (n === 30) {
            return new Date(lastDate.getFullYear(), lastDate.getMonth() + 1, lastDate.getDate());
        }
        return new Date(lastDate.getTime() + (n || 30) * 86400000);
    }

    function formatSgPeriodDisplay(val, short = false, isEnd = false) {
        if (!val) return '';
        let v = String(val).trim();
        if (v.endsWith('T00:00') || (isEnd && v.endsWith('T23:59'))) {
            v = v.slice(0, 10);
        }
        return short
            ? v.substring(5).replace('-', '/').replace('T', ' ')
            : v.replace('T', ' ').replace(/-/g, '/');
    }

    function formatSgCooldownLabel(cdVal, compact = false) {
        if (!cdVal) return '';
        if (cdVal === 'once') return compact ? '限一次' : '限領一次';
        if (cdVal === 'yearly_jan1') return compact ? '每年1/1' : '一年一次 (明年1/1)';
        const cdNum = parseInt(cdVal, 10);
        if (cdNum === 1) return compact ? '每天' : '每天可領';
        if (cdNum === 30) return compact ? '每月' : '每月可領';
        return compact ? `每${cdNum}天` : `每 ${cdNum} 天可領`;
    }

    function getSgItemStatus(item) {
        const nowMs = Date.now();
        let isDisc = item.discontinued === true;
        const cdVal = resolveSgCooldown(item);
        let hasStarted = true;
        let daysUntilStart = null;
        if (item.sgType === '期間' && item.sgStart) {
            const startNorm = item.sgStart.includes('T') ? item.sgStart : (item.sgStart + 'T00:00:00');
            const startDate = new Date(startNorm);
            if (!isNaN(startDate.getTime()) && nowMs < startDate.getTime()) {
                hasStarted = false;
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                const startDay = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
                daysUntilStart = Math.max(0, Math.round((startDay.getTime() - today.getTime()) / 86400000));
            }
        }
        if (item.sgType !== '期間' && item.sgOpenDate) {
            const openRaw = String(item.sgOpenDate);
            const openDate = new Date(openRaw.includes('T') ? openRaw : (openRaw.slice(0, 10) + 'T00:00:00'));
            if (!isNaN(openDate.getTime()) && nowMs < openDate.getTime()) {
                hasStarted = false;
                const today0 = new Date();
                today0.setHours(0, 0, 0, 0);
                daysUntilStart = Math.max(0, Math.round((openDate.getTime() - today0.getTime()) / 86400000));
            }
        }
        let daysLeft = null;
        let endDate = null;
        if (item.sgType === '期間' && item.sgEnd) {
            const endNorm = item.sgEnd.includes('T') ? item.sgEnd : (item.sgEnd + 'T23:59:59.999');
            endDate = new Date(endNorm);
            if (!isNaN(endDate.getTime())) {
                if (nowMs > endDate.getTime()) {
                    isDisc = true;
                } else if (hasStarted) {
                    daysLeft = Math.ceil((endDate.getTime() - nowMs) / 86400000);
                }
            }
        }
        let isDailyClosed = false;
        let dailyOpenHint = '';
        if (item.sgType === '期間' && !isDisc && hasStarted && (item.sgDailyStart || item.sgDailyEnd)) {
            const ds = item.sgDailyStart || '00:00';
            const de = item.sgDailyEnd || '23:59';
            const [sh, sm] = ds.split(':').map(Number);
            const [eh, em] = de.split(':').map(Number);
            if (!isNaN(sh) && !isNaN(sm) && !isNaN(eh) && !isNaN(em)) {
                const startMins = sh * 60 + sm;
                const endMins = eh * 60 + em;
                const nowDt = new Date(nowMs);
                const nowMins = nowDt.getHours() * 60 + nowDt.getMinutes();
                const isOpen = startMins <= endMins
                    ? (nowMins >= startMins && nowMins <= endMins)
                    : (nowMins >= startMins || nowMins <= endMins);
                if (!isOpen) {
                    isDailyClosed = true;
                    if (startMins <= endMins && nowMins < startMins) {
                        dailyOpenHint = `今日 ${ds} 開放`;
                    } else {
                        const nextOpen = new Date(nowDt.getFullYear(), nowDt.getMonth(), nowDt.getDate() + 1, sh, sm, 0, 0);
                        if (endDate && !isNaN(endDate.getTime()) && nextOpen.getTime() > endDate.getTime()) {
                            dailyOpenHint = '今日已結束';
                        } else {
                            dailyOpenHint = `明日 ${ds} 開放`;
                        }
                    }
                }
            }
        }
        let isClaimable = false;
        let isCooling = false;
        let nextDate = null;
        let nextStr = '';
        let nextShortStr = '';
        if (cdVal && !isDisc && hasStarted) {
            if (!item.sgLast) {
                if (!isDailyClosed) isClaimable = true;
            } else {
                nextDate = calcSgNextDate(item.sgLast, cdVal);
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                if (nextDate && nextDate <= today) {
                    if (!isDailyClosed) isClaimable = true;
                } else {
                    isCooling = true;
                    if (cdVal !== 'once' && nextDate) {
                        const curYear = today.getFullYear();
                        const mm = String(nextDate.getMonth() + 1).padStart(2, '0');
                        const dd = String(nextDate.getDate()).padStart(2, '0');
                        nextStr = `${nextDate.getFullYear()}/${mm}/${dd}`;
                        if (nextDate.getFullYear() === curYear) {
                            nextShortStr = `${mm}/${dd}`;
                        } else if (nextDate.getFullYear() === curYear + 1 && mm === '01' && dd === '01') {
                            nextShortStr = '明年 01/01';
                        } else {
                            nextShortStr = nextStr;
                        }
                    }
                }
            }
        }
        const hasMissing = Boolean(
            (item.missingFields && item.missingFields.length > 0) ||
            (item.tag || '').includes('缺') ||
            (item.name || '').includes('缺') ||
            (item.note || '').includes('缺') ||
            (item.user || '').includes('缺')
        );
        return { isDisc, hasStarted, daysUntilStart, cdVal, isClaimable, isCooling, isDailyClosed, dailyOpenHint, nextDate, nextStr, nextShortStr, daysLeft, hasMissing };
    }

    function getSgCountdownBadgeHtml(daysLeft, compact = false, daysUntilStart = null) {
        if (daysUntilStart !== null && daysUntilStart >= 0) {
            if (daysUntilStart === 0) {
                if (compact) {
                    return `<span class="gb-countdown-badge soon" style="font-size:10px; padding:1.5px 6px;">🔜今日開跑</span>`;
                }
                return `<span class="gb-countdown-badge soon">🔜 今日開跑</span>`;
            }
            if (compact) {
                return `<span class="gb-countdown-badge soon" style="font-size:10px; padding:1.5px 6px;">🔜${daysUntilStart}天後開跑</span>`;
            }
            return `<span class="gb-countdown-badge soon">🔜 距開跑 ${daysUntilStart} 天</span>`;
        }
        if (daysLeft === null || daysLeft === undefined || daysLeft < 0) return '';
        if (compact) {
            if (daysLeft <= 3) return `<span class="gb-countdown-badge urgent" style="font-size:10px; padding:1.5px 6px;">🔥剩${daysLeft}天</span>`;
            if (daysLeft <= 7) return `<span class="gb-countdown-badge soon" style="font-size:10px; padding:1.5px 6px;">⏰剩${daysLeft}天</span>`;
            return `<span class="gb-countdown-badge normal" style="font-size:10px; padding:1.5px 6px;">⏳剩${daysLeft}天</span>`;
        }
        if (daysLeft <= 3) {
            return `<span class="gb-countdown-badge urgent">🔥 最後 ${daysLeft} 天！</span>`;
        } else if (daysLeft <= 7) {
            return `<span class="gb-countdown-badge soon">⏰ 剩餘 ${daysLeft} 天</span>`;
        }
        return `<span class="gb-countdown-badge normal">⏳ 剩餘 ${daysLeft} 天</span>`;
    }

    window.setGbCategoryTab = function(tab) {
        gbCategoryTab = tab || 'all';
        if (gbCategoryTab === 'all') {
            // 點「全部」同時清除狀態篩選（可領/缺資料），回到完整列表
            gbStatusFilter = 'all';
        }
        if (tab === 'discontinued') {
            collapsedGroups.delete('pc-sg-top-絕版');
        } else if (tab === 'limited') {
            collapsedGroups.delete('pc-sg-top-期間 (進行中)');
        } else if (tab === 'permanent') {
            collapsedGroups.delete('pc-sg-top-常駐');
        }
        if (gbViewMode === 'calendar') {
            setGbViewMode('list');
        } else {
            updateView();
        }
    };

    window.setGbStatusFilter = function(status) {
        gbStatusFilter = status || 'all';
        updateView();
    };

    window.onGbLocationFilterChange = function(level) {
        if (level === 'country') {
            const cityEl = document.getElementById('goldbasin-city-filter');
            if (cityEl) cityEl.value = '';
        }
        updateView();
    };

    window.expandAllGoldbasinGroups = function() {
        Array.from(collapsedGroups).forEach(id => {
            if (id.startsWith('pc-act-') || id.startsWith('pc-sg-top-')) {
                collapsedGroups.delete(id);
            }
        });
        updateView();
    };

    function collapseAllGoldbasinGroups() {
        knownPostcardGroups.forEach(id => {
            if (id.startsWith('pc-act-')) {
                collapsedGroups.add(id);
            }
        });
        updateView();
    }

    window.copyClaimableGoldbasinCoords = function(btn) {
        const list = currentClaimableGbList || [];
        if (list.length === 0) {
            alert('目前沒有今日可領取的特殊金盆座標！');
            return;
        }
        const os = typeof detectOS === 'function' ? detectOS() : 'unknown';
        const seen = new Set();
        const lines = [];
        list.forEach(item => {
            if (!item.coords) return;
            const normalized = normalizeCoords(String(item.coords));
            if (!normalized || seen.has(normalized)) return;
            seen.add(normalized);
            lines.push(normalized);
        });
        if (lines.length === 0) {
            alert('目前可領取的金盆中沒有有效座標！');
            return;
        }
        const origHtml = btn ? btn.innerHTML : '';
        navigator.clipboard.writeText(lines.join('\n')).then(() => {
            if (btn) {
                btn.innerHTML = `✅ 已複製 ${lines.length} 筆座標！`;
                setTimeout(() => { btn.innerHTML = origHtml; }, 1800);
            }
        }).catch(() => alert('複製失敗，請手動複製。'));
    };

// ===== 特殊金盆 月行事曆管理與渲染 =====
    let gbViewMode = 'list'; // 'list' | 'calendar'
    let gbCalCurrentYear = new Date().getFullYear();
    let gbCalCurrentMonth = new Date().getMonth(); // 0 ~ 11
    let gbCalSelectedDateStr = null;

    let gbCalFilters = {
        goldbasin: true,
        giant: true,
        custom: true
    };

    function loadGbCalFilters() {
        try {
            const saved = localStorage.getItem('pikmin_cal_filters');
            if (saved) gbCalFilters = Object.assign(gbCalFilters, JSON.parse(saved));
        } catch(e) {}
    }

    function saveGbCalFilters() {
        localStorage.setItem('pikmin_cal_filters', JSON.stringify(gbCalFilters));
    }

    window.toggleGbCalFilter = function(type) {
        if (gbCalFilters[type] !== undefined) {
            gbCalFilters[type] = !gbCalFilters[type];
            saveGbCalFilters();
            updateGbCalFilterUI();
            renderGbCalendar();
        }
    };

    function updateGbCalFilterUI() {
        ['goldbasin', 'giant', 'custom'].forEach(t => {
            const chip = document.getElementById(`chip-filter-${t}`);
            const chk = document.getElementById(`cal-filter-${t}`);
            if (chip) chip.classList.toggle('active', !!gbCalFilters[t]);
            if (chk) chk.checked = !!gbCalFilters[t];
        });
    }

    function getCustomCalendarEvents() {
        try {
            const raw = localStorage.getItem('pikmin_custom_calendar_events');
            return raw ? JSON.parse(raw) : [];
        } catch (e) {
            return [];
        }
    }

    function saveCustomCalendarEvents(events) {
        if (!requireApproved('新增活動')) return;
        localStorage.setItem('pikmin_custom_calendar_events', JSON.stringify(events));
        if (typeof currentSyncId !== 'undefined' && currentSyncId && typeof dbRef === 'function') {
            dbRef('user_calendar_events/' + currentSyncId).set(events);
        }
    }

    window.setGbViewMode = function(mode) {
        gbViewMode = mode;
        const listBtn = document.getElementById('gb-view-list-btn');
        const calBtn = document.getElementById('gb-view-cal-btn');
        const calWrapper = document.getElementById('gb-calendar-wrapper');
        const calTools = document.getElementById('gb-cal-tools');
        const container = document.getElementById('goldbasin-container');
        const emptyEl = document.getElementById('goldbasin-empty');

        const bentoDashboard = document.getElementById('gb-bento-dashboard');
        if (mode === 'calendar') {
            if (listBtn) { listBtn.style.background = 'transparent'; listBtn.style.color = '#64748b'; listBtn.style.fontWeight = '700'; listBtn.style.boxShadow = 'none'; }
            if (calBtn) { calBtn.style.background = '#fff'; calBtn.style.color = '#0f172a'; calBtn.style.fontWeight = '800'; calBtn.style.boxShadow = '0 1px 3px rgba(0,0,0,0.1)'; }
            if (bentoDashboard) {
                bentoDashboard.classList.add('gb-bento-cal-mode');
                bentoDashboard.style.display = 'none';
            }
            if (calWrapper) calWrapper.style.display = 'block';
            if (calTools) calTools.style.display = 'flex';
            if (container) container.style.display = 'none';
            if (emptyEl) emptyEl.style.display = 'none';
            renderGbCalendar();
        } else {
            if (listBtn) { listBtn.style.background = '#fff'; listBtn.style.color = '#0f172a'; listBtn.style.fontWeight = '800'; listBtn.style.boxShadow = '0 1px 3px rgba(0,0,0,0.1)'; }
            if (calBtn) { calBtn.style.background = 'transparent'; calBtn.style.color = '#64748b'; calBtn.style.fontWeight = '700'; calBtn.style.boxShadow = 'none'; }
            if (bentoDashboard) {
                bentoDashboard.classList.remove('gb-bento-cal-mode');
                bentoDashboard.style.display = '';
            }
            if (calWrapper) calWrapper.style.display = 'none';
            if (calTools) calTools.style.display = 'none';
            if (container) container.style.display = 'grid';
            updateView();
        }
    };

    window.changeGbCalendarMonth = function(delta) {
        gbCalCurrentMonth += delta;
        if (gbCalCurrentMonth < 0) {
            gbCalCurrentMonth = 11;
            gbCalCurrentYear--;
        } else if (gbCalCurrentMonth > 11) {
            gbCalCurrentMonth = 0;
            gbCalCurrentYear++;
        }
        renderGbCalendar();
    };

    window.jumpGbCalendarToday = function() {
        const now = new Date();
        gbCalCurrentYear = now.getFullYear();
        gbCalCurrentMonth = now.getMonth();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        gbCalSelectedDateStr = `${gbCalCurrentYear}-${m}-${d}`;
        renderGbCalendar();
        selectGbCalDate(gbCalSelectedDateStr);
    };

    window.closeGbCalDayDrawer = function() {
        const drawer = document.getElementById('gb-cal-day-drawer');
        if (drawer) drawer.style.display = 'none';
        gbCalSelectedDateStr = null;
        document.querySelectorAll('.gb-cal-day-bg').forEach(el => el.classList.remove('selected-day'));
        document.querySelectorAll('.gb-cal-col-frame').forEach(el => el.classList.remove('selected-day'));
        document.querySelectorAll('.gb-cal-date-cell').forEach(el => {
            el.classList.remove('selected-day');
            const isToday = el.dataset.isToday === '1';
            const isWeekend = el.dataset.isWeekend === '1';
            const dayNum = el.dataset.dayNum || '';
            const shroomHtml = (isWeekend && gbCalFilters.giant) ? '<span class="gb-cal-shroom-chip" title="週末巨菇日">🍄</span>' : '';
            let badgeHtml = '';
            if (isToday) {
                badgeHtml = `
                    <span class="gb-cal-today-badge">
                        <span>${dayNum}</span>
                        <span class="today-tag">今日</span>
                    </span>
                `;
            } else {
                badgeHtml = `<span class="gb-cal-normal-date">${dayNum}</span>`;
            }
            el.innerHTML = `${badgeHtml}${shroomHtml}`;
        });
    };

    const GB_EVENT_PALETTES = [
        { bg: '#fef3c7', text: '#92400e', border: '#fcd34d', bar: '#f59e0b' }, // 琥珀金
        { bg: '#ccfbf1', text: '#115e59', border: '#5eead4', bar: '#0d9488' }, // 湖水綠 (海洋博)
        { bg: '#e0e7ff', text: '#3730a3', border: '#a5b4fc', bar: '#6366f1' }, // 靚藍
        { bg: '#fce7f3', text: '#9d174d', border: '#fbcfe8', bar: '#ec4899' }, // 櫻花粉
        { bg: '#f3e8ff', text: '#6b21a8', border: '#d8b4fe', bar: '#a855f7' }, // 薰衣草紫
        { bg: '#dcfce7', text: '#166534', border: '#86efac', bar: '#22c55e' }, // 翡翠綠
        { bg: '#ffedd5', text: '#9a3412', border: '#fdba74', bar: '#f97316' }, // 暖陽橙
        { bg: '#e0e7fe', text: '#075985', border: '#7dd3fc', bar: '#0284c7' }  // 天空藍
    ];

    function getEventPalette(name) {
        let hash = 0;
        for (let i = 0; i < (name || '').length; i++) {
            hash = (hash << 5) - hash + (name || '').charCodeAt(i);
            hash |= 0;
        }
        return GB_EVENT_PALETTES[Math.abs(hash) % GB_EVENT_PALETTES.length];
    }
    function getEventsForDate(dateStr, dateObj) {
        const events = [];
        // 1. 六日自動設定為巨菇日
        const dayOfWeek = dateObj.getDay(); // 0: Sun, 5: Fri, 6: Sat
        if (dayOfWeek === 5) {
            events.push({
                id: `friday_save_mush_${dateStr}`,
                type: 'friday_reminder',
                tagClass: 'giant',
                badgeText: '⚠️ 留一次打巨菇',
                title: '⚠️ 重點提醒：留一次打巨菇',
                desc: '每週五重點提醒：今日免費打菇次數請務必「留一次打巨菇」，供跨日／週末巨菇日使用！',
                isSystem: true,
                isFridayReminder: true,
                palette: { bg: '#fef2f2', text: '#b91c1c', border: '#fca5a5', bar: '#dc2626' }
            });
        }
        if (dayOfWeek === 0 || dayOfWeek === 6) {
            events.push({
                id: `giant_mush_${dateStr}`,
                type: 'mushroom',
                tagClass: 'mushroom',
                badgeText: '🍄 巨菇日',
                title: '🍄 週末常規巨菇日',
                desc: '每週六、週日全天巨大蘑菇現身，擊倒可獲得更多精華、水果與明信片！',
                isSystem: true
            });
        }

        // 1.5 自動加入獨立專頁活動：Pikmin × CoCo都可 聯名金盆 (2026-11-05 ~ 2026-11-22)
        if (dateStr >= '2026-11-05' && dateStr <= '2026-11-22') {
            events.push({
                id: 'coco_collab_2026',
                type: 'goldbasin',
                tagClass: 'goldbasin',
                badgeText: '🧋 CoCo都可聯名 (346處)',
                title: '🧋 聯名金盆：Pikmin × CoCo都可 (全台346處)',
                desc: '活動期間：2026-11-05 ～ 2026-11-22，每 7 天最多可領取一次，全台共 346 處據點（獨立專屬頁面管理）。',
                actName: 'CoCo都可聯名活動',
                count: 346,
                isGoldBasin: true,
                isCocoSpecial: true,
                palette: { bg: '#ffedd5', text: '#9a3412', border: '#fdba74', bar: '#ea580c' }
            });
        }

        // 1.6 自動加入獨立專頁活動：Pikmin × 全家便利商店 聯名金盆 (2026-11-10 ~ 2026-12-07)
        if (dateStr >= '2026-11-10' && dateStr <= '2026-12-07') {
            events.push({
                id: 'family_collab_2026',
                type: 'goldbasin',
                tagClass: 'goldbasin',
                badgeText: '🏪 全家聯名 (4537處)',
                title: '🏪 聯名金盆：Pikmin × 全家便利商店 (全台4537處)',
                desc: '活動期間：2026-11-10 ～ 2026-12-07，每 7 天最多可獲得 1 個，全台共 4,541 處據點（獨立專屬頁面管理）。',
                actName: '全家便利商店聯名活動',
                count: 4537,
                isGoldBasin: true,
                isFamilySpecial: true,
                palette: { bg: '#dcfce7', text: '#065f46', border: '#86efac', bar: '#00a040' }
            });
        }

        // 2. 自動把期間特殊金盆的活動日加進去 (以活動名稱彙整)
        const actMap = {};
        (postcardList || []).forEach(item => {
            if (item.type !== '特殊金盆' || item.sgType !== '期間') return;
            const actName = (item.sgActivity || item.name || '特殊金盆活動').trim();
            if (!actMap[actName]) {
                actMap[actName] = {
                    actName: actName,
                    startDate: item.sgStart || null,
                    endDate: item.sgEnd || null,
                    count: 0,
                    items: []
                };
            }
            actMap[actName].count++;
            actMap[actName].items.push(item);
            if (item.sgStart && (!actMap[actName].startDate || item.sgStart < actMap[actName].startDate)) {
                actMap[actName].startDate = item.sgStart;
            }
            if (item.sgEnd && (!actMap[actName].endDate || item.sgEnd > actMap[actName].endDate)) {
                actMap[actName].endDate = item.sgEnd;
            }
        });

        Object.values(actMap).forEach(act => {
            const start = act.startDate ? act.startDate.slice(0, 10) : null;
            const end = act.endDate ? act.endDate.slice(0, 10) : null;
            if (!start && !end) return;
            let inRange = false;
            if (start && end) {
                inRange = (dateStr >= start && dateStr <= end);
            } else if (start && !end) {
                inRange = (dateStr >= start);
            } else if (!start && end) {
                inRange = (dateStr <= end);
            }
            if (inRange) {
                const startDisp = act.startDate ? act.startDate.replace('T', ' ').replace(/-/g, '/') : '未定';
                const endDisp = act.endDate ? act.endDate.replace('T', ' ').replace(/-/g, '/') : '未定';
                events.push({
                    id: `gb_act_${act.actName}`,
                    type: 'goldbasin',
                    tagClass: 'goldbasin',
                    badgeText: `🌟 ${act.actName}`,
                    title: `🌟 期間金盆：${act.actName} (${act.count}處)`,
                    desc: `活動期間：${startDisp} ～ ${endDisp}，此活動共有 ${act.count} 筆特殊金盆點位。`,
                    actName: act.actName,
                    count: act.count,
                    isGoldBasin: true,
                    palette: getEventPalette(act.actName)
                });
            }
        });

        // 3. 自訂特殊活動
        const customList = getCustomCalendarEvents();
        customList.forEach(ce => {
            if (!ce.startDate) return;
            const start = ce.startDate;
            const end = ce.endDate || ce.startDate;
            if (dateStr >= start && dateStr <= end) {
                let icon = '📌';
                let tagClass = 'custom';
                if (ce.type === 'community') { icon = '🟢'; tagClass = 'community'; }
                else if (ce.type === 'giant') { icon = '🍄'; tagClass = 'giant'; }
                else if (ce.type === 'special') { icon = '🟣'; tagClass = 'special'; }
                else if (ce.type === 'reminder') { icon = '🟡'; tagClass = 'goldbasin'; }
                events.push({
                    id: ce.id,
                    type: ce.type || 'custom',
                    tagClass: tagClass,
                    badgeText: `${icon} ${ce.title}`,
                    title: `${icon} ${ce.title}`,
                    desc: ce.note || '',
                    startDate: start,
                    endDate: end,
                    isCustom: true,
                    rawEvent: ce
                });
            }
        });

        return events;
    }

    window.selectGbCalDate = function(dateStr) {
        gbCalSelectedDateStr = dateStr;
        // 即時切換底層天數背景選取狀態
        document.querySelectorAll('.gb-cal-day-bg').forEach(el => {
            el.classList.toggle('selected-day', el.dataset.date === dateStr);
        });

        // 即時切換頂層突出框線 (選取框覆蓋在最上層，絕不被色條阻擋)
        document.querySelectorAll('.gb-cal-col-frame').forEach(el => {
            el.classList.toggle('selected-day', el.dataset.date === dateStr);
        });

        // 即時切換頂層日期數字選取徽章
        document.querySelectorAll('.gb-cal-date-cell').forEach(el => {
            const isMatch = (el.dataset.date === dateStr);
            const isToday = el.dataset.isToday === '1';
            const isWeekend = el.dataset.isWeekend === '1';
            const dayNum = el.dataset.dayNum || '';
            el.classList.toggle('selected-day', isMatch);

            const shroomHtml = (isWeekend && gbCalFilters.giant) ? `<span class="gb-cal-shroom-chip" title="週末巨菇日">🍄</span>` : '';

            let badgeHtml = '';
            if (isToday) {
                badgeHtml = `
                    <span class="gb-cal-today-badge">
                        <span>${dayNum}</span>
                        <span class="today-tag">今日</span>
                    </span>
                `;
            } else if (isMatch) {
                badgeHtml = `<span class="gb-cal-selected-badge">${dayNum}</span>`;
            } else {
                badgeHtml = `<span class="gb-cal-normal-date">${dayNum}</span>`;
            }

            el.innerHTML = `${badgeHtml}${shroomHtml}`;
        });

        const drawer = document.getElementById('gb-cal-day-drawer');
        const drawerTitle = document.getElementById('gb-cal-drawer-title');
        const drawerContent = document.getElementById('gb-cal-drawer-content');
        if (!drawer || !drawerTitle || !drawerContent) return;

        const parts = dateStr.split('-');
        const dateObj = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
        const weekNames = ['日', '一', '二', '三', '四', '五', '六'];
        const dayOfWeek = weekNames[dateObj.getDay()];

        drawerTitle.innerHTML = `📅 ${parts[0]}年${parts[1]}月${parts[2]}日 (週${dayOfWeek}) 當日活動詳情`;
        drawer.style.display = 'block';

        const events = getEventsForDate(dateStr, dateObj);
        if (events.length === 0) {
            drawerContent.innerHTML = `
                <div style="font-size:12px; color:#64748b; padding:8px 0; text-align:center;">此日目前無特殊活動。</div>
                <div style="text-align:center; margin-top:4px;">
                    <button type="button" onclick="openCustomEventModal('${dateStr}')" style="background:#f0fdf4; color:#16a34a; border:1px solid #bbf7d0; border-radius:8px; padding:5px 12px; font-size:11.5px; font-weight:800; cursor:pointer;">➕ 為此日新增自訂活動</button>
                </div>
            `;
            return;
        }

        let html = '';
        events.forEach(ev => {
            const pal = ev.palette || (ev.type === 'mushroom'
                ? { bg: '#fef2f2', text: '#991b1b', border: '#fca5a5', bar: '#ef4444' }
                : (ev.type === 'goldbasin' ? getEventPalette(ev.actName || ev.title) : getEventPalette(ev.title)));

            let actionBtns = '';
            if (ev.isFridayReminder) {
                actionBtns = `
                    <button type="button" onclick="switchTab('mushroom')"
                            style="background:${pal.bg}; color:${pal.text}; border:1.5px solid ${pal.border}; border-radius:6px; padding:4px 10px; font-size:11.5px; font-weight:800; cursor:pointer; white-space:nowrap; box-shadow:0 1px 2px rgba(0,0,0,0.05);">
                        🍄 前往巨菇清單
                    </button>
                `;
            } else if (ev.isCocoSpecial) {
                actionBtns = `
                    <button type="button" onclick="switchTab('coco')"
                            style="background:${pal.bg}; color:${pal.text}; border:1.5px solid ${pal.border}; border-radius:6px; padding:4px 10px; font-size:11.5px; font-weight:800; cursor:pointer; white-space:nowrap; box-shadow:0 1px 2px rgba(0,0,0,0.05);">
                        🧋 前往 CoCo 專頁 (346處)
                    </button>
                `;
            } else if (ev.isFamilySpecial) {
                actionBtns = `
                    <button type="button" onclick="switchTab('family')"
                            style="background:${pal.bg}; color:${pal.text}; border:1.5px solid ${pal.border}; border-radius:6px; padding:4px 10px; font-size:11.5px; font-weight:800; cursor:pointer; white-space:nowrap; box-shadow:0 1px 2px rgba(0,0,0,0.05);">
                        🏪 前往全家專頁 (4537處)
                    </button>
                `;
            } else if (ev.isGoldBasin) {
                actionBtns = `
                    <button type="button" onclick="viewGoldbasinActList('${escapeHtml(ev.actName).replace(/'/g, "\\'")}')"
                            style="background:${pal.bg}; color:${pal.text}; border:1.5px solid ${pal.border}; border-radius:6px; padding:4px 10px; font-size:11.5px; font-weight:800; cursor:pointer; white-space:nowrap; box-shadow:0 1px 2px rgba(0,0,0,0.05); transition:transform 0.12s;">
                        🔍 查看金盆 (${ev.count}處)
                    </button>
                `;
            } else if (ev.isCustom) {
                const safeId = escapeHtml(ev.id).replace(/'/g, "\\'");
                actionBtns = `
                    <div style="display:flex; gap:4px;">
                        <button type="button" onclick="editCustomEvent('${safeId}')" style="background:${pal.bg}; color:${pal.text}; border:1px solid ${pal.border}; border-radius:6px; padding:3px 7px; font-size:11px; font-weight:700; cursor:pointer;">✏️ 編輯</button>
                        <button type="button" onclick="deleteCustomEventById('${safeId}')" style="background:#fef2f2; color:#dc2626; border:1px solid #fecaca; border-radius:6px; padding:3px 7px; font-size:11px; font-weight:700; cursor:pointer;">🗑️</button>
                    </div>
                `;
            }

            html += `
                <div style="display:flex; justify-content:space-between; align-items:flex-start; padding:9px 12px; background:#ffffff; border-radius:8px; border:1px solid ${pal.border}; border-left:5px solid ${pal.bar}; gap:10px; box-shadow:0 1px 3px rgba(0,0,0,0.04); transition:background 0.15s;">
                    <div style="flex:1; min-width:0;">
                        <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                            <span style="display:inline-block; width:10px; height:10px; border-radius:50%; background:${pal.bar}; flex-shrink:0;"></span>
                            <span style="font-size:13px; font-weight:800; color:#1e293b;">${escapeHtml(ev.title)}</span>
                        </div>
                        ${ev.desc ? `<div style="font-size:11.5px; color:#64748b; margin-top:3px; line-height:1.4;">${linkifyHtml(ev.desc)}</div>` : ''}
                    </div>
                    <div style="flex-shrink:0;">${actionBtns}</div>
                </div>
            `;
        });

        html += `
            <div style="display:flex; justify-content:flex-end; margin-top:6px;">
                <button type="button" onclick="openCustomEventModal('${dateStr}')" style="background:#f0fdf4; color:#16a34a; border:1px solid #bbf7d0; border-radius:8px; padding:4px 10px; font-size:11px; font-weight:800; cursor:pointer;">➕ 為此日新增自訂活動</button>
            </div>
        `;
        drawerContent.innerHTML = html;
    };

    window.viewGoldbasinActList = function(actName) {
        setGbViewMode('list');
        const searchInput = document.getElementById('postcard-search');
        if (searchInput) {
            searchInput.value = actName;
            updateView();
        }
    };

function layoutWeekEvents(weekEvents) {
        weekEvents.sort((a, b) => {
            const spanA = a.endCol - a.startCol;
            const spanB = b.endCol - b.startCol;
            if (spanB !== spanA) return spanB - spanA; // 跨度較長者優先佔上層
            return a.startCol - b.startCol;
        });

        const tracks = [];
        weekEvents.forEach(item => {
            let row = 0;
            while (true) {
                if (!tracks[row]) {
                    tracks[row] = [false, false, false, false, false, false, false];
                }
                let collision = false;
                for (let c = item.startCol - 1; c <= item.endCol - 1; c++) {
                    if (tracks[row][c]) {
                        collision = true;
                        break;
                    }
                }
                if (!collision) {
                    for (let c = item.startCol - 1; c <= item.endCol - 1; c++) {
                        tracks[row][c] = true;
                    }
                    item.gridRow = row + 1;
                    break;
                }
                row++;
            }
        });
        return weekEvents;
    }

    function getDaysSpan(startStr, endStr) {
        if (!startStr || !endStr) return 1;
        const d1 = new Date(startStr);
        const d2 = new Date(endStr);
        const diffTime = d2.getTime() - d1.getTime();
        return Math.round(diffTime / (1000 * 3600 * 24)) + 1;
    }

    function formatShortDate(dateStr) {
        if (!dateStr) return '';
        const parts = dateStr.split('-');
        if (parts.length >= 3) {
            return `${parseInt(parts[1], 10)}/${parseInt(parts[2], 10)}`;
        }
        return dateStr;
    }
    function renderGbCalendar() {
        loadGbCalFilters();
        updateGbCalFilterUI();
        const titleEl = document.getElementById('gb-cal-month-title');
        const weeksContainer = document.getElementById('gb-calendar-weeks');
        if (!weeksContainer) return;

        if (titleEl) {
            titleEl.textContent = `${gbCalCurrentYear} 年 ${gbCalCurrentMonth + 1} 月`;
        }

        const now = new Date();
        const curY = now.getFullYear();
        const curM = String(now.getMonth() + 1).padStart(2, '0');
        const curD = String(now.getDate()).padStart(2, '0');
        const todayStr = `${curY}-${curM}-${curD}`;

        const firstDayOfMonth = new Date(gbCalCurrentYear, gbCalCurrentMonth, 1);
        let startDayIndex = firstDayOfMonth.getDay() - 1; // 0 for Mon, 6 for Sun
        if (startDayIndex < 0) startDayIndex = 6;

        const daysInCurrentMonth = new Date(gbCalCurrentYear, gbCalCurrentMonth + 1, 0).getDate();
        const daysInPrevMonth = new Date(gbCalCurrentYear, gbCalCurrentMonth, 0).getDate();

        // 建立當月完整日曆格陣列 (包含前後月補齊)
        const allDays = [];
        // 1. 上月補齊
        for (let i = startDayIndex - 1; i >= 0; i--) {
            const pDay = daysInPrevMonth - i;
            const prevM = gbCalCurrentMonth === 0 ? 12 : gbCalCurrentMonth;
            const prevY = gbCalCurrentMonth === 0 ? gbCalCurrentYear - 1 : gbCalCurrentYear;
            const dateStr = `${prevY}-${String(prevM).padStart(2, '0')}-${String(pDay).padStart(2, '0')}`;
            allDays.push({ dateStr, dayNum: pDay, isCurrentMonth: false, dateObj: new Date(prevY, prevM - 1, pDay) });
        }
        // 2. 本月
        for (let day = 1; day <= daysInCurrentMonth; day++) {
            const mStr = String(gbCalCurrentMonth + 1).padStart(2, '0');
            const dStr = String(day).padStart(2, '0');
            const dateStr = `${gbCalCurrentYear}-${mStr}-${dStr}`;
            allDays.push({ dateStr, dayNum: day, isCurrentMonth: true, dateObj: new Date(gbCalCurrentYear, gbCalCurrentMonth, day) });
        }
        // 3. 下月補齊
        const remainder = allDays.length % 7;
        if (remainder > 0) {
            const nextMonthDays = 7 - remainder;
            for (let n = 1; n <= nextMonthDays; n++) {
                const nextM = gbCalCurrentMonth === 11 ? 1 : gbCalCurrentMonth + 2;
                const nextY = gbCalCurrentMonth === 11 ? gbCalCurrentYear + 1 : gbCalCurrentYear;
                const dateStr = `${nextY}-${String(nextM).padStart(2, '0')}-${String(n).padStart(2, '0')}`;
                allDays.push({ dateStr, dayNum: n, isCurrentMonth: false, dateObj: new Date(nextY, nextM - 1, n) });
            }
        }

        // 切分為週陣列 (每週 7 天)
        const weeks = [];
        for (let i = 0; i < allDays.length; i += 7) {
            weeks.push(allDays.slice(i, i + 7));
        }

        // 收集所有跨日事件（期間金盆 + 自訂活動）
        const allSpanEvents = [];

        // 1. 期間特殊金盆 (若有開啟篩選)
        if (gbCalFilters.goldbasin) {
            allSpanEvents.push({
                id: 'coco_collab_2026',
                title: '🧋 CoCo都可聯名活動',
                startDate: '2026-11-05',
                endDate: '2026-11-22',
                palette: { bg: '#ffedd5', text: '#9a3412', border: '#fdba74', bar: '#ea580c' },
                isGoldBasin: true,
                isCocoSpecial: true,
                actName: 'CoCo都可聯名活動',
                count: 346
            });
            allSpanEvents.push({
                id: 'family_collab_2026',
                title: '🏪 全家便利商店聯名活動',
                startDate: '2026-11-10',
                endDate: '2026-12-07',
                palette: { bg: '#dcfce7', text: '#065f46', border: '#86efac', bar: '#00a040' },
                isGoldBasin: true,
                isFamilySpecial: true,
                actName: '全家便利商店聯名活動',
                count: 4537
            });
            const actMap = {};
            (postcardList || []).forEach(item => {
                if (item.type !== '特殊金盆' || item.sgType !== '期間') return;
                const actName = (item.sgActivity || item.name || '特殊金盆活動').trim();
                if (!actMap[actName]) {
                    actMap[actName] = {
                        actName,
                        startDate: item.sgStart || null,
                        endDate: item.sgEnd || null,
                        count: 0
                    };
                }
                actMap[actName].count++;
                if (item.sgStart && (!actMap[actName].startDate || item.sgStart < actMap[actName].startDate)) {
                    actMap[actName].startDate = item.sgStart;
                }
                if (item.sgEnd && (!actMap[actName].endDate || item.sgEnd > actMap[actName].endDate)) {
                    actMap[actName].endDate = item.sgEnd;
                }
            });

            Object.values(actMap).forEach(act => {
                if (!act.startDate && !act.endDate) return;
                const s = (act.startDate || act.endDate).slice(0, 10);
                const e = (act.endDate || act.startDate).slice(0, 10);
                const palette = getEventPalette(act.actName);
                allSpanEvents.push({
                    id: `gb_${act.actName}`,
                    title: `🌟 ${act.actName}`,
                    startDate: s,
                    endDate: e,
                    palette,
                    isGoldBasin: true,
                    actName: act.actName,
                    count: act.count
                });
            });
        }

        // 2. 自訂特殊活動 (若有開啟篩選)
        if (gbCalFilters.custom) {
            const customList = getCustomCalendarEvents();
            customList.forEach(ce => {
                if (!ce.startDate) return;
                const s = ce.startDate;
                const e = ce.endDate || ce.startDate;
                let icon = '📌';
                if (ce.type === 'community') icon = '🟢';
                else if (ce.type === 'giant') icon = '🍄';
                else if (ce.type === 'special') icon = '🟣';
                else if (ce.type === 'reminder') icon = '🟡';
                const palette = getEventPalette(ce.title);
                allSpanEvents.push({
                    id: ce.id,
                    title: `${icon} ${ce.title}`,
                    startDate: s,
                    endDate: e,
                    palette,
                    isCustom: true,
                    rawEvent: ce
                });
            });
        }

        // 長短期活動分流：跨期 >= 14 天為「本月全期常駐活動」，放頂部橫幅；< 14 天為「短期特殊活動」，進入月曆格
        const curMonthStartStr = `${gbCalCurrentYear}-${String(gbCalCurrentMonth + 1).padStart(2, '0')}-01`;
        const curMonthEndStr = `${gbCalCurrentYear}-${String(gbCalCurrentMonth + 1).padStart(2, '0')}-${String(daysInCurrentMonth).padStart(2, '0')}`;

        const monthlyLongEvents = [];
        const gridSpanEvents = [];

        allSpanEvents.forEach(ev => {
            // 確認是否涵蓋當前檢視的月份
            if (ev.startDate <= curMonthEndStr && ev.endDate >= curMonthStartStr) {
                const spanDays = getDaysSpan(ev.startDate, ev.endDate);
                if (spanDays >= 14) {
                    monthlyLongEvents.push(ev);
                    const rawName = ev.actName || ev.title.replace(/^[^\u4e00-\u9fa5A-Za-z0-9]+/, '').trim();
                    if (ev.startDate >= allDays[0].dateStr && ev.startDate <= allDays[allDays.length - 1].dateStr) {
                        gridSpanEvents.push({
                            ...ev,
                            id: `${ev.id}_start`,
                            title: `🚀 ${rawName}`,
                            startDate: ev.startDate,
                            endDate: ev.startDate,
                            isLongMilestone: true
                        });
                    }
                    if (ev.endDate && ev.endDate !== ev.startDate && ev.endDate >= allDays[0].dateStr && ev.endDate <= allDays[allDays.length - 1].dateStr) {
                        gridSpanEvents.push({
                            ...ev,
                            id: `${ev.id}_end`,
                            title: `🏁 ${rawName}`,
                            startDate: ev.endDate,
                            endDate: ev.endDate,
                            isLongMilestone: true
                        });
                    }
                } else {
                    gridSpanEvents.push(ev);
                }
            }
        });

        // 渲染本月全期活動橫幅
        const ongoingBar = document.getElementById('gb-cal-ongoing-bar');
        if (ongoingBar) {
            if (monthlyLongEvents.length > 0) {
                let chipsHtml = '';
                monthlyLongEvents.forEach(ev => {
                    const pal = ev.palette;
                    const dateDesc = `${formatShortDate(ev.startDate)} ~ ${formatShortDate(ev.endDate)}`;
                    const countBadge = ev.count ? `<span class="chip-count">${ev.count} 處</span>` : '';
                    const clickAction = ev.isCocoSpecial ? "switchTab('coco')" : ev.isFamilySpecial ? "switchTab('family')" : ev.isGoldBasin
                        ? `viewGoldbasinActList('${escapeHtml(ev.actName).replace(/'/g, "\\'")}')`
                        : `editCustomEvent('${escapeHtml(ev.id).replace(/'/g, "\\'")}')`;

                    const safeStart = escapeHtml(ev.startDate || '');
                    const safeEnd = escapeHtml(ev.endDate || ev.startDate || '');
                    const safeBg = escapeHtml(pal.bg || '#fef3c7');
                    const safeBar = escapeHtml(pal.bar || '#f59e0b');
                    chipsHtml += `
                        <div class="gb-cal-ongoing-chip" style="background:${pal.bg}; color:${pal.text}; border:1px solid ${pal.border}; border-left:3.5px solid ${pal.bar};"
                             onmouseenter="highlightGbCalRange('${safeStart}', '${safeEnd}', '${safeBg}', '${safeBar}')"
                             onmouseleave="clearGbCalRangeHighlight()"
                             onclick="${clickAction}" title="${escapeHtml(ev.title)} (${dateDesc}) 點擊查看明細">
                            <span class="chip-name">${escapeHtml(ev.title)}</span>
                            <span class="chip-date">${dateDesc}</span>
                            ${countBadge}
                        </div>
                    `;
                });
                ongoingBar.innerHTML = `
                    <div class="gb-cal-ongoing-title">
                        <span>🌟 本月全期活動：</span>
                    </div>
                    <div class="gb-cal-ongoing-list">${chipsHtml}</div>
                `;
                ongoingBar.style.display = 'flex';
            } else {
                ongoingBar.style.display = 'none';
                ongoingBar.innerHTML = '';
            }
        }

        let weeksHtml = '';

        weeks.forEach((wDays) => {
            const wStart = wDays[0].dateStr;
            const wEnd = wDays[6].dateStr;

            // 1. 底層天數背景網格 (負責底色與點擊)
            let bgCellsHtml = '';
            // 2. 前景獨立日期數字列 (排在事件橫條之上，絕不被色條覆蓋)
            let datesRowHtml = '';
            // 3. 最頂層強調框線層 (今日框與選取框置於最上層，永遠完整顯示)
            let framesHtml = '';

            wDays.forEach((d) => {
                const dayOfWeek = d.dateObj.getDay();
                const isWeekend = (dayOfWeek === 0 || dayOfWeek === 6);
                const isToday = (d.dateStr === todayStr);
                const isSelected = (d.dateStr === gbCalSelectedDateStr);

                let dateNumHtml = `<span class="gb-cal-normal-date">${d.dayNum}</span>`;
                if (isToday) {
                    dateNumHtml = `
                        <span class="gb-cal-today-badge">
                            <span>${d.dayNum}</span>
                            <span class="today-tag">今日</span>
                        </span>
                    `;
                } else if (isSelected) {
                    dateNumHtml = `<span class="gb-cal-selected-badge">${d.dayNum}</span>`;
                }

                bgCellsHtml += `
                    <div class="gb-cal-day-bg ${d.isCurrentMonth ? '' : 'other-month'} ${isWeekend ? 'weekend-cell' : ''} ${isToday ? 'is-today' : ''} ${isSelected ? 'selected-day' : ''}" data-date="${d.dateStr}" onclick="selectGbCalDate('${d.dateStr}')"></div>
                `;

                let shroomBadgeHtml = '';
                if (isWeekend && gbCalFilters.giant) {
                    shroomBadgeHtml = `<span class="gb-cal-shroom-chip" title="週末巨菇日">🍄</span>`;
                } else if (dayOfWeek === 5 && gbCalFilters.giant) {
                    shroomBadgeHtml = `<span class="gb-cal-friday-chip" title="週五提醒：留一次打巨菇">⚠️留1菇</span>`;
                }

                datesRowHtml += `
                    <div class="gb-cal-date-cell ${isSelected ? 'selected-day' : ''}" data-date="${d.dateStr}" data-day-num="${d.dayNum}" data-is-today="${isToday ? '1' : '0'}" data-is-weekend="${isWeekend ? '1' : '0'}" onclick="selectGbCalDate('${d.dateStr}')">
                        ${dateNumHtml}
                        ${shroomBadgeHtml}
                    </div>
                `;

                framesHtml += `
                    <div class="gb-cal-col-frame ${isToday ? 'is-today' : ''} ${isSelected ? 'selected-day' : ''}" data-date="${d.dateStr}"></div>
                `;
            });

            // 2. 長期全期活動改於起訖日標記（🚀/🏁）＋ 頂部膠囊 Hover 高亮區間，不再每週畫多條彩線

            // 3. 本週內的跨日事件條分配 (僅處理短期特殊活動)
            const weekSegments = [];

            gridSpanEvents.forEach(ev => {
                if (ev.startDate <= wEnd && ev.endDate >= wStart) {
                    let startCol = 1, contLeft = false;
                    let endCol = 7, contRight = false;
                    if (ev.startDate <= wStart) {
                        startCol = 1;
                        contLeft = (ev.startDate < wStart);
                    } else {
                        const idx = wDays.findIndex(d => d.dateStr === ev.startDate);
                        startCol = idx !== -1 ? idx + 1 : 1;
                    }

                    if (ev.endDate >= wEnd) {
                        endCol = 7;
                        contRight = (ev.endDate > wEnd);
                    } else {
                        const idx = wDays.findIndex(d => d.dateStr === ev.endDate);
                        endCol = idx !== -1 ? idx + 1 : 7;
                    }

                    weekSegments.push({
                        ...ev,
                        startCol,
                        endCol,
                        contLeft,
                        contRight
                    });
                }
            });

            // 安排無碰撞的 Track 樓層
            layoutWeekEvents(weekSegments);

            // 限制最多顯示 3 列橫條，超出第 4 列以上的活動自動統計為「+N 更多」
            const MAX_VISIBLE_ROWS = 3;
            const visibleSegments = [];
            const overflowCounts = [0, 0, 0, 0, 0, 0, 0, 0]; // 1-indexed (col 1 ~ 7)

            weekSegments.forEach(seg => {
                if (seg.gridRow <= MAX_VISIBLE_ROWS) {
                    visibleSegments.push(seg);
                } else {
                    for (let c = seg.startCol; c <= seg.endCol; c++) {
                        overflowCounts[c]++;
                    }
                }
            });

            // 產生橫條 HTML
            let barsHtml = '';
            visibleSegments.forEach(seg => {
                const pal = seg.palette;
                const isSingleCol = (seg.startCol === seg.endCol);
                const clickAction = seg.isFridayReminder
                    ? `selectGbCalDate('${escapeHtml(seg.startDate)}')`
                    : seg.isCocoSpecial
                    ? `switchTab('coco')`
                    : seg.isFamilySpecial
                    ? `switchTab('family')`
                    : seg.isGoldBasin
                    ? `viewGoldbasinActList('${escapeHtml(seg.actName).replace(/'/g, "\\'")}')`
                    : `editCustomEvent('${escapeHtml(seg.id).replace(/'/g, "\\'")}')`;

                barsHtml += `
                    <div class="gb-cal-event-bar ${seg.contLeft ? 'cont-left' : ''} ${seg.contRight ? 'cont-right' : ''} ${isSingleCol ? 'is-single-col' : ''}"
                         style="grid-column:${seg.startCol} / ${seg.endCol + 1}; grid-row:${seg.gridRow}; background:${pal.bg}; color:${pal.text}; border:1px solid ${pal.border}; border-left:3px solid ${pal.bar};"
                         onclick="${clickAction}"
                         title="${escapeHtml(seg.title)} (${seg.startDate || ''} ~ ${seg.endDate || ''})">
                        <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(seg.title)}</span>
                    </div>
                `;
            });

            // 產生各欄超量「+N 更多」標籤 (固定排在 row 3，高度完全在行高內)
            for (let c = 1; c <= 7; c++) {
                if (overflowCounts[c] > 0) {
                    const targetDateStr = wDays[c - 1].dateStr;
                    barsHtml += `
                        <div class="gb-cal-more-badge" style="grid-column:${c}; grid-row:4;"
                             onclick="selectGbCalDate('${targetDateStr}')"
                             title="當日尚有 ${overflowCounts[c]} 個活動，點擊查看完整清單">
                            +${overflowCounts[c]} 更多...
                        </div>
                    `;
                }
            }

            weeksHtml += `
                <div class="gb-cal-week-row">
                    <div class="gb-cal-day-bg-grid">${bgCellsHtml}</div>
                    <div class="gb-cal-dates-row">${datesRowHtml}</div>
                    <div class="gb-cal-events-track-grid">${barsHtml}</div>
                    <div class="gb-cal-frames-grid">${framesHtml}</div>
                </div>
            `;
        });

        weeksContainer.innerHTML = weeksHtml;

        // 若先前有選取日期，自動重新渲染該日抽屜
        if (gbCalSelectedDateStr) {
            selectGbCalDate(gbCalSelectedDateStr);
        }
    }

    window.highlightGbCalRange = function(startStr, endStr, bgCol, barCol) {
        if (!startStr && !endStr) return;
        const s = startStr || endStr;
        const e = endStr || startStr;
        document.querySelectorAll('#gb-calendar-weeks .gb-cal-day-bg').forEach(el => {
            const d = el.dataset.date;
            if (d && d >= s && d <= e) {
                el.style.setProperty('--hl-bg', bgCol || '#fef3c7');
                el.style.setProperty('--hl-bar', barCol || '#f59e0b');
                el.classList.add('gb-cal-long-highlight');
            }
        });
    };

    window.clearGbCalRangeHighlight = function() {
        document.querySelectorAll('#gb-calendar-weeks .gb-cal-day-bg.gb-cal-long-highlight').forEach(el => {
            el.classList.remove('gb-cal-long-highlight');
        });
    };

    window.openCustomEventModal = function(defaultDate = '', eventObj = null) {
        const modal = document.getElementById('custom-event-modal');
        const modalTitle = document.getElementById('custom-event-modal-title');
        const delBtn = document.getElementById('ce-delete-btn');
        if (!modal) return;

        if (eventObj) {
            if (modalTitle) modalTitle.textContent = '✏️ 編輯自訂特殊活動';
            document.getElementById('ce-edit-id').value = eventObj.id || '';
            document.getElementById('ce-title').value = eventObj.title || '';
            document.getElementById('ce-start').value = eventObj.startDate || '';
            document.getElementById('ce-end').value = eventObj.endDate || eventObj.startDate || '';
            document.getElementById('ce-type').value = eventObj.type || 'community';
            document.getElementById('ce-note').value = eventObj.note || '';
            if (delBtn) delBtn.style.display = 'block';
        } else {
            if (modalTitle) modalTitle.textContent = '➕ 新增自訂特殊活動';
            document.getElementById('ce-edit-id').value = '';
            document.getElementById('ce-title').value = '';
            const todayStr = defaultDate || new Date().toISOString().split('T')[0];
            document.getElementById('ce-start').value = todayStr;
            document.getElementById('ce-end').value = todayStr;
            document.getElementById('ce-type').value = 'community';
            document.getElementById('ce-note').value = '';
            if (delBtn) delBtn.style.display = 'none';
        }
        modal.style.display = 'flex';
    };

    window.saveCustomEvent = function(e) {
        if (!requireApproved('新增活動')) return;
        if (e && e.preventDefault) e.preventDefault();
        const editId = document.getElementById('ce-edit-id').value;
        const title = document.getElementById('ce-title').value.trim();
        const startDate = document.getElementById('ce-start').value;
        let endDate = document.getElementById('ce-end').value || startDate;
        const type = document.getElementById('ce-type').value;
        const note = document.getElementById('ce-note').value.trim();

        if (!title || !startDate) {
            alert('請填寫活動名稱與開始日期！');
            return;
        }

        if (startDate > endDate) {
            const temp = startDate;
            document.getElementById('ce-start').value = endDate;
            document.getElementById('ce-end').value = temp;
            endDate = temp;
        }

        const events = getCustomCalendarEvents();
        if (editId) {
            const idx = events.findIndex(x => x.id === editId);
            if (idx !== -1) {
                events[idx] = { id: editId, title, startDate, endDate, type, note, updatedAt: Date.now() };
            }
        } else {
            events.push({
                id: 'ce_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
                title,
                startDate,
                endDate,
                type,
                note,
                createdAt: Date.now()
            });
        }

        saveCustomCalendarEvents(events);
        closeModal('custom-event-modal');
        renderGbCalendar();
    };

    window.editCustomEvent = function(id) {
        const events = getCustomCalendarEvents();
        const ev = events.find(x => x.id === id);
        if (ev) {
            openCustomEventModal('', ev);
        }
    };

    window.deleteCustomEventById = function(id) {
        if (!requireApproved('新增活動')) return;
        if (!confirm('確定要刪除這筆自訂特殊活動嗎？')) return;
        let events = getCustomCalendarEvents();
        events = events.filter(x => x.id !== id);
        saveCustomCalendarEvents(events);
        renderGbCalendar();
        if (gbCalSelectedDateStr) {
            selectGbCalDate(gbCalSelectedDateStr);
        }
    };

    window.deleteCurrentCustomEvent = function() {
        const editId = document.getElementById('ce-edit-id').value;
        if (!editId) return;
        deleteCustomEventById(editId);
        closeModal('custom-event-modal');
    };

    // ===== 今日活動開網頁彈出提醒 (Today's Events Notice) =====
    window._todayNoticeTriggered = false;

    window.checkAndShowTodayNotice = function(forceOpen = false) {
        const isAutoEnabled = localStorage.getItem('pikmin_enable_today_notice') !== 'false';
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        const todayStr = `${y}-${m}-${d}`;

        if (!forceOpen) {
            if (!isAutoEnabled) return;
            // 清理過期的歷史不再提醒標記 (只保留當日)
            try {
                Object.keys(localStorage).forEach(k => {
                    if (k.startsWith('pikmin_hide_today_notice_') && k !== ('pikmin_hide_today_notice_' + todayStr)) {
                        localStorage.removeItem(k);
                    }
                });
            } catch(e) {}

            if (localStorage.getItem('pikmin_hide_today_notice_' + todayStr) === '1') {
                return;
            }
        }

        const events = (typeof getEventsForDate === 'function') ? getEventsForDate(todayStr, now) : [];
        if (!forceOpen && (!events || events.length === 0)) {
            return;
        }

        renderTodayNoticeModal(todayStr, now, events);
        const modal = document.getElementById('today-notice-modal');
        if (modal) {
            const chk = document.getElementById('today-notice-dont-show-checkbox');
            if (chk) chk.checked = false;
            modal.style.display = 'flex';
        }
    };

    // 計算今日提醒中「期間特殊金盆」活動的領取狀態（可領 / 已領冷卻中）
    function getTodayNoticeClaimSummary(ev) {
        let total = 0, claimable = 0, claimed = 0;
        if (ev.isCocoSpecial || ev.isFamilySpecial) {
            const lastMap = ev.isCocoSpecial ? getCocoLastMap() : getFamilyLastMap();
            const noBasin = ev.isCocoSpecial ? cocoNoBasinMap : familyNoBasinMap;
            const cd = ev.isCocoSpecial ? COCO_COOLDOWN_DAYS : FAMILY_COOLDOWN_DAYS;
            const t = new Date();
            const todayZeroMs = new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime();
            total = ev.count || 0;
            Object.keys(lastMap).forEach(id => {
                if (noBasin[id]) return;
                const last = new Date(lastMap[id] + 'T00:00:00');
                if (!isNaN(last.getTime()) && last.getTime() + cd * 86400000 > todayZeroMs) claimed++;
            });
            if (claimed > total) claimed = total;
            claimable = total - claimed;
        } else {
            (postcardList || []).forEach(item => {
                if (item.type !== '特殊金盆') return;
                if (((item.sgActivity || item.name || '特殊金盆活動').trim()) !== ev.actName) return;
                const st = item._sgStatus || getSgItemStatus(item);
                if (st.isDisc) return;
                total++;
                if (st.isClaimable) claimable++;
                else if (st.cdVal && st.hasStarted && st.isCooling) claimed++;
            });
        }
        return { total, claimable, claimed };
    }

    window.renderTodayNoticeModal = function(todayStr, now, events) {
        const dayNames = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];
        const dayStr = dayNames[now.getDay()];
        const dateFormatted = `${todayStr.replace(/-/g, '/')} (${dayStr})`;

        const titleEl = document.getElementById('today-notice-date-subtitle');
        if (titleEl) {
            titleEl.textContent = `📅 ${dateFormatted}`;
        }

        const container = document.getElementById('today-notice-list');
        if (!container) return;

        if (!events || events.length === 0) {
            container.innerHTML = `
                <div style="text-align:center; padding:24px 12px; color:#64748b;">
                    <div style="font-size:38px; margin-bottom:8px;">🌱</div>
                    <div style="font-size:14px; font-weight:800; color:#334155;">今日目前無特殊活動</div>
                    <div style="font-size:12px; margin-top:4px;">好好享受散步採集、打菇與收集明信片的時光吧！</div>
                </div>
            `;
            return;
        }

        let html = `
            <div style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:10px; padding:8px 12px; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                <div style="display:flex; align-items:center; gap:6px;">
                    <span style="font-size:17px;">📢</span>
                    <span style="font-size:13px; font-weight:800; color:#166534;">今日共 ${events.length} 項進行中活動</span>
                </div>
                <span style="font-size:11.5px; font-weight:700; color:#15803d;">👆 點擊項目查看內容</span>
            </div>
            <div style="display:flex; flex-direction:column; gap:10px; max-height:58vh; overflow-y:auto; padding-right:2px;">
        `;

        events.forEach((ev, idx) => {
            const detailId = `today-notice-detail-${idx}`;
            const toggleBadgeId = `today-notice-toggle-${idx}`;

            if (ev.isFridayReminder) {
                html += `
                    <div onclick="toggleTodayNoticeItem(${idx})" style="background:linear-gradient(135deg,#fef2f2 0%,#fff1f2 100%); border:1.5px solid #fca5a5; border-left:6px solid #dc2626; border-radius:12px; padding:12px 14px; box-shadow:0 2px 8px rgba(220,38,38,0.1); cursor:pointer; transition:box-shadow 0.15s;">
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                            <span style="background:#dc2626; color:#ffffff; font-size:11px; font-weight:800; padding:2px 8px; border-radius:12px;">🚨 每週五重點提醒</span>
                            <span id="${toggleBadgeId}" style="font-size:11.5px; color:#b91c1c; font-weight:800; background:rgba(220,38,38,0.08); padding:2px 8px; border-radius:999px; white-space:nowrap;">詳情 ▾</span>
                        </div>
                        <div style="font-size:19px; font-weight:900; color:#991b1b; margin-top:7px; line-height:1.35; letter-spacing:0.3px;">⚠️ 留一次打巨菇</div>
                        <div id="${detailId}" style="display:none; margin-top:10px; padding-top:10px; border-top:1px dashed #fca5a5;">
                            <div style="font-size:13px; color:#7f1d1d; line-height:1.55; font-weight:600;">今日（週五）免費打菇次數請務必預留 1 次，不要全部打完，以便跨日或迎接週末巨菇日！</div>
                            <div style="margin-top:10px; display:flex; justify-content:flex-end;">
                                <button type="button" onclick="event.stopPropagation(); goToMushroomFromNotice();" style="background:#ffffff; color:#dc2626; border:1px solid #fca5a5; border-radius:7px; padding:5px 12px; font-size:12px; font-weight:800; cursor:pointer;">🍄 前往巨菇清單</button>
                            </div>
                        </div>
                    </div>
                `;
            } else if (ev.type === 'mushroom') {
                html += `
                    <div onclick="toggleTodayNoticeItem(${idx})" style="background:#fff; border:1px solid #fed7aa; border-left:6px solid #f97316; border-radius:12px; padding:12px 14px; box-shadow:0 2px 6px rgba(0,0,0,0.05); cursor:pointer; transition:box-shadow 0.15s;">
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                            <span style="background:#ffedd5; color:#c2410c; border:1px solid #fed7aa; font-size:11px; font-weight:800; padding:2px 8px; border-radius:12px;">🍄 週末活動</span>
                            <span id="${toggleBadgeId}" style="font-size:11.5px; color:#ea580c; font-weight:800; background:#fff7ed; border:1px solid #ffedd5; padding:2px 8px; border-radius:999px; white-space:nowrap;">詳情 ▾</span>
                        </div>
                        <div style="font-size:18px; font-weight:900; color:#0f172a; margin-top:7px; line-height:1.35; letter-spacing:0.2px;">🍄 週末常規巨菇日</div>
                        <div id="${detailId}" style="display:none; margin-top:10px; padding-top:10px; border-top:1px dashed #fed7aa;">
                            <div style="font-size:13px; color:#475569; line-height:1.55;">每週六、週日全天巨大蘑菇現身，擊倒可獲得更多精華、水果與明信片！</div>
                            <div style="margin-top:10px; display:flex; justify-content:flex-end;">
                                <button type="button" onclick="event.stopPropagation(); goToMushroomFromNotice();" style="background:#fff7ed; color:#c2410c; border:1px solid #fed7aa; border-radius:7px; padding:5px 12px; font-size:12px; font-weight:800; cursor:pointer;">🍄 前往巨菇清單</button>
                            </div>
                        </div>
                    </div>
                `;
            } else if (ev.isGoldBasin) {
                const pal = ev.palette || { bg: '#fef3c7', text: '#92400e', border: '#fcd34d', bar: '#f59e0b' };
                const safeActName = (ev.actName || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
                const titlePrefix = ev.isCocoSpecial ? '🧋 ' : (ev.isFamilySpecial ? '🏪 ' : '');
                html += `
                    <div onclick="toggleTodayNoticeItem(${idx})" style="background:#fff; border:1px solid ${pal.border}; border-left:6px solid ${pal.bar}; border-radius:12px; padding:12px 14px; box-shadow:0 2px 6px rgba(0,0,0,0.05); cursor:pointer; transition:box-shadow 0.15s;">
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
                            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                                <span style="background:${pal.bg}; color:${pal.text}; border:1px solid ${pal.border}; font-size:11px; font-weight:800; padding:2px 8px; border-radius:12px;">🌟 期間特殊金盆</span>
                                <span style="font-size:11px; color:#059669; font-weight:800; background:#ecfdf5; border:1px solid #a7f3d0; padding:2px 6px; border-radius:6px;">共 ${ev.count} 處</span>
                            </div>
                            <span id="${toggleBadgeId}" style="font-size:11.5px; color:${pal.text}; font-weight:800; background:${pal.bg}; border:1px solid ${pal.border}; padding:2px 8px; border-radius:999px; white-space:nowrap;">詳情 ▾</span>
                        </div>
                        <div style="font-size:18px; font-weight:900; color:#0f172a; margin-top:7px; line-height:1.35; letter-spacing:0.2px;">${titlePrefix}${escapeHtml(ev.actName)}</div>
                        ${(() => {
                            const cs = getTodayNoticeClaimSummary(ev);
                            if (!cs.total) return '';
                            const allDone = cs.claimable === 0;
                            return `<div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:8px;">
                                <span style="font-size:12px; font-weight:800; padding:2px 8px; border-radius:8px; background:${allDone ? '#f1f5f9' : '#dcfce7'}; color:${allDone ? '#64748b' : '#166534'}; border:1px solid ${allDone ? '#cbd5e1' : '#86efac'};">${allDone ? '✓ 今日已全數領完' : '🎁 可領 ' + cs.claimable + ' 處'}</span>
                                ${cs.claimed ? `<span style="font-size:12px; font-weight:800; padding:2px 8px; border-radius:8px; background:#eff6ff; color:#1d4ed8; border:1px solid #bfdbfe;">✓ 已領 ${cs.claimed} 處</span>` : ''}
                            </div>`;
                        })()}
                        <div id="${detailId}" style="display:none; margin-top:10px; padding-top:10px; border-top:1px dashed ${pal.border};">
                            <div style="font-size:13px; color:#475569; line-height:1.55;">${linkifyHtml(ev.desc)}</div>
                            <div style="margin-top:10px; display:flex; justify-content:flex-end; gap:6px;">
                                ${ev.isCocoSpecial
                                    ? `<button type="button" onclick="event.stopPropagation(); closeTodayNoticeModal(); switchTab('coco');" style="background:${pal.bg}; color:${pal.text}; border:1.5px solid ${pal.border}; border-radius:7px; padding:5px 12px; font-size:12px; font-weight:800; cursor:pointer;">🧋 前往 CoCo 聯名專頁 (346處)</button>`
                                    : ev.isFamilySpecial
                                    ? `<button type="button" onclick="event.stopPropagation(); closeTodayNoticeModal(); switchTab('family');" style="background:${pal.bg}; color:${pal.text}; border:1.5px solid ${pal.border}; border-radius:7px; padding:5px 12px; font-size:12px; font-weight:800; cursor:pointer;">🏪 前往全家聯名專頁 (4537處)</button>`
                                    : `<button type="button" onclick="event.stopPropagation(); viewGoldbasinActListFromNotice('${safeActName}');" style="background:${pal.bg}; color:${pal.text}; border:1px solid ${pal.border}; border-radius:7px; padding:5px 12px; font-size:12px; font-weight:800; cursor:pointer;">🔍 查看此活動金盆</button>`
                                }
                            </div>
                        </div>
                    </div>
                `;
            } else {
                let barColor = '#3b82f6';
                let badgeBg = '#eff6ff';
                let badgeColor = '#1d4ed8';
                let badgeBorder = '#bfdbfe';
                let typeLabel = '自訂活動';

                if (ev.type === 'community') {
                    barColor = '#10b981'; badgeBg = '#ecfdf5'; badgeColor = '#047857'; badgeBorder = '#a7f3d0'; typeLabel = '🟢 社群日';
                } else if (ev.type === 'giant') {
                    barColor = '#f97316'; badgeBg = '#fff7ed'; badgeColor = '#c2410c'; badgeBorder = '#fed7aa'; typeLabel = '🍄 巨菇活動';
                } else if (ev.type === 'special') {
                    barColor = '#8b5cf6'; badgeBg = '#f5f3ff'; badgeColor = '#6d28d9'; badgeBorder = '#ddd6fe'; typeLabel = '🟣 特別活動';
                } else if (ev.type === 'reminder') {
                    barColor = '#eab308'; badgeBg = '#fefce8'; badgeColor = '#a16207'; badgeBorder = '#fef08a'; typeLabel = '🟡 提醒備忘';
                }

                const dateSpanText = ev.startDate === ev.endDate ? ev.startDate : `${ev.startDate} ~ ${ev.endDate}`;
                const detailDescHtml = ev.desc
                    ? `<div style="font-size:13px; color:#334155; line-height:1.55;">${linkifyHtml(ev.desc)}</div>`
                    : `<div style="font-size:12.5px; color:#64748b; line-height:1.5;">活動期間：${escapeHtml(dateSpanText)}</div>`;

                html += `
                    <div onclick="toggleTodayNoticeItem(${idx})" style="background:#fff; border:1px solid ${badgeBorder}; border-left:6px solid ${barColor}; border-radius:12px; padding:12px 14px; box-shadow:0 2px 6px rgba(0,0,0,0.05); cursor:pointer; transition:box-shadow 0.15s;">
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
                            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                                <span style="background:${badgeBg}; color:${badgeColor}; border:1px solid ${badgeBorder}; font-size:11px; font-weight:800; padding:2px 8px; border-radius:12px;">${typeLabel}</span>
                                <span style="font-size:11.5px; font-weight:700; color:#64748b;">${escapeHtml(dateSpanText)}</span>
                            </div>
                            <span id="${toggleBadgeId}" style="font-size:11.5px; color:${badgeColor}; font-weight:800; background:${badgeBg}; border:1px solid ${badgeBorder}; padding:2px 8px; border-radius:999px; white-space:nowrap;">詳情 ▾</span>
                        </div>
                        <div style="font-size:18px; font-weight:900; color:#0f172a; margin-top:7px; line-height:1.35; letter-spacing:0.2px;">${escapeHtml(ev.title)}</div>
                        <div id="${detailId}" style="display:none; margin-top:10px; padding-top:10px; border-top:1px dashed ${badgeBorder};">
                            ${detailDescHtml}
                            <div style="margin-top:10px; display:flex; justify-content:flex-end;">
                                <button type="button" onclick="event.stopPropagation(); goToCalendarFromNotice();" style="background:#f8fafc; color:#334155; border:1px solid #cbd5e1; border-radius:7px; padding:5px 12px; font-size:12px; font-weight:700; cursor:pointer;">📅 查看行事曆</button>
                            </div>
                        </div>
                    </div>
                `;
            }
        });

        html += `</div>`;
        container.innerHTML = html;
    };

    window.toggleTodayNoticeItem = function(idx) {
        const detailEl = document.getElementById('today-notice-detail-' + idx);
        const badgeEl = document.getElementById('today-notice-toggle-' + idx);
        if (!detailEl) return;
        const isHidden = detailEl.style.display === 'none';
        detailEl.style.display = isHidden ? 'block' : 'none';
        if (badgeEl) {
            badgeEl.textContent = isHidden ? '收合 ▴' : '詳情 ▾';
        }
    };

    window.closeTodayNoticeModal = function() {
        const chk = document.getElementById('today-notice-dont-show-checkbox');
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        const todayStr = `${y}-${m}-${d}`;

        if (chk && chk.checked) {
            localStorage.setItem('pikmin_hide_today_notice_' + todayStr, '1');
        }
        closeModal('today-notice-modal');
    };

    window.openTodayNoticeModal = function(force = true) {
        checkAndShowTodayNotice(force);
    };

    window.goToCalendarFromNotice = function() {
        closeTodayNoticeModal();
        switchTab('goldbasin');
        setGbViewMode('calendar');
        if (typeof jumpGbCalendarToday === 'function') {
            jumpGbCalendarToday();
        }
    };

    window.goToMushroomFromNotice = function() {
        closeTodayNoticeModal();
        switchTab('mushroom');
    };

    window.viewGoldbasinActListFromNotice = function(actName) {
        closeTodayNoticeModal();
        switchTab('goldbasin');
        if (typeof viewGoldbasinActList === 'function') {
            viewGoldbasinActList(actName);
        } else {
            setGbViewMode('list');
            const searchInput = document.getElementById('postcard-search');
            if (searchInput) {
                searchInput.value = actName;
                updateView();
            }
        }
    };

    window.resetTodayNoticeDismiss = function() {
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        const todayStr = `${y}-${m}-${d}`;
        localStorage.removeItem('pikmin_hide_today_notice_' + todayStr);
        alert('✅ 已重設今日提醒狀態，下次開啟網頁將會再次跳出提醒！');
    };

    window.toggleTodayNoticeAutoPref = function(enabled) {
        localStorage.setItem('pikmin_enable_today_notice', enabled ? 'true' : 'false');
    };

    // ===== Pikmin × CoCo都可 聯名金盆專屬活動頁面模組 (346處 / 方案二架構) =====
    const COCO_START_DATE = '2026-11-05';
    const COCO_END_DATE = '2026-11-22';
    const COCO_COOLDOWN_DAYS = 7;

    const COCO_REGION_ORDER = ['北北基宜', '桃竹苗', '中彰投', '雲嘉南', '高屏', '外島'];
    const COCO_REGION_META = {
        '北北基宜': { icon: '🏙️', label: '北北基宜', color: '#0284c7', bg: '#e0f2fe', border: '#7dd3fc' },
        '桃竹苗':   { icon: '🍑', label: '桃竹苗',   color: '#c2410c', bg: '#ffedd5', border: '#fdba74' },
        '中彰投':   { icon: '☀️', label: '中彰投',   color: '#b45309', bg: '#fef3c7', border: '#fcd34d' },
        '雲嘉南':   { icon: '🌾', label: '雲嘉南',   color: '#15803d', bg: '#dcfce7', border: '#86efac' },
        '高屏':     { icon: '🌊', label: '高屏',     color: '#6d28d9', bg: '#f3e8ff', border: '#d8b4fe' },
        '外島':     { icon: '🏝️', label: '外島',     color: '#be123c', bg: '#ffe4e6', border: '#fda4af' }
    };
    const COCO_CITY_ORDER = [
        '基隆市', '台北市', '新北市', '宜蘭縣',
        '桃園市', '新竹市', '新竹縣', '苗栗縣',
        '台中市', '彰化縣', '南投縣',
        '雲林縣', '嘉義市', '嘉義縣', '台南市',
        '高雄市', '屏東縣',
        '金門縣'
    ];

    // [seq, region, city, district, distSeq, lat, lon]
    const COCO_346_RAW = [[1,"北北基宜","基隆市","七堵區",1,25.097441,121.712885,"七堵店"],[2,"北北基宜","基隆市","七堵區",2,25.08183,121.696117,"百福店"],[3,"北北基宜","基隆市","中山區",1,25.145051,121.726579,"基隆復興店"],[4,"北北基宜","基隆市","中正區",1,25.137248,121.75089,"基隆中船店"],[5,"北北基宜","基隆市","中正區",2,25.15093,121.771939,"基隆海洋店"],[6,"北北基宜","基隆市","中正區",3,25.136018,121.787004,"基隆海豐店"],[7,"北北基宜","基隆市","仁愛區",1,25.127596,121.742205,"基隆廟口店"],[8,"北北基宜","基隆市","仁愛區",2,25.127811,121.737019,"基隆成功店"],[9,"北北基宜","基隆市","安樂區",1,25.140205,121.709281,"基隆武崙店"],[10,"北北基宜","基隆市","安樂區",2,25.120437,121.723072,"基隆長庚店"],[11,"北北基宜","台北市","中山區",1,25.082638,121.546281,"台北大直店"],[12,"北北基宜","台北市","中山區",2,25.060451,121.525419,"林森北店"],[13,"北北基宜","台北市","中山區",3,25.065744,121.540888,"龍江2店"],[14,"北北基宜","台北市","中正區",1,25.035996,121.522631,"台北永康店"],[15,"北北基宜","台北市","中正區",2,25.044992,121.516266,"台北站前店"],[16,"北北基宜","台北市","中正區",3,25.046432,121.517762,"捷運北車2店"],[17,"北北基宜","台北市","中正區",4,25.03026,121.516594,"台北南昌店"],[18,"北北基宜","台北市","中正區",5,25.045933,121.514247,"台北開封店"],[19,"北北基宜","台北市","大同區",1,25.048164,121.518447,"捷運北車店"],[20,"北北基宜","台北市","中正區",6,25.043416,121.524222,"青島店"],[21,"北北基宜","台北市","信義區",1,25.044302,121.568877,"信義永吉店"],[22,"北北基宜","台北市","松山區",1,25.049444,121.578915,"台鐵松山店"],[23,"北北基宜","台北市","信義區",2,25.027667,121.563314,"吳興店"],[24,"北北基宜","台北市","內湖區",1,25.083522,121.566992,"內湖店"],[25,"北北基宜","台北市","內湖區",2,25.081858,121.592349,"內湖成功店"],[26,"北北基宜","台北市","內湖區",3,25.084722,121.593355,"內湖金龍店"],[27,"北北基宜","台北市","內湖區",4,25.070705,121.611694,"康寧店"],[28,"北北基宜","台北市","內湖區",5,25.068906,121.613817,"東湖2店"],[29,"北北基宜","台北市","內湖區",6,25.068764,121.585874,"民權店"],[30,"北北基宜","台北市","北投區",1,25.118125,121.506621,"尊賢店"],[31,"北北基宜","台北市","北投區",2,25.116153,121.516217,"石牌商城店"],[32,"北北基宜","台北市","北投區",3,25.122097,121.467199,"關渡店"],[33,"北北基宜","台北市","北投區",4,25.140374,121.500477,"北投中和店"],[34,"北北基宜","台北市","北投區",5,25.136657,121.495627,"北投中央北店"],[35,"北北基宜","台北市","南港區",1,25.059256,121.618031,"南港三井店"],[36,"北北基宜","台北市","南港區",2,25.045295,121.583965,"同德店"],[37,"北北基宜","台北市","南港區",3,25.056392,121.605883,"興華店"],[38,"北北基宜","台北市","士林區",1,25.137493,121.541882,"文化店"],[39,"北北基宜","台北市","士林區",2,25.094639,121.52197,"士林中正店"],[40,"北北基宜","台北市","士林區",3,25.08882,121.518386,"大南店"],[41,"北北基宜","台北市","士林區",4,25.107981,121.528815,"天母德行店"],[42,"北北基宜","台北市","士林區",5,25.088584,121.508524,"社子店"],[43,"北北基宜","台北市","士林區",6,25.083034,121.519539,"華齡店"],[44,"北北基宜","台北市","大同區",2,25.05739,121.517608,"台北民生店"],[45,"北北基宜","台北市","大同區",3,25.064577,121.511034,"延平店"],[46,"北北基宜","台北市","大同區",4,25.065994,121.516107,"昌吉店"],[47,"北北基宜","台北市","大安區",1,25.032708,121.538152,"台北建國店"],[48,"北北基宜","台北市","信義區",3,25.021031,121.554809,"安居店"],[49,"北北基宜","台北市","大安區",2,25.041502,121.545082,"忠孝復興店"],[50,"北北基宜","台北市","中正區",7,25.034328,121.527113,"金山店"],[51,"北北基宜","台北市","文山區",1,24.984761,121.561476,"忠順店"],[52,"北北基宜","台北市","文山區",2,25.000017,121.55573,"興隆店"],[53,"北北基宜","台北市","松山區",2,25.052146,121.545625,"台北南京店"],[54,"北北基宜","台北市","松山區",3,25.050638,121.56087,"南京五店"],[55,"北北基宜","台北市","松山區",4,25.052287,121.555048,"南四店"],[56,"北北基宜","台北市","萬華區",1,25.026344,121.494107,"萬華寶興店"],[57,"北北基宜","台北市","萬華區",2,25.044313,121.508425,"西門町店"],[58,"北北基宜","新北市","三峽區",1,24.93132,121.373259,"三峽光明店"],[59,"北北基宜","新北市","三峽區",2,24.943848,121.374431,"三峽北大��店"],[60,"北北基宜","新北市","三峽區",3,24.937357,121.370323,"三峽和平店"],[61,"北北基宜","新北市","三芝區",1,25.258825,121.502137,"三芝店"],[62,"北北基宜","新北市","三重區",1,25.063167,121.485582,"三民店"],[63,"北北基宜","新北市","三重區",2,25.069461,121.47717,"三重中正北店"],[64,"北北基宜","新北市","三重區",3,25.083706,121.491544,"三重五華店"],[65,"北北基宜","新北市","三重區",4,25.060911,121.497965,"三重天台店"],[66,"北北基宜","新北市","三重區",5,25.078791,121.483176,"三重徐匯店"],[67,"北北基宜","新北市","三重區",6,25.067402,121.492656,"三重自強店"],[68,"北北基宜","新北市","三重區",7,25.072591,121.496377,"三重龍門店"],[69,"北北基宜","新北市","三重區",8,25.054141,121.49114,"集美店"],[70,"北北基宜","新北市","中和區",1,25.001604,121.481178,"中和員山店"],[71,"北北基宜","新北市","中和區",2,24.999349,121.488168,"中和建一店"],[72,"北北基宜","新北市","中和區",3,25.005281,121.49879,"福美店"],[73,"北北基宜","新北市","中和區",4,24.988318,121.509529,"中和興南店"],[74,"北北基宜","新北市","中和區",5,24.998381,121.498984,"中和連勝店"],[75,"北北基宜","新北市","中和區",6,24.997051,121.504126,"中和永華店"],[76,"北北基宜","新北市","中和區",7,24.99061,121.492472,"圓通店"],[77,"北北基宜","新北市","中和區",8,25.003485,121.468989,"德光店"],[78,"北北基宜","新北市","中和區",9,24.993088,121.504716,"景安店"],[79,"北北基宜","新北市","中和區",10,24.993166,121.522313,"自立店"],[80,"北北基宜","新北市","五股區",1,25.084577,121.438664,"成泰店"],[81,"北北基宜","新北市","五股區",2,25.101491,121.450414,"凌雲店"],[82,"北北基宜","新北市","五股區",3,25.089899,121.446396,"洲子洋店"],[83,"北北基宜","新北市","八里區",1,25.125918,121.452847,"八里2店"],[84,"北北基宜","新北市","八里區",2,25.146705,121.398105,"八里店"],[85,"北北基宜","新北市","土城區",1,24.974003,121.441181,"土城中央店"],[86,"北北基宜","新北市","土城區",2,24.987229,121.454889,"土城廣福店"],[87,"北北基宜","新北市","土城區",3,24.987335,121.463561,"土城立德店"],[88,"北北基宜","新北市","新店區",1,24.953348,121.493175,"安康2店"],[89,"北北基宜","新北市","新店區",2,24.963778,121.514865,"安康店"],[90,"北北基宜","新北市","新店區",3,24.965168,121.540385,"新店北新店"],[91,"北北基宜","新北市","新店區",4,24.97542,121.536643,"新店民族店"],[92,"北北基宜","新北市","新店區",5,24.978061,121.546478,"新店裕隆城店"],[93,"北北基宜","新北市","新莊區",1,25.04947,121.455667,"新莊幸福店"],[94,"北北基宜","新北市","新莊區",2,25.049401,121.447453,"新莊中和店"],[95,"北北基宜","新北市","新莊區",3,25.044946,121.452409,"新莊中港店"],[96,"北北基宜","新北市","新莊區",4,25.065324,121.457444,"新莊五權店"],[97,"北北基宜","新北市","新莊區",5,25.054858,121.466138,"新莊化成店"],[98,"北北基宜","新北市","新莊區",6,25.024492,121.424701,"富國店"],[99,"北北基宜","新北市","新莊區",7,25.028665,121.443714,"新莊新泰店"],[100,"北北基宜","新北市","新莊區",8,25.050679,121.454762,"昌隆店"],[101,"北北基宜","新北市","新莊區",9,25.030698,121.434171,"新莊輔大店"],[102,"北北基宜","新北市","新莊區",10,25.019366,121.42159,"新莊龍安店"],[103,"北北基宜","新北市","新莊區",11,25.016737,121.426141,"民安店"],[104,"北北基宜","新北市","板橋區",1,24.997774,121.447383,"板橋合宜店"],[105,"北北基宜","新北市","板橋區",2,25.022558,121.461213,"新海店"],[106,"北北基宜","新北市","板橋區",3,25.015211,121.479299,"板橋三民店"],[107,"北北基宜","新北市","板橋區",4,25.031139,121.47845,"民治店"],[108,"北北基宜","新北市","中和區",11,25.008482,121.471718,"板橋漢東店"],[109,"北北基宜","新北市","板橋區",5,25.024387,121.471149,"板橋莊敬店"],[110,"北北基宜","新北市","板橋區",6,25.002495,121.462778,"板橋重慶店"],[111,"北北基宜","新北市","板橋區",7,24.98522,121.42872,"板橋金門店"],[112,"北北基宜","新北市","林口區",1,25.077365,121.39401,"林口中正店"],[113,"北北基宜","新北市","林口區",2,25.073074,121.370517,"林口文化2店"],[114,"北北基宜","新北市","林口區",3,25.077347,121.37442,"林口萬家福店"],[115,"北北基宜","新北市","樹林區",1,24.947218,121.379877,"三峽大雅店"],[116,"北北基宜","新北市","樹林區",2,24.98109,121.418773,"樹林中華店"],[117,"北北基宜","新北市","樹林區",3,24.995065,121.422782,"樹保店"],[118,"北北基宜","新北市","樹林區",4,24.991119,121.42554,"樹林店"],[119,"北北基宜","新北市","永和區",1,24.996898,121.515448,"永和中正店"],[120,"北北基宜","新北市","永和區",2,25.013026,121.512466,"永和仁愛店"],[121,"北北基宜","新北市","永和區",3,24.999117,121.525428,"永和得和店"],[122,"北北基宜","新北市","永和區",4,25.002846,121.511073,"永安市場店"],[123,"北北基宜","新北市","汐止區",1,25.067315,121.662614,"汐止忠孝店"],[124,"北北基宜","新北市","汐止區",2,25.065938,121.642128,"汐止樟樹店"],[125,"北北基宜","新北市","汐止區",3,25.065323,121.634563,"汐止福德店"],[126,"北北基宜","新北市","汐止區",4,25.062469,121.650081,"遠雄汐止店"],[127,"北北基宜","新北市","泰山區",1,25.059602,121.431663,"泰山明志店"],[128,"北北基宜","新北市","泰山區",2,25.040849,121.425017,"泰山貴子店"],[129,"北北基宜","新北市","淡水區",1,25.227554,121.451902,"新埔店"],[130,"北北基宜","新北市","淡水區",2,25.177765,121.443836,"水碓店"],[131,"北北基宜","新北市","淡水區",3,25.183435,121.424248,"沙崙店"],[132,"北北基宜","新北市","淡水區",4,25.170998,121.445767,"淡水店"],[133,"北北基宜","新北市","淡水區",5,25.15628,121.45937,"淡水紅樹林店"],[134,"北北基宜","新北市","淡水區",6,25.136212,121.461775,"竹圍店"],[135,"北北基宜","新北市","深坑區",1,25.00238,121.619051,"深坑店"],[136,"北北基宜","新北市","瑞芳區",1,25.107808,121.806042,"瑞芳店"],[137,"北北基宜","新北市","蘆洲區",1,25.090766,121.459057,"蘆洲永平店"],[138,"北北基宜","新北市","蘆洲區",2,25.081892,121.464944,"蘆洲光華店"],[139,"北北基宜","新北市","蘆洲區",3,25.086202,121.479453,"蘆洲民族店"],[140,"北北基宜","新北市","蘆洲區",4,25.09102,121.473956,"蘆洲民義店"],[141,"北北基宜","新北市","蘆洲區",5,25.080223,121.462508,"蘆洲長安店"],[142,"北北基宜","新北市","金山區",1,25.221158,121.638059,"新北金山店"],[143,"北北基宜","新北市","鶯歌區",1,24.940293,121.337034,"鶯歌中正店"],[144,"北北基宜","新北市","鶯歌區",2,24.953419,121.348248,"鶯歌建國店"],[145,"桃竹苗","桃園市","中壢區",1,24.969393,121.250094,"中壢中華店"],[146,"桃竹苗","桃園市","中壢區",2,24.979225,121.250207,"內壢長春店"],[147,"桃竹苗","桃園市","中壢區",3,24.945479,121.247225,"中壢中山東店"],[148,"桃竹苗","桃園市","中壢區",4,24.971774,121.235201,"中壢南園店"],[149,"桃竹苗","桃園市","中壢區",5,24.988473,121.18115,"中壢大崙店"],[150,"桃竹苗","桃園市","中壢區",6,24.964315,121.225628,"中壢慈惠店"],[151,"桃竹苗","桃園市","中壢區",7,24.957519,121.214469,"中壢新明店"],[152,"桃竹苗","桃園市","中壢區",8,24.964952,121.261406,"中壢榮民店"],[153,"桃竹苗","桃園市","平鎮區",1,24.957513,121.205151,"中壢民族店"],[154,"桃竹苗","桃園市","中壢區",9,24.967477,121.232666,"中壢福州店"],[155,"桃竹苗","桃園市","中壢區",10,24.95448,121.225585,"中壢站前店"],[156,"桃竹苗","桃園市","中壢區",11,24.958097,121.166516,"中壢高榮店"],[157,"桃竹苗","桃園市","中壢區",12,24.974125,121.255926,"內壢忠孝店"],[158,"桃竹苗","桃園市","中壢區",13,24.970371,121.257381,"內壢莊敬店"],[159,"桃竹苗","桃園市","八德區",1,24.955845,121.26414,"新中北店"],[160,"桃竹苗","桃園市","中壢區",14,24.935675,121.234184,"龍岡店"],[161,"桃竹苗","桃園市","八德區",2,24.95939,121.296596,"廣福店"],[162,"桃竹苗","桃園市","八德區",3,24.932518,121.297325,"桃園介壽店"],[163,"桃竹苗","桃園市","八德區",4,24.96358,121.303806,"桃園八德店"],[164,"桃竹苗","桃園市","八德區",5,24.948311,121.297428,"桃園大湳店"],[165,"桃竹苗","桃園市","八德區",6,24.929238,121.286752,"桃園興豐店"],[166,"桃竹苗","桃園市","八德區",7,24.975488,121.271172,"永豐店"],[167,"北北基宜","新北市","鶯歌區",3,24.970785,121.32714,"鳳鳴店"],[168,"桃竹苗","桃園市","大園區",1,25.080825,121.238157,"桃捷A12店"],[169,"桃竹苗","桃園市","大園區",2,25.066713,121.180262,"大園大工店"],[170,"桃竹苗","桃園市","大園區",3,25.064573,121.196913,"大園店"],[171,"桃竹苗","桃園市","中壢區",15,25.004924,121.228518,"中壢大江店"],[172,"桃竹苗","桃園市","中壢區",16,25.009549,121.213874,"桃園青埔店"],[173,"桃竹苗","桃園市","大園區",4,25.074663,121.259359,"菓林店"],[174,"桃竹苗","桃園市","大溪區",1,24.901075,121.283614,"大溪崎頂店"],[175,"桃竹苗","桃園市","大溪區",2,24.881363,121.288928,"大溪店"],[176,"桃竹苗","桃園市","平鎮區",2,24.965489,121.183565,"平鎮中豐店"],[177,"桃竹苗","桃園市","平鎮區",3,24.915418,121.210411,"平鎮南勢店"],[178,"桃竹苗","桃園市","平鎮區",4,24.900296,121.209068,"平鎮山頂店"],[179,"桃竹苗","桃園市","平鎮區",5,24.951828,121.203338,"平鎮文化店"],[180,"桃竹苗","桃園市","平鎮區",6,24.951916,121.210326,"平鎮育達店"],[181,"桃竹苗","桃園市","平鎮區",7,24.921883,121.251196,"平鎮龍南店"],[182,"桃竹苗","桃園市","新屋區",1,24.972855,121.104793,"新屋中山店"],[183,"桃竹苗","桃園市","新屋區",2,24.989194,121.030546,"永安中山店"],[184,"桃竹苗","桃園市","桃園區",1,25.006847,121.303515,"桃園中正店"],[185,"桃竹苗","桃園市","桃園區",2,24.989649,121.291975,"中平店"],[186,"桃竹苗","桃園市","桃園區",3,25.015567,121.311066,"大興店"],[187,"桃竹苗","桃園市","桃園區",4,24.990689,121.310391,"桃園中華店"],[188,"桃竹苗","桃園市","桃園區",5,25.017037,121.295508,"南平店"],[189,"桃竹苗","桃園市","桃園區",6,24.98951,121.312441,"桃園大同店"],[190,"桃竹苗","桃園市","桃園區",7,25.012736,121.317062,"桃園寶山店"],[191,"桃竹苗","桃園市","桃園區",8,24.983751,121.318476,"桃鶯店"],[192,"桃竹苗","桃園市","桃園區",9,24.992475,121.299467,"桃園縣府店"],[193,"桃竹苗","桃園市","桃園區",10,24.989788,121.280049,"桃安店"],[194,"桃竹苗","桃園市","楊梅區",1,24.917682,121.184806,"埔心中興店"],[195,"桃竹苗","桃園市","楊梅區",2,24.911726,121.183287,"埔心文化店"],[196,"桃竹苗","桃園市","楊梅區",3,24.908129,121.145646,"楊梅大成店"],[197,"桃竹苗","桃園市","楊梅區",4,24.936298,121.081703,"楊梅富岡店"],[198,"桃竹苗","桃園市","楊梅區",5,24.922511,121.177341,"楊梅幼獅店"],[199,"桃竹苗","桃園市","楊梅區",6,24.906204,121.177045,"楊梅梅獅店"],[200,"桃竹苗","桃園市","楊梅區",7,24.910953,121.156358,"楊梅環東店"],[201,"桃竹苗","桃園市","楊梅區",8,24.934383,121.123024,"老飯店"],[202,"桃竹苗","桃園市","蘆竹區",1,25.039822,121.289247,"南崁忠孝西店"],[203,"桃竹苗","桃園市","蘆竹區",2,25.05023,121.291044,"南崁3店"],[204,"桃竹苗","桃園市","蘆竹區",3,25.055839,121.29811,"南崁中山店"],[205,"桃竹苗","桃園市","蘆竹區",4,25.06562,121.286667,"南崁公埔店"],[206,"桃竹苗","桃園市","龜山區",1,25.046945,121.293877,"南崁新南店"],[207,"桃竹苗","桃園市","蘆竹區",5,25.084962,121.286107,"山腳店"],[208,"桃竹苗","桃園市","蘆竹區",6,25.019719,121.265904,"桃園大竹2店"],[209,"桃竹苗","桃園市","蘆竹區",7,25.02383,121.259694,"桃園大竹店"],[210,"桃竹苗","桃園市","蘆竹區",8,25.10072,121.261349,"蘆竹海湖店"],[211,"桃竹苗","桃園市","新屋區",3,24.964934,121.151004,"富源店"],[212,"桃竹苗","桃園市","觀音區",1,25.051535,121.118022,"觀音成功店"],[213,"桃竹苗","桃園市","觀音區",2,25.036553,121.082449,"觀音甘泉店"],[214,"桃竹苗","桃園市","觀音區",3,25.047641,121.142896,"草漯店"],[215,"桃竹苗","桃園市","觀音區",4,25.012865,121.135637,"觀音新坡店"],[216,"桃竹苗","桃園市","龍潭區",1,24.873826,121.233673,"中潭店"],[217,"桃竹苗","桃園市","龍潭區",2,24.865897,121.213846,"北潭店"],[218,"桃竹苗","桃園市","龍潭區",3,24.864499,121.217122,"正潭店"],[219,"桃竹苗","桃園市","龍潭區",4,24.878425,121.211525,"百年店"],[220,"桃竹苗","桃園市","龍潭區",5,24.829413,121.192873,"龍潭渴望店"],[221,"桃竹苗","桃園市","龍潭區",6,24.848876,121.230152,"龍潭石門店"],[222,"桃竹苗","桃園市","龜山區",2,24.993592,121.336931,"中興店"],[223,"桃竹苗","桃園市","龜山區",3,25.055818,121.362679,"林口2店"],[224,"桃竹苗","桃園市","龜山區",4,25.040394,121.388044,"林口文青店"],[225,"桃竹苗","桃園市","龜山區",5,25.059921,121.368893,"林口長庚店"],[226,"桃竹苗","桃園市","龜山區",6,24.99089,121.323222,"桃園山鶯店"],[227,"桃竹苗","桃園市","龜山區",7,24.991396,121.343835,"龜山大同店"],[228,"桃竹苗","桃園市","龜山區",8,25.035256,121.302306,"龜山民生北店"],[229,"北北基宜","新北市","樹林區",5,25.017001,121.402325,"龍華店"],[230,"桃竹苗","新竹市","北區",1,24.805207,120.95251,"延平1號店"],[231,"桃竹苗","新竹市","北區",2,24.812508,120.964279,"新竹中正店"],[232,"桃竹苗","新竹市","北區",3,24.815899,120.974388,"新竹光華店"],[233,"桃竹苗","新竹市","北區",4,24.840867,120.937169,"新竹南寮店"],[234,"桃竹苗","新竹市","北區",5,24.804645,120.965328,"新竹城隍廟店"],[235,"桃竹苗","新竹市","北區",6,24.82135,120.975333,"新竹湳雅店"],[236,"桃竹苗","新竹市","東區",1,24.810185,120.9768,"巨城民生店"],[237,"桃竹苗","新竹市","東區",2,24.798364,120.997262,"清大建新店"],[238,"桃竹苗","新竹市","東區",3,24.808789,120.97389,"新竹巨城中央店"],[239,"桃竹苗","新竹市","東區",4,24.80434,120.971958,"新竹東門店"],[240,"桃竹苗","新竹市","東區",5,24.796312,120.998618,"新竹清大店"],[241,"桃竹苗","新竹市","東區",6,24.777086,121.023371,"新竹金山2店"],[242,"桃竹苗","新竹市","東區",7,24.785746,121.018322,"新竹關新店"],[243,"桃竹苗","新竹市","東區",8,24.796959,120.975767,"新竹食品店"],[244,"桃竹苗","新竹市","東區",9,24.788905,120.966723,"明湖店"],[245,"桃竹苗","新竹市","北區",7,24.799725,120.965082,"林森店"],[246,"桃竹苗","新竹市","香山區",1,24.789775,120.927927,"大庄店"],[247,"桃竹苗","新竹市","香山區",2,24.756573,120.952674,"新竹中華店"],[248,"桃竹苗","新竹市","香山區",3,24.742887,120.90589,"新竹內湖店"],[249,"桃竹苗","新竹市","香山區",4,24.796711,120.941714,"新竹牛埔店"],[250,"桃竹苗","新竹縣","北埔鄉",1,24.701695,121.057311,"新竹北埔店"],[251,"桃竹苗","新竹縣","寶山鄉",1,24.765181,120.990403,"園區寶山店"],[252,"桃竹苗","新竹縣","新埔鎮",1,24.827639,121.0806,"新竹新埔店"],[253,"桃竹苗","新竹縣","新豐鄉",1,24.866882,120.990241,"新豐尚仁店"],[254,"桃竹苗","新竹縣","新豐鄉",2,24.870839,120.995768,"新豐建興店"],[255,"桃竹苗","新竹縣","新豐鄉",3,24.899659,120.98649,"新豐新市店"],[256,"桃竹苗","新竹縣","湖口鄉",1,24.869895,121.026466,"湖口光復店"],[257,"桃竹苗","新竹縣","湖口鄉",2,24.900929,121.046893,"湖口中正2店"],[258,"桃竹苗","新竹縣","湖口鄉",3,24.902536,121.044303,"湖口中正店"],[259,"桃竹苗","新竹縣","湖口鄉",4,24.872969,121.014849,"湖口仁和店"],[260,"桃竹苗","新竹縣","湖口鄉",5,24.863348,121.026529,"湖口勝利店"],[261,"桃竹苗","新竹縣","竹北市",1,24.833899,121.010346,"竹北三民店"],[262,"桃竹苗","新竹縣","竹北市",2,24.840968,121.000161,"竹北中正店"],[263,"桃竹苗","新竹縣","竹北市",3,24.835103,121.013525,"竹北中正東店"],[264,"桃竹苗","新竹縣","竹北市",4,24.82599,121.008988,"竹北光明店"],[265,"桃竹苗","新竹縣","竹北市",5,24.822826,121.026363,"竹北勝利店"],[266,"桃竹苗","新竹縣","竹北市",6,24.818758,121.023276,"竹北成功店"],[267,"桃竹苗","新竹縣","竹北市",7,24.807744,121.033918,"竹北文興店"],[268,"桃竹苗","新竹縣","竹東鎮",1,24.7437,121.083552,"竹東2店"],[269,"桃竹苗","新竹縣","竹東鎮",2,24.767353,121.055873,"竹東二重店"],[270,"桃竹苗","新竹縣","竹東鎮",3,24.736497,121.095839,"竹東北興店"],[271,"桃竹苗","新竹縣","竹東鎮",4,24.737393,121.088906,"竹東店"],[272,"桃竹苗","新竹縣","竹東鎮",5,24.721886,121.096335,"竹東東峰店"],[273,"桃竹苗","新竹縣","芎林鄉",1,24.776791,121.078006,"新竹芎林店"],[274,"桃竹苗","苗栗縣","三義鄉",1,24.411102,120.768493,"苗栗三義店"],[275,"桃竹苗","苗栗縣","公館鄉",1,24.504871,120.827016,"苗栗公館店"],[276,"桃竹苗","苗栗縣","後龍鎮",1,24.614876,120.789785,"後龍店"],[277,"桃竹苗","苗栗縣","竹南鎮",1,24.68821,120.879272,"竹南光復店"],[278,"桃竹苗","苗栗縣","竹南鎮",2,24.687438,120.870714,"竹南博愛店"],[279,"桃竹苗","苗栗縣","竹南鎮",3,24.685421,120.878284,"竹南民族店"],[280,"桃竹苗","苗栗縣","苑裡鎮",1,24.442846,120.652344,"苗栗苑裡店"],[281,"桃竹苗","苗栗縣","苗栗市",1,24.55208,120.816012,"南苗中正店"],[282,"桃竹苗","苗栗縣","苗栗市",2,24.560583,120.818592,"苗栗府前店"],[283,"桃竹苗","苗栗縣","苗栗市",3,24.569273,120.819938,"苗栗正發店"],[284,"桃竹苗","苗栗縣","通霄鎮",1,24.489321,120.678136,"苗栗通霄店"],[285,"桃竹苗","苗栗縣","銅鑼鄉",1,24.488201,120.787424,"銅鑼中正店"],[286,"桃竹苗","苗栗縣","頭份市",1,24.693694,120.912956,"頭份建國店"],[287,"桃竹苗","苗栗縣","頭份市",2,24.683609,120.906141,"頭份中正2店"],[288,"桃竹苗","苗栗縣","頭份市",3,24.68632,120.910105,"頭份中正店"],[289,"桃竹苗","苗栗縣","頭份市",4,24.686285,120.907416,"頭份信義店"],[290,"桃竹苗","苗栗縣","頭份市",5,24.699154,120.899411,"頭份文化店"],[291,"桃竹苗","苗栗縣","頭份市",6,24.680341,120.94645,"頭份斗煥坪店"],[292,"中彰投","台中市","中區",1,24.136784,120.684927,"台中火車站店"],[293,"中彰投","台中市","北屯區",1,24.17743,120.690175,"北屯昌平店"],[294,"中彰投","台中市","南屯區",1,24.129759,120.645765,"文心秀泰店"],[295,"中彰投","台中市","后里區",1,24.3089,120.724968,"台中后里店"],[296,"中彰投","台中市","后里區",2,24.330341,120.711635,"泰安服務區南下店"],[297,"中彰投","台中市","大甲區",1,24.346788,120.620367,"大甲店"],[298,"中彰投","台中市","大里區",1,24.106451,120.689739,"大里中興店"],[299,"中彰投","台中市","大里區",2,24.115304,120.681341,"大里大明店"],[300,"中彰投","台中市","大里區",3,24.090799,120.703199,"大里成功店"],[301,"中彰投","台中市","大雅區",1,24.224963,120.648959,"台中大雅店"],[302,"中彰投","台中市","太平區",1,24.152183,120.717474,"太平樹孝店"],[303,"中彰投","台中市","東區",1,24.135994,120.687663,"台中遠雄店"],[304,"中彰投","台中市","梧棲區",1,24.255408,120.530597,"台中梧棲店"],[305,"中彰投","台中市","沙鹿區",1,24.235891,120.55893,"台中沙鹿店"],[306,"中彰投","台中市","沙鹿區",2,24.228744,120.573852,"台中靜宜店"],[307,"中彰投","台中市","清水區",1,24.27107,120.575964,"台中清水店"],[308,"中彰投","台中市","潭子區",1,24.210081,120.700808,"潭子勝利店"],[309,"中彰投","台中市","西屯區",1,24.170168,120.64493,"青海萬家福店"],[310,"中彰投","台中市","豐原區",1,24.245176,120.727388,"豐原南陽店"],[311,"中彰投","台中市","霧峰區",1,24.063755,120.698727,"台中霧峰店"],[312,"中彰投","台中市","西屯區",2,24.1821,120.592703,"台中東海店"],[313,"中彰投","彰化縣","和美鎮",1,24.111367,120.499351,"彰化和美店"],[314,"中彰投","彰化縣","彰化市",1,24.075124,120.539918,"彰化民族店"],[315,"中彰投","南投縣","南投市",1,23.900109,120.711596,"南投服務區店"],[316,"中彰投","南投縣","草屯鎮",1,23.981912,120.684466,"南投草屯店"],[317,"雲嘉南","雲林縣","斗六市",1,23.701498,120.530476,"斗六萬家福店"],[318,"雲嘉南","雲林縣","虎尾鎮",1,23.70811,120.433523,"雲林虎尾店"],[319,"雲嘉南","雲林縣","西螺鎮",1,23.788702,120.477403,"西螺服務區店"],[320,"雲嘉南","台南市","中西區",1,22.991528,120.210594,"台南青年店"],[321,"雲嘉南","台南市","中西區",2,22.997624,120.199189,"台南國華店"],[322,"雲嘉南","台南市","新市區",1,23.084114,120.295149,"台南新市店"],[323,"雲嘉南","台南市","東區",1,22.990567,120.232608,"南紡購物中心店"],[324,"雲嘉南","台南市","東區",2,22.969592,120.227382,"台南市醫店"],[325,"雲嘉南","台南市","永康區",1,23.008725,120.233514,"永康中華店"],[326,"高屏","高雄市","前鎮區",1,22.5834,120.330071,"SKM Park店"],[327,"高屏","高雄市","前鎮區",2,22.594712,120.306619,"夢時代店"],[328,"高屏","高雄市","前鎮區",3,22.604988,120.304336,"成功萬家福店"],[329,"高屏","高雄市","岡山區",1,22.77989,120.300028,"岡山樂購廣場店"],[330,"高屏","高雄市","左營區",1,22.687824,120.309228,"左營新光三越店"],[331,"高屏","高雄市","左營區",2,22.664447,120.311091,"左營裕誠店"],[332,"高屏","高雄市","左營區",3,22.709569,120.296668,"楠梓後昌店"],[333,"高屏","高雄市","楠梓區",1,22.726622,120.306501,"楠梓德賢店"],[334,"高屏","高雄市","苓雅區",1,22.612926,120.304395,"高雄大遠百店"],[335,"高屏","高雄市","三民區",1,22.639716,120.351165,"鳳山青年店"],[336,"高屏","高雄市","左營區",4,22.656121,120.306471,"博愛二店"],[337,"北北基宜","宜蘭縣","五結鄉",1,24.684847,121.797022,"宜蘭五結店"],[338,"北北基宜","宜蘭縣","冬山鄉",1,24.667242,121.767892,"冬山義成店"],[339,"北北基宜","宜蘭縣","壯圍鄉",1,24.747189,121.784159,"壯圍店"],[340,"北北基宜","宜蘭縣","宜蘭市",1,24.760675,121.753234,"宜蘭店"],[341,"北北基宜","宜蘭縣","礁溪鄉",1,24.826409,121.771724,"礁溪店"],[342,"北北基宜","宜蘭縣","羅東鎮",1,24.677758,121.767158,"羅東店"],[343,"北北基宜","宜蘭縣","蘇澳鎮",1,24.59617,121.851374,"蘇澳店"],[344,"北北基宜","宜蘭縣","頭城鎮",1,24.857425,121.825044,"頭城店"],[345,"外島","金門縣","金城鎮",1,24.434826,118.319343,"金門金城店"],[346,"外島","金門縣","金湖鎮",1,24.441409,118.415624,"山外店"]];

    const cocoBaseSpotList = COCO_346_RAW.map(row => {
        const seq = row[0];
        const code = String(seq).padStart(3, '0');
        const storeName = row[7] || ('門市 #' + code);
        return {
            id: 'coco_' + code,
            seq: seq,
            code: '#' + code,
            storeName: storeName,
            name: storeName + ' (#' + code + ')',
            region: row[1],
            city: row[2],
            district: row[3],
            distSeq: row[4],
            subname: row[2] + row[3] + ' (' + row[4] + ')',
            lat: row[5],
            lon: row[6],
            coords: Number(row[5]).toFixed(6) + ', ' + Number(row[6]).toFixed(6)
        };
    });

    let cocoSpotList = [...cocoBaseSpotList];
    let cocoRegionFilter = 'all';
    let cocoCityFilter = 'all';
    let cocoDistrictFilter = '';
    let cocoStatusFilter = 'all'; // 'all' | 'claimable' | 'cooling'
    const cocoCollapsedCities = new Set(COCO_CITY_ORDER); // 預設收合各縣市群組，保持頁面清爽流暢
    let cocoLastSearch = '';
    let cocoCurrentFilteredList = [];
    let cocoCurrentClaimableList = [];

    // 共享回報「無金盆」清單 (CoCo & 全家共用或各自管理，即時同步 Firebase)
    let cocoNoBasinMap = JSON.parse(localStorage.getItem('pikmin_coco_nobasin_map') || '{}');
    let familyNoBasinMap = JSON.parse(localStorage.getItem('pikmin_family_nobasin_map') || '{}');
    try {
        dbRef('coco_no_basin').on('value', (snap) => {
            cocoNoBasinMap = snap.val() || {};
            localStorage.setItem('pikmin_coco_nobasin_map', JSON.stringify(cocoNoBasinMap));
            if (currentMode === 'coco' && typeof window.renderCocoView === 'function') window.renderCocoView();
        });
        dbRef('family_no_basin').on('value', (snap) => {
            familyNoBasinMap = snap.val() || {};
            localStorage.setItem('pikmin_family_nobasin_map', JSON.stringify(familyNoBasinMap));
            if (currentMode === 'family' && typeof window.renderFamilyView === 'function') window.renderFamilyView();
        });
    } catch (e) {}

    window.toggleCocoNoBasin = function(spotId, e) {
        if (e && e.stopPropagation) e.stopPropagation();
        if (!requireApproved('回報無盆')) return;
        const isMarked = !!cocoNoBasinMap[spotId];
        if (!isMarked) {
            const spot = cocoSpotList.find(s => s.id === spotId);
            const label = spot ? spot.storeName : spotId;
            if (!confirm(`確定要回報「${label}」沒有金盆嗎？\n回報後，複製座標與批次領取時都會自動排除此地點。`)) return;
            cocoNoBasinMap[spotId] = true;
            localStorage.setItem('pikmin_coco_nobasin_map', JSON.stringify(cocoNoBasinMap));
            try { dbRef('coco_no_basin/' + spotId).set(true); } catch (err) {}
        } else {
            delete cocoNoBasinMap[spotId];
            localStorage.setItem('pikmin_coco_nobasin_map', JSON.stringify(cocoNoBasinMap));
            try { dbRef('coco_no_basin/' + spotId).remove(); } catch (err) {}
        }
        renderCocoView();
    };

    window.toggleFamilyNoBasin = function(spotId, e) {
        if (e && e.stopPropagation) e.stopPropagation();
        if (!requireApproved('回報無盆')) return;
        const isMarked = !!familyNoBasinMap[spotId];
        if (!isMarked) {
            const spot = familySpotList.find(s => s.id === spotId);
            const label = spot ? spot.storeName : spotId;
            if (!confirm(`確定要回報「${label}」沒有金盆嗎？\n回報後，複製座標與批次領取時都會自動排除此地點。`)) return;
            familyNoBasinMap[spotId] = true;
            localStorage.setItem('pikmin_family_nobasin_map', JSON.stringify(familyNoBasinMap));
            try { dbRef('family_no_basin/' + spotId).set(true); } catch (err) {}
        } else {
            delete familyNoBasinMap[spotId];
            localStorage.setItem('pikmin_family_nobasin_map', JSON.stringify(familyNoBasinMap));
            try { dbRef('family_no_basin/' + spotId).remove(); } catch (err) {}
        }
        renderFamilyView();
    };

    function getCocoLastMap() {
        try {
            return JSON.parse(localStorage.getItem('pikmin_coco_last_map') || '{}');
        } catch (e) {
            return {};
        }
    }

    function saveCocoLastMap(mapObj, changedObj = null) {
        try {
            localStorage.setItem('pikmin_coco_last_map', JSON.stringify(mapObj));
            if (typeof currentSyncId !== 'undefined' && currentSyncId && changedObj) {
                dbRef('user_coco_last/' + currentSyncId).update(changedObj);
            }
        } catch (e) {}
    }

    function getTodayDateString() {
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    function getCocoSpotStatus(spot, lastMap, todayZeroMs, isEventEnded, hasEventStarted) {
        const isNoBasin = !!cocoNoBasinMap[spot.id];
        const lastStr = lastMap[spot.id] || '';
        let isClaimable = false;
        let isCooling = false;
        let nextDate = null;
        let nextStr = '';
        let nextShortStr = '';
        let daysToWait = 0;

        if (!isNoBasin && !isEventEnded && hasEventStarted) {
            if (!lastStr) {
                isClaimable = true;
            } else {
                const lastDate = new Date(lastStr + 'T00:00:00');
                if (!isNaN(lastDate.getTime())) {
                    nextDate = new Date(lastDate.getTime() + COCO_COOLDOWN_DAYS * 86400000);
                    if (nextDate.getTime() <= todayZeroMs) {
                        isClaimable = true;
                    } else {
                        isCooling = true;
                        daysToWait = Math.ceil((nextDate.getTime() - todayZeroMs) / 86400000);
                        const mm = String(nextDate.getMonth() + 1).padStart(2, '0');
                        const dd = String(nextDate.getDate()).padStart(2, '0');
                        nextStr = `${nextDate.getFullYear()}/${mm}/${dd}`;
                        nextShortStr = `${mm}/${dd}`;
                    }
                } else {
                    isClaimable = true;
                }
            }
        }
        return {
            isNoBasin,
            lastStr,
            isClaimable,
            isCooling,
            nextDate,
            nextStr,
            nextShortStr,
            daysToWait
        };
    }

    window.setCocoRegionFilter = function(region) {
        cocoRegionFilter = region || 'all';
        cocoCityFilter = 'all';
        cocoDistrictFilter = '';
        const distEl = document.getElementById('coco-district-select');
        if (distEl) distEl.value = '';
        renderCocoView();
    };

    window.setCocoCityFilter = function(city) {
        if (cocoCityFilter === city && city !== 'all') {
            cocoCityFilter = 'all';
        } else {
            cocoCityFilter = city || 'all';
            if (cocoCityFilter !== 'all') {
                cocoCollapsedCities.delete(cocoCityFilter);
            }
        }
        cocoDistrictFilter = '';
        const distEl = document.getElementById('coco-district-select');
        if (distEl) distEl.value = '';
        renderCocoView();
    };

    window.onCocoDistrictChange = function(dist) {
        cocoDistrictFilter = dist || '';
        if (cocoDistrictFilter) {
            cocoSpotList.forEach(s => {
                if (s.district === cocoDistrictFilter) cocoCollapsedCities.delete(s.city);
            });
        }
        renderCocoView();
    };

    window.setCocoStatusFilter = function(status) {
        cocoStatusFilter = status || 'all';
        renderCocoView();
    };

    window.toggleCocoCityGroup = function(city) {
        if (cocoCollapsedCities.has(city)) {
            cocoCollapsedCities.delete(city);
        } else {
            cocoCollapsedCities.add(city);
        }
        renderCocoView();
    };

    window.expandAllCocoCities = function() {
        cocoCollapsedCities.clear();
        renderCocoView();
    };

    window.collapseAllCocoCities = function() {
        COCO_CITY_ORDER.forEach(c => cocoCollapsedCities.add(c));
        renderCocoView();
    };

    window.markCocoSpotClaimed = function(spotId, e) {
        if (e && e.stopPropagation) e.stopPropagation();
        const todayStr = getTodayDateString();
        const map = getCocoLastMap();
        map[spotId] = todayStr;
        saveCocoLastMap(map, { [spotId]: todayStr });
        renderCocoView();
    };

    window.unmarkCocoSpotClaimed = function(spotId, e) {
        if (e && e.stopPropagation) e.stopPropagation();
        const map = getCocoLastMap();
        delete map[spotId];
        saveCocoLastMap(map, { [spotId]: null });
        renderCocoView();
    };

    window.markCocoGroupClaimed = function(scopeType, scopeVal1, scopeVal2, e) {
        if (e && e.stopPropagation) e.stopPropagation();
        const todayStr = getTodayDateString();
        const map = getCocoLastMap();
        const changed = {};
        let targets = [];

        if (scopeType === 'region') {
            targets = cocoSpotList.filter(s => s.region === scopeVal1 && !cocoNoBasinMap[s.id]);
        } else if (scopeType === 'city') {
            targets = cocoSpotList.filter(s => s.city === scopeVal1 && !cocoNoBasinMap[s.id]);
        } else if (scopeType === 'district') {
            targets = cocoSpotList.filter(s => s.city === scopeVal1 && s.district === scopeVal2 && !cocoNoBasinMap[s.id]);
        } else if (scopeType === 'filtered') {
            targets = (cocoCurrentFilteredList || []).filter(s => !cocoNoBasinMap[s.id]);
        }

        if (targets.length === 0) return;
        targets.forEach(s => {
            map[s.id] = todayStr;
            changed[s.id] = todayStr;
        });
        saveCocoLastMap(map, changed);
        renderCocoView();
    };

    window.resetCocoScopeClaimed = function() {
        const targets = cocoCurrentFilteredList || [];
        if (targets.length === 0) return;
        const scopeLabel = cocoCityFilter !== 'all'
            ? cocoCityFilter
            : (cocoRegionFilter !== 'all' ? cocoRegionFilter + '地區' : '全部 346 處');
        if (!confirm(`確定要重設「${scopeLabel}」(共 ${targets.length} 處) 的已領取紀錄嗎？`)) return;

        const map = getCocoLastMap();
        const changed = {};
        targets.forEach(s => {
            delete map[s.id];
            changed[s.id] = null;
        });
        saveCocoLastMap(map, changed);
        renderCocoView();
    };

    window.copyCocoCoordsByGroup = function(scopeType, scopeVal1, scopeVal2, btn, e) {
        if (e && e.stopPropagation) e.stopPropagation();
        let targets = [];
        if (scopeType === 'region') {
            targets = cocoSpotList.filter(s => s.region === scopeVal1 && !cocoNoBasinMap[s.id]);
        } else if (scopeType === 'city') {
            targets = cocoSpotList.filter(s => s.city === scopeVal1 && !cocoNoBasinMap[s.id]);
        } else if (scopeType === 'district') {
            targets = cocoSpotList.filter(s => s.city === scopeVal1 && s.district === scopeVal2 && !cocoNoBasinMap[s.id]);
        } else if (scopeType === 'claimable') {
            targets = (cocoCurrentClaimableList || []).filter(s => !cocoNoBasinMap[s.id]);
        } else if (scopeType === 'filtered') {
            targets = (cocoCurrentFilteredList || []).filter(s => !cocoNoBasinMap[s.id]);
        }

        if (!targets || targets.length === 0) {
            alert('目前範圍內沒有可複製的有效金盆座標（已自動排除回報無金盆的地點）！');
            return;
        }
        const lines = targets.map(s => normalizeCoords(s.coords));

        const origHtml = btn ? btn.innerHTML : '';
        navigator.clipboard.writeText(lines.join('\n')).then(() => {
            if (btn) {
                btn.innerHTML = `✅ 已複製 ${lines.length} 筆`;
                setTimeout(() => { btn.innerHTML = origHtml; }, 1600);
            }
        }).catch(() => alert('複製失敗，請手動複製。'));
    };

    window.renderCocoView = function() {
        const container = document.getElementById('coco-list-container');
        if (!container) return;

        const nowMs = Date.now();
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayZeroMs = today.getTime();

        const startDate = new Date(COCO_START_DATE + 'T00:00:00');
        const endDate = new Date(COCO_END_DATE + 'T23:59:59');
        const hasEventStarted = nowMs >= startDate.getTime();
        const isEventEnded = nowMs > endDate.getTime();
        const daysLeft = !isEventEnded && hasEventStarted ? Math.ceil((endDate.getTime() - nowMs) / 86400000) : null;
        const daysUntilStart = !hasEventStarted ? Math.ceil((startDate.getTime() - todayZeroMs) / 86400000) : null;

        const heroCdEl = document.getElementById('coco-hero-countdown');
        if (heroCdEl) {
            if (isEventEnded) {
                heroCdEl.textContent = '📦 活動已結束';
                heroCdEl.style.background = '#64748b';
            } else if (!hasEventStarted) {
                heroCdEl.textContent = `🔜 距開跑 ${daysUntilStart} 天`;
                heroCdEl.style.background = '#d97706';
            } else if (daysLeft !== null && daysLeft <= 3) {
                heroCdEl.textContent = `🔥 最後 ${daysLeft} 天！`;
                heroCdEl.style.background = '#dc2626';
            } else {
                heroCdEl.textContent = `⏳ 進行中 (剩 ${daysLeft} 天)`;
                heroCdEl.style.background = '#ea580c';
            }
        }

        const lastMap = getCocoLastMap();
        cocoSpotList.forEach(spot => {
            spot._status = getCocoSpotStatus(spot, lastMap, todayZeroMs, isEventEnded, hasEventStarted);
        });

        // 1. 渲染地區分類膠囊列 (#coco-region-tabs)
        const regionTabsEl = document.getElementById('coco-region-tabs');
        if (regionTabsEl) {
            const regCounts = {};
            const regClaimable = {};
            COCO_REGION_ORDER.forEach(r => { regCounts[r] = 0; regClaimable[r] = 0; });
            cocoSpotList.forEach(s => {
                regCounts[s.region] = (regCounts[s.region] || 0) + 1;
                if (s._status.isClaimable) {
                    regClaimable[s.region] = (regClaimable[s.region] || 0) + 1;
                }
            });

            let regHtml = `
                <button type="button" class="coco-region-pill ${cocoRegionFilter === 'all' ? 'active' : ''}" onclick="setCocoRegionFilter('all')">
                    <span>🌏 全部地區</span>
                    <span style="opacity:0.85; font-size:11px;">(346)</span>
                </button>
            `;
            COCO_REGION_ORDER.forEach(reg => {
                const meta = COCO_REGION_META[reg] || { icon: '📍', label: reg };
                const cnt = regCounts[reg] || 0;
                const clm = regClaimable[reg] || 0;
                const isAct = cocoRegionFilter === reg;
                const doneMark = (cnt > 0 && clm === 0 && !isEventEnded && hasEventStarted) ? ' ✓' : '';
                regHtml += `
                    <button type="button" class="coco-region-pill ${isAct ? 'active' : ''}" onclick="setCocoRegionFilter('${reg}')">
                        <span>${meta.icon} ${meta.label}</span>
                        <span style="font-size:11px; opacity:0.9;">(${cnt}${doneMark})</span>
                    </button>
                `;
            });
            regionTabsEl.innerHTML = regHtml;
        }

        const regionPool = cocoRegionFilter === 'all'
            ? cocoSpotList
            : cocoSpotList.filter(s => s.region === cocoRegionFilter);

        // 2. 渲染各縣市分類膠囊列 (#coco-city-pills)
        const cityPillsEl = document.getElementById('coco-city-pills');
        if (cityPillsEl) {
            const cityCounts = {};
            const cityClaimable = {};
            regionPool.forEach(s => {
                cityCounts[s.city] = (cityCounts[s.city] || 0) + 1;
                if (s._status.isClaimable) {
                    cityClaimable[s.city] = (cityClaimable[s.city] || 0) + 1;
                }
            });

            const availableCities = COCO_CITY_ORDER.filter(c => cityCounts[c] > 0);
            let cityHtml = `
                <button type="button" class="coco-city-pill ${cocoCityFilter === 'all' ? 'active' : ''}" onclick="setCocoCityFilter('all')">
                    <span>全部縣市 (${regionPool.length})</span>
                </button>
            `;
            availableCities.forEach(city => {
                const cnt = cityCounts[city];
                const clm = cityClaimable[city] || 0;
                const isAct = cocoCityFilter === city;
                const allDone = (cnt > 0 && clm === 0 && !isEventEnded && hasEventStarted);
                cityHtml += `
                    <button type="button" class="coco-city-pill ${isAct ? 'active' : ''}" onclick="setCocoCityFilter('${city}')">
                        <span>${city}</span>
                        <span style="font-size:11px; color:${allDone ? '#16a34a' : (isAct ? '#9a3412' : '#64748b')}; font-weight:800;">${allDone ? '✓' : cnt}</span>
                    </button>
                `;
            });
            cityPillsEl.innerHTML = cityHtml;
        }

        const cityPool = cocoCityFilter === 'all'
            ? regionPool
            : regionPool.filter(s => s.city === cocoCityFilter);

        // 3. 更新行政區下拉選單 (#coco-district-select)
        const distSelectEl = document.getElementById('coco-district-select');
        if (distSelectEl) {
            const distMap = {};
            cityPool.forEach(s => {
                const dKey = cocoCityFilter === 'all' ? `${s.city} - ${s.district}` : s.district;
                if (!distMap[s.district]) distMap[s.district] = { label: dKey, count: 0 };
                distMap[s.district].count++;
            });
            const distKeys = Object.keys(distMap);
            if (cocoDistrictFilter && !distMap[cocoDistrictFilter]) {
                cocoDistrictFilter = '';
            }
            distSelectEl.innerHTML = '<option value="">📌 全部行政區 (' + cityPool.length + '處)</option>' +
                distKeys.map(d => `<option value="${escapeHtml(d)}" ${cocoDistrictFilter === d ? 'selected' : ''}>${escapeHtml(distMap[d].label)} (${distMap[d].count}處)</option>`).join('');
        }

        let baseFiltered = cocoDistrictFilter
            ? cityPool.filter(s => s.district === cocoDistrictFilter)
            : [...cityPool];

        const searchRaw = (document.getElementById('coco-search-input')?.value || '').trim();
        if (searchRaw !== cocoLastSearch) {
            cocoLastSearch = searchRaw;
            if (searchRaw) baseFiltered.forEach(s => cocoCollapsedCities.delete(s.city));
        }
        let gpsCenter = null;
        if (searchRaw) {
            const coordMatch = searchRaw.match(/^\s*(-?\d+(?:\.\d+)?)\s*[,，\s]\s*(-?\d+(?:\.\d+)?)\s*$/);
            if (coordMatch) {
                const sLat = parseFloat(coordMatch[1]);
                const sLon = parseFloat(coordMatch[2]);
                if (!isNaN(sLat) && !isNaN(sLon) && Math.abs(sLat) <= 90 && Math.abs(sLon) <= 180) {
                    gpsCenter = { lat: sLat, lon: sLon };
                }
            }
            if (gpsCenter) {
                baseFiltered.forEach(s => {
                    s._distKm = getDistanceFromLatLonInKm(gpsCenter.lat, gpsCenter.lon, s.lat, s.lon);
                });
                baseFiltered.sort((a, b) => (a._distKm || 0) - (b._distKm || 0));
            } else {
                const kw = toTW(searchRaw).toLowerCase();
                baseFiltered = baseFiltered.filter(s =>
                    s.name.toLowerCase().includes(kw) ||
                    s.code.toLowerCase().includes(kw) ||
                    (s.storeName && s.storeName.toLowerCase().includes(kw)) ||
                    s.city.toLowerCase().includes(kw) ||
                    s.district.toLowerCase().includes(kw) ||
                    s.subname.toLowerCase().includes(kw) ||
                    s.coords.includes(kw)
                );
            }
        } else {
            baseFiltered.forEach(s => { delete s._distKm; });
        }

        let claimableList = [];
        let coolingList = [];
        let earliestNextDate = null;
        let earliestNextShort = '';

        baseFiltered.forEach(s => {
            if (s._status.isClaimable) {
                claimableList.push(s);
            } else if (s._status.isCooling) {
                coolingList.push(s);
                if (s._status.nextDate && (!earliestNextDate || s._status.nextDate < earliestNextDate)) {
                    earliestNextDate = s._status.nextDate;
                    earliestNextShort = s._status.nextShortStr;
                }
            }
        });
        cocoCurrentClaimableList = claimableList;

        const bentoEl = document.getElementById('coco-bento-dashboard');
        if (bentoEl) {
            const doneCount = coolingList.length;
            const pct = baseFiltered.length > 0 ? Math.round((doneCount / baseFiltered.length) * 100) : 0;
            bentoEl.innerHTML = `
                <button type="button" class="gb-bento-card ${cocoStatusFilter === 'all' ? 'active-all' : ''}" onclick="setCocoStatusFilter('all')">
                    <div style="display:flex; justify-content:space-between; align-items:center; width:100%; gap:2px;">
                        <span style="font-size:11.5px; font-weight:800; opacity:0.9; white-space:nowrap;">🧋 總覽</span>
                        <span style="font-size:10px; font-weight:800; opacity:0.8; white-space:nowrap;">${pct}%</span>
                    </div>
                    <div style="font-size:19px; font-weight:900; line-height:1.15; margin-top:2px; white-space:nowrap;">${baseFiltered.length}<span style="font-size:11px; font-weight:700; opacity:0.8; margin-left:2px;">處</span></div>
                </button>
                <button type="button" class="gb-bento-card ${cocoStatusFilter === 'claimable' ? 'active-limited' : ''}" onclick="setCocoStatusFilter('claimable')">
                    <div style="display:flex; justify-content:space-between; align-items:center; width:100%; gap:2px;">
                        <span style="font-size:11.5px; font-weight:800; color:#c2410c; white-space:nowrap;">🎁 今日可領</span>
                    </div>
                    <div style="font-size:19px; font-weight:900; color:#15803d; line-height:1.15; margin-top:2px; white-space:nowrap;">${claimableList.length}<span style="font-size:11px; font-weight:700; margin-left:2px;">處</span></div>
                </button>
                <button type="button" class="gb-bento-card ${cocoStatusFilter === 'cooling' ? 'active-permanent' : ''}" onclick="setCocoStatusFilter('cooling')">
                    <div style="display:flex; justify-content:space-between; align-items:center; width:100%; gap:2px;">
                        <span style="font-size:11.5px; font-weight:800; color:#0369a1; white-space:nowrap;">⏳ 冷卻中</span>
                        ${earliestNextShort ? `<span style="font-size:9.5px; color:#0369a1; font-weight:800; white-space:nowrap;">${earliestNextShort}</span>` : ''}
                    </div>
                    <div style="font-size:19px; font-weight:900; color:#0c4a6e; line-height:1.15; margin-top:2px; white-space:nowrap;">${coolingList.length}<span style="font-size:11px; font-weight:700; margin-left:2px;">處</span></div>
                </button>
            `;
        }

        let finalFiltered = baseFiltered;
        if (cocoStatusFilter === 'claimable') {
            finalFiltered = baseFiltered.filter(s => s._status.isClaimable);
        } else if (cocoStatusFilter === 'cooling') {
            finalFiltered = baseFiltered.filter(s => s._status.isCooling);
        }
        cocoCurrentFilteredList = finalFiltered;

        const summaryTextEl = document.getElementById('coco-filter-summary-text');
        if (summaryTextEl) {
            const scopeDesc = [
                cocoRegionFilter === 'all' ? '全台' : cocoRegionFilter,
                cocoCityFilter === 'all' ? '' : cocoCityFilter,
                cocoDistrictFilter || ''
            ].filter(Boolean).join(' · ');
            const cValidCnt = finalFiltered.filter(s => !s._status.isNoBasin).length;
            const cNoBasinCnt = finalFiltered.length - cValidCnt;
            summaryTextEl.textContent = `目前顯示：${scopeDesc} (${finalFiltered.length} 處${cNoBasinCnt > 0 ? `，已排除無盆 ${cNoBasinCnt} 處` : ''})`;
        }

        const toolbarEl = document.getElementById('coco-toolbar-actions');
        if (toolbarEl) {
            toolbarEl.innerHTML = `
                <div style="display:flex; gap:5px; flex-wrap:wrap; align-items:center;">
                    <button type="button" onclick="expandAllCocoCities()" style="background:#f8fafc; color:#334155; border:1px solid #cbd5e1; border-radius:8px; padding:5px 9px; font-size:11.5px; font-weight:800; cursor:pointer;">📂 全展開</button>
                    <button type="button" onclick="collapseAllCocoCities()" style="background:#f8fafc; color:#64748b; border:1px solid #cbd5e1; border-radius:8px; padding:5px 9px; font-size:11.5px; font-weight:800; cursor:pointer;">📁 全折疊</button>
                    <button type="button" onclick="openSpotOverrideModal('coco', '', event)" style="background:#fff7ed; color:#c2410c; border:1px solid #fdba74; border-radius:8px; padding:5px 9px; font-size:11.5px; font-weight:800; cursor:pointer;" title="雲端新增或恢復已移除的 CoCo 店點（免推送即時生效）">➕ 新增店點</button>
                </div>
                <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
                    ${claimableList.length > 0 ? `
                        <button type="button" onclick="copyCocoCoordsByGroup('claimable', '', '', this, event)" style="background:linear-gradient(135deg,#f59e0b,#d97706); color:#fff; border:none; border-radius:8px; padding:5px 10px; font-size:11.5px; font-weight:800; cursor:pointer; box-shadow:0 2px 6px rgba(217,119,6,0.25);">
                            📋 複製可領座標 (${claimableList.length})
                        </button>
                    ` : ''}
                    <button type="button" onclick="copyCocoCoordsByGroup('filtered', '', '', this, event)" style="background:#eff6ff; color:#1d4ed8; border:1px solid #bfdbfe; border-radius:8px; padding:5px 10px; font-size:11.5px; font-weight:800; cursor:pointer;">
                        📋 複製目前座標 (${finalFiltered.filter(s => !s._status.isNoBasin).length})
                    </button>
                    ${claimableList.length > 0 ? `
                        <button type="button" onclick="markCocoGroupClaimed('filtered', '', '', event)" style="background:linear-gradient(135deg,#10b981,#059669); color:#fff; border:none; border-radius:8px; padding:5px 10px; font-size:11.5px; font-weight:800; cursor:pointer; box-shadow:0 2px 6px rgba(16,185,129,0.25);">
                            🎁 範圍全設今日已領 (${claimableList.length})
                        </button>
                    ` : ''}
                    ${coolingList.length > 0 ? `
                        <button type="button" onclick="resetCocoScopeClaimed()" style="background:#fef2f2; color:#dc2626; border:1px solid #fca5a5; border-radius:8px; padding:5px 9px; font-size:11.5px; font-weight:700; cursor:pointer;">
                            ↺ 重設已領
                        </button>
                    ` : ''}
                </div>
            `;
        }

        const emptyEl = document.getElementById('coco-empty-state');
        container.innerHTML = '';
        if (finalFiltered.length === 0) {
            if (emptyEl) emptyEl.style.display = 'block';
            return;
        }
        if (emptyEl) emptyEl.style.display = 'none';

        const renderSpotCard = (spot) => {
            const st = spot._status;
            const card = document.createElement('div');
            card.className = `coco-spot-card ${st.isNoBasin ? 'is-nobasin' : (st.isClaimable ? 'is-claimable' : (st.isCooling ? 'is-cooling' : ''))}`;

            let distBadge = '';
            if (spot._distKm !== undefined) {
                const distText = spot._distKm < 1 ? (spot._distKm * 1000).toFixed(0) + ' m' : spot._distKm.toFixed(1) + ' km';
                distBadge = `<span style="background:#d1fae5; color:#065f46; border:1px solid #6ee7b7; font-size:10.5px; font-weight:800; padding:1.5px 6px; border-radius:999px;">📏 ${distText}</span>`;
            }

            let statusRowHtml = '';
            if (st.isNoBasin) {
                statusRowHtml = `
                    <div style="display:flex; gap:4px; align-items:center;">
                        <div style="flex:1; min-width:0; background:#fee2e2; color:#b91c1c; border:1px solid #fca5a5; font-size:10.5px; font-weight:800; padding:4px 4px; border-radius:6px; text-align:center; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                            🚫 已回報無金盆 (複製已排除)
                        </div>
                        <button type="button" onclick="toggleCocoNoBasin('${spot.id}', event)" title="恢復為正常金盆點位" style="background:#fff; color:#dc2626; border:1px solid #fca5a5; border-radius:6px; padding:4px 6px; font-size:10.5px; font-weight:800; cursor:pointer; white-space:nowrap; flex-shrink:0;">
                            ↺ 恢復
                        </button>
                    </div>
                `;
            } else if (isEventEnded) {
                statusRowHtml = `<div style="background:#f1f5f9; color:#64748b; font-size:11px; font-weight:700; padding:4px 6px; border-radius:6px; text-align:center;">📦 活動已結束</div>`;
            } else if (!hasEventStarted) {
                statusRowHtml = `<div style="background:#fef3c7; color:#b45309; font-size:11px; font-weight:700; padding:4px 6px; border-radius:6px; text-align:center;">🔜 11/05 活動開跑</div>`;
            } else if (st.isClaimable) {
                statusRowHtml = `
                    <div style="display:flex; gap:4px; align-items:center;">
                        <div style="flex:1; min-width:0; background:#dcfce7; color:#15803d; border:1px solid #86efac; font-size:10.5px; font-weight:800; padding:4px 4px; border-radius:6px; text-align:center; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                            ✅ 可領${st.lastStr ? ` (${st.lastStr.substring(5).replace('-','/')})` : ''}
                        </div>
                        <button type="button" onclick="markCocoSpotClaimed('${spot.id}', event)" style="background:linear-gradient(135deg,#22c55e,#16a34a); color:#fff; border:none; border-radius:6px; padding:4px 7px; font-size:10.5px; font-weight:800; cursor:pointer; white-space:nowrap; flex-shrink:0; box-shadow:0 1px 3px rgba(22,163,74,0.25);">
                            🎁 領取
                        </button>
                    </div>
                `;
            } else {
                statusRowHtml = `
                    <div style="display:flex; gap:4px; align-items:center;">
                        <div style="flex:1; min-width:0; background:#e0f2fe; color:#0369a1; border:1px solid #bae6fd; font-size:10.5px; font-weight:800; padding:4px 4px; border-radius:6px; text-align:center; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                            ⏳ ${st.nextShortStr} (${st.daysToWait}天)
                        </div>
                        <button type="button" onclick="unmarkCocoSpotClaimed('${spot.id}', event)" title="取消已領狀態" style="background:#f8fafc; color:#64748b; border:1px solid #cbd5e1; border-radius:6px; padding:4px 6px; font-size:10.5px; font-weight:700; cursor:pointer; white-space:nowrap; flex-shrink:0;">
                            ↺
                        </button>
                    </div>
                `;
            }

            card.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; gap:4px; min-width:0;">
                    <div style="display:flex; align-items:center; gap:4px; min-width:0; overflow:hidden;">
                        <span style="font-size:11px; font-weight:800; color:#ea580c; background:#ffedd5; border:1px solid #fed7aa; padding:1px 4.5px; border-radius:4px; flex-shrink:0;">${escapeHtml(spot.code)}</span>
                        <span style="font-size:12.5px; font-weight:900; color:${st.isNoBasin ? '#991b1b; text-decoration:line-through' : '#1e293b'}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${escapeHtml(spot.storeName)}">🧋 ${escapeHtml(spot.storeName)}</span>
                    </div>
                    <span style="background:#fff7ed; color:#c2410c; border:1px solid #fed7aa; font-size:10px; font-weight:800; padding:1px 5px; border-radius:999px; white-space:nowrap; flex-shrink:0;">📍 ${escapeHtml(spot.district)}</span>
                </div>
                ${distBadge ? `<div>${distBadge}</div>` : ''}
                <div style="font-family:monospace; font-size:10.5px; color:#475569; background:#f8fafc; padding:3px 5px; border-radius:6px; border:1px solid #f1f5f9; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                    🌐 ${spot.coords}
                </div>
                ${statusRowHtml}
                <div style="display:flex; gap:4px; margin-top:1px;">
                    <button type="button" class="btn-sm btn-default" style="flex:1; min-width:0; background:#eff6ff; color:#1d4ed8; border:1px solid #bfdbfe; font-weight:800; padding:4px 3px; font-size:10.5px; white-space:nowrap;" onclick="copyCoords('${spot.coords}', this)">📍 座標</button>
                    <button type="button" class="btn-sm btn-default" style="flex:1; min-width:0; background:#f0fdf4; color:#15803d; border:1px solid #bbf7d0; font-weight:800; padding:4px 3px; font-size:10.5px; white-space:nowrap;" onclick="goToMapCoords('${spot.coords}')">🗺️ 地圖</button>
                    <button type="button" class="btn-sm btn-default" style="flex:1; min-width:0; background:${st.isNoBasin ? '#fee2e2' : '#fff1f2'}; color:#be123c; border:1px solid #fecdd3; font-weight:800; padding:4px 3px; font-size:10px; white-space:nowrap;" onclick="toggleCocoNoBasin('${spot.id}', event)" title="${st.isNoBasin ? '點擊恢復為有金盆' : '回報此處沒有金盆（複製座標時將自動略過）'}">${st.isNoBasin ? '↺ 有盆' : '🚫 無盆'}</button>
                    <button type="button" class="btn-sm btn-default" style="flex:0 0 auto; background:#f8fafc; color:#475569; border:1px solid #cbd5e1; font-weight:800; padding:4px 5px; font-size:10px; white-space:nowrap;" onclick="openSpotOverrideModal('coco', '${spot.id}', event)" title="雲端編輯店名、座標或移除此店點">✏️</button>
                </div>
            `;
            container.appendChild(card);
        };

        if (gpsCenter) {
            const hintBanner = document.createElement('div');
            hintBanner.style.cssText = 'grid-column: 1 / -1; background:#ecfdf5; border:1px solid #6ee7b7; color:#065f46; padding:8px 12px; border-radius:10px; font-size:12.5px; font-weight:800;';
            hintBanner.innerHTML = `🧭 已依您輸入的 GPS 座標 (${gpsCenter.lat.toFixed(4)}, ${gpsCenter.lon.toFixed(4)}) 由近到遠排序（共 ${finalFiltered.length} 處）`;
            container.appendChild(hintBanner);
            finalFiltered.forEach(s => renderSpotCard(s));
            return;
        }

        const regGroups = {};
        finalFiltered.forEach(s => {
            if (!regGroups[s.region]) regGroups[s.region] = [];
            regGroups[s.region].push(s);
        });

        COCO_REGION_ORDER.forEach(regName => {
            const regItems = regGroups[regName];
            if (!regItems || regItems.length === 0) return;

            const regMeta = COCO_REGION_META[regName] || { icon: '📍', label: regName, color: '#ea580c', bg: '#ffedd5', border: '#fdba74' };
            let regClaimableCount = 0;
            let regValidCount = 0;
            regItems.forEach(s => {
                if (!s._status.isNoBasin) regValidCount++;
                if (s._status.isClaimable) regClaimableCount++;
            });

            const regHeader = document.createElement('div');
            regHeader.style.cssText = 'grid-column: 1 / -1; margin-top: 8px; margin-bottom: 2px;';
            regHeader.innerHTML = `
                <div style="width:100%; background:linear-gradient(90deg, ${regMeta.bg} 0%, #ffffff 100%); border:1.5px solid ${regMeta.border}; border-left:5px solid ${regMeta.color}; color:${regMeta.color}; padding:8px 11px; border-radius:12px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:6px; box-sizing:border-box;">
                    <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; min-width:0;">
                        <span style="font-size:14.5px; font-weight:900; white-space:nowrap;">${regMeta.icon} ${regMeta.label}</span>
                        <span style="background:rgba(255,255,255,0.9); padding:1px 7px; border-radius:999px; font-size:11.5px; font-weight:900; border:1px solid ${regMeta.border}; white-space:nowrap;">${regValidCount}處</span>
                        ${regClaimableCount > 0
                            ? `<span style="background:#dcfce7; color:#15803d; border:1px solid #86efac; font-size:11px; font-weight:800; padding:1px 7px; border-radius:999px; white-space:nowrap;">🎁 可領 ${regClaimableCount}</span>`
                            : `<span style="background:#e0f2fe; color:#0369a1; border:1px solid #bae6fd; font-size:11px; font-weight:800; padding:1px 7px; border-radius:999px; white-space:nowrap;">✓ 已全領</span>`
                        }
                    </div>
                    <div style="display:flex; align-items:center; gap:5px; flex-shrink:0;">
                        ${regClaimableCount > 0 ? `
                            <button type="button" onclick="markCocoGroupClaimed('region', '${regName}', '', event)" style="background:#22c55e; color:#fff; border:none; border-radius:7px; padding:4px 8px; font-size:11px; font-weight:800; cursor:pointer; white-space:nowrap;">🎁 地區全領</button>
                        ` : ''}
                        <button type="button" onclick="copyCocoCoordsByGroup('region', '${regName}', '', this, event)" style="background:#fff; color:#334155; border:1px solid #cbd5e1; border-radius:7px; padding:4px 8px; font-size:11px; font-weight:800; cursor:pointer; white-space:nowrap;">📋 座標(${regValidCount})</button>
                    </div>
                </div>
            `;
            container.appendChild(regHeader);

            const cityMap = {};
            regItems.forEach(s => {
                if (!cityMap[s.city]) cityMap[s.city] = [];
                cityMap[s.city].push(s);
            });

            COCO_CITY_ORDER.forEach(cityName => {
                const cItems = cityMap[cityName];
                if (!cItems || cItems.length === 0) return;

                
                const isCol = cocoCollapsedCities.has(cityName);

                let cClaimable = 0;
                let cClaimed = 0;
                let cValidCount = 0;
                let cEarliestDate = null;
                let cEarliestShort = '';
                const distMap = {};

                cItems.forEach(s => {
                    if (!s._status.isNoBasin) cValidCount++;
                    if (s._status.isClaimable) cClaimable++;
                    else if (s._status.isCooling) {
                        cClaimed++;
                        if (s._status.nextDate && (!cEarliestDate || s._status.nextDate < cEarliestDate)) {
                            cEarliestDate = s._status.nextDate;
                            cEarliestShort = s._status.nextShortStr;
                        }
                    }
                    if (!distMap[s.district]) distMap[s.district] = [];
                    distMap[s.district].push(s);
                });

                const distNames = Object.keys(distMap);
                const pct = cValidCount > 0 ? Math.round((cClaimed / cValidCount) * 100) : 0;
                const isAllCityClaimed = cValidCount > 0 && cClaimed >= cValidCount && cClaimable === 0;
                const barColor = cClaimable > 0 ? 'linear-gradient(90deg, #f59e0b, #10b981)' : '#10b981';

                let statusNote = '';
                if (cClaimable > 0) {
                    statusNote = `<span style="color:#d97706; font-weight:800;">🎁 可拿 ${cClaimable}</span>`;
                } else if (cEarliestShort) {
                    statusNote = `<span style="color:#0369a1; font-weight:700;">⏳ 下次 ${cEarliestShort}</span>`;
                } else {
                    statusNote = `<span style="color:#15803d; font-weight:800;">✓ 全數已領</span>`;
                }

                const cityHeader = document.createElement('div');
                cityHeader.className = `sq-group-header ${cClaimable > 0 ? 'alert-pulse' : (isAllCityClaimed ? 'all-claimed' : '')}`;
                cityHeader.innerHTML = `
                    <div class="sq-header-top">
                        <div class="title">${isCol ? '▶' : '▼'} 🏙️ ${escapeHtml(cityName)}</div>
                        <span class="sq-count-pill">${cValidCount}處</span>
                    </div>
                    <div class="sq-progress-wrap">
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:4px; font-size:10.5px; color:#64748b; font-weight:700; white-space:nowrap;">
                            <span>已領 ${cClaimed}/${cValidCount}</span>
                            ${statusNote}
                        </div>
                        <div class="sq-progress-bar-bg">
                            <div class="sq-progress-bar-fill" style="width:${pct}%; background:${barColor};"></div>
                        </div>
                    </div>
                    <div class="sq-meta-pills">
                        <span style="font-size:10px; color:#9a3412; background:#ffedd5; padding:1px 6px; border-radius:999px; font-weight:700; border:1px solid #fdba74; white-space:nowrap;">📍 ${distNames.length}個行政區</span>
                        <span style="font-size:10px; color:#b45309; background:#fef3c7; padding:1px 5px; border-radius:999px; font-weight:700; border:1px solid #fde68a; white-space:nowrap;">⏱ 7天</span>
                    </div>
                    <div class="sq-btn-row">
                        <button type="button" class="group-claim-btn ${cClaimable === 0 ? 'claimed' : ''}" onclick="markCocoGroupClaimed('city', '${cityName}', '', event)">
                            ${cClaimable > 0 ? '🎁 全領' : '✓ 已領'}
                        </button>
                        <button type="button" class="group-claim-btn claimed" onclick="copyCocoCoordsByGroup('city', '${cityName}', '', this, event)">
                            📋 座標(${cValidCount})
                        </button>
                    </div>
                `;
                cityHeader.addEventListener('click', () => toggleCocoCityGroup(cityName));
                container.appendChild(cityHeader);

                if (!isCol) {
                    distNames.forEach(distName => {
                        const dItems = distMap[distName];
                        let dClaimable = 0;
                        let dValidCount = 0;
                        dItems.forEach(s => {
                            if (!s._status.isNoBasin) dValidCount++;
                            if (s._status.isClaimable) dClaimable++;
                        });

                        const distDivider = document.createElement('div');
                        distDivider.style.cssText = 'grid-column: 1 / -1; display:flex; align-items:center; justify-content:space-between; padding:7px 12px; margin:8px 0 2px; background:#fff7ed; border-radius:8px; border-left:4px solid #fb923c; border:1px solid #fed7aa; border-left-width:4px;';
                        distDivider.innerHTML = `
                            <div style="font-size:13px; font-weight:800; color:#9a3412; display:flex; align-items:center; gap:6px;">
                                <span>📍 ${escapeHtml(cityName)} · ${escapeHtml(distName)}</span>
                                <span style="background:#fff; color:#c2410c; border:1px solid #fdba74; font-size:11px; padding:1px 7px; border-radius:999px;">${dValidCount} 處</span>
                                ${dClaimable > 0 ? `<span style="font-size:11px; color:#15803d; font-weight:800;">(可領 ${dClaimable})</span>` : '<span style="font-size:11px; color:#0369a1;">(✓ 已領)</span>'}
                            </div>
                            <div style="display:flex; align-items:center; gap:5px;">
                                <button type="button" class="group-claim-btn ${dClaimable === 0 ? 'claimed' : ''}" onclick="markCocoGroupClaimed('district', '${cityName}', '${distName}', event)" style="padding:3px 8px; font-size:11px; margin:0; min-height:0;">
                                    ${dClaimable > 0 ? '🎁 本區全領' : '✓ 已領'}
                                </button>
                                <button type="button" class="group-claim-btn claimed" onclick="copyCocoCoordsByGroup('district', '${cityName}', '${distName}', this, event)" style="padding:3px 8px; font-size:11px; margin:0; min-height:0;">
                                    📋 座標 (${dValidCount})
                                </button>
                            </div>
                        `;
                        container.appendChild(distDivider);

                        dItems.forEach(s => renderSpotCard(s));
                    });
                }
            });
        });
    };

    // ===== Pikmin × 全家便利商店 聯名金盆專屬活動頁面模組 (台日雙國支援) =====
    const FAMILY_START_DATE = '2026-11-10';
    const FAMILY_END_DATE = '2026-12-07';
    const FAMILY_COOLDOWN_DAYS = 7;

    let familyActiveCountry = localStorage.getItem('pikmin_family_country') || 'tw'; // 'tw' | 'jp'

    // 台灣分區與縣市
    const FAMILY_TW_REGION_ORDER = ['北北基宜', '桃竹苗', '中彰投', '雲嘉南', '高屏', '花東', '外島'];
    const FAMILY_TW_REGION_META = {
        '北北基宜': { icon: '🏙️', label: '北北基宜', color: '#0284c7', bg: '#e0f2fe', border: '#7dd3fc' },
        '桃竹苗':   { icon: '🍑', label: '桃竹苗',   color: '#c2410c', bg: '#ffedd5', border: '#fdba74' },
        '中彰投':   { icon: '☀️', label: '中彰投',   color: '#b45309', bg: '#fef3c7', border: '#fcd34d' },
        '雲嘉南':   { icon: '🌾', label: '雲嘉南',   color: '#15803d', bg: '#dcfce7', border: '#86efac' },
        '高屏':     { icon: '🌊', label: '高屏',     color: '#6d28d9', bg: '#f3e8ff', border: '#d8b4fe' },
        '花東':     { icon: '⛰️', label: '花東',     color: '#0d9488', bg: '#ccfbf1', border: '#5eead4' },
        '外島':     { icon: '🏝️', label: '外島',     color: '#be123c', bg: '#ffe4e6', border: '#fda4af' }
    };
    const FAMILY_TW_CITY_ORDER = [
        '基隆市', '台北市', '新北市', '宜蘭縣',
        '桃園市', '新竹市', '新竹縣', '苗栗縣',
        '台中市', '彰化縣', '南投縣',
        '雲林縣', '嘉義市', '嘉義縣', '台南市',
        '高雄市', '屏東縣',
        '花蓮縣', '台東縣',
        '澎湖縣', '金門縣', '連江縣'
    ];

    // 日本分區 (地方) 與 47 都道府縣
    const FAMILY_JP_REGION_ORDER = ['北海道', '東北', '關東', '中部', '近畿', '中國', '四國', '九州沖繩'];
    const FAMILY_JP_REGION_META = {
        '北海道':   { icon: '❄️', label: '北海道',   color: '#0284c7', bg: '#e0f2fe', border: '#7dd3fc' },
        '東北':     { icon: '🍏', label: '東北',     color: '#15803d', bg: '#dcfce7', border: '#86efac' },
        '關東':     { icon: '🗼', label: '關東',     color: '#b91c1c', bg: '#fee2e2', border: '#fca5a5' },
        '中部':     { icon: '🗻', label: '中部',     color: '#b45309', bg: '#fef3c7', border: '#fcd34d' },
        '近畿':     { icon: '⛩️', label: '近畿',     color: '#7c3aed', bg: '#f5f3ff', border: '#ddd6fe' },
        '中國':     { icon: '🍁', label: '中國',     color: '#c2410c', bg: '#ffedd5', border: '#fdba74' },
        '四國':     { icon: '🍊', label: '四國',     color: '#d97706', bg: '#fffbeb', border: '#fde68a' },
        '九州沖繩': { icon: '🌺', label: '九州沖繩', color: '#0d9488', bg: '#ccfbf1', border: '#5eead4' }
    };
    const FAMILY_JP_CITY_ORDER = [
        '北海道',
        '青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県',
        '茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県',
        '新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県', '岐阜県', '静岡県', '愛知県',
        '三重県', '滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県',
        '鳥取県', '島根県', '岡山県', '広島県', '山口県',
        '徳島県', '香川県', '愛媛県', '高知県',
        '福岡県', '佐賀県', '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県'
    ];

    function getFamilyRegionOrder() {
        return familyActiveCountry === 'jp' ? FAMILY_JP_REGION_ORDER : FAMILY_TW_REGION_ORDER;
    }
    function getFamilyRegionMeta() {
        return familyActiveCountry === 'jp' ? FAMILY_JP_REGION_META : FAMILY_TW_REGION_META;
    }
    function getFamilyCityOrder() {
        return familyActiveCountry === 'jp' ? FAMILY_JP_CITY_ORDER : FAMILY_TW_CITY_ORDER;
    }

    // 移除店名前綴的「全家」+「分區」，保留精確店名
    function getFamilyCardDisplayName(spot) {
        if (!spot) return '';
        let name = spot.storeName || '';
        if (spot.country === 'jp' || familyActiveCountry === 'jp') {
            name = name.replace(/^ファミリーマート\s*/, '').replace(/^全家\s*/, '');
            return name || spot.storeName;
        }
        if (name.startsWith('全家')) name = name.slice(2);
        const distClean = (spot.district || '').replace(/(區|鄉|鎮|市)$/, '');
        const cityClean = (spot.city || '').replace(/(市|縣)$/, '');
        if (distClean && distClean.length >= 2 && name.startsWith(distClean) && name.length > distClean.length + 1) {
            name = name.slice(distClean.length);
        } else if (spot.district && name.startsWith(spot.district) && name.length > spot.district.length + 1) {
            name = name.slice(spot.district.length);
        } else if (cityClean && cityClean.length >= 2 && name.startsWith(cityClean) && name.length > cityClean.length + 1) {
            name = name.slice(cityClean.length);
        } else if (spot.city && name.startsWith(spot.city) && name.length > spot.city.length + 1) {
            name = name.slice(spot.city.length);
        }
        return name || spot.storeName;
    }

    const familyBaseSpotListTW = (window.FAMILY_RAW_DATA || []).map(row => {
        const seq = row[0];
        const code = String(seq).padStart(4, '0');
        const storeName = row[7] || ('全家門市 #' + code);
        return {
            id: 'fm_' + code,
            seq: seq,
            code: '#' + code,
            storeName: storeName,
            displayName: getFamilyCardDisplayName({ storeName, city: row[2], district: row[3], country: 'tw' }),
            name: storeName + ' (#' + code + ')',
            region: row[1],
            city: row[2],
            district: row[3],
            distSeq: row[4],
            subname: row[2] + row[3] + ' (' + row[4] + ')',
            lat: row[5],
            lon: row[6],
            coords: Number(row[5]).toFixed(6) + ', ' + Number(row[6]).toFixed(6),
            country: 'tw'
        };
    });

    let familyBaseSpotListJP = null;
    function getFamilyBaseSpotListJP() {
        if (!familyBaseSpotListJP && window.FAMILY_JP_RAW_DATA) {
            familyBaseSpotListJP = window.FAMILY_JP_RAW_DATA.map(row => {
                const seq = row[0];
                const code = 'JP' + String(seq).padStart(5, '0');
                const storeName = row[7] || ('ファミリーマート #' + code);
                return {
                    id: 'fm_' + code,
                    seq: seq,
                    code: '#' + code,
                    storeName: storeName,
                    displayName: getFamilyCardDisplayName({ storeName, city: row[2], district: row[3], country: 'jp' }),
                    name: storeName + ' (#' + code + ')',
                    region: row[1],
                    city: row[2],
                    district: row[3],
                    distSeq: row[4],
                    subname: row[2] + row[3] + ' (' + row[4] + ')',
                    lat: row[5],
                    lon: row[6],
                    coords: Number(row[5]).toFixed(6) + ', ' + Number(row[6]).toFixed(6),
                    country: 'jp'
                };
            });
        }
        return familyBaseSpotListJP || [];
    }

    let familySpotList = familyActiveCountry === 'jp' && window.FAMILY_JP_RAW_DATA ? [...getFamilyBaseSpotListJP()] : [...familyBaseSpotListTW];
    let familyRegionFilter = 'all';
    let familyCityFilter = 'all';
    let familyDistrictFilter = '';
    let familyStatusFilter = 'all'; // 'all' | 'claimable' | 'cooling'
    let familyCollapsedRegions = new Set(getFamilyRegionOrder()); // 預設收合各大分區
    let familyCollapsedCities = new Set(getFamilyCityOrder()); // 預設收合各縣市群組，保持頁面流暢
    let familyExpandedDistricts = new Set(); // 預設收疊各子分類 (行政區 / 市區町村)
    let familyLastSearch = '';
    let familyCurrentFilteredList = [];
    let familyCurrentClaimableList = [];

    window.toggleFamilyRegionGroup = function(region, e) {
        if (e && e.stopPropagation) e.stopPropagation();
        if (familyCollapsedRegions.has(region)) {
            familyCollapsedRegions.delete(region);
        } else {
            familyCollapsedRegions.add(region);
        }
        renderFamilyView();
    };

    window.toggleFamilyDistrictGroup = function(city, dist, e) {
        if (e && e.stopPropagation) e.stopPropagation();
        const key = `${city}__${dist}`;
        if (familyExpandedDistricts.has(key)) {
            familyExpandedDistricts.delete(key);
        } else {
            familyExpandedDistricts.add(key);
        }
        renderFamilyView();
    };

    window.switchFamilyCountry = async function(country) {
        familyActiveCountry = country;
        localStorage.setItem('pikmin_family_country', country);

        const btnTw = document.getElementById('family-country-btn-tw');
        const btnJp = document.getElementById('family-country-btn-jp');
        if (btnTw && btnJp) {
            if (country === 'jp') {
                btnJp.style.background = '#fff';
                btnJp.style.color = '#047857';
                btnJp.style.boxShadow = '0 1px 3px rgba(0,0,0,0.1)';
                btnTw.style.background = 'transparent';
                btnTw.style.color = '#64748b';
                btnTw.style.boxShadow = 'none';
            } else {
                btnTw.style.background = '#fff';
                btnTw.style.color = '#047857';
                btnTw.style.boxShadow = '0 1px 3px rgba(0,0,0,0.1)';
                btnJp.style.background = 'transparent';
                btnJp.style.color = '#64748b';
                btnJp.style.boxShadow = 'none';
            }
        }

        if (country === 'jp' && (!window.FAMILY_JP_RAW_DATA || !familyBaseSpotListJP)) {
            // 動態非同步載入日本全家資料庫
            try {
                if (!window.FAMILY_JP_RAW_DATA) {
                    await new Promise((resolve, reject) => {
                        const s = document.createElement('script');
                        s.src = 'js/family-jp-data.js?v=' + (typeof APP_VERSION !== 'undefined' ? APP_VERSION : Date.now());
                        s.onload = resolve;
                        s.onerror = reject;
                        document.body.appendChild(s);
                    });
                }
            } catch (err) {
                alert('載入日本全家資料失敗，請檢查網路連線！');
                return;
            }
        }

        familyRegionFilter = 'all';
        familyCityFilter = 'all';
        familyDistrictFilter = '';
        familyCollapsedRegions = new Set(getFamilyRegionOrder());
        familyCollapsedCities = new Set(getFamilyCityOrder());
        familyExpandedDistricts.clear();
        rebuildFamilySpotList();
        renderFamilyView();
    };

    // 雲端即時增刪改覆寫層 (CoCo & 全家，免改程式碼推送即可全網同步)
    let cocoOverridesMap = JSON.parse(localStorage.getItem('pikmin_coco_overrides_map') || '{}');
    let familyOverridesMap = JSON.parse(localStorage.getItem('pikmin_family_overrides_map') || '{}');

    function getCollabRegionByCity(city, brand) {
        if (brand === 'family') {
            if (['北海道'].includes(city)) return '北海道';
            if (['青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県'].includes(city)) return '東北';
            if (['茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県'].includes(city)) return '關東';
            if (['新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県', '岐阜県', '静岡県', '愛知県'].includes(city)) return '中部';
            if (['三重県', '滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県'].includes(city)) return '近畿';
            if (['鳥取県', '島根県', '岡山県', '広島県', '山口県'].includes(city)) return '中國';
            if (['徳島県', '香川県', '愛媛県', '高知県'].includes(city)) return '四國';
            if (['福岡県', '佐賀県', '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県'].includes(city)) return '九州沖繩';
        }
        if (['基隆市', '台北市', '新北市', '宜蘭縣'].includes(city)) return '北北基宜';
        if (['桃園市', '新竹市', '新竹縣', '苗栗縣'].includes(city)) return '桃竹苗';
        if (['台中市', '彰化縣', '南投縣'].includes(city)) return '中彰投';
        if (['雲林縣', '嘉義市', '嘉義縣', '台南市'].includes(city)) return '雲嘉南';
        if (['高雄市', '屏東縣'].includes(city)) return '高屏';
        if (['花蓮縣', '台東縣'].includes(city)) return brand === 'coco' ? '外島' : '花東';
        return '外島';
    }

    function applySpotOverrides(baseList, overridesMap, brand) {
        const result = [];
        baseList.forEach(base => {
            const ov = overridesMap && overridesMap[base.id];
            if (ov && ov.deleted) return;
            if (ov) {
                const sName = ov.storeName || base.storeName;
                const city = ov.city || base.city;
                const dist = ov.district || base.district;
                const reg = ov.region || getCollabRegionByCity(city, brand);
                const lat = ov.lat !== undefined ? parseFloat(ov.lat) : base.lat;
                const lon = ov.lon !== undefined ? parseFloat(ov.lon) : base.lon;
                const coords = ov.coords || (Number(lat).toFixed(6) + ', ' + Number(lon).toFixed(6));
                result.push({
                    ...base,
                    storeName: sName,
                    name: sName + ' (' + base.code + ')',
                    region: reg,
                    city: city,
                    district: dist,
                    subname: city + dist + ' (' + base.distSeq + ')',
                    lat: lat,
                    lon: lon,
                    coords: coords,
                    _isModified: true
                });
            } else {
                result.push({ ...base });
            }
        });
        if (overridesMap) {
            Object.keys(overridesMap).forEach(id => {
                const ov = overridesMap[id];
                if (ov && ov.isCustom && !ov.deleted) {
                    const sName = ov.storeName || '新增門市';
                    const city = ov.city || '台北市';
                    const dist = ov.district || '中正區';
                    const reg = ov.region || getCollabRegionByCity(city, brand);
                    const lat = parseFloat(ov.lat) || 25.0;
                    const lon = parseFloat(ov.lon) || 121.5;
                    const coords = ov.coords || (Number(lat).toFixed(6) + ', ' + Number(lon).toFixed(6));
                    const code = ov.code || '#新增';
                    result.push({
                        id: id,
                        seq: ov.seq || 9999,
                        code: code,
                        storeName: sName,
                        name: sName + ' (' + code + ')',
                        region: reg,
                        city: city,
                        district: dist,
                        distSeq: ov.distSeq || 99,
                        subname: city + dist + ' (新增)',
                        lat: lat,
                        lon: lon,
                        coords: coords,
                        _isCustom: true,
                        _isModified: true
                    });
                }
            });
        }
        return result;
    }

    function updateCollabTabCountBadges() {
        document.querySelectorAll('.gb-view-btn').forEach(btn => {
            const oc = btn.getAttribute('onclick') || '';
            if (oc.includes("'coco'") || btn.textContent.includes('CoCo聯名')) {
                btn.innerHTML = `🧋 CoCo聯名(${cocoSpotList.length})`;
            } else if (oc.includes("'family'") || btn.textContent.includes('全家聯名')) {
                btn.innerHTML = '🏪 全家聯名' + (typeof familyActiveCountry !== 'undefined' && familyActiveCountry === 'jp' ? '(日' + familySpotList.length + ')' : '(' + familySpotList.length + ')');
            }
        });
    }

    function rebuildCocoSpotList() {
        cocoSpotList = applySpotOverrides(cocoBaseSpotList, cocoOverridesMap, 'coco');
        updateCollabTabCountBadges();
    }

    function rebuildFamilySpotList() {
        const base = familyActiveCountry === 'jp' ? getFamilyBaseSpotListJP() : familyBaseSpotListTW;
        familySpotList = applySpotOverrides(base, familyOverridesMap, 'family');
        updateCollabTabCountBadges();
    }

    rebuildCocoSpotList();
    rebuildFamilySpotList();

    try {
        dbRef('coco_overrides').on('value', (snap) => {
            cocoOverridesMap = snap.val() || {};
            localStorage.setItem('pikmin_coco_overrides_map', JSON.stringify(cocoOverridesMap));
            rebuildCocoSpotList();
            if (currentMode === 'coco' && typeof window.renderCocoView === 'function') window.renderCocoView();
        });
        dbRef('family_overrides').on('value', (snap) => {
            familyOverridesMap = snap.val() || {};
            localStorage.setItem('pikmin_family_overrides_map', JSON.stringify(familyOverridesMap));
            rebuildFamilySpotList();
            if (currentMode === 'family' && typeof window.renderFamilyView === 'function') window.renderFamilyView();
        });
    } catch (e) {}

    window.updateSpotOverrideDistrictList = function() {
        const brand = document.getElementById('so-brand').value;
        const city = document.getElementById('so-city').value;
        const datalist = document.getElementById('so-district-datalist');
        if (!datalist) return;
        const list = brand === 'coco' ? cocoSpotList : familySpotList;
        const dists = Array.from(new Set(list.filter(s => s.city === city).map(s => s.district)));
        datalist.innerHTML = dists.map(d => `<option value="${escapeHtml(d)}">`).join('');
    };

    window.pasteSpotOverrideCoords = async function() {
        try {
            const text = await navigator.clipboard.readText();
            if (text && text.trim()) {
                document.getElementById('so-coords').value = text.trim();
            }
        } catch (e) {
            alert('無法自動讀取剪貼簿，請直接長按輸入框貼上！');
        }
    };

    function renderDeletedSpotsInModal(brand) {
        const secEl = document.getElementById('so-deleted-section');
        const listEl = document.getElementById('so-deleted-list');
        if (!secEl || !listEl) return;
        const ovMap = brand === 'coco' ? cocoOverridesMap : familyOverridesMap;
        const baseList = brand === 'coco' ? cocoBaseSpotList : (familyActiveCountry === 'jp' ? getFamilyBaseSpotListJP() : familyBaseSpotListTW);
        const deletedIds = Object.keys(ovMap || {}).filter(id => ovMap[id] && ovMap[id].deleted);
        if (deletedIds.length === 0) {
            secEl.style.display = 'none';
            return;
        }
        secEl.style.display = 'block';
        listEl.innerHTML = deletedIds.map(id => {
            const base = baseList.find(b => b.id === id);
            const ov = ovMap[id];
            const name = (ov && ov.storeName) || (base && base.storeName) || id;
            const cityDist = base ? `${base.city}${base.district}` : ((ov && ov.city ? ov.city + (ov.district || '') : ''));
            return `
                <div style="display:flex; justify-content:space-between; align-items:center; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:5px 8px; font-size:12px;">
                    <span style="font-weight:700; color:#475569;">${escapeHtml(name)} <span style="font-size:11px; color:#94a3b8;">(${escapeHtml(cityDist)})</span></span>
                    <button type="button" onclick="restoreDeletedSpotOverride('${brand}', '${id}')" style="background:#ecfdf5; color:#047857; border:1px solid #6ee7b7; border-radius:6px; padding:2px 8px; font-size:11px; font-weight:800; cursor:pointer;">↺ 恢復店點</button>
                </div>
            `;
        }).join('');
    }

    window.openSpotOverrideModal = function(brand, spotId, e) {
        if (!requireApproved('編輯')) return;
        if (e && e.stopPropagation) e.stopPropagation();
        const modal = document.getElementById('spot-override-modal');
        if (!modal) return;

        const isCoco = brand === 'coco';

        document.getElementById('so-brand').value = brand;
        document.getElementById('so-spot-id').value = spotId || '';

        const headerEl = document.getElementById('so-modal-header');
        const iconEl = document.getElementById('so-modal-icon');
        const titleEl = document.getElementById('so-modal-title');
        const citySelect = document.getElementById('so-city');
        const deleteBtn = document.getElementById('so-delete-btn');
        const restoreBtn = document.getElementById('so-restore-btn');

        citySelect.innerHTML = (isCoco ? COCO_CITY_ORDER : getFamilyCityOrder()).map(c => `<option value="${c}">${c}</option>`).join('');
        headerEl.style.background = isCoco
            ? 'linear-gradient(135deg, #f97316 0%, #d97706 100%)'
            : 'linear-gradient(135deg, #00a040 0%, #0080c6 100%)';
        iconEl.textContent = isCoco ? '🧋' : '🏪';

        const list = isCoco ? cocoSpotList : familySpotList;
        const ovMap = isCoco ? cocoOverridesMap : familyOverridesMap;
        const baseList = isCoco ? cocoBaseSpotList : (familyActiveCountry === 'jp' ? getFamilyBaseSpotListJP() : familyBaseSpotListTW);

        if (spotId) {
            const spot = list.find(s => s.id === spotId);
            if (!spot) return;
            titleEl.textContent = `編輯${isCoco ? ' CoCo ' : '全家'}店點 (${spot.code})`;
            document.getElementById('so-store-name').value = spot.storeName;
            document.getElementById('so-coords').value = spot.coords;
            citySelect.value = spot.city;
            window.updateSpotOverrideDistrictList();
            document.getElementById('so-district').value = spot.district;

            deleteBtn.style.display = 'inline-block';
            const hasBase = baseList.some(b => b.id === spotId);
            restoreBtn.style.display = (hasBase && ovMap && ovMap[spotId]) ? 'inline-block' : 'none';
            document.getElementById('so-deleted-section').style.display = 'none';
        } else {
            titleEl.textContent = `新增${isCoco ? ' CoCo ' : '全家'}店點`;
            document.getElementById('so-store-name').value = '';
            document.getElementById('so-coords').value = '';
            const curCity = isCoco ? cocoCityFilter : familyCityFilter;
            const curDist = isCoco ? cocoDistrictFilter : familyDistrictFilter;
            citySelect.value = (curCity && curCity !== 'all') ? curCity : '台北市';
            window.updateSpotOverrideDistrictList();
            document.getElementById('so-district').value = curDist || '';

            deleteBtn.style.display = 'none';
            restoreBtn.style.display = 'none';
            renderDeletedSpotsInModal(brand);
        }

        modal.style.display = 'flex';
    };

    window.saveSpotOverride = function(e) {
        if (!requireApproved('編輯')) return;
        if (e) e.preventDefault();
        const brand = document.getElementById('so-brand').value;
        let spotId = document.getElementById('so-spot-id').value;
        const storeName = document.getElementById('so-store-name').value.trim();
        const rawCoords = document.getElementById('so-coords').value.trim();
        const city = document.getElementById('so-city').value;
        const district = document.getElementById('so-district').value.trim();

        const m = rawCoords.match(/(-?\d+\.\d+)\s*[,\s]\s*(-?\d+\.\d+)/);
        if (!m) {
            alert('請輸入正確的經緯度座標格式（例如：26.158582, 119.943750）！');
            return;
        }
        const lat = parseFloat(m[1]);
        const lon = parseFloat(m[2]);
        const coords = Number(lat).toFixed(6) + ', ' + Number(lon).toFixed(6);
        const region = getCollabRegionByCity(city, brand);

        const isCoco = brand === 'coco';
        const ovMap = isCoco ? cocoOverridesMap : familyOverridesMap;
        const dbNode = isCoco ? 'coco_overrides' : 'family_overrides';
        const storageKey = isCoco ? 'pikmin_coco_overrides_map' : 'pikmin_family_overrides_map';

        let payload = {
            storeName: storeName,
            city: city,
            district: district,
            region: region,
            lat: lat,
            lon: lon,
            coords: coords,
            updatedAt: Date.now()
        };

        if (!spotId) {
            spotId = (isCoco ? 'coco_custom_' : 'fm_custom_') + Date.now();
            payload.isCustom = true;
            payload.code = '#新增';
        } else if (ovMap[spotId] && ovMap[spotId].isCustom) {
            payload.isCustom = true;
            payload.code = ovMap[spotId].code || '#新增';
        }

        ovMap[spotId] = payload;
        localStorage.setItem(storageKey, JSON.stringify(ovMap));
        try { dbRef(dbNode + '/' + spotId).set(payload); } catch (err) {}

        if (isCoco) {
            rebuildCocoSpotList();
            renderCocoView();
        } else {
            rebuildFamilySpotList();
            renderFamilyView();
        }
        closeModal('spot-override-modal');
    };

    window.deleteCurrentSpotOverride = function() {
        if (!requireApproved('編輯')) return;
        const brand = document.getElementById('so-brand').value;
        const spotId = document.getElementById('so-spot-id').value;
        const storeName = document.getElementById('so-store-name').value.trim() || spotId;
        if (!spotId) return;
        if (!confirm(`確定要從清單中移除「${storeName}」嗎？\n移除後所有人的頁面都會隱藏此店點（日後可於「➕ 新增店點」視窗下方隨時恢復）。`)) return;

        const isCoco = brand === 'coco';
        const ovMap = isCoco ? cocoOverridesMap : familyOverridesMap;
        const dbNode = isCoco ? 'coco_overrides' : 'family_overrides';
        const storageKey = isCoco ? 'pikmin_coco_overrides_map' : 'pikmin_family_overrides_map';

        if (ovMap[spotId] && ovMap[spotId].isCustom) {
            delete ovMap[spotId];
            localStorage.setItem(storageKey, JSON.stringify(ovMap));
            try { dbRef(dbNode + '/' + spotId).remove(); } catch (err) {}
        } else {
            const delPayload = { deleted: true, storeName: storeName, updatedAt: Date.now() };
            ovMap[spotId] = delPayload;
            localStorage.setItem(storageKey, JSON.stringify(ovMap));
            try { dbRef(dbNode + '/' + spotId).set(delPayload); } catch (err) {}
        }

        if (isCoco) {
            rebuildCocoSpotList();
            renderCocoView();
        } else {
            rebuildFamilySpotList();
            renderFamilyView();
        }
        closeModal('spot-override-modal');
    };

    window.restoreCurrentSpotDefault = function() {
        if (!requireApproved('編輯')) return;
        const brand = document.getElementById('so-brand').value;
        const spotId = document.getElementById('so-spot-id').value;
        if (!spotId) return;
        if (!confirm('確定要將此店點還原為系統預設的店名與座標嗎？')) return;

        const isCoco = brand === 'coco';
        const ovMap = isCoco ? cocoOverridesMap : familyOverridesMap;
        const dbNode = isCoco ? 'coco_overrides' : 'family_overrides';
        const storageKey = isCoco ? 'pikmin_coco_overrides_map' : 'pikmin_family_overrides_map';

        delete ovMap[spotId];
        localStorage.setItem(storageKey, JSON.stringify(ovMap));
        try { dbRef(dbNode + '/' + spotId).remove(); } catch (err) {}

        if (isCoco) {
            rebuildCocoSpotList();
            renderCocoView();
        } else {
            rebuildFamilySpotList();
            renderFamilyView();
        }
        closeModal('spot-override-modal');
    };

    window.restoreDeletedSpotOverride = function(brand, spotId) {
        if (!requireApproved('編輯')) return;
        const isCoco = brand === 'coco';
        const ovMap = isCoco ? cocoOverridesMap : familyOverridesMap;
        const dbNode = isCoco ? 'coco_overrides' : 'family_overrides';
        const storageKey = isCoco ? 'pikmin_coco_overrides_map' : 'pikmin_family_overrides_map';

        delete ovMap[spotId];
        localStorage.setItem(storageKey, JSON.stringify(ovMap));
        try { dbRef(dbNode + '/' + spotId).remove(); } catch (err) {}

        if (isCoco) {
            rebuildCocoSpotList();
            renderCocoView();
        } else {
            rebuildFamilySpotList();
            renderFamilyView();
        }
        renderDeletedSpotsInModal(brand);
    };

    function getFamilyLastMap() {
        try {
            return JSON.parse(localStorage.getItem('pikmin_family_last_map') || '{}');
        } catch (e) {
            return {};
        }
    }

    function saveFamilyLastMap(mapObj, changedObj = null) {
        try {
            localStorage.setItem('pikmin_family_last_map', JSON.stringify(mapObj));
            if (typeof currentSyncId !== 'undefined' && currentSyncId && changedObj) {
                dbRef('user_family_last/' + currentSyncId).update(changedObj);
            }
        } catch (e) {}
    }

    function getFamilySpotStatus(spot, lastMap, todayZeroMs, isEventEnded, hasEventStarted) {
        const isNoBasin = !!familyNoBasinMap[spot.id];
        const lastStr = lastMap[spot.id] || '';
        let isClaimable = false;
        let isCooling = false;
        let nextDate = null;
        let nextStr = '';
        let nextShortStr = '';
        let daysToWait = 0;

        if (!isNoBasin && !isEventEnded) {
            if (!lastStr) {
                isClaimable = true;
            } else {
                const lastDate = new Date(lastStr + 'T00:00:00');
                if (!isNaN(lastDate.getTime())) {
                    nextDate = new Date(lastDate.getTime() + FAMILY_COOLDOWN_DAYS * 86400000);
                    if (nextDate.getTime() <= todayZeroMs) {
                        isClaimable = true;
                    } else {
                        isCooling = true;
                        daysToWait = Math.ceil((nextDate.getTime() - todayZeroMs) / 86400000);
                        const mm = String(nextDate.getMonth() + 1).padStart(2, '0');
                        const dd = String(nextDate.getDate()).padStart(2, '0');
                        nextStr = `${nextDate.getFullYear()}/${mm}/${dd}`;
                        nextShortStr = `${mm}/${dd}`;
                    }
                } else {
                    isClaimable = true;
                }
            }
        }
        return {
            isNoBasin,
            lastStr,
            isClaimable,
            isCooling,
            nextDate,
            nextStr,
            nextShortStr,
            daysToWait
        };
    }

    window.setFamilyRegionFilter = function(region) {
        familyRegionFilter = region || 'all';
        if (familyRegionFilter !== 'all') {
            familyCollapsedRegions.delete(familyRegionFilter);
        }
        familyCityFilter = 'all';
        familyDistrictFilter = '';
        const distEl = document.getElementById('family-district-select');
        if (distEl) distEl.value = '';
        renderFamilyView();
    };

    window.setFamilyCityFilter = function(city) {
        if (familyCityFilter === city && city !== 'all') {
            familyCityFilter = 'all';
        } else {
            familyCityFilter = city || 'all';
            if (familyCityFilter !== 'all') {
                familyCollapsedCities.delete(familyCityFilter);
                familySpotList.forEach(s => {
                    if (s.city === familyCityFilter) familyCollapsedRegions.delete(s.region);
                });
            }
        }
        familyDistrictFilter = '';
        const distEl = document.getElementById('family-district-select');
        if (distEl) distEl.value = '';
        renderFamilyView();
    };

    window.onFamilyDistrictChange = function(dist) {
        familyDistrictFilter = dist || '';
        if (familyDistrictFilter) {
            familySpotList.forEach(s => {
                if (s.district === familyDistrictFilter) {
                    familyCollapsedCities.delete(s.city);
                    familyExpandedDistricts.add(`${s.city}__${s.district}`);
                }
            });
        }
        renderFamilyView();
    };

    window.setFamilyStatusFilter = function(status) {
        familyStatusFilter = status || 'all';
        renderFamilyView();
    };

    window.toggleFamilyCityGroup = function(city) {
        if (familyCollapsedCities.has(city)) {
            familyCollapsedCities.delete(city);
        } else {
            familyCollapsedCities.add(city);
        }
        renderFamilyView();
    };

    window.expandAllFamilyCities = function() {
        if (familyRegionFilter === 'all' && familyCityFilter === 'all' && !familyDistrictFilter && !familyLastSearch) {
            if (!confirm('全家門市數量較多，一次展開全部大區、縣市與各子行政區卡片較多，建議先點選「地區」或「縣市」再展開。\n確定要直接展開全部嗎？')) {
                return;
            }
        }
        familyCollapsedRegions.clear();
        familyCollapsedCities.clear();
        familySpotList.forEach(s => {
            familyExpandedDistricts.add(`${s.city}__${s.district}`);
        });
        renderFamilyView();
    };

    window.collapseAllFamilyCities = function() {
        getFamilyRegionOrder().forEach(r => familyCollapsedRegions.add(r));
        getFamilyCityOrder().forEach(c => familyCollapsedCities.add(c));
        familyExpandedDistricts.clear();
        renderFamilyView();
    };

    window.markFamilySpotClaimed = function(spotId, e) {
        if (e && e.stopPropagation) e.stopPropagation();
        const todayStr = getTodayDateString();
        const map = getFamilyLastMap();
        map[spotId] = todayStr;
        saveFamilyLastMap(map, { [spotId]: todayStr });
        renderFamilyView();
    };

    window.unmarkFamilySpotClaimed = function(spotId, e) {
        if (e && e.stopPropagation) e.stopPropagation();
        const map = getFamilyLastMap();
        delete map[spotId];
        saveFamilyLastMap(map, { [spotId]: null });
        renderFamilyView();
    };

    window.markFamilyGroupClaimed = function(scopeType, scopeVal1, scopeVal2, e) {
        if (e && e.stopPropagation) e.stopPropagation();
        const todayStr = getTodayDateString();
        const map = getFamilyLastMap();
        const changed = {};
        let targets = [];

        if (scopeType === 'region') {
            targets = familySpotList.filter(s => s.region === scopeVal1 && !familyNoBasinMap[s.id]);
        } else if (scopeType === 'city') {
            targets = familySpotList.filter(s => s.city === scopeVal1 && !familyNoBasinMap[s.id]);
        } else if (scopeType === 'district') {
            targets = familySpotList.filter(s => s.city === scopeVal1 && s.district === scopeVal2 && !familyNoBasinMap[s.id]);
        } else if (scopeType === 'filtered') {
            targets = (familyCurrentFilteredList || []).filter(s => !familyNoBasinMap[s.id]);
        }

        if (targets.length === 0) return;
        if (targets.length > 200 && !confirm(`確定要將這 ${targets.length} 處全家門市全部標記為「今日已領」嗎？`)) return;
        targets.forEach(s => {
            map[s.id] = todayStr;
            changed[s.id] = todayStr;
        });
        saveFamilyLastMap(map, changed);
        renderFamilyView();
    };

    window.resetFamilyScopeClaimed = function() {
        const targets = familyCurrentFilteredList || [];
        if (targets.length === 0) return;
        const scopeLabel = familyCityFilter !== 'all'
            ? familyCityFilter
            : (familyRegionFilter !== 'all' ? familyRegionFilter + '地區' : `全部 ${familySpotList.length} 處`);
        if (!confirm(`確定要重設「${scopeLabel}」(共 ${targets.length} 處) 的已領取紀錄嗎？`)) return;

        const map = getFamilyLastMap();
        const changed = {};
        targets.forEach(s => {
            delete map[s.id];
            changed[s.id] = null;
        });
        saveFamilyLastMap(map, changed);
        renderFamilyView();
    };

    window.copyFamilyCoordsByGroup = function(scopeType, scopeVal1, scopeVal2, btn, e) {
        if (e && e.stopPropagation) e.stopPropagation();
        let targets = [];
        if (scopeType === 'region') {
            targets = familySpotList.filter(s => s.region === scopeVal1 && !familyNoBasinMap[s.id]);
        } else if (scopeType === 'city') {
            targets = familySpotList.filter(s => s.city === scopeVal1 && !familyNoBasinMap[s.id]);
        } else if (scopeType === 'district') {
            targets = familySpotList.filter(s => s.city === scopeVal1 && s.district === scopeVal2 && !familyNoBasinMap[s.id]);
        } else if (scopeType === 'claimable') {
            targets = (familyCurrentClaimableList || []).filter(s => !familyNoBasinMap[s.id]);
        } else if (scopeType === 'filtered') {
            targets = (familyCurrentFilteredList || []).filter(s => !familyNoBasinMap[s.id]);
        }

        if (!targets || targets.length === 0) {
            alert('目前範圍內沒有可複製的有效金盆座標（已自動排除回報無金盆的地點）！');
            return;
        }
        const lines = targets.map(s => normalizeCoords(s.coords));

        const origHtml = btn ? btn.innerHTML : '';
        navigator.clipboard.writeText(lines.join('\n')).then(() => {
            if (btn) {
                btn.innerHTML = `✅ 已複製 ${lines.length} 筆`;
                setTimeout(() => { btn.innerHTML = origHtml; }, 1600);
            }
        }).catch(() => alert('複製失敗，請手動複製。'));
    };

    window.toggleCocoFamilyFilterPanel = function(prefix) {
        const body = document.getElementById(prefix + '-filter-body');
        const arrow = document.getElementById(prefix + '-filter-arrow');
        if (!body) return;
        const isHidden = body.style.display === 'none';
        body.style.display = isHidden ? 'flex' : 'none';
        if (arrow) arrow.textContent = isHidden ? '▼' : '▶';
    };

    window.renderFamilyView = function() {
        const container = document.getElementById('family-list-container');
        if (!container) return;

        const nowMs = Date.now();
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayZeroMs = today.getTime();

        const startDate = new Date(FAMILY_START_DATE + 'T00:00:00');
        const endDate = new Date(FAMILY_END_DATE + 'T23:59:59');
        const hasEventStarted = nowMs >= startDate.getTime();
        const isEventEnded = nowMs > endDate.getTime();
        const daysLeft = !isEventEnded && hasEventStarted ? Math.ceil((endDate.getTime() - nowMs) / 86400000) : null;
        const daysUntilStart = !hasEventStarted ? Math.ceil((startDate.getTime() - todayZeroMs) / 86400000) : null;

        const heroCdEl = document.getElementById('family-hero-countdown');
        if (heroCdEl) {
            if (isEventEnded) {
                heroCdEl.textContent = '📦 活動已結束';
                heroCdEl.style.background = '#64748b';
            } else if (!hasEventStarted) {
                heroCdEl.textContent = daysUntilStart === 1 ? '🔜 明日 (11/10) 開跑' : `🔜 距開跑 ${daysUntilStart} 天`;
                heroCdEl.style.background = '#0284c7';
            } else if (daysLeft !== null && daysLeft <= 3) {
                heroCdEl.textContent = `🔥 最後 ${daysLeft} 天！`;
                heroCdEl.style.background = '#dc2626';
            } else {
                heroCdEl.textContent = `⏳ 進行中 (剩 ${daysLeft} 天)`;
                heroCdEl.style.background = '#00a040';
            }
        }

        const lastMap = getFamilyLastMap();
        familySpotList.forEach(spot => {
            spot._status = getFamilySpotStatus(spot, lastMap, todayZeroMs, isEventEnded, hasEventStarted);
        });

        // 1. 渲染地區分類膠囊列 (#family-region-tabs)
        const regionTabsEl = document.getElementById('family-region-tabs');
        if (regionTabsEl) {
            const regCounts = {};
            const regClaimable = {};
            getFamilyRegionOrder().forEach(r => { regCounts[r] = 0; regClaimable[r] = 0; });
            familySpotList.forEach(s => {
                regCounts[s.region] = (regCounts[s.region] || 0) + 1;
                if (s._status.isClaimable) {
                    regClaimable[s.region] = (regClaimable[s.region] || 0) + 1;
                }
            });

            let regHtml = `
                <button type="button" class="family-region-pill ${familyRegionFilter === 'all' ? 'active' : ''}" onclick="setFamilyRegionFilter('all')">
                    <span>🌏 全部地區</span>
                    <span style="opacity:0.85; font-size:11px;">(${familySpotList.length})</span>
                </button>
            `;
            getFamilyRegionOrder().forEach(reg => {
                const meta = getFamilyRegionMeta()[reg] || { icon: '📍', label: reg };
                const cnt = regCounts[reg] || 0;
                const clm = regClaimable[reg] || 0;
                const isAct = familyRegionFilter === reg;
                const doneMark = (cnt > 0 && clm === 0 && !isEventEnded) ? ' ✓' : '';
                regHtml += `
                    <button type="button" class="family-region-pill ${isAct ? 'active' : ''}" onclick="setFamilyRegionFilter('${reg}')">
                        <span>${meta.icon} ${meta.label}</span>
                        <span style="font-size:11px; opacity:0.9;">(${cnt}${doneMark})</span>
                    </button>
                `;
            });
            regionTabsEl.innerHTML = regHtml;
        }

        const regionPool = familyRegionFilter === 'all'
            ? familySpotList
            : familySpotList.filter(s => s.region === familyRegionFilter);

        // 2. 渲染各縣市分類膠囊列 (#family-city-pills)
        const cityPillsEl = document.getElementById('family-city-pills');
        if (cityPillsEl) {
            const cityCounts = {};
            const cityClaimable = {};
            regionPool.forEach(s => {
                cityCounts[s.city] = (cityCounts[s.city] || 0) + 1;
                if (s._status.isClaimable) {
                    cityClaimable[s.city] = (cityClaimable[s.city] || 0) + 1;
                }
            });

            const availableCities = getFamilyCityOrder().filter(c => cityCounts[c] > 0);
            let cityHtml = `
                <button type="button" class="family-city-pill ${familyCityFilter === 'all' ? 'active' : ''}" onclick="setFamilyCityFilter('all')">
                    <span>全部縣市 (${regionPool.length})</span>
                </button>
            `;
            availableCities.forEach(city => {
                const cnt = cityCounts[city];
                const clm = cityClaimable[city] || 0;
                const isAct = familyCityFilter === city;
                const allDone = (cnt > 0 && clm === 0 && !isEventEnded);
                cityHtml += `
                    <button type="button" class="family-city-pill ${isAct ? 'active' : ''}" onclick="setFamilyCityFilter('${city}')">
                        <span>${city}</span>
                        <span style="font-size:11px; color:${allDone ? '#16a34a' : (isAct ? '#065f46' : '#64748b')}; font-weight:800;">${allDone ? '✓' : cnt}</span>
                    </button>
                `;
            });
            cityPillsEl.innerHTML = cityHtml;
        }

        const cityPool = familyCityFilter === 'all'
            ? regionPool
            : regionPool.filter(s => s.city === familyCityFilter);

        // 3. 更新行政區下拉選單 (#family-district-select)
        const distSelectEl = document.getElementById('family-district-select');
        if (distSelectEl) {
            const distMap = {};
            cityPool.forEach(s => {
                const dKey = familyCityFilter === 'all' ? `${s.city} - ${s.district}` : s.district;
                if (!distMap[s.district]) distMap[s.district] = { label: dKey, count: 0 };
                distMap[s.district].count++;
            });
            const distKeys = Object.keys(distMap);
            if (familyDistrictFilter && !distMap[familyDistrictFilter]) {
                familyDistrictFilter = '';
            }
            distSelectEl.innerHTML = '<option value="">📌 全部行政區 (' + cityPool.length + '處)</option>' +
                distKeys.map(d => `<option value="${escapeHtml(d)}" ${familyDistrictFilter === d ? 'selected' : ''}>${escapeHtml(distMap[d].label)} (${distMap[d].count}處)</option>`).join('');
        }

        let baseFiltered = familyDistrictFilter
            ? cityPool.filter(s => s.district === familyDistrictFilter)
            : [...cityPool];

        const searchRaw = (document.getElementById('family-search-input')?.value || '').trim();
        if (searchRaw !== familyLastSearch) {
            familyLastSearch = searchRaw;
            if (searchRaw) {
            baseFiltered.forEach(s => {
                familyCollapsedRegions.delete(s.region);
                familyCollapsedCities.delete(s.city);
                familyExpandedDistricts.add(`${s.city}__${s.district}`);
            });
        }
        }
        let gpsCenter = null;
        if (searchRaw) {
            const coordMatch = searchRaw.match(/^\s*(-?\d+(?:\.\d+)?)\s*[,，\s]\s*(-?\d+(?:\.\d+)?)\s*$/);
            if (coordMatch) {
                const sLat = parseFloat(coordMatch[1]);
                const sLon = parseFloat(coordMatch[2]);
                if (!isNaN(sLat) && !isNaN(sLon) && Math.abs(sLat) <= 90 && Math.abs(sLon) <= 180) {
                    gpsCenter = { lat: sLat, lon: sLon };
                }
            }
            if (gpsCenter) {
                baseFiltered.forEach(s => {
                    s._distKm = getDistanceFromLatLonInKm(gpsCenter.lat, gpsCenter.lon, s.lat, s.lon);
                });
                baseFiltered.sort((a, b) => (a._distKm || 0) - (b._distKm || 0));
            } else {
                const kw = toTW(searchRaw).toLowerCase();
                baseFiltered = baseFiltered.filter(s =>
                    s.name.toLowerCase().includes(kw) ||
                    s.code.toLowerCase().includes(kw) ||
                    (s.storeName && s.storeName.toLowerCase().includes(kw)) ||
                    s.city.toLowerCase().includes(kw) ||
                    s.district.toLowerCase().includes(kw) ||
                    s.subname.toLowerCase().includes(kw) ||
                    s.coords.includes(kw)
                );
            }
        } else {
            baseFiltered.forEach(s => { delete s._distKm; });
        }

        let claimableList = [];
        let coolingList = [];
        let earliestNextDate = null;
        let earliestNextShort = '';

        baseFiltered.forEach(s => {
            if (s._status.isClaimable) {
                claimableList.push(s);
            } else if (s._status.isCooling) {
                coolingList.push(s);
                if (s._status.nextDate && (!earliestNextDate || s._status.nextDate < earliestNextDate)) {
                    earliestNextDate = s._status.nextDate;
                    earliestNextShort = s._status.nextShortStr;
                }
            }
        });
        familyCurrentClaimableList = claimableList;

        const bentoEl = document.getElementById('family-bento-dashboard');
        if (bentoEl) {
            const doneCount = coolingList.length;
            const pct = baseFiltered.length > 0 ? Math.round((doneCount / baseFiltered.length) * 100) : 0;
            bentoEl.innerHTML = `
                <button type="button" class="gb-bento-card ${familyStatusFilter === 'all' ? 'active-all' : ''}" onclick="setFamilyStatusFilter('all')">
                    <div style="display:flex; justify-content:space-between; align-items:center; width:100%; gap:2px;">
                        <span style="font-size:11.5px; font-weight:800; opacity:0.9; white-space:nowrap;">🏪 總覽</span>
                        <span style="font-size:10px; font-weight:800; opacity:0.8; white-space:nowrap;">${pct}%</span>
                    </div>
                    <div style="font-size:19px; font-weight:900; line-height:1.15; margin-top:2px; white-space:nowrap;">${baseFiltered.length}<span style="font-size:11px; font-weight:700; opacity:0.8; margin-left:2px;">處</span></div>
                </button>
                <button type="button" class="gb-bento-card ${familyStatusFilter === 'claimable' ? 'active-limited' : ''}" onclick="setFamilyStatusFilter('claimable')">
                    <div style="display:flex; justify-content:space-between; align-items:center; width:100%; gap:2px;">
                        <span style="font-size:11.5px; font-weight:800; color:#047857; white-space:nowrap;">🎁 可領取</span>
                    </div>
                    <div style="font-size:19px; font-weight:900; color:#15803d; line-height:1.15; margin-top:2px; white-space:nowrap;">${claimableList.length}<span style="font-size:11px; font-weight:700; margin-left:2px;">處</span></div>
                </button>
                <button type="button" class="gb-bento-card ${familyStatusFilter === 'cooling' ? 'active-permanent' : ''}" onclick="setFamilyStatusFilter('cooling')">
                    <div style="display:flex; justify-content:space-between; align-items:center; width:100%; gap:2px;">
                        <span style="font-size:11.5px; font-weight:800; color:#0369a1; white-space:nowrap;">⏳ 冷卻中</span>
                        ${earliestNextShort ? `<span style="font-size:9.5px; color:#0369a1; font-weight:800; white-space:nowrap;">${earliestNextShort}</span>` : ''}
                    </div>
                    <div style="font-size:19px; font-weight:900; color:#0c4a6e; line-height:1.15; margin-top:2px; white-space:nowrap;">${coolingList.length}<span style="font-size:11px; font-weight:700; margin-left:2px;">處</span></div>
                </button>
            `;
        }

        let finalFiltered = baseFiltered;
        if (familyStatusFilter === 'claimable') {
            finalFiltered = baseFiltered.filter(s => s._status.isClaimable);
        } else if (familyStatusFilter === 'cooling') {
            finalFiltered = baseFiltered.filter(s => s._status.isCooling);
        }
        familyCurrentFilteredList = finalFiltered;

        const summaryTextEl = document.getElementById('family-filter-summary-text');
        if (summaryTextEl) {
            const scopeDesc = [
                familyRegionFilter === 'all' ? '全台' : familyRegionFilter,
                familyCityFilter === 'all' ? '' : familyCityFilter,
                familyDistrictFilter || ''
            ].filter(Boolean).join(' · ');
            const cValidCnt = finalFiltered.filter(s => !s._status.isNoBasin).length;
            const cNoBasinCnt = finalFiltered.length - cValidCnt;
            summaryTextEl.textContent = `目前顯示：${scopeDesc} (${finalFiltered.length} 處${cNoBasinCnt > 0 ? `，已排除無盆 ${cNoBasinCnt} 處` : ''})`;
        }

        const toolbarEl = document.getElementById('family-toolbar-actions');
        if (toolbarEl) {
            toolbarEl.innerHTML = `
                <div style="display:flex; gap:5px; flex-wrap:wrap; align-items:center;">
                    <button type="button" onclick="expandAllFamilyCities()" style="background:#f8fafc; color:#334155; border:1px solid #cbd5e1; border-radius:8px; padding:5px 9px; font-size:11.5px; font-weight:800; cursor:pointer;">📂 全展開</button>
                    <button type="button" onclick="collapseAllFamilyCities()" style="background:#f8fafc; color:#64748b; border:1px solid #cbd5e1; border-radius:8px; padding:5px 9px; font-size:11.5px; font-weight:800; cursor:pointer;">📁 全折疊</button>
                    <button type="button" onclick="openSpotOverrideModal('family', '', event)" style="background:#f0fdf4; color:#047857; border:1px solid #86efac; border-radius:8px; padding:5px 9px; font-size:11.5px; font-weight:800; cursor:pointer;" title="雲端新增或恢復已移除的全家店點（免推送即時生效）">➕ 新增店點</button>
                </div>
                <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
                    ${claimableList.length > 0 ? `
                        <button type="button" onclick="copyFamilyCoordsByGroup('claimable', '', '', this, event)" style="background:linear-gradient(135deg,#00a040,#059669); color:#fff; border:none; border-radius:8px; padding:5px 10px; font-size:11.5px; font-weight:800; cursor:pointer; box-shadow:0 2px 6px rgba(0,160,64,0.25);">
                            📋 複製可領座標 (${claimableList.length})
                        </button>
                    ` : ''}
                    <button type="button" onclick="copyFamilyCoordsByGroup('filtered', '', '', this, event)" style="background:#eff6ff; color:#1d4ed8; border:1px solid #bfdbfe; border-radius:8px; padding:5px 10px; font-size:11.5px; font-weight:800; cursor:pointer;">
                        📋 複製目前座標 (${finalFiltered.filter(s => !s._status.isNoBasin).length})
                    </button>
                    ${claimableList.length > 0 ? `
                        <button type="button" onclick="markFamilyGroupClaimed('filtered', '', '', event)" style="background:linear-gradient(135deg,#10b981,#059669); color:#fff; border:none; border-radius:8px; padding:5px 10px; font-size:11.5px; font-weight:800; cursor:pointer; box-shadow:0 2px 6px rgba(16,185,129,0.25);">
                            🎁 範圍全設今日已領 (${claimableList.length})
                        </button>
                    ` : ''}
                    ${coolingList.length > 0 ? `
                        <button type="button" onclick="resetFamilyScopeClaimed()" style="background:#fef2f2; color:#dc2626; border:1px solid #fca5a5; border-radius:8px; padding:5px 9px; font-size:11.5px; font-weight:700; cursor:pointer;">
                            ↺ 重設已領
                        </button>
                    ` : ''}
                </div>
            `;
        }

        const emptyEl = document.getElementById('family-empty-state');
        container.innerHTML = '';
        if (finalFiltered.length === 0) {
            if (emptyEl) emptyEl.style.display = 'block';
            return;
        }
        if (emptyEl) emptyEl.style.display = 'none';

        const renderSpotCard = (spot) => {
            const st = spot._status;
            const card = document.createElement('div');
            card.className = `coco-spot-card ${st.isNoBasin ? 'is-nobasin' : (st.isClaimable ? 'is-claimable' : (st.isCooling ? 'is-cooling' : ''))}`;
            if (st.isClaimable && !st.isNoBasin) card.style.borderLeftColor = '#00a040';

            let distBadge = '';
            if (spot._distKm !== undefined) {
                const distText = spot._distKm < 1 ? (spot._distKm * 1000).toFixed(0) + ' m' : spot._distKm.toFixed(1) + ' km';
                distBadge = `<span style="background:#d1fae5; color:#065f46; border:1px solid #6ee7b7; font-size:10.5px; font-weight:800; padding:1.5px 6px; border-radius:999px;">📏 ${distText}</span>`;
            }

            let statusRowHtml = '';
            if (st.isNoBasin) {
                statusRowHtml = `
                    <div style="display:flex; gap:4px; align-items:center;">
                        <div style="flex:1; min-width:0; background:#fee2e2; color:#b91c1c; border:1px solid #fca5a5; font-size:10.5px; font-weight:800; padding:4px 4px; border-radius:6px; text-align:center; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                            🚫 已回報無金盆 (複製已排除)
                        </div>
                        <button type="button" onclick="toggleFamilyNoBasin('${spot.id}', event)" title="恢復為正常金盆點位" style="background:#fff; color:#dc2626; border:1px solid #fca5a5; border-radius:6px; padding:4px 6px; font-size:10.5px; font-weight:800; cursor:pointer; white-space:nowrap; flex-shrink:0;">
                            ↺ 恢復
                        </button>
                    </div>
                `;
            } else if (isEventEnded) {
                statusRowHtml = `<div style="background:#f1f5f9; color:#64748b; font-size:11px; font-weight:700; padding:4px 6px; border-radius:6px; text-align:center;">📦 活動已結束</div>`;
            } else if (st.isClaimable) {
                statusRowHtml = `
                    <div style="display:flex; gap:4px; align-items:center;">
                        <div style="flex:1; min-width:0; background:#dcfce7; color:#15803d; border:1px solid #86efac; font-size:10.5px; font-weight:800; padding:4px 4px; border-radius:6px; text-align:center; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                            ${!hasEventStarted ? '🔜 11/10 開跑 (可預標)' : `✅ 可領${st.lastStr ? ` (${st.lastStr.substring(5).replace('-','/')})` : ''}`}
                        </div>
                        <button type="button" onclick="markFamilySpotClaimed('${spot.id}', event)" style="background:linear-gradient(135deg,#22c55e,#16a34a); color:#fff; border:none; border-radius:6px; padding:4px 7px; font-size:10.5px; font-weight:800; cursor:pointer; white-space:nowrap; flex-shrink:0; box-shadow:0 1px 3px rgba(22,163,74,0.25);">
                            🎁 領取
                        </button>
                    </div>
                `;
            } else {
                statusRowHtml = `
                    <div style="display:flex; gap:4px; align-items:center;">
                        <div style="flex:1; min-width:0; background:#e0f2fe; color:#0369a1; border:1px solid #bae6fd; font-size:10.5px; font-weight:800; padding:4px 4px; border-radius:6px; text-align:center; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                            ⏳ ${st.nextShortStr} (${st.daysToWait}天)
                        </div>
                        <button type="button" onclick="unmarkFamilySpotClaimed('${spot.id}', event)" title="取消已領狀態" style="background:#f8fafc; color:#64748b; border:1px solid #cbd5e1; border-radius:6px; padding:4px 6px; font-size:10.5px; font-weight:700; cursor:pointer; white-space:nowrap; flex-shrink:0;">
                            ↺
                        </button>
                    </div>
                `;
            }

            card.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; gap:4px; min-width:0;">
                    <div style="display:flex; align-items:center; gap:4px; min-width:0; overflow:hidden;">
                        <span style="font-size:11px; font-weight:800; color:#047857; background:#dcfce7; border:1px solid #86efac; padding:1px 4.5px; border-radius:4px; flex-shrink:0;">${escapeHtml(spot.code)}</span>
                        <span style="font-size:12.5px; font-weight:900; color:${st.isNoBasin ? '#991b1b; text-decoration:line-through' : '#1e293b'}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${escapeHtml(spot.storeName)}">🏪 ${escapeHtml(getFamilyCardDisplayName(spot))}</span>
                    </div>
                    <span style="background:#f0fdf4; color:#047857; border:1px solid #86efac; font-size:10px; font-weight:800; padding:1px 5px; border-radius:999px; white-space:nowrap; flex-shrink:0;">📍 ${escapeHtml(spot.district)}</span>
                </div>
                ${distBadge ? `<div>${distBadge}</div>` : ''}
                <div style="font-family:monospace; font-size:10.5px; color:#475569; background:#f8fafc; padding:3px 5px; border-radius:6px; border:1px solid #f1f5f9; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                    🌐 ${spot.coords}
                </div>
                ${statusRowHtml}
                <div style="display:flex; gap:4px; margin-top:1px;">
                    <button type="button" class="btn-sm btn-default" style="flex:1; min-width:0; background:#eff6ff; color:#1d4ed8; border:1px solid #bfdbfe; font-weight:800; padding:4px 3px; font-size:10.5px; white-space:nowrap;" onclick="copyCoords('${spot.coords}', this)">📍 座標</button>
                    <button type="button" class="btn-sm btn-default" style="flex:1; min-width:0; background:#f0fdf4; color:#15803d; border:1px solid #bbf7d0; font-weight:800; padding:4px 3px; font-size:10.5px; white-space:nowrap;" onclick="goToMapCoords('${spot.coords}')">🗺️ 地圖</button>
                    <button type="button" class="btn-sm btn-default" style="flex:1; min-width:0; background:${st.isNoBasin ? '#fee2e2' : '#fff1f2'}; color:#be123c; border:1px solid #fecdd3; font-weight:800; padding:4px 3px; font-size:10px; white-space:nowrap;" onclick="toggleFamilyNoBasin('${spot.id}', event)" title="${st.isNoBasin ? '點擊恢復為有金盆' : '回報此處沒有金盆（複製座標時將自動略過）'}">${st.isNoBasin ? '↺ 有盆' : '🚫 無盆'}</button>
                    <button type="button" class="btn-sm btn-default" style="flex:0 0 auto; background:#f8fafc; color:#475569; border:1px solid #cbd5e1; font-weight:800; padding:4px 5px; font-size:10px; white-space:nowrap;" onclick="openSpotOverrideModal('family', '${spot.id}', event)" title="雲端編輯店名、座標或移除此店點">✏️</button>
                </div>
            `;
            container.appendChild(card);
        };

        if (gpsCenter) {
            const displayLimit = 200;
            const shownList = finalFiltered.slice(0, displayLimit);
            const hintBanner = document.createElement('div');
            hintBanner.style.cssText = 'grid-column: 1 / -1; background:#ecfdf5; border:1px solid #6ee7b7; color:#065f46; padding:8px 12px; border-radius:10px; font-size:12.5px; font-weight:800;';
            hintBanner.innerHTML = `🧭 已依您輸入的 GPS 座標 (${gpsCenter.lat.toFixed(4)}, ${gpsCenter.lon.toFixed(4)}) 由近到遠排序（共 ${finalFiltered.length} 處${finalFiltered.length > displayLimit ? `，顯示最近前 ${displayLimit} 處` : ''}）`;
            container.appendChild(hintBanner);
            shownList.forEach(s => renderSpotCard(s));
            return;
        }

        const regGroups = {};
        finalFiltered.forEach(s => {
            if (!regGroups[s.region]) regGroups[s.region] = [];
            regGroups[s.region].push(s);
        });

        getFamilyRegionOrder().forEach(regName => {
            const regItems = regGroups[regName];
            if (!regItems || regItems.length === 0) return;

            const isRegCol = familyCollapsedRegions.has(regName) && (familyRegionFilter !== regName);

            const regMeta = getFamilyRegionMeta()[regName] || { icon: '📍', label: regName, color: '#00a040', bg: '#dcfce7', border: '#86efac' };
            let regClaimableCount = 0;
            let regValidCount = 0;
            regItems.forEach(s => {
                if (!s._status.isNoBasin) regValidCount++;
                if (s._status.isClaimable) regClaimableCount++;
            });

            const regHeader = document.createElement('div');
            regHeader.style.cssText = 'grid-column: 1 / -1; margin-top: 8px; margin-bottom: 2px;';
            regHeader.innerHTML = `
                <div style="width:100%; background:linear-gradient(90deg, ${regMeta.bg} 0%, #ffffff 100%); border:1.5px solid ${regMeta.border}; border-left:5px solid ${regMeta.color}; color:${regMeta.color}; padding:8px 11px; border-radius:12px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:6px; box-sizing:border-box; cursor:pointer; user-select:none; transition:box-shadow 0.15s ease;" title="${isRegCol ? '點擊展開此大區' : '點擊收合此大區'}">
                    <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; min-width:0;">
                        <span style="font-size:12px; font-weight:900; width:12px; text-align:center;">${isRegCol ? '▶' : '▼'}</span>
                        <span style="font-size:14.5px; font-weight:900; white-space:nowrap;">${regMeta.icon} ${regMeta.label}</span>
                        <span style="background:rgba(255,255,255,0.9); padding:1px 7px; border-radius:999px; font-size:11.5px; font-weight:900; border:1px solid ${regMeta.border}; white-space:nowrap;">${regValidCount}處</span>
                        ${regClaimableCount > 0
                            ? `<span style="background:#dcfce7; color:#15803d; border:1px solid #86efac; font-size:11px; font-weight:800; padding:1px 7px; border-radius:999px; white-space:nowrap;">🎁 可領 ${regClaimableCount}</span>`
                            : `<span style="background:#e0f2fe; color:#0369a1; border:1px solid #bae6fd; font-size:11px; font-weight:800; padding:1px 7px; border-radius:999px; white-space:nowrap;">✓ 已全領</span>`
                        }
                    </div>
                    <div style="display:flex; align-items:center; gap:5px; flex-shrink:0;" onclick="event.stopPropagation()">
                        ${regClaimableCount > 0 ? `
                            <button type="button" onclick="markFamilyGroupClaimed('region', '${regName}', '', event)" style="background:#22c55e; color:#fff; border:none; border-radius:7px; padding:4px 8px; font-size:11px; font-weight:800; cursor:pointer; white-space:nowrap;">🎁 地區全領</button>
                        ` : ''}
                        <button type="button" onclick="copyFamilyCoordsByGroup('region', '${regName}', '', this, event)" style="background:#fff; color:#334155; border:1px solid #cbd5e1; border-radius:7px; padding:4px 8px; font-size:11px; font-weight:800; cursor:pointer; white-space:nowrap;">📋 座標(${regValidCount})</button>
                    </div>
                </div>
            `;
            regHeader.addEventListener('click', (e) => toggleFamilyRegionGroup(regName, e));
            container.appendChild(regHeader);

            if (!isRegCol) {
                const cityMap = {};
                regItems.forEach(s => {
                    if (!cityMap[s.city]) cityMap[s.city] = [];
                    cityMap[s.city].push(s);
                });

                getFamilyCityOrder().forEach(cityName => {
                const cItems = cityMap[cityName];
                if (!cItems || cItems.length === 0) return;

                const isCol = familyCollapsedCities.has(cityName);

                let cClaimable = 0;
                let cClaimed = 0;
                let cValidCount = 0;
                let cEarliestDate = null;
                let cEarliestShort = '';
                const distMap = {};

                cItems.forEach(s => {
                    if (!s._status.isNoBasin) cValidCount++;
                    if (s._status.isClaimable) cClaimable++;
                    else if (s._status.isCooling) {
                        cClaimed++;
                        if (s._status.nextDate && (!cEarliestDate || s._status.nextDate < cEarliestDate)) {
                            cEarliestDate = s._status.nextDate;
                            cEarliestShort = s._status.nextShortStr;
                        }
                    }
                    if (!distMap[s.district]) distMap[s.district] = [];
                    distMap[s.district].push(s);
                });

                const distNames = Object.keys(distMap);
                const pct = cValidCount > 0 ? Math.round((cClaimed / cValidCount) * 100) : 0;
                const isAllCityClaimed = cValidCount > 0 && cClaimed >= cValidCount && cClaimable === 0;
                const barColor = cClaimable > 0 ? 'linear-gradient(90deg, #00a040, #0080c6)' : '#10b981';

                let statusNote = '';
                if (cClaimable > 0) {
                    statusNote = `<span style="color:#047857; font-weight:800;">🎁 可拿 ${cClaimable}</span>`;
                } else if (cEarliestShort) {
                    statusNote = `<span style="color:#0369a1; font-weight:700;">⏳ 下次 ${cEarliestShort}</span>`;
                } else {
                    statusNote = `<span style="color:#15803d; font-weight:800;">✓ 全數已領</span>`;
                }

                const cityHeader = document.createElement('div');
                cityHeader.className = `sq-group-header ${cClaimable > 0 ? 'alert-pulse' : (isAllCityClaimed ? 'all-claimed' : '')}`;
                cityHeader.innerHTML = `
                    <div class="sq-header-top">
                        <div class="title">${isCol ? '▶' : '▼'} 🏙️ ${escapeHtml(cityName)}</div>
                        <span class="sq-count-pill">${cValidCount}處</span>
                    </div>
                    <div class="sq-progress-wrap">
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:4px; font-size:10.5px; color:#64748b; font-weight:700; white-space:nowrap;">
                            <span>已領 ${cClaimed}/${cValidCount}</span>
                            ${statusNote}
                        </div>
                        <div class="sq-progress-bar-bg">
                            <div class="sq-progress-bar-fill" style="width:${pct}%; background:${barColor};"></div>
                        </div>
                    </div>
                    <div class="sq-meta-pills">
                        <span style="font-size:10px; color:#065f46; background:#dcfce7; padding:1px 6px; border-radius:999px; font-weight:700; border:1px solid #86efac; white-space:nowrap;">📍 ${distNames.length}個行政區</span>
                        <span style="font-size:10px; color:#0369a1; background:#e0f2fe; padding:1px 5px; border-radius:999px; font-weight:700; border:1px solid #bae6fd; white-space:nowrap;">⏱ 7天</span>
                    </div>
                    <div class="sq-btn-row">
                        <button type="button" class="group-claim-btn ${cClaimable === 0 ? 'claimed' : ''}" onclick="markFamilyGroupClaimed('city', '${cityName}', '', event)">
                            ${cClaimable > 0 ? '🎁 全領' : '✓ 已領'}
                        </button>
                        <button type="button" class="group-claim-btn claimed" onclick="copyFamilyCoordsByGroup('city', '${cityName}', '', this, event)">
                            📋 座標(${cValidCount})
                        </button>
                    </div>
                `;
                cityHeader.addEventListener('click', () => toggleFamilyCityGroup(cityName));
                container.appendChild(cityHeader);

                if (!isCol) {
                    distNames.forEach(distName => {
                        const dItems = distMap[distName];
                        let dClaimable = 0;
                        let dValidCount = 0;
                        dItems.forEach(s => {
                            if (!s._status.isNoBasin) dValidCount++;
                            if (s._status.isClaimable) dClaimable++;
                        });

const distKey = `${cityName}__${distName}`;
                        const isDistExpanded = familyExpandedDistricts.has(distKey) || (familyDistrictFilter === distName);

                        const distDivider = document.createElement('div');
                        distDivider.style.cssText = 'grid-column: 1 / -1; display:flex; align-items:center; justify-content:space-between; padding:7px 12px; margin:8px 0 2px; background:#f0fdf4; border-radius:8px; border-left:4px solid #00a040; border:1px solid #86efac; border-left-width:4px; cursor:pointer; user-select:none; transition:background 0.15s ease;';
                        distDivider.setAttribute('title', isDistExpanded ? '點擊收合此行政區' : '點擊展開此行政區門市');
                        distDivider.innerHTML = `
                            <div style="font-size:13px; font-weight:800; color:#065f46; display:flex; align-items:center; gap:6px;">
                                <span style="display:inline-block; font-size:11px; color:#047857; width:12px; text-align:center;">${isDistExpanded ? '▼' : '▶'}</span>
                                <span>📍 ${escapeHtml(cityName)} · ${escapeHtml(distName)}</span>
                                <span style="background:#fff; color:#047857; border:1px solid #86efac; font-size:11px; padding:1px 7px; border-radius:999px;">${dValidCount} 處</span>
                                ${dClaimable > 0 ? `<span style="font-size:11px; color:#15803d; font-weight:800;">(可領 ${dClaimable})</span>` : '<span style="font-size:11px; color:#0369a1;">(✓ 已領)</span>'}
                            </div>
                            <div style="display:flex; align-items:center; gap:5px;" onclick="event.stopPropagation()">
                                <button type="button" class="group-claim-btn ${dClaimable === 0 ? 'claimed' : ''}" onclick="markFamilyGroupClaimed('district', '${cityName}', '${distName}', event)" style="padding:3px 8px; font-size:11px; margin:0; min-height:0;">
                                    ${dClaimable > 0 ? '🎁 本區全領' : '✓ 已領'}
                                </button>
                                <button type="button" class="group-claim-btn claimed" onclick="copyFamilyCoordsByGroup('district', '${cityName}', '${distName}', this, event)" style="padding:3px 8px; font-size:11px; margin:0; min-height:0;">
                                    📋 座標 (${dValidCount})
                                </button>
                            </div>
                        `;
                        distDivider.addEventListener('click', (e) => toggleFamilyDistrictGroup(cityName, distName, e));
                        container.appendChild(distDivider);

                        if (isDistExpanded) {
                            dItems.forEach(s => renderSpotCard(s));
                        }
                    });
                }
            });
            } // end if (!isRegCol)
        });
    };

    function saveMushroomViewPref() {
        if (document.getElementById('mushroom-group-logic')) {
            localStorage.setItem('pikmin_mushroom_group', document.getElementById('mushroom-group-logic').value);
        }
    }

    function saveTimeSetterPref() {
        const toggleEl = document.getElementById('toggle-time-setter');
        if (toggleEl) {
            localStorage.setItem('pikmin_show_time_setter', toggleEl.checked ? 'yes' : 'no');
        }
    }

    // ===== 重點標記（Firebase 共享，所有人即時同步） =====
    let pinnedMushroomsSet = new Set(); // 由 Firebase 監聽器維護

    function getPinnedMushrooms() {
        return pinnedMushroomsSet;
    }
    window.toggleMushPin = function(id) {
        if (!requireApproved('釘選')) return;
        const ref = database.ref('mushroom_pins/' + id);
        if (pinnedMushroomsSet.has(id)) {
            ref.remove();
        } else {
            ref.set(true);
        }
    };

    // 批次新增特殊金盆
    window.submitSgBatch = async function() {
        if (!requireApproved('新增')) return;
        const textarea = document.getElementById('sg-batch-textarea');
        if (!textarea) return;
        const lines = textarea.value.split('\n').map(l => l.trim()).filter(Boolean);
        if (lines.length === 0) { alert('請輸入至少一筆資料'); return; }

        // 讀取共用欄位
        const sgTypeEl = document.getElementById('post-sg-type');
        const sgActivityEl = document.getElementById('post-sg-activity');
        const sgStartEl = document.getElementById('post-sg-start');
        const sgEndEl = document.getElementById('post-sg-end');
        const sgDailyStartEl = document.getElementById('post-sg-daily-start');
        const sgDailyEndEl = document.getElementById('post-sg-daily-end');
        const cdEl = document.getElementById('post-sg-cooldown');
        const cdCustomEl = document.getElementById('post-sg-cooldown-custom');
        const countryEl = document.getElementById('post-country');

        const sgType = sgTypeEl ? sgTypeEl.value : '常駐';
        const sgActivity = sgActivityEl ? sgActivityEl.value.trim() : '';
        const sgNote = (document.getElementById('post-note')?.value || '').trim();
        const sgOpenDate = (document.getElementById('post-sg-open')?.value || '').trim();
        const sgStart = sgStartEl ? sgStartEl.value : '';
        const sgEnd = sgEndEl ? sgEndEl.value : '';
        const sgDailyStart = sgDailyStartEl ? sgDailyStartEl.value : '';
        const sgDailyEnd = sgDailyEndEl ? sgDailyEndEl.value : '';
        const sgCooldown = (cdEl && cdEl.value === 'custom') ? (cdCustomEl && cdCustomEl.value ? String(parseInt(cdCustomEl.value, 10)) : '') : (cdEl ? cdEl.value : '');
        const country = toTW((countryEl ? countryEl.value : '').trim());

        // 解析每行：「緯度, 經度 名稱」或「緯度，經度 名稱」
        // 容許全形空白/逗號、括號、Tab、名稱缺省（缺省時以活動名稱代替）
        const coordNameRe = /^\s*[(（]?\s*(-?\d+(?:\.\d+)?)\s*[,，、]\s*(-?\d+(?:\.\d+)?)\s*[)）]?(?:[\s\u3000,，;；|:：]+(.+?))?\s*$/;
        let success = 0, fail = 0, dup = 0;
        const failLines = [];
        const seenKeys = new Set();
        const btnEl = document.querySelector('#sg-batch-section button[onclick="submitSgBatch()"]');
        if (btnEl) { if (btnEl.disabled) return; btnEl.disabled = true; }
        // 自動辨識位置用的暫存欄位（沿用 autoDetectCountry）
        const mk = id => { let el = document.getElementById(id); if (!el) { el = document.createElement('input'); el.type = 'hidden'; el.id = id; document.body.appendChild(el); } el.value = ''; return el; };
        const tCountry = mk('sgb-tmp-country'), tCity = mk('sgb-tmp-city'), tDist = mk('sgb-tmp-district');
        mk('sgb-tmp-hint');
        let idx = 0;
        for (const line of lines) {
            const m = line.replace(/\u3000/g, ' ').match(coordNameRe);
            if (!m) { fail++; failLines.push(line); continue; }
            const lat = m[1], lng = m[2], name = (m[3] || sgActivity || '特殊金盆').trim();
            const coords = normalizeCoords(`${lat}, ${lng}`);
            const dupKey = coords + '|' + name;
            if (seenKeys.has(dupKey)) { dup++; continue; }
            seenKeys.add(dupKey);
            idx++;
            if (btnEl) btnEl.textContent = `⏳ 辨識位置中 ${idx}/${lines.length}...`;
            tCountry.value = ''; tCity.value = ''; tDist.value = '';
            try { await autoDetectCountry(coords, 'sgb-tmp-country', 'sgb-tmp-hint', 'sgb-tmp-city', 'sgb-tmp-district'); } catch (e) {}
            const lineCountry = tCountry.value.trim() || country;
            const lineCity = tCity.value.trim();
            const lineDistrict = tDist.value.trim();
            const pushData = {
                type: '特殊金盆', name, coords, country: lineCountry,
                city: lineCity, district: lineDistrict, tag: sgActivity, image: '無圖片', auth: '',
                provider: currentSyncId || '',
                sgType, sgActivity
            };
            const sgSubEl = document.getElementById('post-sg-sub');
            if (sgSubEl && sgSubEl.value.trim()) pushData.sgSubActivity = sgSubEl.value.trim();
            if (sgType === '期間') {
                pushData.sgStart = sgStart;
                pushData.sgEnd = sgEnd;
                if (sgDailyStart) pushData.sgDailyStart = sgDailyStart;
                if (sgDailyEnd) pushData.sgDailyEnd = sgDailyEnd;
            }
            pushData.sgCooldown = sgCooldown;
            if (sgNote) pushData.note = sgNote;
            if (sgType !== '期間' && sgOpenDate) pushData.sgOpenDate = sgOpenDate;
            dbRef('postcards').push(pushData);
            success++;
        }
        ['sgb-tmp-country','sgb-tmp-city','sgb-tmp-district','sgb-tmp-hint'].forEach(i => { const e = document.getElementById(i); if (e) e.remove(); });
        if (btnEl) { btnEl.disabled = false; btnEl.textContent = '✅ 批次新增'; }
        const msg = `✅ 已新增 ${success} 筆` + (dup > 0 ? `（略過 ${dup} 筆重複）` : '') + (fail > 0 ? `，${fail} 筆格式不符已跳過：\n` + failLines.slice(0, 5).join('\n') : '');
        alert(msg);
        if (success > 0 && fail === 0) {
            textarea.value = '';
            closeModal('add-modal');
        }
    };

    function createMushroomCard(item, now, isExpired, timeText, isDup = false) {
        const safeC = toTW(escapeHtml(item.country||'')), safeName = escapeHtml(item.name), safeTag = escapeHtml(item.tag);
        const diffStr = getTimeDiffString(safeC);
        // 將國家與時差字串，供 Header 第一排使用
        const cHtml = safeC ? `<span class="mush-country-text" style="font-size:12px; color:#6b7280; font-weight:bold; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${safeC}</span> ${diffStr ? `<span class="tz-badge" style="flex-shrink:0;">${diffStr}</span>` : ''}` : '';
        const dupBadge = isDup ? `<span style="font-size:11px; color:#b45309; font-weight:bold; background:#fef3c7; padding:2px 6px; border-radius:6px; border:1px dashed #f59e0b;">⚠️ 重複收藏</span>` : '';
        const badgeHtml = dupBadge;

        const card = document.createElement('div');
        // 元素菇主題：從標籤偵測元素（優先順序：水晶 > 毒 > 水 > 火 > 電）
        const tag = (item.tag || '').toLowerCase();
        const n = (item.name || '').toLowerCase();
        const checkStr = tag + " " + n; // 容錯：標籤沒有的話，名稱有也算
        
        let elemClass = '';
        let elemHeaderBg = isExpired ? '#f3f4f6' : '#ecfdf5';
        let elemHeaderColor = isExpired ? '#6b7280' : '#065f46';
        let isElem = (item.kind === '元素菇' || item.type === '元素菇');

        // 如果名稱或標籤含有元素關鍵字，就算沒有設為元素菇也強制升級成元素菇
        if (checkStr.includes('水晶')) isElem = true;
        else if (checkStr.includes('毒')) isElem = true;
        else if (checkStr.includes('大冰藍') || checkStr.includes('冰')) isElem = true;
        else if (checkStr.includes('水') && !checkStr.includes('水果')) isElem = true;
        else if (checkStr.includes('火') || checkStr.includes('紅')) isElem = true;
        else if (checkStr.includes('電')) isElem = true;
        else if (checkStr.includes('大藍')) isElem = true;
        else if (checkStr.includes('大白')) isElem = true;
        else if (checkStr.includes('大紫')) isElem = true;
        else if (checkStr.includes('大黃') || tag.includes('黃')) isElem = true;
        else if (checkStr.includes('大灰') || tag.includes('灰')) isElem = true;

        if (isElem) {
            if (checkStr.includes('水晶')) {
                elemClass = 'elem-水晶';
                elemHeaderBg = isExpired ? '#f3f4f6' : '#f5f3ff';
                elemHeaderColor = '#4c1d95';
            } else if (checkStr.includes('毒')) {
                elemClass = 'elem-毒';
                elemHeaderBg = isExpired ? '#f3f4f6' : '#f0f9ff';
                elemHeaderColor = '#3730a3';
            } else if (checkStr.includes('大冰藍') || checkStr.includes('冰')) {
                elemClass = 'elem-冰';
                elemHeaderBg = isExpired ? '#f3f4f6' : '#f0f9ff';
                elemHeaderColor = '#0369a1';
            } else if (checkStr.includes('水') && !checkStr.includes('水果')) {
                elemClass = 'elem-水';
                elemHeaderBg = isExpired ? '#f3f4f6' : '#eff6ff';
                elemHeaderColor = '#1e40af';
            } else if (checkStr.includes('大藍')) {
                elemClass = 'elem-水';
                elemHeaderBg = isExpired ? '#f3f4f6' : '#eff6ff';
                elemHeaderColor = '#1e40af';
            } else if (checkStr.includes('火') || checkStr.includes('紅')) {
                elemClass = 'elem-火';
                elemHeaderBg = isExpired ? '#f3f4f6' : '#fff1f2';
                elemHeaderColor = '#991b1b';
            } else if (checkStr.includes('電') || checkStr.includes('大黃') || tag.includes('黃')) {
                elemClass = 'elem-電';
                elemHeaderBg = isExpired ? '#f3f4f6' : '#fffbeb';
                elemHeaderColor = '#92400e';
            } else if (checkStr.includes('大白')) {
                elemClass = 'elem-白';
                elemHeaderBg = isExpired ? '#f3f4f6' : '#f8fafc';
                elemHeaderColor = '#334155';
            } else if (checkStr.includes('大紫')) {
                elemClass = 'elem-紫';
                elemHeaderBg = isExpired ? '#f3f4f6' : '#faf5ff';
                elemHeaderColor = '#6b21a8';
            } else if (checkStr.includes('大灰') || tag.includes('灰')) {
                elemClass = 'elem-灰';
                elemHeaderBg = isExpired ? '#f3f4f6' : '#f1f5f9';
                elemHeaderColor = '#334155';
            } else {
                // 元素菇但標籤沒指定元素
                elemHeaderBg = isExpired ? '#f3f4f6' : '#d1fae5';
                elemHeaderColor = '#065f46';
            }
        }

        const dupClass = isDup ? 'duplicate-card' : '';
        const pinnedSet = getPinnedMushrooms();
        const isPinned = pinnedSet.has(item.id);
        card.className = `grid-card ${isExpired ? 'row-expired' : ''} ${elemClass} ${dupClass} ${isPinned ? 'mush-pinned-card' : ''}`.trim();
        card.style.position = 'relative';
        
        const uTheme = getUserColorTheme(item.user);

        const isClaimed = Boolean(item.user && item.user.trim() !== '');
        const currentSlots = item.slots || ['', '', '', '', ''];
        const filledCount = currentSlots.filter(s => s !== '').length;
        const emptyCount = 5 - filledCount;
        const isFull = isClaimed && filledCount === 5;
        const mobileClockRaw = (isClaimed && item.targetTime != null && !isExpired) ? formatMushTargetClock(item.targetTime, now).replace(/^\(|\)$/g, '') : '';

        // 參戰空位：僅在「已認領」時顯示圈圈與空位狀態提示；待認領巨菇隱藏空位圈圈以精簡版面
        let slotsHtml = '';
        if (isClaimed) {
            const slotStatusText = isFull
                ? `<span class="mush-slot-status" style="color:#dc2626; font-weight:800;">🈵 已額滿 (5/5)</span>`
                : `<span class="mush-slot-status" style="color:#059669; font-weight:800;">🟢 參戰 ${filledCount}/5 <span style="color:#0284c7; font-weight:800;">(空${emptyCount}位)</span></span>`;
            slotsHtml = `<div class="slots-wrapper" style="background:transparent; border:none; padding:2px 0 0 0; margin-top:2px;">`;
            slotsHtml += `<div class="mush-slot-header" title="拖曳上方玩家頭像放入格子，或點擊空格無記名佔位 / 點擊有人格清空" style="display:flex; justify-content:space-between; align-items:center; font-size:11px; margin-bottom:4px; padding:0 2px;">${slotStatusText}</div>`;
            slotsHtml += `<div class="mush-slots-row" style="display:flex; justify-content:space-between; align-items:center; gap:6px;">`;
            for (let i = 0; i < 5; i++) {
                const slotVal = (currentSlots[i] || '').trim();
                const dropAttrs = `ondragover="handleSlotDragOver(event)" ondragleave="handleSlotDragLeave(event)" ondrop="handleSlotDrop(event, '${item.id}', ${i})" onclick="toggleSlot('${item.id}', ${i}, event)"`;
                if (slotVal === '✔️') {
                    slotsHtml += `<button class="slot-btn" title="無記名參戰（點擊清空，或拖曳頭像替換）" style="flex:1; max-width:34px; aspect-ratio:1/1; height:auto; padding:0; border-radius:50%; background:#10b981; border:none; color:white; font-size:14px; cursor:pointer; display:flex; align-items:center; justify-content:center; box-shadow:0 1px 3px rgba(0,0,0,0.1);" ${dropAttrs}>✓</button>`;
                } else if (slotVal) {
                    const sTheme = getUserColorTheme(slotVal);
                    const sAvatarStyle = sTheme.bgImg
                        ? `background-image:${sTheme.bgImg}; background-size:${sTheme.bgSize || 'cover'}; background-position:${sTheme.bgPos || 'center'}; background-color:transparent;`
                        : `background:${sTheme.bg}; color:${sTheme.color};`;
                    const sBorder = (sTheme.border && sTheme.border !== 'transparent') ? `2px solid ${sTheme.border}` : '2px solid #10b981';
                    const sInitials = sTheme.bgImg ? '' : escapeHtml(slotVal.slice(0, 2));
                    const isHighlightedSlot = Boolean(selectedMushPlayer && slotVal.toLowerCase() === selectedMushPlayer.toLowerCase());
                    slotsHtml += `<button class="slot-btn slot-avatar${isHighlightedSlot ? ' slot-avatar-highlight' : ''}" title="${escapeHtml(slotVal)}（點擊清空，或拖曳其他頭像替換）" style="flex:1; max-width:34px; aspect-ratio:1/1; height:auto; padding:0; border-radius:50%; ${sAvatarStyle} border:${sBorder}; font-size:11px; font-weight:${sTheme.fw || '800'}; font-family:${sTheme.ff || 'inherit'}; cursor:pointer; display:flex; align-items:center; justify-content:center; box-shadow:0 1px 3px rgba(0,0,0,0.12); box-sizing:border-box;" ${dropAttrs}>${sInitials}</button>`;
                } else {
                    slotsHtml += `<button class="slot-btn" title="點擊無記名佔位，或拖曳上方玩家頭像放入" style="flex:1; max-width:34px; aspect-ratio:1/1; height:auto; padding:0; border-radius:50%; background:#f1f5f9; border:1px solid #cbd5e1; color:#94a3b8; font-size:16px; cursor:pointer; display:flex; align-items:center; justify-content:center; box-sizing:border-box;" ${dropAttrs}>+</button>`;
                }
            }
            if (!isFull) {
                slotsHtml += `<button class="mush-fill-btn" onclick="fillAllSlots('${item.id}')" style="flex:1; max-width:34px; aspect-ratio:1/1; height:auto; padding:0; border-radius:50%; background:#ef4444; border:none; color:white; font-size:14px; font-weight:bold; cursor:pointer; display:flex; align-items:center; justify-content:center; box-shadow:0 1px 3px rgba(0,0,0,0.1);" title="以無記名填滿剩餘空位">滿</button>`;
            } else {
                slotsHtml += `<div class="mush-fill-spacer" style="flex:1; max-width:34px; visibility:hidden;"></div>`;
            }
            slotsHtml += `</div></div>`;
        }

        // 元素圖示與合併種類標籤（方案 C：直接以標籤取代原本重複的「巨 / 元素」徽章）
        const elemEmoji = elemClass === 'elem-水' ? '💧' : elemClass === 'elem-火' ? '🔥' : elemClass === 'elem-電' ? '⚡' : elemClass === 'elem-毒' ? '☠️' : elemClass === 'elem-水晶' ? '💎' : elemClass === 'elem-灰' ? '🪨' : '';
        const mergedKindLabel = safeTag ? `${elemEmoji}${safeTag}` : (isElem ? `元素${elemEmoji}` : '巨');
        const kindBg = safeTag ? '#e0e7ff' : (isElem ? elemHeaderBg : '#fef3c7');
        const kindColor = safeTag ? '#4338ca' : (isElem ? elemHeaderColor : '#92400e');
        const kindBorder = safeTag ? '#a5b4fc' : `${kindColor}33`;

        const locHtml = badgeHtml ? `<div style="display:flex; align-items:center; flex-wrap:wrap; gap:3px; margin-top:3px; font-size:11px;">${badgeHtml}</div>` : '';

        // 地圖/修改：縮小；複製：保持明顯（flex:1.5 讓它更寬）
        const actionBtnStyle = "flex:1; background:#f8fafc; border:1px solid #e2e8f0; color:#475569; padding:8px 4px; border-radius:12px; cursor:pointer; display:flex; flex-direction:column; justify-content:center; align-items:center; gap:4px; box-shadow:0 1px 2px rgba(0,0,0,0.06); transition:all 0.2s; line-height:1; min-height:52px;";
        const copyBtnStyle  = "flex:1.5; background:#eff6ff; border:1px solid #bfdbfe; color:#1d4ed8; padding:8px 4px; border-radius:12px; cursor:pointer; display:flex; flex-direction:column; justify-content:center; align-items:center; gap:4px; box-shadow:0 1px 3px rgba(59,130,246,0.2); transition:all 0.2s; line-height:1; min-height:52px;";
        let actionHtml = '';
        actionHtml += item.coords ? `<button class="btn-sm btn-default mush-act-btn" style="${actionBtnStyle}" onclick="goToMapCoords('${escapeHtml(item.coords).replace(/'/g, "\\'")}');" title="地圖"><span class="mush-act-icon" style="font-size:20px; line-height:1;">🗺️</span><span class="mush-act-label" style="font-size:11px; font-weight:700; letter-spacing:0.3px;">地圖</span></button>` : '';
        actionHtml += `<button class="btn-sm btn-edit mush-act-btn" style="${actionBtnStyle}" onclick="openTimeModalById('${item.id}', 'mushroom')" title="修改"><span class="mush-act-icon" style="font-size:18px; line-height:1;">✏️</span><span class="mush-act-label" style="font-size:11px; font-weight:700; letter-spacing:0.3px;">修改</span></button>`;
        actionHtml += item.coords ? `<button class="btn-sm btn-default mush-copy-btn" style="${copyBtnStyle}" onclick="copyCoords('${escapeHtml(item.coords).replace(/'/g, "\\'")}', this, true)" title="複製座標"><span class="mush-copy-icon" style="font-size:22px; line-height:1;">📋</span><span class="mush-copy-label" style="font-size:12px; font-weight:800; letter-spacing:0.3px;">複製</span></button>` : '';

        card.innerHTML = `
            <div class="mush-card-top" style="background: ${elemHeaderBg}; padding: 8px 10px; border-bottom: 1px solid var(--border); display: flex; flex-direction: column; gap: 6px;">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:4px; width:100%; min-width:0;">
                    <div style="display:flex; align-items:center; gap:4px; min-width:0; flex:1; overflow:hidden;">
                        <span class="mush-sn" style="font-size: 17px; font-weight: 900; color: var(--text-main); white-space:nowrap; line-height:1; flex-shrink:0;">#${String(item.sn).padStart(2,'0')}</span>
                        <div style="display:flex; align-items:center; gap:3px; min-width:0; flex-shrink:0;">${cHtml}</div>
                        <span class="mush-kind-tag" title="${mergedKindLabel}" style="font-size:11px; font-weight:800; padding:2px 6px; border-radius:6px; white-space:nowrap; max-width:90px; overflow:hidden; text-overflow:ellipsis; background:${kindBg}; color:${kindColor}; line-height:1.2; border:1px solid ${kindBorder}; flex-shrink:1; box-shadow:0 1px 2px rgba(99,102,241,0.1);">${mergedKindLabel}</span>
                    </div>
                    <button class="pin-btn ${isPinned ? 'pinned' : ''}" onclick="toggleMushPin('${item.id}')" title="${isPinned ? '取消重點標記' : '加入重點標記'}" style="flex-shrink:0; font-size:21px; line-height:1; padding:0 2px; background:transparent; border:none; cursor:pointer;">${isPinned ? '★' : '☆'}</button>
                </div>
                <div style="display:flex; align-items:center; width:100%; min-width:0;">
                    <span class="lc-time mush-timer-pill ${!isExpired && item.targetTime != null ? 'safe' : ''}" style="margin:0; font-size:12px; line-height:1.25; display:inline-flex; flex-wrap:nowrap; align-items:baseline; justify-content:center; gap:4px; width:100%; min-width:0; padding:3px 8px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; box-sizing:border-box;">${timeText}</span>
                </div>
            </div>
            <div class="card-body mush-card-body" style="gap: 8px; padding: 12px; display:flex; flex-direction:column; flex:1;">
                <div class="mush-hero-row" style="display:flex; align-items:center; gap:10px; min-height:52px;">
                    <div class="mush-avatar-col" style="flex:0 0 52px; display:flex; flex-direction:column; align-items:center; gap:6px;">
                        ${item.user ? `
                        <div class="mush-avatar-circle" style="background:${uTheme.bg}; color:${uTheme.color}; font-weight:${uTheme.fw}; font-family:${uTheme.ff}; border-radius:50%; width:52px; height:52px; display:flex; align-items:center; justify-content:center; line-height:1; text-align:center; overflow:hidden; border: 2px solid ${uTheme.border}; box-shadow: 0 2px 4px rgba(0,0,0,0.05); flex-shrink:0; ${uTheme.bgImg ? `background-image:${uTheme.bgImg}; background-size:${uTheme.bgSize}; background-position:${uTheme.bgPos}; background-repeat:no-repeat;` : ''}">
                            <span class="mush-avatar-text" style="font-size:14px; word-break:break-all; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; padding:0 2px;">${escapeHtml(item.user)}</span>
                        </div>
                        ` : `
                        <button class="mush-claim-btn" onclick="openClaimModalById('${item.id}')" style="background:linear-gradient(135deg, #60a5fa, #3b82f6); color:white; border:none; border-radius:50%; width:52px; height:52px; display:flex; flex-direction:column; align-items:center; justify-content:center; cursor:pointer; box-shadow:0 2px 6px rgba(59,130,246,0.3); transition:all 0.2s; flex-shrink:0; padding:0;">
                            <span class="mush-claim-icon" style="font-size:16px; line-height:1; margin-bottom:2px; transform:translateY(1px);">🙋</span>
                            <span class="mush-claim-label" style="font-size:11px; font-weight:bold; line-height:1;">認領</span>
                        </button>
                        `}
                    </div>
                    <div style="display:flex; flex-direction:column; justify-content:center; gap:4px; flex:1; min-width:0;">
                        <span class="card-title mush-landmark-title" style="font-size:15.5px; margin:0; line-height:1.35; font-weight:800; word-break:break-word; overflow-wrap:break-word; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden;">${safeName}</span>
                        ${locHtml}
                    </div>
                </div>
                <div style="display:flex; flex-direction:column; margin-top:auto;">
                    ${slotsHtml}
                    <div class="mush-actions-wrap" style="display:flex; justify-content:space-between; align-items:center; margin-top:8px; border-top:1px solid #f1f5f9; padding-top:8px;">
                        <div class="mush-actions-row" style="display:flex; gap:8px; flex:1; justify-content:space-between;">${actionHtml}</div>
                    </div>
                </div>
            </div>
            ${isFull ? `<div style="position:absolute; inset:0; display:flex; align-items:center; justify-content:center; pointer-events:none; border-radius:12px; overflow:hidden;">
                <span style="font-size:72px; opacity:0.1; transform:rotate(-15deg); line-height:1; user-select:none;">🈵</span>
            </div>` : ''}
        `;
        return card;
    }

        // ===== 明信片動態常用標籤推薦 =====
    function getTagEmoji(tag) {
        if (!tag) return '';
        const t = tag.toLowerCase();
        if (t.includes('櫻花') || t.includes('花季')) return '🌸 ';
        if (t.includes('缺')) return '⚠️ ';
        if (t.includes('絕版')) return '📦 ';
        if (t.includes('金盆') || t.includes('特殊金盆')) return '🏺 ';
        if (t.includes('節慶') || t.includes('萬聖') || t.includes('聖誕')) return '🎃 ';
        if (t.includes('菇窩')) return '🍄 ';
        if (t.includes('日本')) return '🇯🇵 ';
        if (t.includes('台灣') || t.includes('臺灣')) return '🇹🇼 ';
        if (t.includes('香港')) return '🇭🇰 ';
        if (t.includes('新加坡')) return '🇸🇬 ';
        if (t.includes('澳洲') || t.includes('澳大利亞')) return '🇦🇺 ';
        if (t.includes('美國')) return '🇺🇸 ';
        if (t.includes('英國')) return '🇬🇧 ';
        if (t.includes('南韓') || t.includes('韓國')) return '🇰🇷 ';
        if (t.includes('車站') || t.includes('地鐵') || t.includes('火車')) return '🚉 ';
        if (t.includes('機場')) return '✈️ ';
        if (t.includes('美術館') || t.includes('博物館') || t.includes('展覽')) return '🖼️ ';
        if (t.includes('溫泉')) return '♨️ ';
        if (t.includes('咖啡')) return '☕ ';
        if (t.includes('神社') || t.includes('寺') || t.includes('廟')) return '⛩️ ';
        if (t.includes('公園')) return '🌲 ';
        if (t.includes('ikea') || t.includes('宜家')) return '🛋️ ';
        return '';
    }

    function setPostcardSearch(val) {
        const input = document.getElementById('postcard-search');
        if (!input) return;
        const current = input.value.trim();
        if (current === val.trim()) {
            input.value = '';
        } else {
            input.value = val;
        }
        updateView();
    }

    function renderPostcardQuickSearch() {
        const container = document.getElementById('postcard-quick-tags');
        if (!container) return;

        const currentSearch = (document.getElementById('postcard-search')?.value || '').trim();

        // 統計資料庫內所有標籤、活動、分類與國家（排除黑名單關鍵字）
        const blacklist = new Set(['特殊金盆', '隱藏', '菇窩', '京都漫步', '巨菇', '缺', '無圖片', '常駐', '期間']);
        const tagCounts = {};
        const addCount = (name) => {
            if (!name) return;
            const clean = name.trim();
            if (!clean || clean.length < 2 || blacklist.has(clean)) return;
            tagCounts[clean] = (tagCounts[clean] || 0) + 1;
        };

        if (Array.isArray(postcardList)) {
            postcardList.forEach(pc => {
                if (pc.sgActivity) addCount(pc.sgActivity);
                if (pc.type && pc.type !== '菇' && pc.type !== '花') addCount(pc.type);
                if (pc.country) addCount(pc.country);
                if (pc.discontinued) addCount('絕版');
                if (pc.tag) {
                    const parts = pc.tag.split(/[,，、/／\s]+/).filter(Boolean);
                    parts.forEach(p => addCount(p));
                }
            });
        }

        // 雙重確認排除指定項目與「缺」
        ['特殊金盆', '隱藏', '菇窩', '京都漫步', '巨菇', '缺'].forEach(k => delete tagCounts[k]);

        // 依出現頻率高至低排序，取前 4 個熱門項目
        const sortedTags = Object.keys(tagCounts)
            .sort((a, b) => tagCounts[b] - tagCounts[a])
            .slice(0, 4);

        const isMissingActive = currentSearch === '缺';
        const isNoAuthActive = currentSearch === '未授權';
        const isDupActive = currentSearch === '重複';
        const pcOnlyForDup = Array.isArray(postcardList) ? postcardList.filter(i => i.type !== '特殊金盆') : [];
        const dupMapForQuick = buildPostcardDupPartners(pcOnlyForDup);
        const dupTotalCount = dupMapForQuick.size;
        let html = `
            <button type="button" onclick="setPostcardSearch('缺')" style="padding:4px 10px; border-radius:12px; border:1px solid ${isMissingActive ? '#dc2626' : '#fca5a5'}; background:${isMissingActive ? '#dc2626' : '#fef2f2'}; font-size:12px; cursor:pointer; color:${isMissingActive ? '#ffffff' : '#b91c1c'}; font-weight:bold; transition:all 0.15s; display:inline-flex; align-items:center; gap:3px;">
                ⚠️ 缺
            </button>
            ${dupTotalCount > 0 ? `
            <button type="button" onclick="setPostcardSearch('重複')" style="padding:4px 10px; border-radius:12px; border:1px solid ${isDupActive ? '#d97706' : '#fcd34d'}; background:${isDupActive ? '#d97706' : '#fffbeb'}; font-size:12px; cursor:pointer; color:${isDupActive ? '#ffffff' : '#b45309'}; font-weight:bold; transition:all 0.15s; display:inline-flex; align-items:center; gap:3px;" title="點擊篩選所有重複收藏的明信片">
                🔄 重複 (${dupTotalCount})
            </button>` : ''}
            <button type="button" onclick="setPostcardSearch('未授權')" style="padding:4px 10px; border-radius:12px; border:1px solid ${isNoAuthActive ? '#6d28d9' : '#ddd6fe'}; background:${isNoAuthActive ? '#6d28d9' : '#f5f3ff'}; font-size:12px; cursor:pointer; color:${isNoAuthActive ? '#ffffff' : '#6d28d9'}; font-weight:bold; transition:all 0.15s; display:inline-flex; align-items:center; gap:3px;">
                🔑 未授權
            </button>
        `;

        sortedTags.forEach(tag => {
            const isActive = currentSearch.toLowerCase() === tag.toLowerCase();
            const emoji = getTagEmoji(tag);
            const count = tagCounts[tag];
            const bg = isActive ? 'var(--primary, #10b981)' : '#f3f4f6';
            const color = isActive ? '#ffffff' : 'var(--text-main, #374151)';
            const border = isActive ? 'var(--primary, #10b981)' : '#e5e7eb';

            html += `
                <button type="button" onclick="setPostcardSearch('${escapeHtml(tag).replace(/'/g, "\\'")}')" 
                    style="padding:4px 10px; border-radius:12px; border:1px solid ${border}; background:${bg}; font-size:12px; cursor:pointer; color:${color}; font-weight:${isActive ? 'bold' : '500'}; transition:all 0.15s; display:inline-flex; align-items:center; gap:3px;"
                    title="搜尋：${escapeHtml(tag)} (${count} 筆)">
                    ${emoji}${escapeHtml(tag)}
                </button>
            `;
        });

        container.innerHTML = html;
    }

    let _updateViewTimer = null;
    function updateView() {
        // Debounce：多個 Firebase 監聽器同時觸發時，合併成一次渲染，避免重複插入卡片
        if (_updateViewTimer) clearTimeout(_updateViewTimer);
        _updateViewTimer = setTimeout(_doUpdateView, 50);
    }
    let _lastDupDiagSig = '';
    let _lastDupDiagAt = 0;
    function runMushroomDupDiagnostic(mushCoordCount) {
        const dupCoords = Object.keys(mushCoordCount).filter(c => mushCoordCount[c] > 1);
        let banner = document.getElementById('mush-dup-diag-banner');
        if (dupCoords.length === 0) {
            if (banner) { banner.style.display = 'none'; banner.innerHTML = ''; }
            _lastDupDiagSig = '';
            return;
        }
        if (!banner) {
            const qfBar = document.getElementById('mushroom-quick-filter-bar');
            if (!qfBar || !qfBar.parentNode) return;
            banner = document.createElement('div');
            banner.id = 'mush-dup-diag-banner';
            banner.style.cssText = 'margin:0 0 10px 0; padding:8px 10px; border-radius:10px; background:#fefce8; border:1.5px solid #eab308; color:#854d0e; font-size:11.5px; line-height:1.45;';
            qfBar.parentNode.insertBefore(banner, qfBar.nextSibling);
        }

        const localByCoord = {};
        dupCoords.forEach(c => {
            localByCoord[c] = dataList
                .filter(i => normalizeCoords(i.coords || '').toLowerCase() === c)
                .map(i => ({ id: i.id, sn: i.sn, user: i.user || '', t: i.targetTime }));
        });
        const sig = JSON.stringify(localByCoord);
        const now = Date.now();
        if (sig === _lastDupDiagSig && now - _lastDupDiagAt < 15000) return;
        _lastDupDiagSig = sig;
        _lastDupDiagAt = now;

        const localTotal = dataList.length;
        banner.style.display = 'block';
        banner.innerHTML = `🔬 診斷：偵測到 ${dupCoords.length} 組重複座標（本機共 ${localTotal} 筆），正在比對伺服器資料...`;

        const restUrl = firebaseConfig.databaseURL.replace(/\/$/, '') + '/mushrooms_v2.json?t=' + now;
        fetch(restUrl)
            .then(r => r.json())
            .then(raw => {
                const serverEntries = Object.entries(raw || {}).map(([id, v]) => {
                    const dec = dbDecrypt(v) || {};
                    return {
                        id,
                        sn: dec.sn,
                        user: dec.user || '',
                        t: dec.targetTime != null ? dec.targetTime : null,
                        c: normalizeCoords(dec.coords || '').toLowerCase()
                    };
                });
                const domCards = document.querySelectorAll('#active-list .grid-card, #unclaimed-list .grid-card, #pinned-grid .grid-card').length;
                const lines = [];
                const detailLines = [`時間：${new Date().toLocaleTimeString()} | DOM:${domCards} / 本機:${localTotal} / 伺服器:${serverEntries.length}`];

                dupCoords.forEach(c => {
                    const locList = localByCoord[c] || [];
                    const srvList = serverEntries.filter(s => s.c === c);
                    const snLabel = locList[0] && locList[0].sn != null ? `#${locList[0].sn}` : c;
                    const srvIds = new Set(srvList.map(s => s.id));
                    const extraIds = locList.filter(x => !srvIds.has(x.id)).map(x => x.id);
                    const extraHint = extraIds.length > 0 ? `（本機多出：${extraIds.map(id => id.slice(0, 8)).join(', ')}）` : '';
                    lines.push(`<div>• <b>${escapeHtml(snLabel)}</b>：本機 <b>${locList.length}</b> 筆 ／ 伺服器 <b>${srvList.length}</b> 筆 ${escapeHtml(extraHint)}</div>`);
                    detailLines.push(`${snLabel} (${c}) -> local:${locList.length} server:${srvList.length}`);
                    locList.forEach(x => detailLines.push(`  [local] id=${x.id} sn=${x.sn} u=${x.user} t=${x.t}`));
                    srvList.forEach(x => detailLines.push(`  [server] id=${x.id} sn=${x.sn} u=${x.user} t=${x.t}`));
                });

                window._lastMushDupDiagText = detailLines.join('\n');
                banner.innerHTML = `
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
                        <span style="font-weight:800;">🔬 重複診斷（DOM ${domCards} / 本機 ${localTotal} / 伺服器 ${serverEntries.length}）</span>
                        <button type="button" onclick="navigator.clipboard.writeText(window._lastMushDupDiagText||'').then(()=>{const o=this.textContent;this.textContent='已複製';setTimeout(()=>this.textContent=o,1500);})" style="padding:2px 8px; border-radius:6px; border:1px solid #ca8a04; background:#ffffff; color:#854d0e; font-size:11px; font-weight:700; cursor:pointer; white-space:nowrap;">📋 複製診斷</button>
                    </div>
                    ${lines.join('')}
                `;
            })
            .catch(err => {
                banner.innerHTML = `🔬 診斷：本機偵測到 ${dupCoords.length} 組重複座標，但伺服器比對失敗（${escapeHtml(err && err.message ? err.message : '網路錯誤')}）`;
            });
    }

    function _doUpdateView() { 
        const activeEl = document.getElementById('active-list'), unclaimEl = document.getElementById('unclaimed-list');
        const prefix = currentMode === 'goldbasin' ? 'goldbasin' : 'postcard';
        const pcEl = document.getElementById(prefix + '-container');
        if (!activeEl || !unclaimEl || !pcEl) return;
        const now = Date.now();

        renderPlayerRoster();
        renderPostcardQuickSearch();

        const mushCoordCount = {};
        dataList.forEach(item => {
            const c = normalizeCoords(item.coords || '').toLowerCase();
            if (c) mushCoordCount[c] = (mushCoordCount[c] || 0) + 1;
        });
        runMushroomDupDiagnostic(mushCoordCount);

        const sortedM = [...dataList].sort((a, b) => {
            if (a.targetTime == null && b.targetTime == null) return 0;
            if (a.targetTime == null) return 1; if (b.targetTime == null) return -1;
            return a.targetTime - b.targetTime;
        });

        // ── 巨菇搜尋篩選 ──
        const mushSearchInput = document.getElementById('mushroom-search');
        const mushSearchClear = document.getElementById('mushroom-search-clear');
        const mushSearchVal = mushSearchInput ? mushSearchInput.value.trim().toLowerCase() : '';
        if (mushSearchClear) mushSearchClear.style.display = mushSearchVal ? 'block' : 'none';

        // 判斷是否為座標搜尋
        let mushSearchCoords = null;
        const mushCoordMatch = mushSearchVal.match(/(-?\d+(?:\.\d+)?)(?:[\s,，]+)(-?\d+(?:\.\d+)?)/);
        if (mushCoordMatch) {
            mushSearchCoords = { lat: parseFloat(mushCoordMatch[1]), lng: parseFloat(mushCoordMatch[2]) };
        }
        const mushSearchKw = mushSearchVal.split(/\s+/).filter(Boolean);

        const mushMatchesKeywordOnly = (item) => {
            if (selectedMushPlayer) {
                if (!mushHasPlayer(item, selectedMushPlayer, selectedMushPlayerMode)) return false;
            }
            if (!mushSearchVal) return true;
            if (mushSearchCoords) {
                const ic = (item.coords || '').match(/(-?\d+(?:\.\d+)?)(?:[\s,，]+)(-?\d+(?:\.\d+)?)/);
                if (!ic) return false;
                const dist = getDistanceFromLatLonInKm(mushSearchCoords.lat, mushSearchCoords.lng, parseFloat(ic[1]), parseFloat(ic[2]));
                return dist < 0.1; // 100m 內
            }
            const slotNames = Array.isArray(item.slots) ? item.slots.filter(s => s && s !== '✔️') : [];
            const haystack = [item.name, item.coords, item.country, item.city, item.user, item.tag, item.kind, ...slotNames]
                .map(v => (v || '').toLowerCase()).join(' ');
            return mushSearchKw.every(kw => haystack.includes(kw));
        };

        const mushMatchesQuickFilter = (item) => {
            if (mushQuickFilter === 'all') return true;
            const isClaimed = Boolean(item.user && item.user.trim() !== '');
            const isElem = isMushroomElemental(item);
            if (mushQuickFilter === 'active') return isClaimed;
            if (mushQuickFilter === 'unclaimed') return !isClaimed;
            if (mushQuickFilter === '24h') return isClaimed && item.targetTime != null && (item.targetTime - now <= 86400000);
            if (mushQuickFilter === 'open_slots') {
                if (!isClaimed) return false;
                const filled = (item.slots || ['', '', '', '', '']).filter(s => s !== '').length;
                return filled < 5;
            }
            if (mushQuickFilter === 'giant') return !isElem;
            if (mushQuickFilter === 'elemental') return isElem;
            return true;
        };

        const mushMatchesSearch = (item) => mushMatchesKeywordOnly(item) && mushMatchesQuickFilter(item);

        // 計算快篩膠囊統計數量（基於目前關鍵字與玩家過濾結果）
        const kwMatchedMush = sortedM.filter(mushMatchesKeywordOnly);
        currentFilteredMushrooms = sortedM.filter(mushMatchesSearch);

        const qfBar = document.getElementById('mushroom-quick-filter-bar');
        if (qfBar) {
            const cntAll = kwMatchedMush.length;
            const cntActive = kwMatchedMush.filter(i => i.user && i.user.trim() !== '').length;
            const cntUnclaimed = kwMatchedMush.filter(i => !i.user || i.user.trim() === '').length;
            const cnt24h = kwMatchedMush.filter(i => i.user && i.user.trim() !== '' && i.targetTime != null && (i.targetTime - now <= 86400000)).length;
            const cntOpenSlots = kwMatchedMush.filter(i => {
                if (!i.user || i.user.trim() === '') return false;
                return (i.slots || ['', '', '', '', '']).filter(s => s !== '').length < 5;
            }).length;
            const cntGiant = kwMatchedMush.filter(i => !isMushroomElemental(i)).length;
            const cntElem = kwMatchedMush.filter(i => isMushroomElemental(i)).length;

            const pillStyle = (active, activeBg, activeColor, activeBorder) =>
                `padding:4px 10px; border-radius:999px; font-size:11.5px; font-weight:800; cursor:pointer; transition:all 0.15s; white-space:nowrap; border:1.5px solid ${active ? activeBorder : '#e2e8f0'}; background:${active ? activeBg : '#f8fafc'}; color:${active ? activeColor : '#475569'};`;

            const playerModeBtn = (mode, label) => {
                const isAct = selectedMushPlayerMode === mode;
                return `<button type="button" onclick="setMushPlayerFilterMode('${mode}')" style="padding:3px 8px; border-radius:999px; font-size:11px; font-weight:800; cursor:pointer; border:1.5px solid ${isAct ? '#0284c7' : '#cbd5e1'}; background:${isAct ? '#e0f2fe' : '#ffffff'}; color:${isAct ? '#0369a1' : '#64748b'}; white-space:nowrap;">${label}</button>`;
            };
            const playerFilterBadge = selectedMushPlayer
                ? `<span style="display:inline-flex; align-items:center; gap:4px; flex-wrap:wrap;">
                    <button type="button" onclick="toggleMushPlayerFilter('${escapeHtml(selectedMushPlayer).replace(/'/g, "\\'")}')" style="padding:4px 10px; border-radius:999px; font-size:11.5px; font-weight:800; cursor:pointer; background:#ecfdf5; color:#047857; border:1.5px solid #10b981; display:inline-flex; align-items:center; gap:4px; white-space:nowrap;">👤 ${escapeHtml(selectedMushPlayer)} ✕</button>
                    ${playerModeBtn('all', '全部')}
                    ${playerModeBtn('claimed', '認領')}
                    ${playerModeBtn('joined', '參戰')}
                </span>`
                : '';

            qfBar.innerHTML = `
                <div class="mush-qf-pills" style="display:flex; flex-wrap:wrap; gap:5px; align-items:center;">
                    ${playerFilterBadge}
                    <button type="button" onclick="setMushQuickFilter('all')" style="${pillStyle(mushQuickFilter === 'all', '#1e293b', '#ffffff', '#1e293b')}">全部 (${cntAll})</button>
                    <button type="button" onclick="setMushQuickFilter('active')" style="${pillStyle(mushQuickFilter === 'active', '#dcfce7', '#15803d', '#86efac')}">🟢 追蹤中 (${cntActive})</button>
                    <button type="button" onclick="setMushQuickFilter('unclaimed')" style="${pillStyle(mushQuickFilter === 'unclaimed', '#fef9c3', '#a16207', '#fde047')}">🟡 待認領 (${cntUnclaimed})</button>
                    <button type="button" onclick="setMushQuickFilter('24h')" style="${pillStyle(mushQuickFilter === '24h', '#ffedd5', '#c2410c', '#fdba74')}">🔥 24h內 (${cnt24h})</button>
                    <button type="button" onclick="setMushQuickFilter('open_slots')" style="${pillStyle(mushQuickFilter === 'open_slots', '#e0f2fe', '#0369a1', '#7dd3fc')}">🈳 有空位 (${cntOpenSlots})</button>
                    <button type="button" onclick="setMushQuickFilter('giant')" style="${pillStyle(mushQuickFilter === 'giant', '#fef3c7', '#92400e', '#fcd34d')}">🍄 巨菇 (${cntGiant})</button>
                    <button type="button" onclick="setMushQuickFilter('elemental')" style="${pillStyle(mushQuickFilter === 'elemental', '#f3e8ff', '#6b21a8', '#d8b4fe')}">🌿 元素菇 (${cntElem})</button>
                </div>
                ${currentFilteredMushrooms.length > 0 ? `
                    <button type="button" class="mush-qf-copy-btn" onclick="copyFilteredMushroomCoords(this)" style="background:linear-gradient(135deg,#0ea5e9,#2563eb); color:#fff; border:none; border-radius:999px; padding:5px 12px; font-size:11.5px; font-weight:800; cursor:pointer; box-shadow:0 2px 6px rgba(37,99,235,0.25); display:inline-flex; align-items:center; gap:4px; white-space:nowrap;">
                        📋 複製篩選座標 (${currentFilteredMushrooms.length} 筆)
                    </button>
                ` : ''}
            `;
        }

        activeEl.innerHTML = ''; unclaimEl.innerHTML = '';
        let actCount = 0, uncCount = 0;
        const activeGroup1 = []; const activeGroup2 = [];

        const unclaimedQueue = [];

        sortedM.forEach(item => {
            if (!mushMatchesSearch(item)) return; // 搜尋與快篩過濾
            let timeText = '<span class="not-set">尚未設定</span>', isExp = false;

            if (item.user === "") {
                if (pinnedMushroomsSet.has(item.id)) return; // 待認領菇若已 pin，也不重複出現
                const midnightUTC = getUnclaimedMidnightUTC(item);
                if (now >= midnightUTC) {
                    timeText = '已換日過期'; isExp = true;
                } else {
                    timeText = `<span class="live-timer" data-type="mushroom-unclaimed" data-target="${midnightUTC}">換日 ${getRemainingText(midnightUTC, now)}</span>`;
                }
                unclaimedQueue.push({ item, midnightUTC, timeText, isExp });
            } else {
                if (pinnedMushroomsSet.has(item.id)) return; // 已在重點區塊，不重複出現
                if (item.targetTime != null) {
                    if (item.targetTime - now <= 0) { timeText = '已過期/可開打！'; isExp = true; }
                    else {
                        const clockStr = formatMushTargetClock(item.targetTime, now);
                        timeText = `<span class="live-timer" data-type="mushroom-claimed" data-target="${item.targetTime}">${getRemainingText(item.targetTime, now)}</span>${clockStr ? ` <span class="mush-clock-desktop" style="font-size:11px; color:#047857; font-weight:700; opacity:0.9;">${clockStr}</span>` : ''}`;
                    }
                }
                actCount++;
                const isDup = item.coords && mushCoordCount[normalizeCoords(item.coords).toLowerCase()] > 1;
                const card = createMushroomCard(item, now, isExp, timeText, isDup);
                if (item.targetTime == null) activeGroup2.push(card);
                else {
                    if (item.targetTime - now <= 86400000) activeGroup1.push(card);
                    else activeGroup2.push(card);
                }
            }
        });

        // 待認領菇：換日時間少的排前面，已過期的排最後，再依種類分群
        unclaimedQueue.sort((a, b) => a.midnightUTC - b.midnightUTC);

        const unclaimGiant = unclaimedQueue.filter(x => !isMushroomElemental(x.item));
        const unclaimNormal = unclaimedQueue.filter(x => isMushroomElemental(x.item));

        // 待認領群組：永遠分群顯示（有資料才顯示該群）
        const unclaimGiantCards = unclaimGiant.map(({ item, timeText, isExp }) => { 
            uncCount++; 
            const isDup = item.coords && mushCoordCount[normalizeCoords(item.coords).toLowerCase()] > 1;
            return createMushroomCard(item, now, isExp, timeText, isDup); 
        });
        const unclaimNormalCards = unclaimNormal.map(({ item, timeText, isExp }) => { 
            uncCount++; 
            const isDup = item.coords && mushCoordCount[normalizeCoords(item.coords).toLowerCase()] > 1;
            return createMushroomCard(item, now, isExp, timeText, isDup); 
        });

        renderMGroup(unclaimEl, unclaimGiantCards, 'unc-giant', '🍄 巨菇', false, 'grouped');
        renderMGroup(unclaimEl, unclaimNormalCards, 'unc-normal', '🍄 元素菇', false, 'grouped');

        // ── 重點標記區塊（置頂） ──
        const pinnedNow = getPinnedMushrooms();
        const pinnedGrid = document.getElementById('pinned-grid');
        const pinnedListEl = document.getElementById('pinned-list');
        const pinnedCountEl = document.getElementById('pinned-count-badge');
        if (pinnedGrid) pinnedGrid.innerHTML = '';
        const pinnedMatchedCards = [];
        sortedM.forEach(item => {
            if (!pinnedNow.has(item.id)) return;
            if (!mushMatchesSearch(item)) return;
            let timeText2 = '<span class="not-set">尚未設定</span>', isExp2 = false;
            if (item.user === "") {
                // 待認領菇：顯示換日倒數
                const midnightUTC2 = getUnclaimedMidnightUTC(item);
                if (now >= midnightUTC2) { timeText2 = '已換日過期'; isExp2 = true; }
                else { timeText2 = `<span class="live-timer" data-type="mushroom-unclaimed" data-target="${midnightUTC2}">換日 ${getRemainingText(midnightUTC2, now)}</span>`; }
            } else if (item.targetTime != null) {
                if (item.targetTime - now <= 0) { timeText2 = '已過期/可開打！'; isExp2 = true; }
                else {
                    const clockStr2 = formatMushTargetClock(item.targetTime, now);
                    timeText2 = `<span class="live-timer" data-type="mushroom-claimed" data-target="${item.targetTime}">${getRemainingText(item.targetTime, now)}</span>${clockStr2 ? ` <span class="mush-clock-desktop" style="font-size:11px; color:#047857; font-weight:700; opacity:0.9;">${clockStr2}</span>` : ''}`;
                }
            }
            const isDup2 = item.coords && mushCoordCount[normalizeCoords(item.coords).toLowerCase()] > 1;
            pinnedMatchedCards.push(createMushroomCard(item, now, isExp2, timeText2, isDup2));
        });
        if (pinnedGrid && pinnedListEl) {
            pinnedMatchedCards.forEach(c => pinnedGrid.appendChild(c));
            pinnedListEl.style.display = pinnedMatchedCards.length > 0 ? 'block' : 'none';
            if (pinnedCountEl) pinnedCountEl.textContent = `${pinnedMatchedCards.length} 筆`;
        }

        // 分類模式：讀取 select 開關
        const groupMode = document.getElementById('mushroom-group-logic') ? document.getElementById('mushroom-group-logic').value : 'grouped';
        renderMGroup(activeEl, activeGroup1, 'm-group-1', '⏳ 一天內 (含可開打)', false, groupMode);
        renderMGroup(activeEl, activeGroup2, 'm-group-2', '⏳ 一天後 (或未設定)', true, groupMode);

        const hideActiveSection = (mushQuickFilter === 'unclaimed');
        const hideUnclaimedSection = (mushQuickFilter === 'active' || mushQuickFilter === '24h' || mushQuickFilter === 'open_slots' || Boolean(selectedMushPlayer));
        const activeHeadingEl = document.getElementById('active-section-heading');
        if (activeHeadingEl) {
            const showActiveHeading = pinnedMatchedCards.length > 0 && !hideActiveSection && actCount > 0;
            activeHeadingEl.style.display = showActiveHeading ? 'flex' : 'none';
            if (showActiveHeading) activeHeadingEl.textContent = `🟢 追蹤中 (${actCount} 筆)`;
        }
        const uncHeadingEl = document.getElementById('unclaimed-section-heading');
        if (uncHeadingEl) uncHeadingEl.style.display = hideUnclaimedSection ? 'none' : '';
        activeEl.style.display = hideActiveSection ? 'none' : '';
        unclaimEl.style.display = hideUnclaimedSection ? 'none' : '';
        document.getElementById('active-empty').style.display = (!hideActiveSection && actCount === 0 && pinnedMatchedCards.length === 0) ? 'block' : 'none';
        document.getElementById('unclaimed-empty').style.display = (!hideUnclaimedSection && uncCount === 0) ? 'block' : 'none';

        const summaryEl = document.getElementById('mushroom-summary-badge');
        if (sortedM.length > 0) {
            summaryEl.innerHTML = currentFilteredMushrooms.length !== sortedM.length
                ? `顯示 ${currentFilteredMushrooms.length} / 共 ${sortedM.length} 筆`
                : `共 ${sortedM.length} 筆`;
            summaryEl.style.display = 'block';
        } else { summaryEl.style.display = 'none'; }

        pcEl.innerHTML = '';
        const searchInput = document.getElementById(prefix + '-search');
        const pcSearchVal = searchInput ? searchInput.value.trim().toLowerCase() : '';
        const searchClearEl = document.getElementById(prefix + '-search-clear');
        if (searchClearEl) searchClearEl.style.display = pcSearchVal ? 'block' : 'none';
        let searchCoords = null;
        const coordMatch = pcSearchVal.match(/(-?\d+(?:\.\d+)?)(?:[\s,，]+)(-?\d+(?:\.\d+)?)/);
        if (coordMatch) {
            searchCoords = { lat: parseFloat(coordMatch[1]), lon: parseFloat(coordMatch[2]) };
            postcardList.forEach(item => {
                const ic = (item.coords || '').match(/(-?\d+(?:\.\d+)?)(?:[\s,，]+)(-?\d+(?:\.\d+)?)/);
                item._dist = ic ? getDistanceFromLatLonInKm(searchCoords.lat, searchCoords.lon, parseFloat(ic[1]), parseFloat(ic[2])) : 99999;
            });
        }
        const rawSearchKw = pcSearchVal.split(/\s+/).filter(Boolean);
        const searchKw = rawSearchKw.map(kw => kw.replace(/^(?:發表者|提供者|上傳者|作者|發表人|分享者|user|provider|author)[：:]/i, ''));
        const isSearching = (searchKw.length > 0 || searchCoords !== null);
        const filterInput = document.getElementById(prefix + '-filter');
        const filterState = filterInput ? filterInput.value : 'all';
        const recentInput = document.getElementById(prefix + '-recent-filter');
        const recentFilter = recentInput ? recentInput.value : 'all';
        let customDaysMs = null;
        let customStartMs = null;
        let customEndMs = null;
        let hasActiveTimeFilter = false;
        if (recentFilter === 'custom_days') {
            const daysInput = document.getElementById('postcard-custom-days');
            const parsedDays = daysInput ? parseInt(daysInput.value, 10) : NaN;
            if (Number.isFinite(parsedDays) && parsedDays > 0) {
                customDaysMs = parsedDays * 86400000;
                hasActiveTimeFilter = true;
            }
        } else if (recentFilter === 'custom_range') {
            const startInput = document.getElementById('postcard-date-start');
            const endInput = document.getElementById('postcard-date-end');
            let sVal = startInput ? startInput.value : '';
            let eVal = endInput ? endInput.value : '';
            if (sVal && eVal && sVal > eVal) {
                const tmp = sVal;
                sVal = eVal;
                eVal = tmp;
            }
            customStartMs = parseLocalDateBoundary(sVal, false);
            customEndMs = parseLocalDateBoundary(eVal, true);
            if (customStartMs !== null || customEndMs !== null) {
                hasActiveTimeFilter = true;
            }
        } else if (recentFilter !== 'all') {
            const presetDays = parseInt(recentFilter, 10);
            if (Number.isFinite(presetDays) && presetDays > 0) {
                customDaysMs = presetDays * 86400000;
                hasActiveTimeFilter = true;
            }
        }
        const searchLogicInput = document.getElementById('search-logic');
        const searchLogic = searchLogicInput ? searchLogicInput.value : 'and';

        // 建立重複判斷 Map（支援歐語重音符號正規化、座標 30m 內容錯、並記錄重複對象）
        const pcDupPartners = buildPostcardDupPartners(postcardList);
        const checkIsDuplicate = (item) => {
            if (!item || item.discontinued) return false;
            return pcDupPartners.has(item.id);
        };
        const getPcDupBadgeHtml = (item) => {
            if (!checkIsDuplicate(item)) return '';
            const partners = pcDupPartners.get(item.id) || [];
            const detail = partners.slice(0, 2).map(p => {
                const prov = p.provider ? `(${escapeHtml(p.provider)})` : '';
                return `「${escapeHtml(p.name)}」${prov} [${p.reason}]`;
            }).join('、');
            const safeItemId = String(item.id || '').replace(/'/g, "\\'");
            const partnerIdsCsv = partners.map(p => String(p.id || '')).filter(Boolean).join(',').replace(/'/g, "\\'");
            const ignoreBtn = partnerIdsCsv
                ? `<button type="button" onclick="ignorePostcardDupPair('${safeItemId}', '${partnerIdsCsv}', event)" style="margin-top:4px; display:inline-flex; align-items:center; gap:2px; font-size:10px; font-weight:800; color:#92400e; background:#fffbeb; border:1px solid #f59e0b; border-radius:4px; padding:1.5px 6px; cursor:pointer; line-height:1.3;" title="標記為同地標不同版本，不再提醒重複">✕ 非重複</button>`
                : '';
            return `<div class="pc-dup-detail-box" style="color:#b45309; font-size:10px; font-weight:bold; background:#fef3c7; padding:4px 6px; border-radius:5px; border:1px dashed #f59e0b; line-height:1.35;"><div>⚠️ 重複收藏${detail ? `：與 ${detail}` : ''}</div>${ignoreBtn}</div>`;
        };

        const filteredPc = [...postcardList].map(item => {
            let m = [];
            if (!item.name || item.name === "未命名") m.push("名稱");
            if (!item.country) m.push("國家");
            if (!item.coords) m.push("座標");
            if (!item.image || item.image === "無圖片") m.push("圖片");
            return { ...item, missingFields: m };
        }).sort((a,b) => {
            const typeCmp = String(a.type).localeCompare(String(b.type), 'zh-TW');
            if (typeCmp !== 0) return typeCmp;
            
            if (String(a.type).trim() === '菇窩') {
                const offsetA = getOffsetByCountry(a.country);
                const offsetB = getOffsetByCountry(b.country);
                if (offsetA !== offsetB) return offsetB - offsetA;
            }
            
            // 1. 國家排序（有填國家的排前面）
            const cA = String(a.country || '').trim();
            const cB = String(b.country || '').trim();
            if (cA !== cB) {
                if (!cA) return 1;
                if (!cB) return -1;
                return cA.localeCompare(cB, 'zh-Hant');
            }

            // 2. 城市排序（同國家內依城市排序，有填城市的排前面）
            const cityA = String(a.city || '').trim();
            const cityB = String(b.city || '').trim();
            if (cityA !== cityB) {
                if (!cityA) return 1;
                if (!cityB) return -1;
                return cityA.localeCompare(cityB, 'zh-Hant');
            }

            // 3. 行政區排序（若有填寫）
            const distA = String(a.district || '').trim();
            const distB = String(b.district || '').trim();
            if (distA !== distB) {
                if (!distA) return 1;
                if (!distB) return -1;
                return distA.localeCompare(distB, 'zh-Hant');
            }

            // 4. 座標排序（依緯度由北到南、經度由西到東，讓鄰近地點排在一起）
            const mA = String(a.coords || '').match(/(-?\d+(?:\.\d+)?)(?:[\s,，]+)(-?\d+(?:\.\d+)?)/);
            const mB = String(b.coords || '').match(/(-?\d+(?:\.\d+)?)(?:[\s,，]+)(-?\d+(?:\.\d+)?)/);
            if (mA && mB) {
                const latDiff = parseFloat(mB[1]) - parseFloat(mA[1]);
                if (Math.abs(latDiff) > 0.00001) return latDiff;
                const lonDiff = parseFloat(mA[2]) - parseFloat(mB[2]);
                if (Math.abs(lonDiff) > 0.00001) return lonDiff;
            } else if (mA && !mB) {
                return -1;
            } else if (!mA && mB) {
                return 1;
            }

            return String(a.name || '').localeCompare(String(b.name || ''), 'zh-Hant');
        }).filter(item => {
            if (currentMode === 'postcard' && item.type === '特殊金盆') return false;
            if (currentMode === 'goldbasin' && item.type !== '特殊金盆') return false;

            const favList = Array.isArray(cloudFavorites) ? cloudFavorites : [];
            const isCol = favList.includes(item.id);
            if (filterState === 'collected' && !isCol) return false;
            if (filterState === 'uncollected' && isCol) return false;
            if (filterState === 'fav' && !cloudPcFav.includes(item.id)) return false;
            
            if (hasActiveTimeFilter) {
                const itemTime = getCreatedAt(item.id);
                if (customDaysMs !== null) {
                    if (now - itemTime > customDaysMs) return false;
                } else {
                    if (customStartMs !== null && itemTime < customStartMs) return false;
                    if (customEndMs !== null && itemTime > customEndMs) return false;
                }
            }
            
            if (searchCoords) {
                if (item._dist > 1) return false;
            } else if (searchKw.length > 0) {
                const missingText = item.missingFields.length > 0 ? "缺少 缺" + item.missingFields.join(" 缺") : "";
                const dupText = checkIsDuplicate(item) ? "重複 重複收藏" : "";
                const favText = cloudPcFav.includes(item.id) ? '最愛 我的最愛' : '';
                const providerStr = (item.provider || '').trim();
                const providerText = providerStr ? `發表者:${providerStr} 提供者:${providerStr} 作者:${providerStr} 發表者 提供者 上傳者 作者 發表人 分享者 ${providerStr}` : '';
                const authStr = (item.auth || '').trim();
                const text = `${item.type} ${item.country} ${item.city || ''} ${item.district || ''} ${item.name} ${item.subname || ''} ${item.tag} ${providerText} ${authStr} ${item.coords} ${item.discontinued ? '絕版' : ''} ${favText} ${missingText} ${dupText}`.toLowerCase();
                
                const checkKw = (kw) => {
                    if (kw === '未授權' || kw === '無授權') return !authStr;
                    if (kw === '授權' || kw === '已授權') return !!authStr;
                    if (kw.startsWith('授權:')) return authStr.toLowerCase().includes(kw.replace('授權:', ''));
                    return text.includes(kw);
                };

                if (searchLogic === 'and') {
                    if (!searchKw.every(checkKw)) return false;
                } else {
                    if (!searchKw.some(checkKw)) return false;
                }
            }
            return true;
        });

        // ===== 明信片專屬：國家/城市連動選單、4 格互動統計儀表板、快篩列 =====
        let selPcCountry = '';
        let selPcCity = '';
        if (currentMode === 'postcard') {
            const pcOnly = postcardList.filter(i => i.type !== '特殊金盆');
            const pcCountryEl = document.getElementById('postcard-country-filter');
            const pcCityEl = document.getElementById('postcard-city-filter');
            const pcSearchClearEl = document.getElementById('postcard-search-clear');
            if (pcSearchClearEl) pcSearchClearEl.style.display = pcSearchVal ? 'block' : 'none';

            selPcCountry = pcCountryEl ? pcCountryEl.value : '';
            if (pcCountryEl) {
                const countries = [...new Set(pcOnly.map(i => toTW((i.country || '').trim())).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'zh-Hant'));
                if (selPcCountry && !countries.includes(selPcCountry)) selPcCountry = '';
                pcCountryEl.innerHTML = '<option value="">🌍 全部國家</option>' +
                    countries.map(c => `<option value="${escapeHtml(c)}" ${selPcCountry === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('');
            }
            const cityPool = selPcCountry ? pcOnly.filter(i => toTW((i.country || '').trim()) === selPcCountry) : pcOnly;
            selPcCity = pcCityEl ? pcCityEl.value : '';
            if (pcCityEl) {
                const cities = [...new Set(cityPool.map(i => (i.city || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'zh-Hant'));
                if (selPcCity && !cities.includes(selPcCity)) selPcCity = '';
                pcCityEl.innerHTML = '<option value="">🏙️ 全部城市</option>' +
                    cities.map(c => `<option value="${escapeHtml(c)}" ${selPcCity === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('');
            }

            if (selPcCountry) {
                for (let idx = filteredPc.length - 1; idx >= 0; idx--) {
                    if (toTW((filteredPc[idx].country || '').trim()) !== selPcCountry) filteredPc.splice(idx, 1);
                }
            }
            if (selPcCity) {
                for (let idx = filteredPc.length - 1; idx >= 0; idx--) {
                    if ((filteredPc[idx].city || '').trim() !== selPcCity) filteredPc.splice(idx, 1);
                }
            }

            currentFilteredPostcards = filteredPc;
            syncPcLayoutAndDrawerUI();
            syncPcCustomTimeRowsUI();

            // 更新工具列上的「📋 座標」按鈕筆數
            const topCopyBtn = document.getElementById('pc-batch-copy-top-btn');
            if (topCopyBtn) {
                topCopyBtn.innerHTML = `📋 <span class="pc-only-desktop">複製</span>座標 (${filteredPc.length})`;
            }

            const statsEl = document.getElementById('postcard-stats');
            if (statsEl) {
                const ms1d = 1 * 86400000;
                const ms3d = 3 * 86400000;
                const favSet = new Set(Array.isArray(cloudFavorites) ? cloudFavorites : []);
                const pcFavSet = new Set(Array.isArray(cloudPcFav) ? cloudPcFav : []);
                const cnt1d = pcOnly.filter(i => (now - getCreatedAt(i.id)) <= ms1d).length;
                const cnt3d = pcOnly.filter(i => (now - getCreatedAt(i.id)) <= ms3d).length;
                const cntAll = pcOnly.length;
                const cntCollected = pcOnly.filter(i => favSet.has(i.id)).length;
                const cntUncollected = Math.max(0, cntAll - cntCollected);
                const collectedPct = cntAll > 0 ? Math.round((cntCollected / cntAll) * 100) : 0;
                const cntFav = pcOnly.filter(i => pcFavSet.has(i.id)).length;

                const isAllActive = (filterState === 'all' && !hasActiveTimeFilter);
                const isColActive = (filterState === 'collected' || filterState === 'uncollected');
                const isFavActive = (filterState === 'fav');
                const isRecActive = (recentFilter === '1' || recentFilter === '3');

                statsEl.style.display = 'block';
                statsEl.innerHTML = `
                    <div class="pc-stats-unified">
                        <div class="pc-stats-row">
                            <button type="button" class="pc-stat-cell ${isAllActive ? 'active-all' : ''}" onclick="setPcStatQuickFilter('all')" title="點擊顯示全部明信片">
                                <span class="pc-stat-lbl">全部</span>
                                <span class="pc-stat-val">${cntAll}</span>
                                <span class="pc-stat-sub">${filteredPc.length !== cntAll ? `<span class="pc-stat-pill-blue">顯示 ${filteredPc.length}</span>` : '筆'}</span>
                            </button>
                            <button type="button" class="pc-stat-cell ${isColActive ? 'active-collected' : ''}" onclick="setPcStatQuickFilter('collected')" title="點擊篩選「我的收藏」">
                                <span class="pc-stat-lbl" style="color:#b45309;">已收藏</span>
                                <span class="pc-stat-val" style="color:#92400e;">${cntCollected}</span>
                                <span class="pc-stat-sub" style="color:#b45309; font-weight:800;">${collectedPct}%</span>
                            </button>
                            <button type="button" class="pc-stat-cell ${isFavActive ? 'active-fav' : ''}" onclick="setPcStatQuickFilter('fav')" title="點擊篩選「我的最愛」">
                                <span class="pc-stat-lbl" style="color:#e11d48;">我的最愛</span>
                                <span class="pc-stat-val" style="color:#be123c;">${cntFav}</span>
                                <span class="pc-stat-sub">筆</span>
                            </button>
                            <button type="button" class="pc-stat-cell ${isRecActive ? 'active-recent' : ''}" onclick="setPcStatQuickFilter('recent3')" title="點擊切換：近 3 天新增 → 最新 1 天 → 全部">
                                <span class="pc-stat-lbl" style="color:#0369a1;">${recentFilter === '1' ? '最新1天' : '近3天'}</span>
                                <span class="pc-stat-val" style="color:#0c4a6e;">${recentFilter === '1' ? cnt1d : cnt3d}</span>
                                <span class="pc-stat-sub" style="color:#0284c7;">今日 +${cnt1d}</span>
                            </button>
                        </div>
                        <div class="pc-stats-bar-wrap">
                            <div class="pc-stats-bar-track" title="收藏進度 ${cntCollected} / ${cntAll} (${collectedPct}%)">
                                <div class="pc-stats-bar-fill" style="width:${collectedPct}%;"></div>
                            </div>
                            <button type="button" class="pc-stat-uncol-btn ${filterState === 'uncollected' ? 'active' : ''}" onclick="setPcStatQuickFilter('uncollected')" title="點擊篩選：尚未收藏">未收 ${cntUncollected}</button>
                        </div>
                    </div>
                `;
            }
        } else {
            const statsEl = document.getElementById('postcard-stats');
            if (statsEl) statsEl.style.display = 'none';
        }

        let hasReadyGoldBasin = false;
        for (let item of postcardList) {
            if (item.type === '特殊金盆' && item.sgCooldown) {
                const st = getSgItemStatus(item);
                if (st.isClaimable) {
                    hasReadyGoldBasin = true;
                    break;
                }
            }
        }

        // ===== 特殊金盆專屬：地區連動選單、Bento 儀表板、狀態快篩列 =====
        if (currentMode === 'goldbasin') {
            const allGbItems = postcardList.filter(i => i.type === '特殊金盆');
            const gbCountryEl = document.getElementById('goldbasin-country-filter');
            const gbCityEl = document.getElementById('goldbasin-city-filter');
            let selGbCountry = gbCountryEl ? gbCountryEl.value : '';
            if (gbCountryEl) {
                const countries = [...new Set(allGbItems.map(i => toTW((i.country || '').trim())).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'zh-Hant'));
                if (selGbCountry && !countries.includes(selGbCountry)) selGbCountry = '';
                gbCountryEl.innerHTML = '<option value="">🌍 全部國家</option>' +
                    countries.map(c => `<option value="${escapeHtml(c)}" ${selGbCountry === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('');
            }
            const countryPool = selGbCountry ? allGbItems.filter(i => toTW((i.country || '').trim()) === selGbCountry) : allGbItems;
            let selGbCity = gbCityEl ? gbCityEl.value : '';
            if (gbCityEl) {
                const cities = [...new Set(countryPool.map(i => (i.city || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'zh-Hant'));
                if (selGbCity && !cities.includes(selGbCity)) selGbCity = '';
                gbCityEl.innerHTML = '<option value="">🏙️ 全部城市</option>' +
                    cities.map(c => `<option value="${escapeHtml(c)}" ${selGbCity === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('');
            }

            // 以 filteredPc (已套用關鍵字/收藏/時間) 再套用國家與城市過濾
            if (selGbCountry) {
                for (let idx = filteredPc.length - 1; idx >= 0; idx--) {
                    if (toTW((filteredPc[idx].country || '').trim()) !== selGbCountry) filteredPc.splice(idx, 1);
                }
            }
            if (selGbCity) {
                for (let idx = filteredPc.length - 1; idx >= 0; idx--) {
                    if ((filteredPc[idx].city || '').trim() !== selGbCity) filteredPc.splice(idx, 1);
                }
            }

            // 計算三大分類統計（供頂部 Bento 儀表板顯示）
            let limTotal = 0, limClaimable = 0, limMinDays = null;
            let permTotal = 0, permClaimable = 0;
            let discTotal = 0;
            let missTotal = 0;

            filteredPc.forEach(item => {
                const st = getSgItemStatus(item);
                item._sgStatus = st;
                if (st.hasMissing) missTotal++;
                if (st.isDisc) {
                    discTotal++;
                } else if (item.sgType === '期間') {
                    limTotal++;
                    if (st.isClaimable) limClaimable++;
                    if (st.daysLeft !== null && (limMinDays === null || st.daysLeft < limMinDays)) limMinDays = st.daysLeft;
                } else {
                    permTotal++;
                    if (st.isClaimable) permClaimable++;
                }
            });

            const bentoEl = document.getElementById('gb-bento-dashboard');
            if (bentoEl) {
                bentoEl.classList.toggle('gb-bento-cal-mode', gbViewMode === 'calendar');
                const activeTotal = limTotal + permTotal;
                const activeClaimable = limClaimable + permClaimable;
                bentoEl.innerHTML = `
                    <button type="button" class="gb-status-pill ${gbCategoryTab === 'all' ? 'active-all' : ''}" onclick="setGbCategoryTab('all')">🌟 全部 <span class="chip-count">${filteredPc.length}</span></button>
                    <button type="button" class="gb-status-pill ${gbCategoryTab === 'limited' ? 'active-limited' : ''}" onclick="setGbCategoryTab('limited')">🔥 期間 <span class="chip-count">${limTotal}</span>${limMinDays !== null ? `<span style="font-size:10.5px; font-weight:800; opacity:0.85;"> · ⏰剩${limMinDays}天</span>` : ''}</button>
                    <button type="button" class="gb-status-pill ${gbCategoryTab === 'permanent' ? 'active-permanent' : ''}" onclick="setGbCategoryTab('permanent')">📌 常駐 <span class="chip-count">${permTotal}</span></button>
                    <button type="button" class="gb-status-pill ${gbCategoryTab === 'discontinued' ? 'active-discontinued' : ''}" onclick="setGbCategoryTab('discontinued')">📦 絕版 <span class="chip-count">${discTotal}</span></button>
                    <span class="gb-chip-sep"></span>
                    <button type="button" class="gb-status-pill ${gbStatusFilter === 'claimable' ? 'active-claimable' : ''}" onclick="setGbStatusFilter(gbStatusFilter === 'claimable' ? 'all' : 'claimable')">🎁 可領 <span class="chip-count">${activeClaimable}</span></button>
                    ${(missTotal > 0 || gbStatusFilter === 'missing') ? `<button type="button" class="gb-status-pill ${gbStatusFilter === 'missing' ? 'active-missing' : ''}" onclick="setGbStatusFilter(gbStatusFilter === 'missing' ? 'all' : 'missing')">⚠️ 缺資料 <span class="chip-count">${missTotal}</span></button>` : ''}
                `;
            }

            // 套用大分類 Tab 過濾
            if (gbCategoryTab !== 'all') {
                for (let idx = filteredPc.length - 1; idx >= 0; idx--) {
                    const item = filteredPc[idx];
                    const st = item._sgStatus || getSgItemStatus(item);
                    if (gbCategoryTab === 'limited' && (st.isDisc || item.sgType !== '期間')) filteredPc.splice(idx, 1);
                    else if (gbCategoryTab === 'permanent' && (st.isDisc || item.sgType === '期間')) filteredPc.splice(idx, 1);
                    else if (gbCategoryTab === 'discontinued' && !st.isDisc) filteredPc.splice(idx, 1);
                }
            }

            // 統計目前分類下的狀態數量（供狀態快篩列與一鍵複製可領座標使用）
            const claimablePool = filteredPc.filter(i => (i._sgStatus || getSgItemStatus(i)).isClaimable);
            const coolingPool = filteredPc.filter(i => (i._sgStatus || getSgItemStatus(i)).isCooling);
            const missingPool = filteredPc.filter(i => (i._sgStatus || getSgItemStatus(i)).hasMissing);
            currentClaimableGbList = claimablePool;

            const statusBarEl = document.getElementById('gb-status-bar');
            if (statusBarEl) {
                statusBarEl.innerHTML = `
                    <div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center;">
                        <button type="button" class="gb-status-pill ${gbStatusFilter === 'all' ? 'active-all' : ''}" onclick="setGbStatusFilter('all')">
                            全部狀態 (${filteredPc.length})
                        </button>
                        <button type="button" class="gb-status-pill ${gbStatusFilter === 'claimable' ? 'active-claimable' : ''}" onclick="setGbStatusFilter('claimable')">
                            🎁 今日可領 (${claimablePool.length})
                        </button>
                        <button type="button" class="gb-status-pill ${gbStatusFilter === 'cooling' ? 'active-cooling' : ''}" onclick="setGbStatusFilter('cooling')">
                            ⏳ 冷卻倒數中 (${coolingPool.length})
                        </button>
                        <button type="button" class="gb-status-pill ${gbStatusFilter === 'missing' ? 'active-missing' : ''}" onclick="setGbStatusFilter('missing')">
                            ⚠️ 缺資料 (${missingPool.length})
                        </button>
                    </div>
                    ${claimablePool.length > 0 ? `
                        <button type="button" onclick="copyClaimableGoldbasinCoords(this)" style="background:linear-gradient(135deg,#f59e0b,#d97706); color:#fff; border:none; border-radius:10px; padding:6px 12px; font-size:12px; font-weight:800; cursor:pointer; box-shadow:0 2px 8px rgba(217,119,6,0.3); display:inline-flex; align-items:center; gap:5px; white-space:nowrap;">
                            📋 複製今日可領座標 (${claimablePool.length} 筆)
                        </button>
                    ` : ''}
                `;
            }

            // 套用狀態快篩
            if (gbStatusFilter !== 'all') {
                for (let idx = filteredPc.length - 1; idx >= 0; idx--) {
                    const st = filteredPc[idx]._sgStatus || getSgItemStatus(filteredPc[idx]);
                    if (gbStatusFilter === 'claimable' && !st.isClaimable) filteredPc.splice(idx, 1);
                    else if (gbStatusFilter === 'cooling' && !st.isCooling) filteredPc.splice(idx, 1);
                    else if (gbStatusFilter === 'missing' && !st.hasMissing) filteredPc.splice(idx, 1);
                }
            }

            // 特殊金盆視圖切換：金盆清單 vs 活動月行事曆
            const calWrapper = document.getElementById('gb-calendar-wrapper');
            const calTools = document.getElementById('gb-cal-tools');
            if (gbViewMode === 'calendar') {
                if (calWrapper) calWrapper.style.display = 'block';
                if (calTools) calTools.style.display = 'flex';
                if (pcEl) pcEl.style.display = 'none';
                renderGbCalendar();
            } else {
                if (calWrapper) calWrapper.style.display = 'none';
                if (calTools) calTools.style.display = 'none';
                if (pcEl) pcEl.style.display = 'grid';
            }
        }
        const gbNavBtn = document.getElementById('nav-goldbasin');
        if (gbNavBtn) {
            if (hasReadyGoldBasin) {
                gbNavBtn.classList.add('nav-notify');
            } else {
                gbNavBtn.classList.remove('nav-notify');
            }
        }

        let vCount = 0; const pcGroups = {};
        // 張倒數中的菇即時提出，不分群，排最前
        const countdownItems = [];
        filteredPc.forEach(item => { 
            let type = item.type ? String(item.type).trim() : '未分類'; 
            
            if (type === '菇' && item.targetTime != null) {
                const rem = item.targetTime - now;
                if (rem > -300000) { 
                    countdownItems.push(item);
                    return; // 倒數中的不放入分組
                }
            }
            if (!pcGroups[type]) pcGroups[type] = []; 
            pcGroups[type].push(item); 
        });

        const createPostcardCardElement = (item, currentType, isCountdownCard = false) => {
            const safeC = toTW(escapeHtml(item.country)), safeT = escapeHtml(item.tag), safeI = escapeHtml(item.image);
            const favList = Array.isArray(cloudFavorites) ? cloudFavorites : [];
            const isFav = favList.includes(item.id);
            const isPcFav = cloudPcFav.includes(item.id);
            const isMushType = (item.type === '菇');
            const hasActiveTimer = isMushType && item.targetTime != null && (item.targetTime - now > -300000);
            const hasClearBtn = isMushType && item.targetTime && item.targetTime > now;
            let isReady = false;
            let timeHtml = '';

            if (isCountdownCard || currentType === '⏳ 倒數中 (菇)' || hasActiveTimer) {
                if (item.targetTime - now <= 0) {
                    isReady = true;
                    timeHtml = `<div style="background:#fef2f2; color:#dc2626; border:1px solid #fca5a5; font-size:11.5px; font-weight:800; padding:3px 7px; border-radius:7px; display:flex; align-items:center; justify-content:space-between; gap:4px;"><span>🔥 [可開打!]</span><span style="font-size:10px; opacity:0.85;">已到期</span></div>`;
                } else {
                    const clockStr = formatMushTargetClock(item.targetTime, now);
                    timeHtml = `<div style="background:#fff1f2; color:#e11d48; border:1px solid #fecdd3; font-size:11.5px; font-weight:800; padding:3px 7px; border-radius:7px; display:flex; align-items:center; justify-content:space-between; gap:4px; white-space:nowrap; overflow:hidden;"><span>⏳ <span class="live-timer" data-type="postcard-timer" data-target="${item.targetTime}">[${getShortRemainingText(item.targetTime, now)}]</span></span>${clockStr ? `<span style="font-size:10px; color:#be123c; font-weight:700;">${clockStr}</span>` : ''}</div>`;
                }
            }

            const isDuplicate = checkIsDuplicate(item);
            const dupBadge = getPcDupBadgeHtml(item);
            let distBadge = '';
            if (searchCoords && item._dist <= 1) {
                const distText = item._dist < 1 ? (item._dist * 1000).toFixed(0) + ' m' : item._dist.toFixed(1) + ' km';
                distBadge = `<div style="color:#065f46; font-size:10px; font-weight:bold; background:#d1fae5; padding:2px 6px; border-radius:5px; border:1px dashed #10b981; text-align:center;">📏 距離 ${distText}</div>`;
            }

            const pTheme = getUserColorTheme(item.provider);
            let providerHtml = '';
            if (item.provider) {
                const safeProvSearch = escapeHtml(item.provider).replace(/'/g, "\\'");
                if (pTheme.bgImg) {
                    providerHtml = `<span class="pc-clickable-pill" onclick="setPostcardSearch('${safeProvSearch}')" title="點擊篩選發表者：${escapeHtml(item.provider)}" style="display:inline-flex; align-items:center; gap:3px; background:#f1f5f9; border:1px solid #cbd5e1; padding:1.5px 6px; border-radius:10px; font-size:10.5px; font-weight:bold; color:#334155; line-height:1.2;"><span style="width:13px; height:13px; border-radius:50%; background-image:${pTheme.bgImg}; background-size:cover; background-position:center; display:inline-block; border:1px solid #10b981; flex-shrink:0;"></span>${escapeHtml(item.provider)}</span>`;
                } else {
                    providerHtml = `<span class="pc-clickable-pill" onclick="setPostcardSearch('${safeProvSearch}')" title="點擊篩選發表者：${escapeHtml(item.provider)}" style="background:${pTheme.bg}; color:${pTheme.color}; border:1px solid ${pTheme.border}; padding:1.5px 6px; border-radius:10px; font-size:10.5px; font-weight:bold; display:inline-flex; align-items:center; gap:2px; line-height:1.2;">🧑 ${escapeHtml(item.provider)}</span>`;
                }
            }

            const tagTokens = String(item.tag || '').split(/[\s,，、]+/).map(s => s.trim()).filter(Boolean);
            const tagPillHtml = tagTokens.length > 0
                ? tagTokens.map(tk => {
                    const safeTk = escapeHtml(tk);
                    return `<span class="tag-badge pc-clickable-pill" onclick="setPostcardSearch('${safeTk.replace(/'/g, "\\'")}')" title="點擊篩選標籤：${safeTk}" style="padding:1.5px 6px; font-size:10.5px;">${safeTk}</span>`;
                }).join('')
                : '';
            const safeSubname = item.subname ? escapeHtml(item.subname) : '';
            const authPillHtml = item.auth
                ? `<span class="pc-clickable-pill" onclick="setPostcardSearch('授權:${escapeHtml(item.auth).replace(/'/g, "\\'")}')" title="點擊篩選授權：${escapeHtml(item.auth)}" style="background:#f5f3ff; color:#6d28d9; border:1px solid #ddd6fe; padding:1.5px 5px; border-radius:5px; font-size:10px; font-weight:700; display:inline-flex; align-items:center; gap:2px;">🔑 ${escapeHtml(item.auth)}</span>`
                : '';

            let tzBadge = '';
            if (currentType === '菇窩' || item.type === '菇窩') {
                const tzDiff = getOffsetByCountry(item.country) - 8;
                if (tzDiff !== 0) {
                    const tzText = tzDiff > 0 ? `+${tzDiff}` : `${tzDiff}`;
                    tzBadge = `<span style="color:#0284c7; font-weight:900; margin-right:3px;">(${tzText})</span>`;
                }
            }

            const remSec = hasClearBtn ? Math.max(0, Math.floor((item.targetTime - now) / 1000)) : 0;
            const initH = remSec > 0 ? Math.floor(remSec / 3600) : 0;
            const initM = remSec > 0 ? Math.floor((remSec % 3600) / 60) : 0;
            const timeSetRow = isMushType ? `
                <div id="time-setter-${item.id}" style="display:none; margin-top:4px; padding:6px; background:linear-gradient(135deg,rgba(14,165,233,0.08),rgba(99,102,241,0.06)); border-radius:10px; border:1px solid rgba(14,165,233,0.25);">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                        <span style="font-size:10px; font-weight:700; color:#0ea5e9; letter-spacing:0.5px;">⏱ 快速設定剩餘時間</span>
                        <button type="button" onclick="toggleCardTimeSetter('${item.id}', event)" style="background:transparent; border:none; color:#94a3b8; font-size:11px; cursor:pointer; padding:0 2px;">✕</button>
                    </div>
                    <div style="display:flex; align-items:center; gap:4px; flex-wrap:nowrap;">
                        <div style="display:flex; flex:1; min-width:0; align-items:center; justify-content:center; gap:2px; background:var(--card-bg,#fff); border:1px solid rgba(14,165,233,0.35); border-radius:6px; padding:2px 4px;">
                            <input type="text" inputmode="numeric" pattern="[0-9]*" value="${initH}" id="pc-h-${item.id}" style="width:24px; padding:0; font-size:13px; font-weight:700; border:none; text-align:right; background:transparent; color:inherit; outline:none;" onfocus="this.select()">
                            <span style="font-size:10px; font-weight:600; color:#94a3b8; margin-right:2px;">h</span>
                            <span style="color:#cbd5e1; font-size:12px; font-weight:300;">:</span>
                            <input type="text" inputmode="numeric" pattern="[0-9]*" value="${initM}" id="pc-m-${item.id}" style="width:24px; padding:0; font-size:13px; font-weight:700; border:none; text-align:right; background:transparent; color:inherit; outline:none;" onfocus="this.select()">
                            <span style="font-size:10px; font-weight:600; color:#94a3b8;">m</span>
                        </div>
                        <button onclick="setPostcardTime('${item.id}','pc-h-${item.id}','pc-m-${item.id}')" style="flex:0 0 auto; background:linear-gradient(135deg,#0ea5e9,#6366f1); color:white; border:none; border-radius:6px; padding:4px 7px; font-size:11.5px; font-weight:700; cursor:pointer; white-space:nowrap;">✓</button>
                        ${hasClearBtn ? `<button onclick="clearPostcardTime('${item.id}')" title="清除倒數" style="flex:0 0 auto; background:rgba(239,68,68,0.1); color:#ef4444; border:1px solid rgba(239,68,68,0.3); border-radius:6px; padding:4px 6px; font-size:11px; font-weight:600; cursor:pointer;">✕</button>` : ''}
                    </div>
                </div>
            ` : '';

            const discWatermark = item.discontinued
                ? `<div style="position:absolute; top:0; left:0; width:100%; height:100%; display:flex; align-items:center; justify-content:center; pointer-events:none; z-index:5;">
                    <div style="transform:rotate(-30deg); font-size:26px; font-weight:900; color:rgba(220,38,38,0.82); border:3.5px solid rgba(220,38,38,0.82); padding:3px 9px; border-radius:6px; letter-spacing:3px; text-shadow:0 1px 4px rgba(0,0,0,0.25); font-family:serif; white-space:nowrap;">絕版</div>
                   </div>`
                : '';

            const imgHtml = (safeI && safeI !== "無圖片")
                ? `<img src="${safeI}" loading="lazy" class="card-img" onclick="openImageLightbox(this.src)">`
                : `<div class="card-img-placeholder">無圖片</div>`;

            const timerActBtn = isMushType
                ? `<button class="btn-sm btn-default" style="flex:0 0 auto; padding:5px 6px; background:${hasClearBtn ? '#e0f2fe' : '#f8fafc'}; color:${hasClearBtn ? '#0284c7' : '#475569'}; border:1px solid ${hasClearBtn ? '#7dd3fc' : '#e2e8f0'};" onclick="toggleCardTimeSetter('${item.id}', event)" title="快速設定剩餘時間">⏱️</button>`
                : '';

            const card = document.createElement('div');
            card.className = `grid-card ${isReady ? 'alert-pulse' : ''} ${isDuplicate ? 'duplicate-card' : ''}`;
            card.innerHTML = `
                <div class="card-img-box" style="position:relative;">
                    ${imgHtml}
                    ${discWatermark}
                    <div class="card-badge-type">${escapeHtml(item.type)}</div>
                    <div class="pc-top-actions-overlay">
                        <button class="card-fav-btn ${isPcFav ? 'fav-on' : 'fav-off'}" onclick="togglePcFav('${item.id}')" title="${isPcFav ? '取消我的最愛' : '加入我的最愛'}">${isPcFav ? '❤️' : '🤍'}</button>
                        <button class="card-star-btn ${isFav ? 'active' : 'inactive'}" onclick="toggleCollectPostcard('${item.id}')" title="${isFav ? '已收藏 (點擊取消)' : '標記為已收藏'}">${isFav ? '⭐' : '✰'}</button>
                    </div>
                </div>
                <div class="card-body pc-card-body">
                    <div class="card-title pc-card-title" title="${escapeHtml(item.name)}">${tzBadge}${escapeHtml(item.name)}</div>
                    ${safeSubname ? `<div class="pc-card-subname" title="${safeSubname}" style="font-size:11px; color:#64748b; font-weight:600; margin-top:-2px; line-height:1.25; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${safeSubname}</div>` : ''}
                    ${timeHtml}
                    <div class="pc-loc-line" title="🌍 ${safeC || '未提供'}${item.city ? ' · ' + escapeHtml(item.city) : ''}${item.district ? ' ' + escapeHtml(item.district) : ''}">🌍 ${safeC || '未提供'}${item.city ? ` · ${escapeHtml(item.city)}` : ''}${item.district ? ` ${escapeHtml(item.district)}` : ''}</div>
                    ${(providerHtml || tagPillHtml || authPillHtml) ? `<div class="pc-meta-row">${providerHtml}${tagPillHtml}${authPillHtml}</div>` : ''}
                    ${item.note ? `<div class="pc-card-note" style="font-size:11px; color:#475569; background:#f8fafc; border:1px solid #e2e8f0; border-radius:6px; padding:4px 7px; line-height:1.4; word-break:break-word;">📝 ${linkifyHtml(item.note)}</div>` : ''}
                    ${dupBadge}
                    ${distBadge}
                    ${item.missingFields && item.missingFields.length > 0 ? `<div class="pc-missing-box" style="color:#ef4444; font-size:10px; font-weight:bold; background:#fee2e2; padding:2px 6px; border-radius:5px; border:1px solid #f87171;">⚠️ 缺少：${item.missingFields.join('、')}</div>` : ''}
                    ${timeSetRow}
                    <div class="card-actions pc-card-actions" style="display:flex; gap:4px; margin-top:auto; padding-top:4px;">
                        <button class="btn-sm btn-default" style="flex:1.2; background:#eff6ff; color:#1d4ed8; border:1px solid #bfdbfe; font-weight:800;" onclick="copyCoords('${escapeHtml(item.coords).replace(/'/g, "\\'")}', this)" title="複製座標">📍<span class="pc-wall-hide"> 複製</span></button>
                        ${item.coords ? `<button class="btn-sm btn-default" style="flex:0.8; background:#f0fdf4; color:#15803d; border:1px solid #bbf7d0;" onclick="goToMapCoords('${escapeHtml(item.coords).replace(/'/g, "\\'")}')" title="在地圖上查看">🗺️<span class="pc-only-desktop"> 地圖</span></button>` : ''}
                        ${timerActBtn}
                        <button class="btn-sm btn-edit" style="flex:0 0 auto; padding:5px 7px;" onclick="openTimeModalById('${item.id}', 'postcard')" title="修改明信片">✏️</button>
                    </div>
                </div>
            `;
            return card;
        };

        // 倒數中明信片：排序後直接渲染，小標題分隔線（跨滿整排 Grid）
        if (countdownItems.length > 0) {
            countdownItems.sort((a, b) => (a.targetTime || 0) - (b.targetTime || 0));
            const secDiv = document.createElement('div');
            secDiv.style.cssText = 'grid-column: 1 / -1; display:flex; align-items:center; gap:8px; padding:6px 4px 2px;';
            secDiv.innerHTML = `
                <span style="font-size:13.5px;font-weight:900;color:#ef4444;">⏳ 倒數中明信片</span>
                <span style="font-size:11.5px;color:#ef4444;font-weight:800;background:#fee2e2;padding:2px 8px;border-radius:999px;border:1px solid #fca5a5;">${countdownItems.length} 筆</span>
                <span style="flex:1;height:2px;background:linear-gradient(90deg,#fca5a5,transparent);border-radius:2px;"></span>
                <button type="button" onclick="copyCountdownPostcardCoords(this)" style="background:#fff1f2; color:#e11d48; border:1px solid #fda4af; border-radius:999px; padding:3px 10px; font-size:11px; font-weight:800; cursor:pointer; white-space:nowrap;">📋 複製倒數座標 (${countdownItems.length})</button>
            `;
            pcEl.appendChild(secDiv);
            countdownItems.forEach(item => {
                vCount++;
                pcEl.appendChild(createPostcardCardElement(item, item.type || '菇', true));
            });
        }
        const typeOrder = (a, b) => {
            if (a === '⏳ 倒數中 (菇)') return -1;
            if (b === '⏳ 倒數中 (菇)') return 1;
            if (a === '未分類') return 1;
            if (b === '未分類') return -1;
            return a.localeCompare(b, 'zh-TW');
        };
        
        const renderItem = (item, currentType, ctx) => {
            vCount++;
            if (item.type !== '特殊金盆') {
                pcEl.appendChild(createPostcardCardElement(item, currentType, false));
                return;
            }
            const safeC = toTW(escapeHtml(item.country)), safeT = escapeHtml(item.tag), safeI = escapeHtml(item.image);
            const favList = Array.isArray(cloudFavorites) ? cloudFavorites : [];
            const isFav = favList.includes(item.id);
            const isPcFav = cloudPcFav.includes(item.id); 
            let isReady = false;
            let timeHtml = '';

            const isDuplicate = checkIsDuplicate(item);
            const dupBadge = getPcDupBadgeHtml(item);
            let distBadge = '';
            if (searchCoords && item._dist <= 1) {
                const distText = item._dist < 1 ? (item._dist * 1000).toFixed(0) + ' m' : item._dist.toFixed(1) + ' km';
                distBadge = `<div style="color: #065f46; font-size: 10px; font-weight: bold; margin-top: 4px; background: #d1fae5; padding: 4px 6px; border-radius: 4px; border: 1px dashed #10b981; text-align: center;">📏 距離 ${distText}</div>`;
            }

            const pTheme = getUserColorTheme(item.provider);
            let providerHtml = '';
            if (item.provider) {
                if (pTheme.bgImg) {
                    providerHtml = `<span style="display:inline-flex; align-items:center; gap:4px; background:#f1f5f9; border:1px solid #cbd5e1; padding:2px 6px; border-radius:12px; font-size:11px; margin-left:4px; font-weight:bold; color:#334155; vertical-align:middle; line-height:1.2;">` +
                        `<span style="width:14px; height:14px; border-radius:50%; background-image:${pTheme.bgImg}; background-size:cover; background-position:center; display:inline-block; border:1px solid #10b981; flex-shrink:0;"></span>` +
                        `${escapeHtml(item.provider)}</span>`;
                } else {
                    providerHtml = `<span style="background:${pTheme.bg}; color:${pTheme.color}; border:1px solid ${pTheme.border}; padding:2px 6px; border-radius:10px; font-size:11px; margin-left:4px; font-weight:bold; display:inline-flex; align-items:center; gap:2px; vertical-align:middle; line-height:1.2;">🧑 ${escapeHtml(item.provider)}</span>`;
                }
            }

            const card = document.createElement('div'); 
            card.className = `grid-card ${isReady ? 'alert-pulse' : ''} ${isDuplicate ? 'duplicate-card' : ''}`;
            const imgHtml = (safeI && safeI !== "無圖片") ? `<img src="${safeI}" loading="lazy" class="card-img" onclick="openImageLightbox(this.src)">` : `<div class="card-img-placeholder">無圖片</div>`;
            const discWatermark = item.discontinued
                ? `<div style="position:absolute; top:0; left:0; width:100%; height:100%; display:flex; align-items:center; justify-content:center; pointer-events:none; z-index:5;">
                    <div style="transform:rotate(-30deg); font-size:28px; font-weight:900; color:rgba(220,38,38,0.82); border:4px solid rgba(220,38,38,0.82); padding:4px 10px; border-radius:6px; letter-spacing:4px; text-shadow:0 1px 4px rgba(0,0,0,0.25); font-family:serif; white-space:nowrap;">絕版</div>
                   </div>`
                : '';

            let sgDateBadge = '';
            const st = item._sgStatus || getSgItemStatus(item);
            const isDone = !!(st.cdVal && !st.isDisc && st.hasStarted && st.isCooling && !st.isClaimable);
            card.className += ' sg-card' + (isDone ? ' sg-done' : '');
            const grpFirst = ctx && ctx.first;
            const samePeriodAsGroup = !!(grpFirst
                && (item.sgStart || '') === (grpFirst.sgStart || '')
                && (item.sgEnd || '') === (grpFirst.sgEnd || '')
                && (item.sgDailyStart || '') === (grpFirst.sgDailyStart || '')
                && (item.sgDailyEnd || '') === (grpFirst.sgDailyEnd || ''));
            const s = item.sgStart ? formatSgPeriodDisplay(item.sgStart, false, false) : '';
            const e = item.sgEnd ? formatSgPeriodDisplay(item.sgEnd, false, true) : '';
            const ds = item.sgDailyStart || '';
            const de = item.sgDailyEnd || '';
            // 同群組且期間相同時，期間資訊已顯示在群組標題，卡片內不再重複
            if (item.sgType === '期間' && (s || e || ds || de) && !samePeriodAsGroup) {
                const periodParts = [`📅 ${s || '未定'} ~ ${e || '未定'}`];
                if (!st.isDisc) {
                    if (!st.hasStarted && st.daysUntilStart !== null) {
                        periodParts.push(st.daysUntilStart > 0 ? `${st.daysUntilStart}天後開跑` : '今日開跑');
                    } else if (st.daysLeft !== null && st.daysLeft >= 0) {
                        periodParts.push(`<span style="color:${st.daysLeft <= 3 ? '#dc2626' : '#475569'}; font-weight:800;">剩${st.daysLeft}天</span>`);
                    }
                }
                if (ds || de) periodParts.push(`⏰ 每日 ${ds || '00:00'}~${de || '23:59'}`);
                sgDateBadge += `<div class="sg-period-line">${periodParts.join(' · ')}</div>`;
            }

            // 單一狀態橫條（可領=綠、冷卻=灰藍、待開放=琥珀）與圖片左上角狀態角標
            let sgStatusBar = '';
            let sgCorner = '';
            const sgBar = (cls, text, btnHtml) => `<div class="sg-status ${cls}"><span class="sg-status-text">${text}</span>${btnHtml || ''}</div>`;
            if (st.isDisc) {
                sgCorner = `<div class="sg-corner-badge disc">📦 絕版</div>`;
            } else if (st.cdVal) {
                if (!st.hasStarted) {
                    sgStatusBar = sgBar('pending', '⏳ 尚未開始');
                    sgCorner = `<div class="sg-corner-badge pending">🔜 ${st.daysUntilStart !== null ? (st.daysUntilStart > 0 ? st.daysUntilStart + '天後開跑' : '今日開跑') : '尚未開始'}</div>`;
                } else if (st.isDailyClosed && !st.isCooling) {
                    sgStatusBar = sgBar('pending', `🌙 非開放時段（${st.dailyOpenHint}）`);
                    sgCorner = `<div class="sg-corner-badge pending">🌙 非開放時段</div>`;
                } else if (st.isClaimable) {
                    sgStatusBar = sgBar('ok', '✅ 可領取', `<button type="button" class="sg-btn primary" onclick="markPostcardClaimedToday('${item.id}', event)">🎁 領取</button>`);
                    sgCorner = `<div class="sg-corner-badge ok">🎁 可領</div>`;
                } else if (st.cdVal === 'once') {
                    sgStatusBar = sgBar('cool', '✓ 已領取（限領一次）');
                    sgCorner = `<div class="sg-corner-badge cool">✓ 已領</div>`;
                } else {
                    sgStatusBar = sgBar('cool', `⏳ 下次 ${st.nextShortStr || st.nextStr}`, `<button type="button" class="sg-btn ghost" onclick="markPostcardClaimedToday('${item.id}', event)" title="重新設定為今日已領">✓ 已領</button>`);
                    sgCorner = `<div class="sg-corner-badge cool">⏳ ${st.nextShortStr || st.nextStr}</div>`;
                }
            }

            const sgCoordsEsc = escapeHtml(item.coords).replace(/'/g, "\\'");
            const sgIconActions = `<div class="sg-icon-actions">`
                + `<button type="button" class="sg-icon-btn" title="複製座標" onclick="copyCoords('${sgCoordsEsc}', this, true)">📍</button>`
                + (item.coords ? `<button type="button" class="sg-icon-btn map" title="在地圖上查看" onclick="goToMapCoords('${sgCoordsEsc}')">🗺️</button>` : '')
                + `<button type="button" class="sg-icon-btn edit" title="修改" onclick="openTimeModalById('${item.id}', 'postcard')">✏️</button>`
                + `</div>`;
            const sgTagBadge = (safeT && !grpFirst) ? `<span class="tag-badge">${safeT}</span>` : '';
            card.innerHTML = `
                <div class="card-img-box" style="position:relative;">
                    ${imgHtml}
                    ${discWatermark}
                    ${sgCorner}
                    <button class="card-star-btn ${isFav?'active':'inactive'}" onclick="toggleCollectPostcard('${item.id}')">${isFav?'⭐':'✰'}</button>
                    <button class="card-fav-btn ${isPcFav?'fav-on':'fav-off'}" onclick="togglePcFav('${item.id}')">${isPcFav?'❤️':'🤍'}</button>
                </div>
                <div class="card-body">
                    <div class="sg-title-row"><div class="card-title">${escapeHtml(item.name)}</div>${sgIconActions}</div>
                    ${item.subname ? `<div style="font-size:11px; color:#64748b; font-weight:600; margin-top:-2px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(item.subname)}</div>` : ''}
                    ${timeHtml}
                    <div class="card-sub"><span>🌍 ${safeC || '未提供'}${item.city ? ` · ${escapeHtml(item.city)}` : ''}${item.district ? ` ${escapeHtml(item.district)}` : ''}</span><div style="display:flex; align-items:center; gap:4px; flex-wrap:wrap;">${providerHtml}${sgTagBadge}${item.auth ? `<span title="${escapeHtml(item.auth)}" style="background:#f5f3ff; color:#6d28d9; border:1px solid #ddd6fe; padding:1px 5px; border-radius:5px; font-size:10px; font-weight:700; display:inline-flex; align-items:center; gap:2px; cursor:default;">🔑 ${escapeHtml(item.auth)}</span>` : ''}</div></div>
                    ${item.note ? `<div class="sg-card-note" style="font-size:11px; color:#475569; background:#fffbeb; border:1px solid #fde68a; border-radius:6px; padding:4px 7px; line-height:1.4; word-break:break-word;">📝 ${linkifyHtml(item.note)}</div>` : ''}
                    ${dupBadge}
                    ${distBadge}
                    ${sgDateBadge}
                    ${item.missingFields && item.missingFields.length > 0 ? `<div style="color: #ef4444; font-size: 10px; font-weight: bold; margin-top: 4px; background: #fee2e2; padding: 4px 6px; border-radius: 4px; border: 1px solid #f87171;">⚠️ 缺少：${item.missingFields.join('、')}</div>` : ''}
                    ${sgStatusBar}
                </div>
            `;
            pcEl.appendChild(card);
        };
        
        Object.keys(pcGroups).forEach(type => {
            const gid = 'post-' + type;
            if (!knownPostcardGroups.has(gid)) {
                collapsedGroups.add(gid);
                knownPostcardGroups.add(gid);
            }
        });
        // 僅當「搜尋框關鍵字」改變時自動展開/折疊一次，其餘任何時候皆允許使用者點擊群組標題或「全折疊」收合！
        if (currentMode === 'postcard' && window._lastPcSearchSig !== pcSearchVal) {
            if (typeof window._lastPcSearchSig !== 'undefined') {
                if (pcSearchVal) {
                    knownPostcardGroups.forEach(id => {
                        if (id.startsWith('post-')) collapsedGroups.delete(id);
                    });
                } else {
                    knownPostcardGroups.forEach(id => {
                        if (id.startsWith('post-')) collapsedGroups.add(id);
                    });
                }
            }
            window._lastPcSearchSig = pcSearchVal;
        }
        const favSetForGroup = new Set(Array.isArray(cloudFavorites) ? cloudFavorites : []);

        Object.keys(pcGroups).sort(typeOrder).forEach(type => {
            const groupId = 'post-' + type;
            let isCol = false;
            const isGoldbasinMode = currentMode === 'goldbasin';
            const hideTopLevelGroup = isGoldbasinMode && type === '特殊金盆';

            if (!hideTopLevelGroup) {
                if (!knownPostcardGroups.has(groupId)) { collapsedGroups.add(groupId); knownPostcardGroups.add(groupId); }
                isCol = collapsedGroups.has(groupId);
                const arrow = isCol ? '▶' : '▼';
                const gHead = document.createElement('div');
                gHead.className = `pc-group-banner${!isCol ? ' is-expanded' : ''}`;
                gHead.setAttribute('data-group-id', groupId);

                let hash = 0;
                for (let i = 0; i < type.length; i++) hash = type.charCodeAt(i) + ((hash << 5) - hash);
                const hue = Math.abs(hash) % 360;
                const pastelBg = `hsl(${hue}, 85%, 94%)`;
                const darkText = `hsl(${hue}, 85%, 30%)`;
                const borderColor = `hsl(${hue}, 80%, 82%)`;
                const accentLeft = `hsl(${hue}, 75%, 58%)`;
                gHead.style.borderLeft = `4px solid ${accentLeft}`;
                
                let hasMissingGroup = false;
                let hasClaimableGroup = false;
                let groupCollectedCount = 0;
                let groupCoordCount = 0;
                let groupDupCount = 0;
                pcGroups[type].forEach(item => {
                    if (favSetForGroup.has(item.id)) groupCollectedCount++;
                    if (item.coords && String(item.coords).trim()) groupCoordCount++;
                    if (checkIsDuplicate(item)) groupDupCount++;
                    if ((item.tag || '').includes('缺') || (item.name || '').includes('缺') || (item.note || '').includes('缺') || (item.user || '').includes('缺') || (item.missingFields && item.missingFields.length > 0)) {
                        hasMissingGroup = true;
                    }
                    if (item.type === '特殊金盆') {
                        const st = item._sgStatus || getSgItemStatus(item);
                        if (st.isClaimable) hasClaimableGroup = true;
                    }
                });

                const totalInGroup = pcGroups[type].length;
                const allCol = groupCollectedCount === totalInGroup && totalInGroup > 0;
                const colPct = totalInGroup > 0 ? Math.min(100, Math.round((groupCollectedCount / totalInGroup) * 100)) : 0;

                let groupStatusBadges = '';
                if (hasMissingGroup) groupStatusBadges += `<span class="pc-gb-badge pc-gb-badge-miss" title="含有缺漏資料">缺</span>`;
                if (groupDupCount > 0) groupStatusBadges += `<span class="pc-gb-badge pc-gb-badge-dup" title="含有 ${groupDupCount} 筆重複收藏">🔄${groupDupCount}</span>`;
                if (hasClaimableGroup) groupStatusBadges += `<span class="pc-gb-badge pc-gb-badge-claim">🎁可拿</span>`;

                const groupCopyBtn = (!isGoldbasinMode && groupCoordCount > 0)
                    ? `<button type="button" class="pc-gb-copy-btn" onclick="copyPostcardTypeCoords('${escapeHtml(type).replace(/'/g, "\\'")}', event)" title="複製此分類所有明信片座標 (${groupCoordCount} 筆)">📋<span class="pc-only-desktop"> 座標</span> ${groupCoordCount}</button>`
                    : '';

                if (!isGoldbasinMode) {
                    gHead.innerHTML = `
                        <div class="pc-gb-top">
                            <div class="pc-gb-title-wrap">
                                <span class="pc-gb-arrow">${arrow}</span>
                                <span class="pc-gb-name">${escapeHtml(type)}</span>
                                <span class="pc-gb-count">${totalInGroup}</span>
                            </div>
                            <div class="pc-gb-actions">
                                ${groupStatusBadges}
                                ${groupCopyBtn}
                            </div>
                        </div>
                        <div class="pc-gb-bottom">
                            <div class="pc-gb-bar-track" title="已收藏 ${groupCollectedCount} / 共 ${totalInGroup} 筆 (${colPct}%)">
                                <div class="pc-gb-bar-fill ${allCol ? 'is-full' : ''}" style="width:${colPct}%;"></div>
                            </div>
                            <span class="pc-gb-ratio">${groupCollectedCount}/${totalInGroup}</span>
                            <span class="pc-gb-pct ${allCol ? 'is-full' : ''}">${colPct}%</span>
                        </div>
                    `;
                } else {
                    gHead.innerHTML = `
                        <div class="pc-gb-top">
                            <div class="pc-gb-title-wrap">
                                <span class="pc-gb-arrow">${arrow}</span>
                                <span class="pc-gb-name">${escapeHtml(type)}</span>
                                <span class="pc-gb-count">${totalInGroup}</span>
                            </div>
                            <div class="pc-gb-actions">
                                ${groupStatusBadges}
                            </div>
                        </div>
                    `;
                }

                gHead.addEventListener('click', () => toggleGroup(groupId));
                pcEl.appendChild(gHead);
            }

            if (!isCol) {
                if (searchCoords) {
                    pcGroups[type].sort((a, b) => a._dist - b._dist);
                } else if (type === '⏳ 倒數中 (菇)') {
                    pcGroups[type].sort((a, b) => (a.targetTime || 0) - (b.targetTime || 0));
                }

                if (type === '特殊金盆' && !searchCoords) {
                    // 分大類：期間 (進行中) 優先置頂、其次 常駐、最後 絕版
                    const topGroups = { '期間 (進行中)': [], '常駐': [], '絕版': [] };
                    pcGroups[type].forEach(item => {
                        const st = item._sgStatus || getSgItemStatus(item);
                        item._sgStatus = st;
                        item._isDisc = st.isDisc;

                        if (st.isDisc) {
                            topGroups['絕版'].push(item);
                        } else if (item.sgType === '期間') {
                            topGroups['期間 (進行中)'].push(item);
                        } else {
                            topGroups['常駐'].push(item);
                        }
                    });

                    // 依序渲染這三大類（期間進行中置頂！）
                    const topOrder = ['期間 (進行中)', '常駐', '絕版'];
                    topOrder.forEach(tName => {
                        const tItems = topGroups[tName];
                        if (tItems.length === 0) return;
                        
                        // 大分類標題：期間(進行中)與常駐預設直接展開，減少點擊層級；絕版預設收合
                        const topId = 'pc-sg-top-' + tName;
                        if (!knownPostcardGroups.has(topId)) {
                            if (tName === '絕版' && gbCategoryTab !== 'discontinued') {
                                collapsedGroups.add(topId);
                            }
                            knownPostcardGroups.add(topId);
                        }
                        const isTopCol = collapsedGroups.has(topId) && gbStatusFilter === 'all' && !isSearching;
                        
                        let claimableTopCount = 0;
                        let missingTopCount = 0;
                        tItems.forEach(item => {
                            const st = item._sgStatus || getSgItemStatus(item);
                            if (st.hasMissing) missingTopCount++;
                            if (st.isClaimable) claimableTopCount++;
                        });

                        const th = document.createElement('div');
                        th.className = 'group-header';
                        th.style.cssText = 'grid-column: 1 / -1; background: transparent; box-shadow: none; padding: 4px 0; margin-top: 12px; cursor: pointer;';

                        let bannerBg = 'linear-gradient(90deg, #e0f2fe 0%, #f0f9ff 100%)';
                        let darkText = '#0369a1';
                        let borderColor = '#7dd3fc';
                        let iconStr = '📌';

                        if (tName === '期間 (進行中)') {
                            bannerBg = 'linear-gradient(90deg, #ffedd5 0%, #fff7ed 100%)';
                            darkText = '#c2410c';
                            borderColor = '#fdba74';
                            iconStr = '🔥';
                        } else if (tName === '絕版') {
                            bannerBg = 'linear-gradient(90deg, #e2e8f0 0%, #f8fafc 100%)';
                            darkText = '#475569';
                            borderColor = '#cbd5e1';
                            iconStr = '📦';
                        }

                        let topReminders = '';

                        th.innerHTML = `
                            <div style="width:100%; background:${bannerBg}; border:1.5px solid ${borderColor}; border-left:5px solid ${darkText}; color:${darkText}; padding:9px 15px; border-radius:14px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; font-size:15px; font-weight:900; box-shadow:0 2px 6px rgba(15,23,42,0.04); box-sizing:border-box;">
                                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                                    <span>${isTopCol ? '▶' : '▼'} ${iconStr} ${tName}</span>
                                    <span style="background:rgba(255,255,255,0.85); padding:2px 9px; border-radius:999px; font-size:12.5px; font-weight:900;">${tItems.length} 筆</span>
                                    ${topReminders}
                                </div>
                                <span style="font-size:11.5px; font-weight:700; opacity:0.75;">${isTopCol ? '點擊展開群組' : '點擊收合大類'}</span>
                            </div>
                        `;
                        th.addEventListener('click', () => toggleGroup(topId));
                        pcEl.appendChild(th);
                        
                        if (!isTopCol) {
                            // 依大活動 (mainAct) 分群，內部再分子群組 (subAct)
                            const actMap = {};
                            const mainActOrder = [];
                            tItems.forEach(item => {
                                const info = getPostcardActInfo(item);
                                const mainAct = info.mainAct;
                                const subAct = info.subAct;
                                item._computedMainAct = mainAct;
                                item._computedSubAct = subAct;

                                if (!actMap[mainAct]) {
                                    actMap[mainAct] = { totalItems: [], subMap: {} };
                                    mainActOrder.push(mainAct);
                                }
                                actMap[mainAct].totalItems.push(item);
                                if (!actMap[mainAct].subMap[subAct]) {
                                    actMap[mainAct].subMap[subAct] = [];
                                }
                                actMap[mainAct].subMap[subAct].push(item);
                            });

                            const actRank = {};
                            mainActOrder.forEach(m => {
                                const list = actMap[m].totalItems;
                                let anyClaimable = false, anyNotStarted = false, claimed = 0;
                                list.forEach(it => {
                                    const s = it._sgStatus || getSgItemStatus(it);
                                    if (!s.hasStarted) anyNotStarted = true;
                                    if (s.isClaimable) anyClaimable = true;
                                    else if (s.isCooling || it.sgLast) claimed++;
                                });
                                // 可領取 → 即將開跑 → 冷卻/待處理 → 已領完
                                actRank[m] = anyClaimable ? 0 : ((anyNotStarted && claimed < list.length) ? 1 : (claimed >= list.length ? 3 : 2));
                            });
                            mainActOrder.sort((a, b) => (actRank[a] - actRank[b]) || (a < b ? -1 : (a > b ? 1 : 0))).forEach(mainAct => {
                                const actData = actMap[mainAct];
                                const itemsList = actData.totalItems;
                                
                                const actId = 'pc-act-' + tName + '-' + mainAct;
                                if (!knownPostcardGroups.has(actId)) { collapsedGroups.add(actId); knownPostcardGroups.add(actId); }
                                // 若使用者點選「🎁 今日可領」快篩或正在搜尋，自動展開活動方便直接看卡片
                                const isActCol = collapsedGroups.has(actId) && gbStatusFilter !== 'claimable' && !isSearching;
                                const ah = document.createElement('div');
                                ah.className = 'sq-group-header';
                                
                                let claimableCount = 0;
                                let claimedCount = 0;
                                let notStartedCount = 0;
                                let hasMissing = false;
                                let earliestNextDate = null;
                                let earliestNextStr = '';
                                let earliestNextShortStr = '';
                                let groupDaysLeft = null;
                                let groupDaysUntilStart = null;

                                itemsList.forEach(item => {
                                    const st = item._sgStatus || getSgItemStatus(item);
                                    item._localIsDisc = st.isDisc;
                                    if (st.hasMissing) hasMissing = true;
                                    if (!st.hasStarted) notStartedCount++;
                                    if (st.isClaimable) {
                                        claimableCount++;
                                    } else if (st.isCooling || item.sgLast) {
                                        claimedCount++;
                                        if (st.nextDate && st.cdVal !== 'once') {
                                            if (!earliestNextDate || st.nextDate < earliestNextDate) {
                                                earliestNextDate = st.nextDate;
                                                earliestNextStr = st.nextStr;
                                                earliestNextShortStr = st.nextShortStr || st.nextStr;
                                            }
                                        }
                                    }
                                    if (st.daysLeft !== null && (groupDaysLeft === null || st.daysLeft < groupDaysLeft)) {
                                        groupDaysLeft = st.daysLeft;
                                    }
                                    if (st.daysUntilStart !== null && (groupDaysUntilStart === null || st.daysUntilStart < groupDaysUntilStart)) {
                                        groupDaysUntilStart = st.daysUntilStart;
                                    }
                                });

                                const hasClaimable = claimableCount > 0;
                                const allDiscontinued = itemsList.length > 0 && itemsList.every(item => item._localIsDisc);
                                const isAllClaimed = !allDiscontinued && itemsList.length > 0 && claimedCount >= itemsList.length && !hasClaimable;
                                const groupNotStarted = !allDiscontinued && itemsList.length > 0 && notStartedCount > 0 && !hasClaimable && claimedCount < itemsList.length;

                                if (hasClaimable) {
                                    ah.className += ' alert-pulse';
                                    ah.style.position = 'relative';
                                } else if (isAllClaimed) {
                                    ah.className += ' all-claimed';
                                }

                                const metaParts = [];
                                const firstItem = itemsList[0];
                                if (firstItem && firstItem.sgType === '期間' && (firstItem.sgStart || firstItem.sgEnd)) {
                                    const sStr = firstItem.sgStart ? formatSgPeriodDisplay(firstItem.sgStart, true, false) : '未定';
                                    const eStr = firstItem.sgEnd ? formatSgPeriodDisplay(firstItem.sgEnd, true, true) : '未定';
                                    metaParts.push(`📅 ${sStr}~${eStr}`);
                                    if (!allDiscontinued && !groupNotStarted && groupDaysLeft !== null && groupDaysLeft >= 0) {
                                        metaParts.push(`<span style="color:${groupDaysLeft <= 3 ? '#dc2626' : '#475569'}; font-weight:800;">剩${groupDaysLeft}天</span>`);
                                    }
                                    if (firstItem.sgDailyStart || firstItem.sgDailyEnd) {
                                        metaParts.push(`⏰ 每日 ${firstItem.sgDailyStart || '00:00'}~${firstItem.sgDailyEnd || '23:59'}`);
                                    }
                                }

                                if (firstItem && firstItem.sgType !== '期間' && firstItem.sgOpenDate) {
                                    metaParts.push(`🚀 ${formatSgPeriodDisplay(firstItem.sgOpenDate, false, false)} 開始`);
                                }
                                if (firstItem) {
                                    const cdVal = resolveSgCooldown(firstItem);
                                    if (cdVal && !firstItem._localIsDisc) {
                                        metaParts.push(`⏱ ${formatSgCooldownLabel(cdVal, true)}`);
                                    }
                                }
                                const groupNote = sgGroupNotes[sgGroupNoteKey(mainAct)] || '';
                                const noteHtml = groupNote ? `<div class="sq-note-line">📝 ${linkifyHtml(groupNote)}</div>` : '';
                                const metaPillsHtml = metaParts.length > 0 ? `<div class="sq-meta-line">${metaParts.join(' · ')}</div>` : '';

                                // 領取進度條與最早下次可領日
                                let progressHtml = '';
                                if (!allDiscontinued && itemsList.length > 0) {
                                    const pct = Math.round((claimedCount / itemsList.length) * 100);
                                    const barColor = hasClaimable ? 'linear-gradient(90deg, #f59e0b, #10b981)' : (isAllClaimed ? '#10b981' : '#38bdf8');
                                    let statusNote = '';
                                    if (hasClaimable) {
                                        statusNote = `<span style="color:#d97706; font-weight:800;">🎁 可拿 ${claimableCount}</span>`;
                                    } else if (groupNotStarted) {
                                        const sShort = firstItem && firstItem.sgStart ? formatSgPeriodDisplay(firstItem.sgStart, true, false) : '';
                                        statusNote = `<span style="color:#b45309; font-weight:800;">🔜 ${sShort ? sShort + '開跑' : '尚未開跑'}</span>`;
                                    } else if (earliestNextShortStr && isAllClaimed) {
                                        statusNote = `<span style="color:#0369a1; font-weight:700;">⏳ 下次 ${earliestNextShortStr}</span>`;
                                    } else if (isAllClaimed) {
                                        statusNote = `<span style="color:#15803d; font-weight:800;">✓ 全數已領</span>`;
                                    } else {
                                        statusNote = `<span style="color:#dc2626; font-weight:700;">待領 ${itemsList.length - claimedCount} 筆</span>`;
                                    }
                                    progressHtml = `
                                        <div class="sq-progress-wrap">
                                            <div style="display:flex; justify-content:space-between; align-items:center; gap:4px; font-size:10.5px; color:#64748b; font-weight:700; white-space:nowrap;">
                                                <span>已領 ${claimedCount}/${itemsList.length}</span>
                                                ${statusNote}
                                            </div>
                                            <div class="sq-progress-bar-bg">
                                                <div class="sq-progress-bar-fill" style="width:${pct}%; background:${barColor};"></div>
                                            </div>
                                        </div>
                                    `;
                                }

                                let subReminders = '';

                                const firstCdVal = firstItem ? resolveSgCooldown(firstItem) : '';
                                const claimBtnLabel = hasClaimable
                                    ? '🎁 今日領取'
                                    : (groupNotStarted ? '⏳ 尚未開跑' : (firstCdVal === 'once' && isAllClaimed ? '✓ 已領取' : (isAllClaimed ? '✓ 今日已領' : '🎁 今日領取')));
                                const groupClaimBtnHtml = allDiscontinued ? '' : `
                                    <button type="button" class="group-claim-btn ${!hasClaimable ? 'claimed' : ''}" 
                                            onclick="markGroupClaimedToday('${escapeHtml(mainAct).replace(/'/g, "\\'")}', '__ALL__', event)" 
                                            title="一鍵將群組內所有卡片設為今日已領">
                                        ${claimBtnLabel}
                                    </button>
                                `;
                                
                                const groupCopyBtnHtml = `
                                    <button type="button" class="group-claim-btn claimed"
                                            onclick="copyGroupCoords('${escapeHtml(mainAct).replace(/'/g, "\\'")}', '__ALL__', event)"
                                            title="一鍵複製群組內所有座標">
                                        📋 座標
                                    </button>
                                `;

                                const groupNoteBtnHtml = `
                                    <button type="button" class="group-claim-btn claimed"
                                            onclick="editSgGroupNote('${escapeHtml(mainAct).replace(/'/g, "\\'")}', event)"
                                            title="編輯此活動群組的說明（與個別金盆的說明分開）">
                                        ✏️ 群組說明
                                    </button>
                                `;

                                ah.innerHTML = `
                                    <div class="sq-header-top">
                                        <div class="title">${isActCol ? '▶' : '▼'} ${escapeHtml(mainAct)}${subReminders}</div>
                                        <span class="sq-count-pill">${itemsList.length}筆</span>
                                    </div>
                                    ${progressHtml}
                                    ${metaPillsHtml}
                                    ${noteHtml}
                                    <div class="sq-btn-row">${groupClaimBtnHtml}${groupCopyBtnHtml}${groupNoteBtnHtml}</div>
                                `;
                                ah.addEventListener('click', () => toggleGroup(actId));
                                const noteLineEl = ah.querySelector('.sq-note-line');
                                if (noteLineEl) {
                                    window._sqNoteExpanded = window._sqNoteExpanded || new Set();
                                    ah.classList.add('has-note');
                                    const applyNoteState = (on) => { noteLineEl.classList.toggle('expanded', on); };
                                    applyNoteState(window._sqNoteExpanded.has(actId));
                                    noteLineEl.title = '點擊展開 / 收合說明';
                                    noteLineEl.addEventListener('click', (ev) => {
                                        if (ev.target.closest('a')) return;
                                        ev.stopPropagation();
                                        const on = !window._sqNoteExpanded.has(actId);
                                        if (on) window._sqNoteExpanded.add(actId); else window._sqNoteExpanded.delete(actId);
                                        applyNoteState(on);
                                    });
                                }
                                pcEl.appendChild(ah);
                                
                                if (!isActCol) {
                                    const subActs = Object.keys(actData.subMap).sort();
                                    const hasRealSubgroups = subActs.length > 1 || (subActs.length === 1 && subActs[0] !== '');

                                    if (!hasRealSubgroups) {
                                        itemsList.forEach(item => renderItem(item, type, { first: itemsList[0] }));
                                    } else {
                                        subActs.forEach(subAct => {
                                            const subItems = actData.subMap[subAct];
                                            const displaySubName = subAct || '基本';
                                            
                                            let subHasClaimable = false;
                                            subItems.forEach(item => {
                                                const st = item._sgStatus || getSgItemStatus(item);
                                                if (st.isClaimable) subHasClaimable = true;
                                            });

                                            const subAllDisc = subItems.length > 0 && subItems.every(item => item._localIsDisc);
                                            const subFirstCd = subItems[0] ? resolveSgCooldown(subItems[0]) : '';

                                            const divider = document.createElement('div');
                                            divider.style.cssText = 'grid-column: 1 / -1; display:flex; align-items:center; justify-content:space-between; padding:8px 12px; margin:12px 0 4px; background:#f8fafc; border-radius:8px; border-left:4px solid #94a3b8; box-shadow:0 1px 2px rgba(0,0,0,0.05);';
                                            
                                            const titleHtml = `<div style="font-size:13px; font-weight:bold; color:#475569; display:flex; align-items:center; gap:6px;">📍 ${escapeHtml(displaySubName)} <span style="color:#64748b; font-size:11px; font-weight:normal; background:#e2e8f0; padding:2px 6px; border-radius:12px;">${subItems.length}</span></div>`;
                                            
                                            const subClaimBtn = subAllDisc ? '' : `<button type="button" class="group-claim-btn ${!subHasClaimable ? 'claimed' : ''}" onclick="markGroupClaimedToday('${escapeHtml(mainAct).replace(/'/g, "\\'")}', '${escapeHtml(subAct).replace(/'/g, "\\'")}', event)" style="padding:4px 8px; font-size:11px; margin:0; min-height:0;">${!subHasClaimable ? (subFirstCd === 'once' ? '✓ 已領取' : '✓ 已領') : '🎁 領取'}</button>`;
                                            const subCopyBtn = `<button type="button" class="group-claim-btn claimed" onclick="copyGroupCoords('${escapeHtml(mainAct).replace(/'/g, "\\'")}', '${escapeHtml(subAct).replace(/'/g, "\\'")}', event)" style="padding:4px 8px; font-size:11px; margin-left:6px; min-height:0;">📋 座標</button>`;
                                            
                                            divider.innerHTML = `${titleHtml}<div style="display:flex; align-items:center;">${subClaimBtn}${subCopyBtn}</div>`;
                                            pcEl.appendChild(divider);
                                            
                                            subItems.forEach(item => renderItem(item, type, { first: itemsList[0] }));
                                        });
                                    }
                                }
                            });
                        }
                    });
                } else {
                    pcGroups[type].forEach(item => renderItem(item, type));
                }
            }
        });
        if (currentMode === 'postcard' || currentMode === 'goldbasin') {
            const prefix = currentMode === 'goldbasin' ? 'goldbasin' : 'postcard';
            const emptyEl = document.getElementById(prefix + '-empty');
            if (emptyEl) {
                emptyEl.style.display = (filteredPc.length === 0 || (vCount === 0 && !collapsedGroups.size)) ? 'block' : 'none';
            }
        }
        // 僅在地圖分頁顯示時才重建標記；其他分頁(如點群組展開/折疊)標記為待更新，避免卡頓
        if (currentMode === 'map') {
            if (typeof updateMapMarkers === 'function') updateMapMarkers();
        } else {
            window._mapMarkersDirty = true;
        }
    }

    function toggleCardTimeSetter(id, e) {
        if (e) {
            if (e.stopPropagation) e.stopPropagation();
            if (e.preventDefault) e.preventDefault();
        }
        const box = document.getElementById('time-setter-' + id);
        if (!box) return;
        const isHidden = (box.style.display === 'none' || !box.style.display);
        box.style.display = isHidden ? 'block' : 'none';
        if (isHidden) {
            const hInput = document.getElementById('pc-h-' + id);
            if (hInput) {
                setTimeout(() => {
                    hInput.focus();
                    hInput.select();
                }, 50);
            }
        }
    }

    function setPostcardTime(id, hInputId, mInputId) {
        const h = parseInt(document.getElementById(hInputId).value, 10) || 0;
        const m = parseInt(document.getElementById(mInputId).value, 10) || 0;
        if (h === 0 && m === 0) { alert('請輸入剩餘小時或分鐘！'); return; }
        const targetTime = Date.now() + ((h * 60 + m) * 60 * 1000);
        dbRef('postcards/' + id).update({ targetTime });
    }

    function clearPostcardTime(id) {
        if (confirm('確定要清除該菇的剩餘時間設定？')) {
            dbRef('postcards/' + id).update({ targetTime: null });
        }
    }

    // ===== 雲端自動註冊小幫手邏輯 =====
    (function() {
        // ===== 伺服器狀態列 UI =====
        function updateServerBar(status) {
            // status: 'ok' | 'error' | 'checking'
            const dot = document.getElementById('cloud-server-dot');
            const nameEl = document.getElementById('cloud-server-name');
            const statusEl = document.getElementById('cloud-server-status');
            const switchBtn = document.getElementById('cloud-switch-server-btn');
            if (!dot || !nameEl) return;
            
            nameEl.textContent = 'guerrillamail';
            if (switchBtn) switchBtn.style.display = 'none'; // 隱藏切換按鈕，因為只有GM能用

            if (status === 'ok') {
                dot.style.background = '#22c55e';
                statusEl.textContent = '✓ 正常';
                statusEl.style.color = '#86efac';
            } else if (status === 'error') {
                dot.style.background = '#ef4444';
                statusEl.textContent = '✗ 異常';
                statusEl.style.color = '#fca5a5';
            } else {
                dot.style.background = '#f59e0b';
                statusEl.textContent = '偵測中...';
                statusEl.style.color = '#fcd34d';
            }
        }

        let prewarmedGmToken = null;
        let prewarmedGmDomain = 'guerrillamailblock.com';

        async function prewarmGmSession() {
            for (let attempt = 0; attempt < 2; attempt++) {
                try {
                    const ctrl = new AbortController();
                    const timer = setTimeout(() => ctrl.abort(), 8000);
                    const res = await fetch('https://api.guerrillamail.com/ajax.php?f=get_email_address', {
                        method: 'GET',
                        signal: ctrl.signal
                    });
                    clearTimeout(timer);
                    if (res.ok) {
                        try {
                            const data = await res.json();
                            if (data && data.sid_token) {
                                prewarmedGmToken = data.sid_token;
                                if (data.email_addr && data.email_addr.includes('@')) {
                                    prewarmedGmDomain = data.email_addr.split('@')[1];
                                }
                            }
                        } catch(jsonErr) {}
                        return true;
                    }
                } catch(e) {
                    if (attempt === 0) await new Promise(r => setTimeout(r, 1000));
                }
            }
            return false;
        }

        async function probeAndUpdateServerBar() {
            updateServerBar('checking');
            const ok = await prewarmGmSession();
            updateServerBar(ok ? 'ok' : 'error');
            if (!ok) {
                // 若初次探測失敗，5 秒後自動背景重試一次
                setTimeout(async () => {
                    const retryOk = await prewarmGmSession();
                    if (retryOk) updateServerBar('ok');
                }, 5000);
            }
        }

        // 頁面載入後立即探測並預熱 Token，點擊狀態膠囊也可手動重測
        setTimeout(probeAndUpdateServerBar, 800);
        const serverBarEl = document.getElementById('cloud-server-bar');
        if (serverBarEl) {
            serverBarEl.style.cursor = 'pointer';
            serverBarEl.title = '點擊重新偵測郵件伺服器狀態';
            serverBarEl.addEventListener('click', probeAndUpdateServerBar);
        }

        const logContainer = document.getElementById('cloud-logContainer');
        const dynamicActionBtn = document.getElementById('cloud-dynamicActionBtn');
        const dynamicBtnIcon = document.getElementById('cloud-dynamicBtnIcon');
        const dynamicBtnText = document.getElementById('cloud-dynamicBtnText');
        const dynamicBtnSub = document.getElementById('cloud-dynamicBtnSub');
        const resetFlowWrap = document.getElementById('cloud-resetFlowWrap');
        const resetFlowBtn = document.getElementById('cloud-resetFlowBtn');
        const activeInviterName = document.getElementById('cloud-activeInviterName');
        const activeInviterCount = document.getElementById('cloud-activeInviterCount');

        const pwdInput = document.getElementById('cloud-password');
        const copyPwdBtn = document.getElementById('cloud-copyPwdBtn');
        const inviteLinkInput = document.getElementById('cloud-inviteLink');
        const inviteNameInput = document.getElementById('cloud-inviteName');
        const openPikminBtn = document.getElementById('cloud-openPikminBtn');
        const saveInviteBtn = document.getElementById('cloud-saveInviteBtn');
        const isPublicCheckbox = document.getElementById('cloud-isPublic');
        const savedLocalLinksList = document.getElementById('cloud-savedLocalLinksList');
        const savedPublicLinksList = document.getElementById('cloud-savedPublicLinksList');
        const autoRotateCheckbox = document.getElementById('cloud-autoRotate');
        const selectAllBtn = document.getElementById('cloud-selectAllBtn');
        const deselectAllBtn = document.getElementById('cloud-deselectAllBtn');
        const resetAllCountsBtn = document.getElementById('cloud-resetAllCountsBtn');
        const enableNotifBtn = document.getElementById('cloud-enableNotifBtn');

        const emailBox = document.getElementById('cloud-emailBox');
        const emailDisplay = document.getElementById('cloud-emailDisplay');
        const copyEmailBtn = document.getElementById('cloud-copyEmailBtn');

        const codeBox = document.getElementById('cloud-codeBox');
        const codeDisplay = document.getElementById('cloud-codeDisplay');
        const copyCodeBtn = document.getElementById('cloud-copyCodeBtn');
        const loadingBar = document.getElementById('cloud-loadingBar');
        const codeReminder = document.getElementById('cloud-codeReminder');

        let currentActiveInvite = null;
        let activeSessionInvite = null;
        let activeSessionLink = '';
        let activeSessionCounted = false;
        let currentRunId = 0;
        let latestReceivedCode = null;
        let currentGeneratedEmail = null;
        let currentState = 'ready'; // 'ready' | 'generating' | 'waiting' | 'code_ready' | 'completed'

        // ===== 動態引導單一按鈕狀態管理 =====
        function updateManualPanelUI() {
            const manualEmailEl = document.getElementById('cloud-manualEmailDisplay');
            const manualCodeEl = document.getElementById('cloud-manualCodeDisplay');
            const manualStatusEl = document.getElementById('cloud-manualCodeStatus');
            const manualGenBtn = document.getElementById('cloud-manualGenEmailBtn');

            if (manualEmailEl) {
                manualEmailEl.textContent = currentGeneratedEmail || '尚未產生信箱';
                manualEmailEl.style.color = currentGeneratedEmail ? '#38bdf8' : '#64748b';
            }
            if (manualCodeEl) {
                manualCodeEl.textContent = latestReceivedCode || '----';
                manualCodeEl.style.color = latestReceivedCode ? '#34d399' : '#64748b';
            }
            if (manualStatusEl) {
                if (latestReceivedCode) {
                    manualStatusEl.textContent = '✅ 已送達 (已自動複製)';
                    manualStatusEl.style.color = '#34d399';
                } else if (currentState === 'generating') {
                    manualStatusEl.textContent = '⏳ 正在註冊信箱...';
                    manualStatusEl.style.color = '#fcd34d';
                } else if (currentGeneratedEmail) {
                    manualStatusEl.textContent = '📡 背景監聽信件中...';
                    manualStatusEl.style.color = '#38bdf8';
                } else {
                    manualStatusEl.textContent = '待命';
                    manualStatusEl.style.color = '#94a3b8';
                }
            }
            if (manualGenBtn) {
                manualGenBtn.disabled = (currentState === 'generating');
                manualGenBtn.style.opacity = (currentState === 'generating') ? '0.6' : '1';
            }
        }

        function setActionState(state, data = {}) {
            currentState = state;
            updateManualPanelUI();
            if (!dynamicActionBtn) return;

            dynamicActionBtn.className = 'dynamic-action-btn state-' + state;
            if (resetFlowWrap) {
                resetFlowWrap.style.display = (state === 'ready' || state === 'completed') ? 'none' : 'flex';
            }

            if (state === 'ready') {
                if (dynamicBtnIcon) dynamicBtnIcon.textContent = '🚀';
                if (dynamicBtnText) dynamicBtnText.textContent = '點我開始！產生免洗帳號';
                if (dynamicBtnSub) dynamicBtnSub.textContent = '自動複製信箱 → 開啟遊戲';
                dynamicActionBtn.disabled = false;
            } else if (state === 'generating') {
                if (dynamicBtnIcon) dynamicBtnIcon.textContent = '⏳';
                if (dynamicBtnText) dynamicBtnText.textContent = '正在建立免洗信箱...';
                if (dynamicBtnSub) dynamicBtnSub.textContent = '請稍候...';
                dynamicActionBtn.disabled = true;
            } else if (state === 'pwd_ready') {
                if (dynamicBtnIcon) dynamicBtnIcon.textContent = '🔑';
                if (dynamicBtnText) dynamicBtnText.textContent = '信箱已複製！點此複製密碼';
                if (dynamicBtnSub) dynamicBtnSub.textContent = '複製預設密碼並自動開啟遊戲';
                dynamicActionBtn.disabled = false;
            } else if (state === 'waiting') {
                if (dynamicBtnIcon) dynamicBtnIcon.textContent = '🍄';
                if (dynamicBtnText) dynamicBtnText.textContent = '密碼已複製！等待驗證信中...';
                if (dynamicBtnSub) dynamicBtnSub.textContent = '請在遊戲內貼上並發送驗證碼';
                dynamicActionBtn.disabled = false;
            } else if (state === 'code_ready') {
                const code = data.code || latestReceivedCode || '----';
                if (dynamicBtnIcon) dynamicBtnIcon.textContent = '🎉';
                if (dynamicBtnText) dynamicBtnText.textContent = `驗證碼：${code}（點我複製）`;
                if (dynamicBtnSub) dynamicBtnSub.textContent = '複製後將自動切換回遊戲';
                dynamicActionBtn.disabled = false;
            } else if (state === 'completed') {
                if (dynamicBtnIcon) dynamicBtnIcon.textContent = '✨';
                if (dynamicBtnText) dynamicBtnText.textContent = '完成！點此開始下一隻';
                if (dynamicBtnSub) dynamicBtnSub.textContent = '次數 +1，已自動切換下一位朋友';
                dynamicActionBtn.disabled = false;
            }
        }

        function updateInviterBadge() {
            if (activeInviterName && activeInviterCount) {
                if (currentActiveInvite) {
                    const icon = currentActiveInvite.isLocal ? '🔒 ' : '🌐 ';
                    activeInviterName.textContent = icon + currentActiveInvite.name;
                    const c = currentActiveInvite.count || 0;
                    const t = currentActiveInvite.target || 4;
                    activeInviterCount.textContent = `${c}/${t} 次`;
                    if (c >= t) {
                        activeInviterCount.style.background = 'rgba(16, 185, 129, 0.3)';
                        activeInviterCount.style.color = '#34d399';
                    } else {
                        activeInviterCount.style.background = 'rgba(56, 189, 248, 0.25)';
                        activeInviterCount.style.color = '#38bdf8';
                    }
                } else {
                    activeInviterName.textContent = '請在下方選取目標';
                    activeInviterCount.textContent = '-/- 次';
                }
                const badgeEl = document.getElementById('cloud-currentInviterBadge');
                if (badgeEl) {
                    // 未選目標時以琥珀色提示，已選目標恢復預設藍色
                    badgeEl.style.borderColor = currentActiveInvite ? 'rgba(56, 189, 248, 0.3)' : 'rgba(245, 158, 11, 0.6)';
                    badgeEl.style.color = currentActiveInvite ? '#38bdf8' : '#fbbf24';
                    badgeEl.style.background = currentActiveInvite ? 'rgba(56, 189, 248, 0.12)' : 'rgba(245, 158, 11, 0.12)';
                }
            }
        }

        // 註冊 Service Worker (支援 Android Chrome 手機推播)
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('sw.js?v=202610230026').catch(err => {
                console.warn('ServiceWorker registration failed:', err);
            });
        }

        // 更新通知按鈕 UI 狀態
        function updateNotifBtnStatus() {
            if (!enableNotifBtn) return;
            if (!('Notification' in window)) {
                enableNotifBtn.textContent = '💡 點此說明通知';
                return;
            }
            if (Notification.permission === 'granted') {
                enableNotifBtn.textContent = '🔔 通知已開啟 ✓';
                enableNotifBtn.style.color = '#34d399';
                enableNotifBtn.style.borderColor = 'rgba(52,211,153,0.4)';
                enableNotifBtn.style.background = 'rgba(16,185,129,0.15)';
            } else if (Notification.permission === 'denied') {
                enableNotifBtn.textContent = '⚠️ 通知被封鎖 (點此)';
                enableNotifBtn.style.color = '#f87171';
                enableNotifBtn.style.borderColor = 'rgba(239,68,68,0.4)';
            } else {
                enableNotifBtn.textContent = '🔔 開啟手機通知';
            }
        }

        // 請求通知權限
        function requestNotificationPermission() {
            if (!('Notification' in window)) {
                const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
                if (isIOS) {
                    alert('💡 iPhone (iOS) 用戶推播說明：\n\n由於 Apple 系統限制，一般 Safari 分頁無法直接跳出推播通知。\n\n【開啟方法】：\n1. 點擊 Safari 底部「分享」按鈕 📤\n2. 選擇「加入主畫面」➕\n3. 從手機桌面點開此 APP，即可接收頂部推播通知！');
                } else {
                    alert('⚠️ 此手機瀏覽器環境不支援系統推播通知。請使用 Chrome 瀏覽器開啟。');
                }
                return;
            }
            
            if (Notification.permission === 'denied') {
                alert('⚠️ 系統通知權限已被瀏覽器封鎖！\n\n【解除方法】：\n請點擊網址列左側的 🔒 (鎖頭/設定圖示) ➜ 網站設定 ➜ 將「通知」改為【允許】。');
                updateNotifBtnStatus();
                return;
            }

            Notification.requestPermission().then(permission => {
                updateNotifBtnStatus();
                if (permission === 'granted') {
                    log('🔔 已成功啟用系統推播通知！驗證碼送達時將直接彈出於螢幕頂部。', 'log-success');
                    pushCodeNotification('TEST', '🎉 通知功能已啟用！驗證碼將會像這樣推播給您。');
                } else {
                    log('⚠️ 未允許通知權限', 'log-error');
                }
            });
        }
        if (enableNotifBtn) {
            updateNotifBtnStatus();
            enableNotifBtn.addEventListener('click', requestNotificationPermission);
        }

        // Web Audio API 音訊上下文 (預先解鎖)
        let globalAudioCtx = null;
        function getAudioContext() {
            if (!globalAudioCtx) {
                const AudioContext = window.AudioContext || window.webkitAudioContext;
                if (AudioContext) globalAudioCtx = new AudioContext();
            }
            if (globalAudioCtx && globalAudioCtx.state === 'suspended') {
                globalAudioCtx.resume();
            }
            return globalAudioCtx;
        }

        // 清脆雙音提示 (Web Audio API 合成音，不需任何外部音效檔)
        function playCodeChime() {
            try {
                const ctx = getAudioContext();
                if (!ctx) return;
                const now = ctx.currentTime;
                
                // 第一聲 G5 (784Hz)
                const osc1 = ctx.createOscillator();
                const gain1 = ctx.createGain();
                osc1.type = 'sine';
                osc1.frequency.setValueAtTime(783.99, now);
                gain1.gain.setValueAtTime(0.3, now);
                gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
                osc1.connect(gain1);
                gain1.connect(ctx.destination);
                osc1.start(now);
                osc1.stop(now + 0.3);

                // 第二聲 C6 (1046Hz)
                const osc2 = ctx.createOscillator();
                const gain2 = ctx.createGain();
                osc2.type = 'sine';
                osc2.frequency.setValueAtTime(1046.50, now + 0.15);
                gain2.gain.setValueAtTime(0.4, now + 0.15);
                gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
                osc2.connect(gain2);
                gain2.connect(ctx.destination);
                osc2.start(now + 0.15);
                osc2.stop(now + 0.6);
            } catch(e) {}
        }

        // 手機/電腦系統通知推播 (同時支援 ServiceWorker 與一般 Notification)
        async function pushCodeNotification(code, customBody) {
            const title = code === 'TEST' ? '🍄 Pikmin 測試通知' : '🍄 Pikmin 驗證碼：' + code;
            const bodyText = customBody || `驗證碼：${code}（點此返回遊戲或自動複製）`;
            const options = {
                body: bodyText,
                icon: 'https://cdn-icons-png.flaticon.com/512/888/888879.png',
                badge: 'https://cdn-icons-png.flaticon.com/512/888/888879.png',
                tag: 'pikmin-code-' + (code === 'TEST' ? 'test' : Date.now()),
                renotify: true,
                requireInteraction: true,
                vibrate: [200, 100, 200, 100, 200],
                data: {
                    code: code,
                    url: openPikminBtn ? openPikminBtn.href : ''
                }
            };

            // 1. 優先使用 ServiceWorkerRegistration.showNotification (Android Chrome 唯一支援方式)
            if ('serviceWorker' in navigator) {
                try {
                    const reg = await navigator.serviceWorker.ready;
                    if (reg && typeof reg.showNotification === 'function') {
                        await reg.showNotification(title, options);
                        return;
                    }
                } catch(e) {
                    console.warn('SW showNotification error:', e);
                }
            }

            // 2. 備援一般 Notification API (桌面瀏覽器 / iOS PWA)
            if ('Notification' in window && Notification.permission === 'granted') {
                try {
                    const notif = new Notification(title, options);
                    notif.onclick = function() {
                        window.focus();
                        if (code !== 'TEST') navigator.clipboard.writeText(code);
                        if (openPikminBtn) window.open(openPikminBtn.href, '_blank');
                    };
                } catch(e) {
                    console.warn('Standard notification error:', e);
                }
            }
        }

        // 切回焦點時：1. 立即檢查收件匣 2. 自動複製驗證碼
        let lastFocusCheckTime = 0;
        async function handleAutoCopyOnFocus() {
            if (!latestReceivedCode && currentState === 'waiting') {
                const now = Date.now();
                if (now - lastFocusCheckTime < 1500) return;
                lastFocusCheckTime = now;
                log('👁️ 偵測到切回網頁，立即檢查收件匣...', 'log-info');
                await checkInboxNow();
            }
            if (latestReceivedCode) {
                navigator.clipboard.writeText(latestReceivedCode).then(() => {
                    log(`📋 已自動將驗證碼 ${latestReceivedCode} 寫入剪貼簿！`, 'log-success');
                }).catch(() => {});
            }
        }
        window.addEventListener('focus', handleAutoCopyOnFocus);
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
                handleAutoCopyOnFocus();
            }
        });

        function log(message, type = 'log-info') {
            if (!logContainer) return;
            const entry = document.createElement('div');
            entry.className = `log-entry ${type}`;
            const time = new Date().toLocaleTimeString('zh-TW', { hour12: false });
            entry.textContent = `[${time}] ${message}`;
            logContainer.appendChild(entry);
            logContainer.scrollTop = logContainer.scrollHeight;
        }

        function sleep(ms) {
            return new Promise(resolve => setTimeout(resolve, ms));
        }

        async function fetchWithRetry(url, options = {}, retries = 3, delay = 2000, timeoutMs = 8000) {
            for (let i = 0; i < retries; i++) {
                const ctrl = new AbortController();
                const timer = setTimeout(() => ctrl.abort(), timeoutMs);
                try {
                    const fetchOpts = options.signal ? options : Object.assign({}, options, { signal: ctrl.signal });
                    const res = await fetch(url, fetchOpts);
                    if (!res.ok) {
                        const errBody = await res.text();
                        throw new Error(`HTTP ${res.status}: ${errBody}`);
                    }
                    return await res.json();
                } catch (err) {
                    if (i === retries - 1) throw err;
                    await sleep(delay);
                } finally {
                    clearTimeout(timer);
                }
            }
        }

        function copyToClipboard(text, btnElement) {
            if (!text) return;
            let success = false;

            // 優先嘗試現代 Clipboard API
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text).then(() => {
                    // Success
                }).catch(() => {
                    fallbackCopy(text);
                });
                success = true;
            } else {
                success = fallbackCopy(text);
            }

            if (btnElement) {
                const originalText = btnElement.innerHTML;
                btnElement.classList.add('success');
                btnElement.innerHTML = `
                    <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>
                    <span>已複製！</span>
                `;
                setTimeout(() => {
                    btnElement.classList.remove('success');
                    btnElement.innerHTML = originalText;
                }, 2000);
            }
            return success;
        }

        function fallbackCopy(text) {
            try {
                const textArea = document.createElement('textarea');
                textArea.value = text;
                textArea.style.position = 'fixed';
                textArea.style.top = '-9999px';
                textArea.style.left = '-9999px';
                document.body.appendChild(textArea);
                textArea.focus();
                textArea.select();
                const successful = document.execCommand('copy');
                document.body.removeChild(textArea);
                return successful;
            } catch (err) {
                console.warn('Fallback copy failed', err);
                return false;
            }
        }

        // 綁定複製密碼按鈕 (複製並開啟 Pikmin)
        if (copyPwdBtn && pwdInput) {
            copyPwdBtn.addEventListener('click', function() {
                copyToClipboard(pwdInput.value.trim(), this);
                if (openPikminBtn) {
                    window.location.href = openPikminBtn.href;
                }
            });
        }

        // 綁定自訂邀請連結
        if (inviteLinkInput && openPikminBtn) {
            inviteLinkInput.addEventListener('input', function() {
                const val = this.value.trim();
                openPikminBtn.href = val || 'https://pikminbloom.onelink.me/pWSt/73s4bj4n';
            });
        }

        // ===== 邀請連結管理邏輯 (Firebase 公開清單 & LocalStorage 私有清單 + 自動輪替與計數) =====
        function getInviteYearMonth() {
            const d = new Date();
            return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        }

        function getLocalInvites() {
            try {
                const data = JSON.parse(localStorage.getItem('pikmin_local_invites') || '{}');
                const curYM = getInviteYearMonth();
                let changed = false;
                Object.keys(data).forEach(k => {
                    const it = data[k];
                    if (!it) return;
                    if (!it.countMonth) {
                        it.countMonth = curYM;
                        changed = true;
                    } else if (it.countMonth !== curYM) {
                        it.count = 0;
                        it.countMonth = curYM;
                        changed = true;
                    }
                });
                if (changed) localStorage.setItem('pikmin_local_invites', JSON.stringify(data));
                return data;
            } catch(e) { return {}; }
        }
        function setLocalInvites(data) {
            localStorage.setItem('pikmin_local_invites', JSON.stringify(data));
        }

        function selectInvite(item, flash = true) {
            currentActiveInvite = item;
            try {
                if (item && item.id) localStorage.setItem('pikmin_last_active_invite_id', item.id);
            } catch(e) {}
            updateInviterBadge();

            if (inviteNameInput) {
                inviteNameInput.value = item.name;
                if (flash) inviteNameInput.style.border = '2px solid #10b981';
            }
            if (inviteLinkInput) {
                inviteLinkInput.value = item.link;
                if (flash) inviteLinkInput.style.border = '2px solid #10b981';
            }
            if (openPikminBtn) {
                openPikminBtn.href = item.link;
            }
            if (flash) {
                setTimeout(() => {
                    if (inviteLinkInput) inviteLinkInput.style.border = '';
                    if (inviteNameInput) inviteNameInput.style.border = '';
                }, 1000);
            }
        }

        function toggleItemEnabled(item, isEnabled) {
            if (!canWriteBackground()) return;
            if (item.isLocal) {
                const data = getLocalInvites();
                if (data[item.id]) {
                    data[item.id].enabled = isEnabled;
                    setLocalInvites(data);
                    renderAllInvites();
                }
            } else if (typeof database !== 'undefined') {
                database.ref('shared_invites/' + item.id).update({ enabled: isEnabled });
            }
        }

        function updateItemCount(item, delta) {
            if (!canWriteBackground()) return;
            let newCount = (item.count || 0) + delta;
            if (newCount < 0) newCount = 0;
            const curYM = getInviteYearMonth();
            item.count = newCount; // 同步更新記憶體內的物件，讓 badge/log 立即正確
            item.countMonth = curYM;

            if (item.isLocal) {
                const data = getLocalInvites();
                if (data[item.id]) {
                    data[item.id].count = newCount;
                    data[item.id].countMonth = curYM;
                    setLocalInvites(data);
                    renderAllInvites();
                }
            } else if (typeof database !== 'undefined') {
                database.ref('shared_invites/' + item.id).update({ count: newCount, countMonth: curYM });
            }
        }

        function resetItemCount(item) {
            if (!canWriteBackground()) return;
            if (confirm(`確定要將「${item.name}」的執行次數重置為 0 嗎？`)) {
                const curYM = getInviteYearMonth();
                if (item.isLocal) {
                    const data = getLocalInvites();
                    if (data[item.id]) {
                        data[item.id].count = 0;
                        data[item.id].countMonth = curYM;
                        setLocalInvites(data);
                        renderAllInvites();
                    }
                } else if (typeof database !== 'undefined') {
                    database.ref('shared_invites/' + item.id).update({ count: 0, countMonth: curYM });
                }
            }
        }

        function createListElement(item) {
            const el = document.createElement('div');
            const isEnabled = item.enabled === true;
            const count = item.count || 0;
            const target = item.target || 4;
            const isDone = count >= target;

            el.className = `invite-card ${isEnabled ? 'enabled' : ''} ${isDone ? 'completed' : ''}`;

            // 狀態徽章 HTML
            const isAutoRotateOn = Boolean(autoRotateCheckbox && autoRotateCheckbox.checked);
            let badgeClass = 'badge-disabled';
            let badgeText = isAutoRotateOn ? `未勾選 (${count}/${target})` : `${count}/${target} 次`;
            if (isAutoRotateOn) {
                if (isEnabled) {
                    if (isDone) {
                        badgeClass = 'badge-done';
                        badgeText = `✓ 達標 (${count}/${target})`;
                    } else {
                        badgeClass = 'badge-rotating';
                        badgeText = `🚀 輪替中 (${count}/${target})`;
                    }
                }
            } else if (isDone) {
                badgeClass = 'badge-done';
                badgeText = `✓ 達標 (${count}/${target})`;
            }

            const icon = item.isLocal ? '🔒 ' : '🌐 ';

            // 第一列：[勾選框 + 姓名 + 狀態徽章] | [+1 / -1 步進按鈕]
            const topRow = document.createElement('div');
            topRow.className = 'invite-card-row-top';

            const leftBox = document.createElement('div');
            leftBox.className = 'invite-card-left';

            const chk = document.createElement('input');
            chk.type = 'checkbox';
            chk.className = 'invite-custom-checkbox';
            chk.checked = isEnabled;
            chk.title = isEnabled ? '已勾選參與輪替 (點擊取消)' : '未勾選 (點擊加入輪替)';
            chk.onclick = (e) => e.stopPropagation();
            chk.onchange = () => toggleItemEnabled(item, chk.checked);

            const nameBadgeWrap = document.createElement('div');
            nameBadgeWrap.style.cssText = 'display: flex; align-items: center; gap: 6px; overflow: hidden; min-width: 0; flex: 1;';
            nameBadgeWrap.innerHTML = `
                <span class="invite-name-text" title="${escapeHtml(item.name)}">${icon}${escapeHtml(item.name)}</span>
                <span class="invite-status-badge ${badgeClass}">${badgeText}</span>
            `;

            leftBox.appendChild(chk);
            leftBox.appendChild(nameBadgeWrap);
            leftBox.onclick = () => selectInvite(item, true);

            // 右側 Stepper 步進器 (+1 / -1)
            const stepper = document.createElement('div');
            stepper.className = 'invite-stepper';

            const minusBtn = document.createElement('button');
            minusBtn.type = 'button';
            minusBtn.className = 'stepper-btn minus';
            minusBtn.textContent = '－1';
            minusBtn.title = '減少 1 次';
            minusBtn.onclick = (e) => { e.stopPropagation(); updateItemCount(item, -1); };

            const plusBtn = document.createElement('button');
            plusBtn.type = 'button';
            plusBtn.className = 'stepper-btn plus';
            plusBtn.textContent = '＋1';
            plusBtn.title = '增加 1 次';
            plusBtn.onclick = (e) => { e.stopPropagation(); updateItemCount(item, 1); };

            stepper.appendChild(minusBtn);
            stepper.appendChild(plusBtn);

            topRow.appendChild(leftBox);
            topRow.appendChild(stepper);

            // 第二列：[連結預覽] | [重置 / 編輯 / 刪除]
            const bottomRow = document.createElement('div');
            bottomRow.className = 'invite-card-row-bottom';

            const linkPreview = document.createElement('div');
            linkPreview.className = 'invite-link-preview';
            linkPreview.innerHTML = `🔗 ${escapeHtml(item.link)}`;
            linkPreview.title = '點擊套用此邀請連結';
            linkPreview.onclick = () => selectInvite(item, true);

            const actionsGroup = document.createElement('div');
            actionsGroup.className = 'invite-actions-group';

            const resetBtn = document.createElement('button');
            resetBtn.type = 'button';
            resetBtn.className = 'card-action-btn';
            resetBtn.innerHTML = '🔄 重置';
            resetBtn.title = '次數歸零';
            resetBtn.onclick = (e) => { e.stopPropagation(); resetItemCount(item); };

            const editBtn = document.createElement('button');
            editBtn.type = 'button';
            editBtn.className = 'card-action-btn';
            editBtn.innerHTML = '✏️ 編輯';
            editBtn.title = '修改名稱或目標';
            editBtn.onclick = (e) => {
                e.stopPropagation();
                const newName = prompt('修改名稱：', item.name);
                if (newName && newName.trim()) {
                    const newTargetStr = prompt('修改目標次數 (預設 4)：', item.target || 4);
                    const newTarget = parseInt(newTargetStr, 10) || 4;
                    if (item.isLocal) {
                        const data = getLocalInvites();
                        if (data[item.id]) {
                            data[item.id].name = newName.trim();
                            data[item.id].target = newTarget;
                        }
                        setLocalInvites(data);
                        renderAllInvites();
                    } else if (typeof database !== 'undefined') {
                        if (canWriteBackground()) database.ref('shared_invites/' + item.id).update({
                            name: newName.trim(),
                            target: newTarget
                        });
                    }
                }
            };

            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'card-action-btn btn-del';
            delBtn.innerHTML = '🗑️ 刪除';
            delBtn.title = '刪除此名單';
            delBtn.onclick = (e) => {
                e.stopPropagation();
                if (confirm(`確定要刪除「${item.name}」的邀請連結嗎？`)) {
                    if (item.isLocal) {
                        const data = getLocalInvites();
                        delete data[item.id];
                        setLocalInvites(data);
                        renderAllInvites();
                    } else if (typeof database !== 'undefined') {
                        if (canWriteBackground()) database.ref('shared_invites/' + item.id).remove();
                    }
                }
            };

            const selectTargetBtn = document.createElement('button');
            selectTargetBtn.type = 'button';
            selectTargetBtn.className = 'card-action-btn invite-select-target-btn';
            selectTargetBtn.innerHTML = '🎯 設為目標';
            selectTargetBtn.title = '設為當前目標邀請人';
            selectTargetBtn.style.cssText = 'background: rgba(56, 189, 248, 0.15); border-color: rgba(56, 189, 248, 0.4); color: #38bdf8; font-weight: bold; margin-right: 4px;';
            selectTargetBtn.onclick = (e) => { e.stopPropagation(); selectInvite(item, true); };

            actionsGroup.appendChild(selectTargetBtn);
            actionsGroup.appendChild(resetBtn);
            actionsGroup.appendChild(editBtn);
            actionsGroup.appendChild(delBtn);

            bottomRow.appendChild(linkPreview);
            bottomRow.appendChild(actionsGroup);

            el.appendChild(topRow);
            el.appendChild(bottomRow);
            return el;
        }

        function getAllInviteEntries() {
            const localData = getLocalInvites();
            let entries = Object.keys(localData).map(key => ({ id: key, isLocal: true, ...localData[key] }));
            if (window._latestFirebaseInvites) {
                const fbData = window._latestFirebaseInvites;
                entries = entries.concat(Object.keys(fbData).map(key => ({ id: key, isLocal: false, ...fbData[key] })));
            }
            entries.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
            return entries;
        }

        function renderAllInvites() {
            if (!savedLocalLinksList || !savedPublicLinksList) return;
            savedLocalLinksList.innerHTML = '';
            savedPublicLinksList.innerHTML = '';
            
            // Fetch local
            const localData = getLocalInvites();
            let localEntries = Object.keys(localData).map(key => ({ id: key, isLocal: true, ...localData[key] }));
            localEntries.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
            
            if (localEntries.length === 0) {
                savedLocalLinksList.innerHTML = '<div style="font-size:11px; color:#64748b; text-align:center; padding:4px 0;">目前沒有私有連結</div>';
            } else {
                localEntries.forEach(item => savedLocalLinksList.appendChild(createListElement(item)));
            }

            // Fetch public
            let publicEntries = [];
            if (window._latestFirebaseInvites) {
                const fbData = window._latestFirebaseInvites;
                publicEntries = Object.keys(fbData).map(key => ({ id: key, isLocal: false, ...fbData[key] }));
            }
            publicEntries.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
            
            if (publicEntries.length === 0) {
                savedPublicLinksList.innerHTML = '<div style="font-size:11px; color:#64748b; text-align:center; padding:4px 0;">目前沒有公開連結</div>';
            } else {
                publicEntries.forEach(item => savedPublicLinksList.appendChild(createListElement(item)));
            }

            // 同步更新當前選取目標的最新次數，或自動選取上次記憶/第一位目標
            const allEntries = localEntries.concat(publicEntries);
            if (currentActiveInvite) {
                const updated = allEntries.find(i => i.id === currentActiveInvite.id);
                if (updated) {
                    currentActiveInvite = updated;
                    if (openPikminBtn) openPikminBtn.href = updated.link;
                } else {
                    currentActiveInvite = null;
                }
            }
            if (!currentActiveInvite && allEntries.length > 0) {
                let candidate = null;
                try {
                    const savedId = localStorage.getItem('pikmin_last_active_invite_id');
                    if (savedId) candidate = allEntries.find(i => i.id === savedId);
                } catch(e) {}
                if (!candidate && autoRotateCheckbox && autoRotateCheckbox.checked) {
                    candidate = allEntries.find(i => i.enabled === true && (i.count || 0) < (i.target || 4));
                }
                if (!candidate) candidate = allEntries[0];
                if (candidate) selectInvite(candidate, false);
            }
            updateInviterBadge();
        }

        // 點擊 badge 直接滾動並展開清單
        const currentInviterBadge = document.getElementById('cloud-currentInviterBadge');
        if (currentInviterBadge) {
            currentInviterBadge.addEventListener('click', () => {
                const details = document.getElementById('cloud-inviteListDetails');
                if (details) {
                    details.open = true;
                    details.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            });
        }

        // 監聽自動輪替開關 (含記憶狀態)
        if (autoRotateCheckbox) {
            try {
                const savedRotate = localStorage.getItem('pikmin_auto_rotate');
                if (savedRotate === '1') {
                    autoRotateCheckbox.checked = true;
                    const details = document.getElementById('cloud-inviteListDetails');
                    if (details) {
                        details.classList.remove('auto-rotate-off');
                        details.classList.add('auto-rotate-on');
                    }
                }
            } catch(e) {}
            autoRotateCheckbox.addEventListener('change', (e) => {
                try { localStorage.setItem('pikmin_auto_rotate', e.target.checked ? '1' : '0'); } catch(err) {}
                const details = document.getElementById('cloud-inviteListDetails');
                if (details) {
                    if (e.target.checked) {
                        details.classList.remove('auto-rotate-off');
                        details.classList.add('auto-rotate-on');
                        const all = getAllInviteEntries();
                        const nextPending = all.find(i => i.enabled === true && (i.count || 0) < (i.target || 4));
                        if (nextPending) selectInvite(nextPending, true);
                    } else {
                        details.classList.remove('auto-rotate-on');
                        details.classList.add('auto-rotate-off');
                    }
                }
                renderAllInvites();
            });
        }

        // 自動輪替至下一位勾選且未達標的邀請人
        window.rotateToNextInvite = function() {
            const all = getAllInviteEntries();
            if (all.length === 0) return;

            // 1. 如果有當前選取的對象，幫他 +1
            const currentLink = inviteLinkInput ? inviteLinkInput.value.trim() : '';
            let activeItem = all.find(i => i.link === currentLink || (currentActiveInvite && i.id === currentActiveInvite.id));
            
            if (activeItem) {
                updateItemCount(activeItem, 1);
            }

            // 2. 尋找下一位【已勾選 (enabled === true)】且未達標的名單 (目標預設 4)
            const pendingList = all.filter(i => i.enabled === true && (i.count || 0) < (i.target || 4));
            if (pendingList.length > 0) {
                let nextItem = pendingList.find(i => !activeItem || i.id !== activeItem.id);
                if (!nextItem) nextItem = pendingList[0];
                
                selectInvite(nextItem, true);
                log(`🔄 自動輪替邀請人：${nextItem.name} (${(nextItem.count || 0)}/${(nextItem.target || 4)}次)`, 'log-success');
            } else {
                const anyChecked = all.some(i => i.enabled === true);
                if (anyChecked) {
                    log('🎉 所有已勾選的名單皆已達標（滿 4 次）！', 'log-success');
                } else {
                    log('ℹ️ 目前沒有勾選任何參與輪替的名單。', 'log-info');
                }
            }
            updateInviterBadge();
        };

        // 重置全部名單次數
        if (resetAllCountsBtn) {
            resetAllCountsBtn.addEventListener('click', () => {
                if (confirm('確定要將「所有名單 (公開與私有)」的執行次數全部歸零重置嗎？')) {
                    // Reset local
                    const localData = getLocalInvites();
                    Object.keys(localData).forEach(k => localData[k].count = 0);
                    setLocalInvites(localData);

                    // Reset public
                    if (canWriteBackground() && typeof database !== 'undefined') {
                        database.ref('shared_invites').once('value', snap => {
                            const fbData = snap.val() || {};
                            const updates = {};
                            Object.keys(fbData).forEach(k => {
                                updates['shared_invites/' + k + '/count'] = 0;
                            });
                            database.ref().update(updates);
                        });
                    }
                    renderAllInvites();
                    alert('✅ 所有名單次數已全數歸零！');
                }
            });
        }

        // Save logic (預設新增時也不主動勾選，需使用者自行勾選)
        if (saveInviteBtn && inviteLinkInput) {
            saveInviteBtn.addEventListener('click', () => {
                const link = inviteLinkInput.value.trim();
                const name = inviteNameInput ? inviteNameInput.value.trim() : '';
                if (!name) {
                    alert('請在左側輸入名稱！');
                    return;
                }
                if (!link) {
                    alert('請在右側輸入邀請連結！');
                    return;
                }

                // ① 格式檢查：必須是合法的 Pikmin Bloom 邀請連結
                const isValidLink = /pikminbloom\.onelink\.me/i.test(link) || /pikminbloom\.com\/invite/i.test(link);
                if (!isValidLink) {
                    alert('❌ 邀請連結格式不正確！\n\n請確認連結包含：\npikminbloom.onelink.me\n\n範例：https://pikminbloom.onelink.me/pWSt/xxxxxx');
                    return;
                }

                // ② 重複檢查：相同連結不可新增兩次（跨公開與私有名單）
                const allExisting = getAllInviteEntries();
                const duplicate = allExisting.find(i => i.link === link);
                if (duplicate) {
                    alert(`⚠️ 此邀請連結已存在！\n\n已在名單中：「${duplicate.name}」\n\n無法重複新增。`);
                    return;
                }
                
                const isPublic = isPublicCheckbox && isPublicCheckbox.checked;
                const newObj = {
                    name: name,
                    link: link,
                    count: 0,
                    target: 4,
                    enabled: false, // 預設不勾選
                    createdAt: Date.now()
                };

                if (isPublic) {
                    if (!canWriteBackground()) {
                        alert('請先登入並通過管理員審核，才能新增公開邀請連結。');
                    } else if (typeof database !== 'undefined') {
                        database.ref('shared_invites').push(newObj);
                    }
                } else {
                    const localData = getLocalInvites();
                    const newId = 'local_' + Date.now() + '_' + Math.floor(Math.random()*1000);
                    localData[newId] = newObj;
                    setLocalInvites(localData);
                    renderAllInvites();
                }

                if (inviteNameInput) inviteNameInput.value = '';
                inviteLinkInput.value = '';
            });
        }

        // Listen to Firebase
        window._latestFirebaseInvites = {};
        if (typeof database !== 'undefined') {
            database.ref('shared_invites').on('value', snap => {
                const fbData = snap.val() || {};
                const curYM = getInviteYearMonth();
                let autoResetCount = 0;
                Object.keys(fbData).forEach(key => {
                    const it = fbData[key];
                    if (!it) return;
                    if (canWriteBackground() && !it.countMonth) {
                        it.countMonth = curYM;
                        database.ref('shared_invites/' + key).update({ countMonth: curYM });
                    } else if (canWriteBackground() && it.countMonth !== curYM) {
                        it.count = 0;
                        it.countMonth = curYM;
                        autoResetCount++;
                        database.ref('shared_invites/' + key).update({ count: 0, countMonth: curYM });
                    }
                });
                if (autoResetCount > 0 && typeof log === 'function') {
                    log(`📅 已跨入新月份 (${curYM})，自動歸零 ${autoResetCount} 筆邀請計數`, 'log-success');
                }
                window._latestFirebaseInvites = fbData;
                renderAllInvites();
            });
        }
        
        // Initial render
        renderAllInvites();

        // ===== 驗證信輪詢與 Session 持久化管理 =====
        let activePollingSession = null;

        function saveMailSession(address, token) {
            const session = { address, token, timestamp: Date.now() };
            activePollingSession = session;
            try {
                localStorage.setItem('pikmin_mail_session', JSON.stringify(session));
            } catch(e) {}
        }

        function getMailSession() {
            if (activePollingSession && (Date.now() - activePollingSession.timestamp < 10 * 60 * 1000)) {
                return activePollingSession;
            }
            try {
                const raw = localStorage.getItem('pikmin_mail_session');
                if (raw) {
                    const session = JSON.parse(raw);
                    if (Date.now() - session.timestamp < 10 * 60 * 1000) {
                        activePollingSession = session;
                        return session;
                    }
                }
            } catch(e) {}
            return null;
        }

        // ===== 郵箱產生記錄 (Firebase 跨裝置同步，最多 50 筆) =====
        const MAIL_HISTORY_MAX = 50;
        let mailHistoryCache = [];
        function getMailHistory() { return mailHistoryCache; }
        function addMailHistory(address) {
            if (!canWriteBackground()) return;
            if (typeof database === 'undefined') return;
            database.ref('mail_history').push({ address, time: Date.now(), code: null }).then(() => {
                // 超過上限時刪除最舊的
                database.ref('mail_history').once('value', snap => {
                    const all = [];
                    snap.forEach(c => { all.push({ key: c.key, time: (c.val() || {}).time || 0 }); });
                    all.sort((a, b) => b.time - a.time);
                    all.slice(MAIL_HISTORY_MAX).forEach(o => database.ref('mail_history/' + o.key).remove());
                });
            });
        }
        function updateMailHistoryCode(address, code) {
            if (!canWriteBackground()) return;
            if (typeof database === 'undefined') return;
            const item = mailHistoryCache.find(i => i.address === address);
            if (item && item.key) database.ref('mail_history/' + item.key).update({ code });
        }
        function renderMailHistory() {
            const box = document.getElementById('cloud-mailHistoryList');
            const countEl = document.getElementById('cloud-mailHistoryCount');
            if (!box) return;
            const list = getMailHistory();
            if (countEl) countEl.textContent = list.length;
            if (list.length === 0) {
                box.innerHTML = '<div style="font-size:11px;color:#94a3b8;">尚無記錄</div>';
                return;
            }
            const todayStr = new Date().toLocaleDateString('zh-TW');
            box.innerHTML = list.map((i, idx) => {
                const d = new Date(i.time);
                const t = (d.toLocaleDateString('zh-TW') === todayStr ? '今天 ' : d.toLocaleDateString('zh-TW') + ' ') + d.toLocaleTimeString('zh-TW', { hour12: false });
                return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:7px 10px;font-size:11.5px;">
                    <div style="min-width:0;"><div style="font-family:monospace;color:#0f172a;font-weight:700;word-break:break-all;">${i.address}</div>
                    <div style="color:#64748b;font-size:11px;margin-top:2px;">${t}${i.code ? ' ・ 驗證碼 <b style="color:#059669;">' + i.code + '</b>' : ''}</div></div>
                    <button type="button" data-idx="${idx}" class="cloud-mailHistoryCopy" style="flex-shrink:0;background:#e0f2fe;border:1px solid #7dd3fc;color:#0369a1;font-size:11px;font-weight:700;padding:4px 10px;border-radius:6px;cursor:pointer;">複製</button>
                </div>`;
            }).join('');
            box.querySelectorAll('.cloud-mailHistoryCopy').forEach(btn => {
                btn.onclick = () => { const it = list[btn.dataset.idx]; if (it) copyToClipboard(it.address, btn); };
            });
        }
        const clearMailHistoryBtn = document.getElementById('cloud-clearMailHistoryBtn');
        if (clearMailHistoryBtn) {
            clearMailHistoryBtn.onclick = () => {
                if (!canWriteBackground()) return;
                if (confirm('確定要清除所有郵箱記錄？（所有裝置都會清除）') && typeof database !== 'undefined') {
                    database.ref('mail_history').remove();
                }
            };
        }
        if (typeof database !== 'undefined') {
            database.ref('mail_history').orderByChild('time').limitToLast(MAIL_HISTORY_MAX).on('value', snap => {
                const arr = [];
                snap.forEach(c => { arr.push(Object.assign({ key: c.key }, c.val())); });
                arr.sort((a, b) => (b.time || 0) - (a.time || 0));
                mailHistoryCache = arr;
                renderMailHistory();
            });
        }
        renderMailHistory();

        function clearMailSession() {
            activePollingSession = null;
            try {
                localStorage.removeItem('pikmin_mail_session');
            } catch(e) {}
        }

        // 從信件 HTML 與主旨精準提取 4 位數驗證碼（排除版權年份與 HTML 屬性）
        function extractVerificationCode(htmlContent, subject = '') {
            const subjStr = String(subject || '');
            // 0. 任天堂主旨常見格式：【5325】Nintendo Account：驗證電子郵件信箱 / [5325]
            const bracketMatch = subjStr.match(/[【\[「]\s*(\d{4})\s*[】\]」]/);
            if (bracketMatch) return bracketMatch[1];

            const subjMatch = subjStr.match(/(?:驗證碼|認證碼|認証コード|code)[:：\s]*(\d{4})\b/i);
            if (subjMatch) return subjMatch[1];

            const plainText = String(htmlContent || '')
                .replace(/<style[\s\S]*?<\/style>/gi, ' ')
                .replace(/<script[\s\S]*?<\/script>/gi, ' ')
                .replace(/<br\s*\/?>/gi, '\n')
                .replace(/<\/(?:p|div|tr|td|li|h[1-6])>/gi, '\n')
                .replace(/<[^>]+>/g, ' ')
                .replace(/&nbsp;/gi, ' ')
                .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(parseInt(n, 10)));

            // 1. 優先匹配「驗證碼 / Verification code」關鍵字後方的 4 位數
            const kwMatch = plainText.match(/(?:驗證碼|認證碼|認証コード|verification\s*code|passcode)[:：\s\r\n]*(\d{4})\b/i);
            if (kwMatch) return kwMatch[1];

            // 2. 匹配獨立成行的 4 位數字（任天堂驗證信標準排版）
            const lineMatches = plainText.match(/^\s*(\d{4})\s*$/gm);
            if (lineMatches) {
                for (const m of lineMatches) {
                    const num = m.trim();
                    const yr = parseInt(num, 10);
                    if (yr < 2020 || yr > 2035) return num;
                }
            }

            // 3. 退回一般 4 位數匹配，但排除 2020~2035 年份
            const allFour = plainText.match(/\b(\d{4})\b/g) || [];
            for (const num of allFour) {
                const yr = parseInt(num, 10);
                if (yr < 2020 || yr > 2035) return num;
            }
            return allFour[0] || null;
        }

        // 完成當前階段的計數 +1 與自動輪替（確保每階段只執行一次，且不影響當前跳轉連結）
        function finalizeActiveSessionInvite() {
            if (activeSessionCounted) return;
            activeSessionCounted = true;
            if (autoRotateCheckbox && autoRotateCheckbox.checked && typeof window.rotateToNextInvite === 'function') {
                window.rotateToNextInvite();
            } else if (activeSessionInvite) {
                updateItemCount(activeSessionInvite, 1);
                updateInviterBadge();
            }
        }

        // 獨立收信檢查函式（帶併發鎖，避免切回網頁與輪詢同時送出多筆請求）
        let activeCheckInboxPromise = null;
        async function checkInboxNow() {
            if (latestReceivedCode) return latestReceivedCode;
            if (activeCheckInboxPromise) return activeCheckInboxPromise;

            const session = getMailSession();
            if (!session || !session.token) {
                log('ℹ️ 目前沒有進行中的驗證信階段。請點擊第 1 步產生帳號。');
                return null;
            }

            const runIdAtStart = currentRunId;
            activeCheckInboxPromise = (async () => {
                try {
                    // GuerrillaMail 的 token 存在 session.token
                    const sidToken = session.token;
                    const msgsRes = await fetchWithRetry(`https://api.guerrillamail.com/ajax.php?f=get_email_list&offset=0&sid_token=${sidToken}`, { method: 'GET' }, 2, 1000, 8000);

                    const messages = msgsRes && msgsRes.list;
                    // 過濾掉 GuerrillaMail 的歡迎信 (mail_id = 1)
                    const realMessages = messages ? messages.filter(m => m.mail_from && m.mail_from.indexOf('no-reply@guerrillamail.com') === -1) : [];

                    if (realMessages && realMessages.length > 0) {
                        const mailId = realMessages[0].mail_id;
                        const mailSubject = realMessages[0].mail_subject || '新信件';
                        const mailExcerpt = realMessages[0].mail_excerpt || '';
                        log(`📧 收到信件 [${mailSubject}]，正在解析驗證碼...`);

                        // 1. 優先直接從主旨解析驗證碼，避免再發第二次 fetch_email 請求而卡住
                        const subjectCode = extractVerificationCode('', mailSubject);
                        if (subjectCode) {
                            if (runIdAtStart !== currentRunId) return null;
                            handleCodeReceived(subjectCode);
                            return subjectCode;
                        }

                        // 2. 主旨無驗證碼時再抓信件內文（失敗時退回使用摘要 mail_excerpt 嘗試解析）
                        let htmlContent = '';
                        try {
                            const mailRes = await fetchWithRetry(`https://api.guerrillamail.com/ajax.php?f=fetch_email&email_id=${mailId}&sid_token=${sidToken}`, { method: 'GET' }, 2, 1000, 8000);
                            htmlContent = (mailRes && mailRes.mail_body) ? mailRes.mail_body : '';
                        } catch (fetchErr) {
                            console.warn('Fetch email body error:', fetchErr);
                            log('⚠️ 讀取信件內文超時或失敗，改以摘要嘗試解析並將自動重試...', 'log-info');
                        }

                        const verificationCode = extractVerificationCode(htmlContent || mailExcerpt, mailSubject);
                        if (verificationCode) {
                            if (runIdAtStart !== currentRunId) return null;
                            handleCodeReceived(verificationCode);
                            return verificationCode;
                        }
                    }
                } catch (err) {
                    console.warn('Check inbox error:', err);
                }
                return null;
            })();

            try {
                return await activeCheckInboxPromise;
            } finally {
                activeCheckInboxPromise = null;
            }
        }

        // 處理成功取得驗證碼後的 UI、音效與複製（輪替延後至點擊複製驗證碼後執行，避免跳轉錯人）
        function handleCodeReceived(verificationCode) {
            if (latestReceivedCode === verificationCode) return; // 避免重複觸發
            latestReceivedCode = verificationCode;
            
            log(`✅ 成功取得任天堂驗證碼：${verificationCode}`, 'log-success');
            if (currentGeneratedEmail) updateMailHistoryCode(currentGeneratedEmail, verificationCode);
            if (loadingBar) loadingBar.style.display = 'none';
            if (codeBox) codeBox.classList.add('active');
            
            const codeTitle = document.querySelector('#cloud-codeBox .info-title');
            if (codeTitle) codeTitle.textContent = '步驟 3：任天堂驗證碼 (已送達！)';
            if (codeReminder) codeReminder.style.display = 'flex';
            if (codeDisplay) codeDisplay.textContent = verificationCode;
            
            const targetGameLink = activeSessionLink || (openPikminBtn ? openPikminBtn.href : '');
            if (copyCodeBtn) {
                copyCodeBtn.disabled = false;
                copyCodeBtn.classList.add('code-ready');
                copyCodeBtn.onclick = () => {
                    copyToClipboard(verificationCode, copyCodeBtn);
                    finalizeActiveSessionInvite();
                    setActionState('completed');
                    if (targetGameLink) window.location.href = targetGameLink;
                };
            }

            // 1. 播放提示音
            playCodeChime();

            // 2. 震動
            if (navigator.vibrate) {
                try { navigator.vibrate([200, 100, 200, 100, 200]); } catch(e) {}
            }

            // 3. 系統通知推播
            pushCodeNotification(verificationCode);

            // 4. 更新動態按鈕（保留當前邀請人連結，等點擊複製時才 +1 與輪替）
            setActionState('code_ready', { code: verificationCode });

            // 5. 自動寫入剪貼簿
            try {
                navigator.clipboard.writeText(verificationCode);
                log('📋 驗證碼已自動複製到剪貼簿！回遊戲直接貼上即可！', 'log-success');
            } catch(e) {}
        }

        // 清除舊的 domain 快取
        localStorage.removeItem('pikmin_mail_domain');
        
        // ===== 執行自動化核心函式 =====
        async function runAutomation() {
            // 若上一輪已收到驗證碼但尚未透過按鈕觸發結算，於開始新一輪前補結算
            if (latestReceivedCode && !activeSessionCounted) {
                finalizeActiveSessionInvite();
            }

            if (!currentActiveInvite) {
                alert('請先在下方「邀請人清單」中選取一位目標邀請人！');
                const details = document.getElementById('cloud-inviteListDetails');
                if (details) {
                    details.open = true;
                    details.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
                return;
            }

            const myRunId = ++currentRunId;
            activeSessionInvite = currentActiveInvite;
            activeSessionLink = currentActiveInvite.link || (openPikminBtn ? openPikminBtn.href : '');
            activeSessionCounted = false;

            getAudioContext(); // 預先解鎖音效
            setActionState('generating');

            if (emailBox) emailBox.classList.remove('active');
            if (codeBox) codeBox.classList.remove('active');
            latestReceivedCode = null;
            if (logContainer) logContainer.innerHTML = '<div class="log-entry">準備就緒。正在建立信箱...</div>';
            
            const randomString = Date.now().toString();
            const username = `nintendo${randomString}`;
            // 0 延遲同步產生並寫入剪貼簿，確保 iOS Safari 手勢不失效
            let address = `${username}@${prewarmedGmDomain}`;
            currentGeneratedEmail = address;
            copyToClipboard(address);
            log(`📋 已同步複製信箱到剪貼簿：${address}`, 'log-success');
            if (emailDisplay) emailDisplay.textContent = address;
            if (emailBox) emailBox.classList.add('active');
            
            if ('Notification' in window && Notification.permission !== 'granted') {
                log('💡 提示：建議先點「🔔 啟用推播通知」按鈕，再開始流程，以確保收到驗證碼提醒。');
            }

            try {
                log('🚀 正在向郵件伺服器綁定信箱...');
                
                // 優先使用預熱的 sid_token，省去一次網路來回
                let sidToken = prewarmedGmToken;
                prewarmedGmToken = null; // 消耗掉預熱 token
                if (!sidToken) {
                    const initRes = await fetchWithRetry('https://api.guerrillamail.com/ajax.php?f=get_email_address', { method: 'GET' }, 2, 1000);
                    if (!initRes || !initRes.sid_token) throw new Error('無法取得信箱 token');
                    sidToken = initRes.sid_token;
                }
                
                if (myRunId !== currentRunId) return; // 已被手動重置

                // 設定自訂帳號名稱
                const setRes = await fetchWithRetry(`https://api.guerrillamail.com/ajax.php?f=set_email_user&email_user=${username}&lang=en&sid_token=${sidToken}`, { method: 'GET' }, 2, 1000);
                if (myRunId !== currentRunId) return;

                if (setRes && setRes.email_addr) {
                    if (setRes.email_addr !== address) {
                        address = setRes.email_addr;
                        currentGeneratedEmail = address;
                        copyToClipboard(address);
                        if (emailDisplay) emailDisplay.textContent = address;
                    }
                    addMailHistory(address);
                } else {
                    throw new Error('設定信箱名稱失敗');
                }

                // 背景預熱下一輪的 Token
                setTimeout(prewarmGmSession, 1500);

                const token = sidToken;
                saveMailSession(address, token); // 持久化儲存
                log(`✅ 成功建立並確認信箱：${address}`, 'log-success');

                if (copyEmailBtn) {
                    copyEmailBtn.onclick = () => {
                        copyToClipboard(address, copyEmailBtn);
                        if (activeSessionLink) window.location.href = activeSessionLink;
                    };
                }

                // 切換動態按鈕至「準備複製密碼」狀態
                setActionState('pwd_ready');
                
                // 自動跳轉至遊戲 (第一步：複製信箱後跳轉)
                if (activeSessionLink) {
                    log('🍄 已複製信箱，自動跳轉至遊戲...', 'log-info');
                    try {
                        const dummyA = document.createElement('a');
                        dummyA.href = activeSessionLink;
                        dummyA.target = '_blank';
                        dummyA.rel = 'noopener noreferrer';
                        document.body.appendChild(dummyA);
                        dummyA.click();
                        setTimeout(() => dummyA.remove(), 500);
                    } catch(e) {
                        window.location.href = activeSessionLink;
                    }
                }
                
                log('📬 後台開始監聽任天堂驗證信 (每 2.5 秒檢查一次)...');
                if (codeBox) codeBox.classList.add('active');
                if (loadingBar) loadingBar.style.display = 'block';
                if (codeDisplay) codeDisplay.textContent = '--';
                if (codeReminder) codeReminder.style.display = 'none';
                
                const codeTitle = document.querySelector('#cloud-codeBox .info-title');
                if (codeTitle) codeTitle.textContent = '步驟 3：任天堂驗證碼 (等待信件中...)';
                if (copyCodeBtn) {
                    copyCodeBtn.disabled = true;
                    copyCodeBtn.classList.remove('code-ready');
                    copyCodeBtn.onclick = null;
                }
                
                let verificationCode = null;
                const maxAttempts = 50; // 每 2.5 秒檢查一次，共 125 秒
                
                for (let attempt = 1; attempt <= maxAttempts; attempt++) {
                    if (myRunId !== currentRunId) return; // 已被手動中斷
                    if (latestReceivedCode) {
                        verificationCode = latestReceivedCode;
                        break;
                    }

                    if (attempt === 1 || attempt % 4 === 0) {
                        log(`⏳ 等待信件中... (${attempt}/${maxAttempts})`);
                    }

                    verificationCode = await checkInboxNow();
                    if (verificationCode) break;

                    await sleep(2500);
                }
                
                if (myRunId !== currentRunId) return;
                if (!verificationCode && !latestReceivedCode) {
                    log('⚠️ 等待超時，您可隨時切換回網頁點擊主按鈕手動檢查最新信件。', 'log-error');
                    if (loadingBar) loadingBar.style.display = 'none';
                    if (codeTitle) codeTitle.textContent = '等待超時 (點主按鈕重新整理)';
                }
            } catch (err) {
                if (myRunId !== currentRunId) return;
                let errMsg = err.message || String(err);
                if (errMsg === 'Failed to fetch' || errMsg.includes('NetworkError') || errMsg.includes('network')) {
                    errMsg = '網路連線失敗（郵件伺服器可能暫時無法連線）';
                    probeAndUpdateServerBar();
                    log(`⚠️ ${errMsg}，請點擊按鈕重新嘗試。`, 'log-error');
                } else if (errMsg.includes('422') || errMsg.includes('Unprocessable')) {
                    errMsg = '信箱格式或帳號已存在，請重新點擊按鈕再試一次';
                    log(`❌ 發生錯誤：${errMsg}`, 'log-error');
                } else if (errMsg.includes('401') || errMsg.includes('Unauthorized')) {
                    errMsg = '驗證失敗，請重新點擊按鈕再試一次';
                    log(`❌ 發生錯誤：${errMsg}`, 'log-error');
                } else {
                    log(`❌ 發生錯誤：${errMsg}`, 'log-error');
                }
                
                setActionState('ready');
            }
        }

        // ===== 綁定中斷/重新開始按鈕點擊事件 =====
        if (resetFlowBtn) {
            resetFlowBtn.addEventListener('click', () => {
                currentRunId++;
                clearMailSession();
                currentGeneratedEmail = null;
                latestReceivedCode = null;
                activeSessionInvite = null;
                activeSessionLink = '';
                activeSessionCounted = false;
                if (loadingBar) loadingBar.style.display = 'none';
                setActionState('ready');
                log('🔄 已放棄當前流程並重置為初始狀態。', 'log-info');
                prewarmGmSession();
            });
        }

        // ===== 純手動模式：獨立產生信箱與背景收信（不強制選邀請人、不自動跳轉遊戲） =====
        async function runManualGenerateEmail() {
            const myRunId = ++currentRunId;
            activeSessionInvite = currentActiveInvite || null;
            activeSessionLink = currentActiveInvite ? currentActiveInvite.link : (openPikminBtn ? openPikminBtn.href : '');
            activeSessionCounted = false;

            getAudioContext();
            latestReceivedCode = null;
            setActionState('generating');
            if (logContainer) logContainer.innerHTML = '<div class="log-entry">🛠️ [純手動模式] 正在建立新免洗信箱...</div>';

            const randomString = Date.now().toString();
            const username = `nintendo${randomString}`;
            let address = `${username}@${prewarmedGmDomain}`;
            currentGeneratedEmail = address;
            copyToClipboard(address);
            updateManualPanelUI();
            log(`📋 已產生並複製信箱：${address}`, 'log-success');

            try {
                let sidToken = prewarmedGmToken;
                prewarmedGmToken = null;
                if (!sidToken) {
                    const initRes = await fetchWithRetry('https://api.guerrillamail.com/ajax.php?f=get_email_address', { method: 'GET' }, 2, 1000);
                    if (!initRes || !initRes.sid_token) throw new Error('無法取得信箱 token');
                    sidToken = initRes.sid_token;
                }
                if (myRunId !== currentRunId) return;

                const setRes = await fetchWithRetry(`https://api.guerrillamail.com/ajax.php?f=set_email_user&email_user=${username}&lang=en&sid_token=${sidToken}`, { method: 'GET' }, 2, 1000);
                if (myRunId !== currentRunId) return;

                if (setRes && setRes.email_addr) {
                    if (setRes.email_addr !== address) {
                        address = setRes.email_addr;
                        currentGeneratedEmail = address;
                        copyToClipboard(address);
                    }
                    addMailHistory(address);
                } else {
                    throw new Error('設定信箱名稱失敗');
                }

                setTimeout(prewarmGmSession, 1500);
                saveMailSession(address, sidToken);
                log(`✅ 信箱已就緒：${address}（背景開始自動收信，不自動跳轉）`, 'log-success');
                setActionState('waiting');

                const maxAttempts = 50;
                for (let attempt = 1; attempt <= maxAttempts; attempt++) {
                    if (myRunId !== currentRunId) return;
                    if (latestReceivedCode) break;
                    if (attempt === 1 || attempt % 4 === 0) {
                        log(`⏳ 等待信件中... (${attempt}/${maxAttempts})`);
                    }
                    const code = await checkInboxNow();
                    if (code) break;
                    await sleep(2500);
                }
                if (myRunId !== currentRunId) return;
                if (!latestReceivedCode) {
                    log('⚠️ 自動收信等待超時，可隨時點擊「🔄 手動檢查信件」拉取驗證碼。', 'log-error');
                }
            } catch (err) {
                if (myRunId !== currentRunId) return;
                log(`❌ 建立信箱失敗：${err.message || err}`, 'log-error');
                setActionState('ready');
            }
        }

        // ===== 模式切換與純手動面板按鈕綁定 =====
        const modeAutoBtn = document.getElementById('cloud-modeAutoBtn');
        const modeManualBtn = document.getElementById('cloud-modeManualBtn');
        const autoPanel = document.getElementById('cloud-autoPanel');
        const manualPanel = document.getElementById('cloud-manualPanel');
        const manualPasswordInput = document.getElementById('cloud-manualPassword');
        const manualGenEmailBtn = document.getElementById('cloud-manualGenEmailBtn');
        const manualCopyEmailBtn = document.getElementById('cloud-manualCopyEmailBtn');
        const manualCopyPwdBtn = document.getElementById('cloud-manualCopyPwdBtn');
        const manualCheckInboxBtn = document.getElementById('cloud-manualCheckInboxBtn');
        const manualCopyCodeBtn = document.getElementById('cloud-manualCopyCodeBtn');
        const manualOpenGameBtn = document.getElementById('cloud-manualOpenGameBtn');
        const manualCompleteCountBtn = document.getElementById('cloud-manualCompleteCountBtn');

        function setCloudMode(mode) {
            const isManual = (mode === 'manual');
            if (autoPanel) autoPanel.style.display = isManual ? 'none' : 'block';
            if (manualPanel) manualPanel.style.display = isManual ? 'flex' : 'none';
            if (modeAutoBtn) {
                modeAutoBtn.style.background = isManual ? 'transparent' : 'linear-gradient(135deg, #0284c7, #2563eb)';
                modeAutoBtn.style.color = isManual ? '#94a3b8' : '#ffffff';
                modeAutoBtn.style.boxShadow = isManual ? 'none' : '0 2px 8px rgba(37, 99, 235, 0.35)';
            }
            if (modeManualBtn) {
                modeManualBtn.style.background = isManual ? 'linear-gradient(135deg, #0284c7, #2563eb)' : 'transparent';
                modeManualBtn.style.color = isManual ? '#ffffff' : '#94a3b8';
                modeManualBtn.style.boxShadow = isManual ? '0 2px 8px rgba(37, 99, 235, 0.35)' : 'none';
            }
            try { localStorage.setItem('pikmin_cloud_mode', isManual ? 'manual' : 'auto'); } catch(e) {}
            updateManualPanelUI();
        }

        if (modeAutoBtn) modeAutoBtn.addEventListener('click', () => setCloudMode('auto'));
        if (modeManualBtn) modeManualBtn.addEventListener('click', () => setCloudMode('manual'));

        // 雙向同步自動模式與純手動模式的密碼輸入框
        if (pwdInput && manualPasswordInput) {
            pwdInput.addEventListener('input', () => { manualPasswordInput.value = pwdInput.value; });
            manualPasswordInput.addEventListener('input', () => { pwdInput.value = manualPasswordInput.value; });
        }

        // 若 localStorage 有未過期的信箱 Session，載入時自動帶入顯示
        (function restoreRecentSessionDisplay() {
            const existingSession = getMailSession();
            if (existingSession && existingSession.address && !currentGeneratedEmail) {
                currentGeneratedEmail = existingSession.address;
            }
            try {
                const savedMode = localStorage.getItem('pikmin_cloud_mode');
                if (savedMode === 'manual') setCloudMode('manual');
                else updateManualPanelUI();
            } catch(e) {
                updateManualPanelUI();
            }
        })();

        if (manualGenEmailBtn) {
            manualGenEmailBtn.addEventListener('click', runManualGenerateEmail);
        }
        if (manualCopyEmailBtn) {
            manualCopyEmailBtn.addEventListener('click', function() {
                if (!currentGeneratedEmail) {
                    alert('尚未產生信箱！請先點擊左側「🎲 產生新信箱」。');
                    return;
                }
                copyToClipboard(currentGeneratedEmail, this);
                log(`📋 已手動複製信箱：${currentGeneratedEmail}`, 'log-success');
            });
        }
        if (manualCopyPwdBtn) {
            manualCopyPwdBtn.addEventListener('click', function() {
                const pwd = (manualPasswordInput && manualPasswordInput.value) ? manualPasswordInput.value.trim() : ((pwdInput && pwdInput.value) ? pwdInput.value.trim() : 'Pikmin123!@');
                copyToClipboard(pwd, this);
                log('📋 已手動複製密碼！', 'log-success');
            });
        }
        if (manualCheckInboxBtn) {
            manualCheckInboxBtn.addEventListener('click', async function() {
                log('🔄 [純手動] 立即檢查收件匣...', 'log-info');
                const origHtml = this.innerHTML;
                this.textContent = '⏳ 檢查中...';
                this.disabled = true;
                const code = await checkInboxNow();
                this.innerHTML = origHtml;
                this.disabled = false;
                if (!code && !latestReceivedCode) {
                    log('📭 目前尚未收到驗證信，請確認遊戲內已發送後再試。', 'log-info');
                }
            });
        }
        if (manualCopyCodeBtn) {
            manualCopyCodeBtn.addEventListener('click', function() {
                if (!latestReceivedCode) {
                    alert('目前尚未收到驗證碼！可先點「🔄 手動檢查信件」。');
                    return;
                }
                copyToClipboard(latestReceivedCode, this);
                log(`📋 已手動複製驗證碼：${latestReceivedCode}`, 'log-success');
            });
        }
        if (manualOpenGameBtn) {
            manualOpenGameBtn.addEventListener('click', () => {
                if (!currentActiveInvite) {
                    alert('請先在下方「邀請人清單」中選取一位目標邀請人！');
                    const details = document.getElementById('cloud-inviteListDetails');
                    if (details) {
                        details.open = true;
                        details.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                    return;
                }
                const link = currentActiveInvite.link || (openPikminBtn ? openPikminBtn.href : '');
                if (link) {
                    log(`🍄 手動開啟「${currentActiveInvite.name}」的邀請連結...`, 'log-info');
                    window.open(link, '_blank', 'noopener,noreferrer');
                }
            });
        }
        if (manualCompleteCountBtn) {
            manualCompleteCountBtn.addEventListener('click', function() {
                if (!currentActiveInvite) {
                    alert('目前尚未選取目標邀請人，無法記次！');
                    return;
                }
                const targetName = currentActiveInvite.name;
                if (autoRotateCheckbox && autoRotateCheckbox.checked && typeof window.rotateToNextInvite === 'function') {
                    window.rotateToNextInvite();
                } else {
                    updateItemCount(currentActiveInvite, 1);
                    updateInviterBadge();
                    log(`✅ 已手動為「${targetName}」次數 +1！`, 'log-success');
                }
                activeSessionCounted = true;
                const origHtml = this.innerHTML;
                this.innerHTML = '🎉 已記次 +1！';
                setTimeout(() => { this.innerHTML = origHtml; }, 1500);
            });
        }

        // ===== 綁定動態引導按鈕點擊事件 =====
        if (dynamicActionBtn) {
            dynamicActionBtn.addEventListener('click', () => {
                if (currentState === 'ready' || currentState === 'completed') {
                    runAutomation();
                } else if (currentState === 'pwd_ready') {
                    // 複製密碼並跳轉至當前邀請人的遊戲連結
                    const password = (pwdInput && pwdInput.value) ? pwdInput.value.trim() : 'Pikmin123!@';
                    copyToClipboard(password);
                    log('📋 已將預設密碼複製到剪貼簿！', 'log-success');
                    const targetLink = activeSessionLink || (openPikminBtn ? openPikminBtn.href : '');
                    if (targetLink) window.location.href = targetLink;
                    setActionState('waiting');
                } else if (currentState === 'waiting') {
                    // 如果在等待中點擊：手動強制檢查一次信件
                    log('🔄 手動立即檢查收件匣...', 'log-info');
                    checkInboxNow();
                } else if (currentState === 'code_ready') {
                    // 複製驗證碼並開啟當前邀請人的遊戲連結，完成後才執行 +1 與自動輪替
                    if (latestReceivedCode) {
                        copyToClipboard(latestReceivedCode);
                        log(`📋 已複製驗證碼 ${latestReceivedCode}！`, 'log-success');
                    }
                    const targetLink = activeSessionLink || (openPikminBtn ? openPikminBtn.href : '');
                    finalizeActiveSessionInvite();
                    setActionState('completed');
                    if (targetLink) window.location.href = targetLink;
                }
            });
        }
    })();

    // ===== 內嵌圖片座標擷取工具 (按需載入 Tesseract.js + 共用 Firebase 暫存區) =====
    (function() {
        const resultText = document.getElementById('ocrtool-result-text');
        const sharedResultText = document.getElementById('ocrtool-shared-result-text');
        const cloudSyncStatus = document.getElementById('ocrtool-cloud-sync-status');
        const statusEl = document.getElementById('ocrtool-status');
        const loader = document.getElementById('ocrtool-loader');
        const sortSelect = document.getElementById('ocrtool-sort-select');
        const dedupeCheck = document.getElementById('ocrtool-dedupe-check');
        const autoSyncCheck = document.getElementById('ocrtool-auto-sync-check');

        let tesseractPromise = null;
        let ocrScratchpadInitialized = false;
        let scratchpadRef = null;
        let isLocalUpdatingCloud = false;
        let sharedInputTimer = null;

        function ensureTesseractLoaded() {
            if (typeof window.Tesseract !== 'undefined') return Promise.resolve(window.Tesseract);
            if (tesseractPromise) return tesseractPromise;
            tesseractPromise = new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
                script.onload = () => resolve(window.Tesseract);
                script.onerror = () => {
                    tesseractPromise = null;
                    reject(new Error('載入 OCR 引擎失敗，請檢查網路連線'));
                };
                document.head.appendChild(script);
            });
            return tesseractPromise;
        }

        function setLoading(isLoading) {
            if (loader) loader.style.display = isLoading ? 'block' : 'none';
        }

        function applyRemoteScratchpadSnap(snap, forceUpdate = false) {
            if (!sharedResultText || !cloudSyncStatus) return;
            const data = snap.val();
            const remoteText = (data && typeof data.text === 'string') ? data.text : '';
            if (forceUpdate || !isLocalUpdatingCloud || document.activeElement !== sharedResultText) {
                if (sharedResultText.value !== remoteText) {
                    sharedResultText.value = remoteText;
                }
            }
            if (typeof window.updateOcrCounts === 'function') window.updateOcrCounts();
            isLocalUpdatingCloud = false;
            if (data && data.updatedAt) {
                const d = new Date(data.updatedAt);
                const timeStr = [d.getHours(), d.getMinutes(), d.getSeconds()]
                    .map(n => String(n).padStart(2, '0')).join(':');
                cloudSyncStatus.innerText = '🟢 已同步 (' + timeStr + ')';
                cloudSyncStatus.style.color = '#059669';
            } else {
                cloudSyncStatus.innerText = '🟢 已連線 (尚無資料)';
                cloudSyncStatus.style.color = '#059669';
            }
        }

        window.ocrToolRefreshShared = function(silent = false) {
            window.initOcrToolIfNeeded();
            if (!scratchpadRef) return;
            if (typeof database !== 'undefined' && typeof database.goOnline === 'function') {
                try { database.goOnline(); } catch (e) {}
            }
            if (!silent && cloudSyncStatus) {
                cloudSyncStatus.innerText = '⏳ 同步中...';
                cloudSyncStatus.style.color = '#0284c7';
            }
            scratchpadRef.once('value').then((snap) => {
                // 手動點擊時強制覆寫最新雲端內容；背景喚醒時若使用者沒在打字才更新
                const force = !silent || !sharedInputTimer;
                applyRemoteScratchpadSnap(snap, force);
            }).catch(() => {
                isLocalUpdatingCloud = false;
                if (!silent && cloudSyncStatus) {
                    cloudSyncStatus.innerText = '⚠️ 雲端連線異常';
                    cloudSyncStatus.style.color = '#dc2626';
                }
            });
        };

        window.initOcrToolIfNeeded = function() {
            // 預先在背景載入 Tesseract.js，並啟動 Firebase 暫存區監聽
            ensureTesseractLoaded().catch(() => {});
            if (ocrScratchpadInitialized) return;
            ocrScratchpadInitialized = true;

            try {
                const savedMode = localStorage.getItem('pikmin_ocr_sort_mode');
                if (savedMode && sortSelect) sortSelect.value = savedMode;
                const savedDedupe = localStorage.getItem('pikmin_ocr_dedupe');
                if (savedDedupe !== null && dedupeCheck) dedupeCheck.checked = (savedDedupe === '1');
                const savedAutoSync = localStorage.getItem('pikmin_ocr_auto_sync');
                if (savedAutoSync !== null && autoSyncCheck) autoSyncCheck.checked = (savedAutoSync === '1');
            } catch(e) {}

            if (typeof database !== 'undefined' && sharedResultText && cloudSyncStatus) {
                scratchpadRef = database.ref('ocrScratchpad');
                scratchpadRef.on('value', (snap) => {
                    applyRemoteScratchpadSnap(snap, false);
                }, () => {
                    isLocalUpdatingCloud = false;
                    cloudSyncStatus.innerText = '⚠️ 雲端連線異常';
                    cloudSyncStatus.style.color = '#dc2626';
                });

                // 手機／分頁從背景切回或網路恢復時，主動喚醒 Firebase 連線並拉取最新暫存區
                const handleResumeSync = () => {
                    if (document.visibilityState && document.visibilityState !== 'visible') return;
                    if (sharedInputTimer) return;
                    const ocrView = document.getElementById('view-ocr');
                    if (ocrView && !ocrView.classList.contains('active')) return;
                    window.ocrToolRefreshShared(true);
                };
                document.addEventListener('visibilitychange', handleResumeSync);
                window.addEventListener('online', handleResumeSync);
            }
        };

        // 若重整時剛好停留在 ocr 分頁，立即初始化
        if (localStorage.getItem('pikmin_active_tab') === 'ocr') {
            setTimeout(() => window.initOcrToolIfNeeded(), 300);
        }

        window.updateOcrCounts = function() {
            const countLines = (el) => el && el.value ? el.value.split('\n').filter(l => l.trim()).length : 0;
            const rc = document.getElementById('ocrtool-result-count');
            const sc = document.getElementById('ocrtool-shared-count');
            if (rc) rc.textContent = `${countLines(resultText)} 筆`;
            if (sc) sc.textContent = `${countLines(sharedResultText)} 筆`;
        };

        window.ocrToolUpdateSelectedCount = function(autoStart = false) {
            const fileInput = document.getElementById('ocrtool-file-input');
            if (!statusEl) return;
            if (fileInput && fileInput.files && fileInput.files.length > 0) {
                statusEl.innerText = `✅ 已選擇 ${fileInput.files.length} 張圖片，準備開始辨識...`;
                statusEl.style.color = '#059669';
                if (autoStart) window.ocrToolStartRecognition();
            } else {
                statusEl.innerText = '尚未選擇圖片';
                statusEl.style.color = '#64748b';
            }
        };

        // 拖曳上傳 & Ctrl+V 貼上截圖
        const dropzone = document.getElementById('ocrtool-dropzone');
        if (dropzone) {
            ['dragenter', 'dragover'].forEach(ev => dropzone.addEventListener(ev, (e) => {
                e.preventDefault();
                dropzone.classList.add('dragover');
            }));
            ['dragleave', 'drop'].forEach(ev => dropzone.addEventListener(ev, (e) => {
                e.preventDefault();
                dropzone.classList.remove('dragover');
            }));
            dropzone.addEventListener('drop', (e) => {
                const files = e.dataTransfer && e.dataTransfer.files;
                if (files && files.length > 0) window.ocrToolStartRecognition(files);
            });
        }
        document.addEventListener('paste', (e) => {
            const ocrView = document.getElementById('view-ocr');
            if (!ocrView || !ocrView.classList.contains('active')) return;
            const items = e.clipboardData && e.clipboardData.items;
            if (!items) return;
            const imgFiles = [];
            for (const it of items) {
                if (it.type && it.type.startsWith('image/')) {
                    const f = it.getAsFile();
                    if (f) imgFiles.push(f);
                }
            }
            if (imgFiles.length > 0) {
                e.preventDefault();
                window.ocrToolStartRecognition(imgFiles);
            }
        });

        window.ocrToolStartRecognition = async function(overrideFiles) {
            window.initOcrToolIfNeeded();
            const fileInput = document.getElementById('ocrtool-file-input');
            const files = overrideFiles || (fileInput && fileInput.files);
            if (!files || files.length === 0) {
                alert('請先選擇圖片！');
                return;
            }
            const track = document.getElementById('ocrtool-progress-track');
            const bar = document.getElementById('ocrtool-progress-bar');
            if (track && bar) { track.style.display = 'block'; bar.style.width = '5%'; }
            setLoading(true);
            statusEl.innerText = '正在載入 OCR 辨識引擎...';
            statusEl.style.color = '#059669';

            try {
                await ensureTesseractLoaded();
                for (let i = 0; i < files.length; i++) {
                    statusEl.innerText = `處理中 (${i + 1}/${files.length})...`;
                    if (bar) bar.style.width = `${Math.round(((i + 1) / files.length) * 100)}%`;
                    try {
                        await processImage(files[i]);
                    } catch (err) {
                        console.error(err);
                        statusEl.innerText = `第 ${i + 1} 張處理失敗！`;
                    }
                }
                window.ocrToolSortCoordinates(false);
                if (autoSyncCheck && autoSyncCheck.checked) {
                    window.ocrToolAppendToShared(true);
                    statusEl.innerText = '✅ 全部處理完成！已自動排序並同步至通用暫存區。';
                } else {
                    statusEl.innerText = '✅ 全部處理完成！已自動按座標排序。';
                }
                window.updateOcrCounts();
            } catch (err) {
                statusEl.innerText = '❌ ' + (err.message || '辨識失敗');
                statusEl.style.color = '#dc2626';
            } finally {
                setLoading(false);
                if (fileInput) fileInput.value = '';
                setTimeout(() => { if (track) track.style.display = 'none'; }, 1200);
            }
        };

        function processImage(file) {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = (e) => {
                    const img = new Image();
                    img.onload = async () => {
                        const canvas = document.createElement('canvas');
                        const ctx = canvas.getContext('2d');
                        const cropRatio = 0.50;
                        const cropHeight = Math.floor(img.height * cropRatio);
                        const startY = img.height - cropHeight;
                        canvas.width = img.width;
                        canvas.height = cropHeight;
                        ctx.drawImage(img, 0, startY, img.width, cropHeight, 0, 0, canvas.width, canvas.height);
                        const croppedDataUrl = canvas.toDataURL('image/png');
                        try {
                            const result = await window.Tesseract.recognize(croppedDataUrl, 'eng');
                            const coords = extractCoordinates(result.data.text);
                            if (coords) {
                                appendResult(coords);
                            } else {
                                appendResult(`[未找到座標] ${file.name}`);
                            }
                            resolve();
                        } catch (err) {
                            reject(err);
                        }
                    };
                    img.onerror = reject;
                    img.src = e.target.result;
                };
                reader.onerror = reject;
                reader.readAsDataURL(file);
            });
        }

        function recoverMissingDot(numStr) {
            if (!numStr || numStr.includes('.')) return numStr;
            const isNegative = numStr.startsWith('-');
            const digits = isNegative ? numStr.slice(1) : numStr;
            if (digits.length >= 8 && digits.length <= 10) {
                const intLen = digits.length - 7;
                return (isNegative ? '-' : '') + digits.slice(0, intLen) + '.' + digits.slice(intLen);
            }
            return numStr;
        }

        function extractCoordinates(text) {
            if (!text) return null;
            const stdRegex = /(-?\d{1,3}\.\d{3,})\s*[,，\s]\s*(-?\d{1,3}\.\d{3,})/;
            const match = stdRegex.exec(text);
            if (match) {
                const lat = parseFloat(match[1]);
                const lng = parseFloat(match[2]);
                if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
                    return `${lat}, ${lng}`;
                }
            }
            const parenRegex = /[(（\[]\s*(-?\d+(?:\.\d+)?)\s*[,，\s]+\s*(-?\d+(?:\.\d+)?)\s*[)）\]]/g;
            let pMatch;
            while ((pMatch = parenRegex.exec(text)) !== null) {
                const lat = parseFloat(recoverMissingDot(pMatch[1]));
                const lng = parseFloat(recoverMissingDot(pMatch[2]));
                if (!isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
                    return `${lat}, ${lng}`;
                }
            }
            return null;
        }

        function appendResult(text) {
            if (!resultText) return;
            const val = resultText.value.trim();
            resultText.value = val ? (val + '\n' + text) : text;
            resultText.scrollTop = resultText.scrollHeight;
        }

        function parseCoordLine(line) {
            const trimmed = line.trim();
            if (!trimmed) return null;
            const match = trimmed.match(/[(（\[]?\s*(-?\d{1,3}(?:\.\d+)?)\s*[,，\s]+\s*(-?\d{1,3}(?:\.\d+)?)\s*[)）\]]?/);
            if (match) {
                const lat = parseFloat(match[1]);
                const lng = parseFloat(match[2]);
                if (!isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
                    return { raw: `${match[1]}, ${match[2]}`, lat, lng, isCoord: true };
                }
            }
            return { raw: trimmed, isCoord: false };
        }

        function formatCoordText(rawText) {
            const mode = sortSelect ? sortSelect.value : 'lat-asc';
            const dedupe = dedupeCheck ? dedupeCheck.checked : true;
            const lines = (rawText || '').trim().split('\n');
            let coords = [];
            const nonCoords = [];

            lines.forEach(line => {
                const parsed = parseCoordLine(line);
                if (!parsed) return;
                if (parsed.isCoord) coords.push(parsed);
                else nonCoords.push(parsed.raw);
            });

            if (dedupe) {
                const seen = new Set();
                coords = coords.filter(c => {
                    const key = `${c.lat},${c.lng}`;
                    if (seen.has(key)) return false;
                    seen.add(key);
                    return true;
                });
            }

            coords.sort((a, b) => {
                if (mode === 'lat-asc') return a.lat !== b.lat ? a.lat - b.lat : a.lng - b.lng;
                if (mode === 'lat-desc') return a.lat !== b.lat ? b.lat - a.lat : a.lng - b.lng;
                if (mode === 'lng-asc') return a.lng !== b.lng ? a.lng - b.lng : a.lat - b.lat;
                if (mode === 'lng-desc') return a.lng !== b.lng ? b.lng - a.lng : a.lat - b.lat;
                return 0;
            });

            const outputLines = coords.map(c => c.raw);
            if (nonCoords.length > 0) outputLines.push(...nonCoords);
            return { text: outputLines.join('\n'), count: coords.length };
        }

        window.ocrToolSortCoordinates = function(showFeedback = false) {
            if (!resultText) return;
            const mode = sortSelect ? sortSelect.value : 'lat-asc';
            const dedupe = dedupeCheck ? dedupeCheck.checked : true;
            try {
                localStorage.setItem('pikmin_ocr_sort_mode', mode);
                localStorage.setItem('pikmin_ocr_dedupe', dedupe ? '1' : '0');
            } catch(e) {}

            if (!resultText.value.trim()) return;
            const formatted = formatCoordText(resultText.value);
            resultText.value = formatted.text;
            if (showFeedback && formatted.count > 0 && statusEl) {
                const orig = statusEl.innerText;
                statusEl.innerText = `✅ 已按座標排序 (${formatted.count} 筆)！`;
                statusEl.style.color = '#059669';
                setTimeout(() => { statusEl.innerText = orig; }, 2000);
            }
        };

        window.ocrToolSaveAutoSyncPref = function() {
            try {
                if (autoSyncCheck) localStorage.setItem('pikmin_ocr_auto_sync', autoSyncCheck.checked ? '1' : '0');
            } catch(e) {}
        };

        function saveToCloud(text, statusMsg) {
            // 通用座標暫存區已改為公開寫入（規則 .write: true），不需登入即可同步
            window.initOcrToolIfNeeded();
            if (!scratchpadRef) return;
            isLocalUpdatingCloud = true;
            if (cloudSyncStatus) {
                cloudSyncStatus.innerText = '⏳ 同步中...';
                cloudSyncStatus.style.color = '#0284c7';
            }
            scratchpadRef.set({
                text: text || '',
                updatedAt: Date.now()
            }).then(() => {
                if (statusMsg && statusEl) {
                    const orig = statusEl.innerText;
                    statusEl.innerText = statusMsg;
                    statusEl.style.color = '#059669';
                    setTimeout(() => { statusEl.innerText = orig; }, 2000);
                }
            }).catch(() => {
                isLocalUpdatingCloud = false;
                if (cloudSyncStatus) {
                    cloudSyncStatus.innerText = '❌ 同步失敗';
                    cloudSyncStatus.style.color = '#dc2626';
                }
            });
        }

        window.ocrToolOnSharedInput = function() {
            if (cloudSyncStatus) {
                cloudSyncStatus.innerText = '✏️ 編輯中...';
                cloudSyncStatus.style.color = '#d97706';
            }
            if (sharedInputTimer) clearTimeout(sharedInputTimer);
            sharedInputTimer = setTimeout(() => {
                sharedInputTimer = null;
                if (sharedResultText) saveToCloud(sharedResultText.value);
            }, 450);
        };

        function extractOnlyValidCoords(rawText) {
            const lines = (rawText || '').trim().split('\n');
            const valid = [];
            lines.forEach(line => {
                const parsed = parseCoordLine(line);
                if (parsed && parsed.isCoord) valid.push(parsed.raw);
            });
            return valid.join('\n');
        }

        window.ocrToolAppendToShared = function(silent = false) {
            if (!resultText || !sharedResultText) return;
            const newCoords = extractOnlyValidCoords(resultText.value);
            if (!newCoords) {
                if (!silent) alert('上方擷取結果中沒有有效的座標可供追加！');
                return;
            }
            const combined = sharedResultText.value.trim()
                ? (sharedResultText.value.trim() + '\n' + newCoords)
                : newCoords;
            const formatted = formatCoordText(combined);
            sharedResultText.value = formatted.text;
            saveToCloud(formatted.text, silent ? null : `☁️ 已追加並同步至通用暫存區 (共 ${formatted.count} 筆)！`);
        };

        window.ocrToolOverwriteShared = function() {
            if (!resultText || !sharedResultText) return;
            const newCoords = extractOnlyValidCoords(resultText.value);
            if (!newCoords) {
                alert('上方擷取結果中沒有有效的座標可供覆蓋！');
                return;
            }
            const formatted = formatCoordText(newCoords);
            sharedResultText.value = formatted.text;
            saveToCloud(formatted.text, `☁️ 已覆蓋同步至通用暫存區 (共 ${formatted.count} 筆)！`);
        };

        window.ocrToolSortShared = function() {
            if (!sharedResultText || !sharedResultText.value.trim()) return;
            const formatted = formatCoordText(sharedResultText.value);
            sharedResultText.value = formatted.text;
            saveToCloud(formatted.text, `✅ 通用暫存區已排序並同步 (${formatted.count} 筆)！`);
        };

        window.ocrToolClearShared = function() {
            if (!sharedResultText || !sharedResultText.value.trim()) return;
            sharedResultText.value = '';
            saveToCloud('', '🗑️ 已清空通用暫存區！');
        };

        function showCopySuccess(msg) {
            if (!statusEl) return;
            const orig = statusEl.innerText;
            statusEl.innerText = msg || '✅ 複製成功！';
            statusEl.style.color = '#059669';
            setTimeout(() => { statusEl.innerText = orig; }, 2000);
        }

        window.ocrToolCopyShared = function() {
            if (!sharedResultText || !sharedResultText.value) return;
            navigator.clipboard.writeText(sharedResultText.value).then(() => {
                showCopySuccess('✅ 暫存區複製成功！');
            }).catch(() => {});
        };

        window.ocrToolCopyText = function() {
            if (!resultText || !resultText.value) return;
            navigator.clipboard.writeText(resultText.value).then(() => {
                showCopySuccess('✅ 複製成功！');
            }).catch(() => {});
        };

        window.ocrToolClearText = function() {
            if (!resultText || !statusEl) return;
            resultText.value = '';
            if (typeof window.updateOcrCounts === 'function') window.updateOcrCounts();
            statusEl.innerText = '🗑️ 已清空';
            setTimeout(() => { statusEl.innerText = '尚未選擇圖片'; statusEl.style.color = '#64748b'; }, 2000);
        };
    })();
    
// ===== Google Maps 邏輯 =====


    function getColorForType(type) {
        if (!type || type.trim() === '') return '#ef4444'; // 預設紅色
        let hash = 0;
        for (let i = 0; i < type.length; i++) {
            hash = type.charCodeAt(i) + ((hash << 5) - hash);
        }
        const hue = Math.abs(hash) % 360;
        return `hsl(${hue}, 70%, 55%)`;
    }

    async function checkAndLoadMap() {
        if (isMapScriptLoaded) {
            if (mapInstance && (postcardList.length > 0 || dataList.length > 0 || landmarkList.length > 0)) updateMapMarkers();
            return;
        }
        
        const now = new Date();
        const monthKey = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
        const usageRef = dbRef(`settings/mapUsage/${monthKey}/count`);
        
        try {
            const snapshot = await usageRef.once('value');
            let currentCount = snapshot.val() || 0;
            
            if (currentCount >= 28000) {
                alert('🚫 本月地圖免費 API 載入額度已耗盡 (已達 28,000 次)。\n為避免產生額外費用，地圖功能本月將暫停服務。');
                return;
            }
        } catch (e) {
            // 讀取用量失敗也不擋地圖載入
            console.log('檢查地圖用量失敗（不影響地圖載入）:', e);
        }
            
            if (isMapScriptLoading) return;
            isMapScriptLoading = true;
            
            // 用量計數：只有通過審核的人才計數，失敗也不擋地圖載入
            countMapUsageIfApproved();
            
            // Load the script
            const script = document.createElement('script');
            script.src = `https://maps.googleapis.com/maps/api/js?key=AIzaSyCYhfghWKD7hfAi1D5c0a8zFnmZBt4IBkU&loading=async&libraries=marker&callback=initMap`;
            script.async = true;
            script.defer = true;
            document.head.appendChild(script);
            

    }

    async function initMap() {
        isMapScriptLoaded = true;
        isMapScriptLoading = false;
        
        const { Map } = await google.maps.importLibrary("maps");
        const { AdvancedMarkerElement } = await google.maps.importLibrary("marker");
        
        mapInstance = new Map(document.getElementById("google-map"), {
            center: { lat: 23.6978, lng: 120.9605 }, // Taiwan center
            zoom: 7,
            mapId: "DEMO_MAP_ID",
            disableDefaultUI: false,
        });
        mapInfoWindow = new google.maps.InfoWindow();
        
        mapInstance.addListener('click', (e) => {
            if (window.isRouteDrawMode && e.latLng) {
                window.addPointToRoute({ lat: e.latLng.lat(), lng: e.latLng.lng(), name: '自訂點' });
            }
        });

        if ((postcardList && postcardList.length > 0) || (dataList && dataList.length > 0)) {
            updateMapMarkers();
        }
    }

    // 地圖圖層狀態
    const mapLayerActive = { mushroom: true, postcard: true, landmark: true, coco: false, family: false };

    // 巨菇地圖資訊視窗內容（含「認領」按鈕），供標記點擊與「地圖」定位按鈕共用
    function buildMushroomMapInfoContent(mush) {
        const isUnclaimed = !mush.user || mush.user === '';
        const claimed = isUnclaimed
            ? `<div style="font-size:12px; color:#dc2626; font-weight:700; margin-bottom:8px;">⏳ 待認領</div>`
            : `<div style="font-size:12px; color:#15803d; font-weight:700; margin-bottom:8px;">✅ ${escapeHtml(mush.user)}</div>`;
        const claimBtn = isUnclaimed
            ? `<button onclick="mapInfoWindow.close(); openClaimModalById('${mush.id}')" style="width:100%; padding:7px 0; background:linear-gradient(135deg, #6366f1, #4f46e5); color:white; border:none; border-radius:6px; font-size:12px; font-weight:bold; cursor:pointer; margin-bottom:6px;">🙋 認領</button>`
            : '';
        return `<div style="min-width:170px; padding:8px 6px 6px; font-family:var(--font-family); text-align:center;">
            <div style="font-size:24px; margin-bottom:4px;">🍄</div>
            <div style="font-size:14px; font-weight:bold; color:#1e293b; margin-bottom:4px;">${escapeHtml(mush.name || '未命名')}</div>
            ${claimed}
            <div style="font-size:12px; color:#64748b; margin-bottom:6px;">🌍 ${escapeHtml(mush.country || '未提供')}${mush.city ? ' · ' + escapeHtml(mush.city) : ''}</div>
            <div style="font-size:11px; font-weight:700; color:white; background:#16a34a; padding:2px 8px; border-radius:4px; display:inline-block; margin-bottom:10px;">${escapeHtml(mush.kind || '巨菇')}</div>
            ${claimBtn}
            <button onclick="copyCoords('${escapeHtml(mush.coords).replace(/'/g, "\\'")}', this)" style="width:100%; padding:6px 0; background:#f1f5f9; color:#1e293b; border:1.5px solid #e2e8f0; border-radius:6px; font-size:12px; font-weight:bold; cursor:pointer;">📍 複製座標</button>
        </div>`;
    }

    function toggleMapLayer(layer) {
        mapLayerActive[layer] = !mapLayerActive[layer];
        const btn = document.getElementById('map-layer-' + layer);
        if (btn) btn.classList.toggle('active', mapLayerActive[layer]);
        updateMapMarkers();
    }

    function updateMapMarkers() {
        if (!mapInstance || !google.maps.marker) return;

        // 清除舊標記與群集
        if (mapClusterer) {
            mapClusterer.clearMarkers();
        }
        mapMarkers.forEach(m => m.map = null);
        mapMarkers = [];
        
        const filterSelect = document.getElementById('map-filter-type');
        const selectedType = filterSelect ? filterSelect.value : 'all';
        
        // 收集所有類型（來自兩個資料源）
        const types = new Set();
        if (mapLayerActive.postcard) postcardList.forEach(pc => { if(pc.type) types.add(pc.type); });
        if (mapLayerActive.mushroom) dataList.forEach(m => { if(m.kind) types.add('🍄 ' + m.kind); });
        if (mapLayerActive.landmark) landmarkList.forEach(lm => { if(lm.type) types.add('📍 ' + lm.type); });
        
        if (filterSelect) {
            const curr = filterSelect.value;
            let html = '<option value="all">全部</option>';
            Array.from(types).sort().forEach(t => {
                html += `<option value="${t}">${escapeHtml(t)}</option>`;
            });
            filterSelect.innerHTML = html;
            if (Array.from(types).includes(curr)) filterSelect.value = curr;
        }

        // ── 明信片標記 ──
        if (mapLayerActive.postcard) {
            postcardList.forEach(pc => {
                if (!pc.coords) return;
                const pcTypeKey = pc.type || '';
                if (selectedType !== 'all' && pcTypeKey !== selectedType) return;
                
                const match = pc.coords.match(/(-?\d+(?:\.\d+)?)(?:[\s,，]+)(-?\d+(?:\.\d+)?)/);
                if (!match) return;
                const lat = parseFloat(match[1]), lng = parseFloat(match[2]);
                
                const bgColor = getColorForType(pcTypeKey);
                const tag = document.createElement('div');
                tag.innerHTML = `<div style="width:13px; height:13px; background:${bgColor}; border:2px solid white; border-radius:50%; box-shadow:0 1px 4px rgba(0,0,0,0.5); cursor:pointer;"></div>`;

                const marker = new google.maps.marker.AdvancedMarkerElement({
                    map: mapInstance, position: { lat, lng }, content: tag, title: pc.name
                });

                                marker.addListener('click', () => {
                    if (window.isRouteDrawMode) {
                        window.addPointToRoute({ lat, lng, name: pc.name || '節點' });
                        return;
                    }
                    const imgHtml = (pc.image && pc.image !== '無圖片')  
                        ? `<div style="margin-bottom:8px; display:flex; justify-content:center; background:#111; border-radius:8px; padding:2px; cursor:zoom-in;" onclick="openMapLightbox('${pc.image.replace(/'/g, "\\'")}')"><img src="${pc.image}" style="width:140px; height:140px; object-fit:contain; border-radius:6px; pointer-events:none;"></div>` 
                        : '';
                    const content = `<div style="min-width:160px; padding:6px; font-family:var(--font-family); text-align:center;">
                        ${imgHtml}
                        <div style="font-size:14px; font-weight:bold; color:#1e293b; margin-bottom:4px;">${escapeHtml(pc.name)}</div>
                        <div style="font-size:12px; color:#64748b; margin-bottom:6px;">🌍 ${escapeHtml(pc.country || '未提供')}</div>
                        ${pc.type ? `<div style="font-size:11px; font-weight:bold; color:white; background:${bgColor}; padding:2px 8px; border-radius:4px; display:inline-block; margin-bottom:10px;">${escapeHtml(pc.type)}</div>` : ''}
                        <button onclick="copyCoords('${escapeHtml(pc.coords).replace(/'/g, "\\'")}', this)" style="width:100%; padding:6px 0; background:linear-gradient(135deg, #0ea5e9, #6366f1); color:white; border:none; border-radius:6px; font-size:12px; font-weight:bold; cursor:pointer;">📍 複製座標</button>
                    </div>`;
                    mapInfoWindow.setContent(content);
                    mapInfoWindow.open(mapInstance, marker);
                });
                mapMarkers.push(marker);
            });
        }

        // ── 巨菇標記 ──
        if (mapLayerActive.mushroom) {
            dataList.forEach(mush => {
                if (!mush.coords) return;
                const mushTypeKey = '🍄 ' + (mush.kind || '巨菇');
                if (selectedType !== 'all' && mushTypeKey !== selectedType) return;

                const match = mush.coords.match(/(-?\d+(?:\.\d+)?)(?:[\s,，]+)(-?\d+(?:\.\d+)?)/);
                if (!match) return;
                const lat = parseFloat(match[1]), lng = parseFloat(match[2]);

                // 巨菇用紅色圓形 + 蘑菇圖示
                const isActive = mush.user && mush.user !== '';
                const dotColor = isActive ? '#16a34a' : '#ef4444';
                const tag = document.createElement('div');
                tag.innerHTML = `<div style="position:relative; width:22px; height:26px; cursor:pointer;">
                    <div style="position:absolute; bottom:0; left:50%; transform:translateX(-50%); width:16px; height:16px; background:${dotColor}; border:2.5px solid white; border-radius:50%; box-shadow:0 2px 5px rgba(0,0,0,0.45);"></div>
                    <div style="position:absolute; top:0; left:50%; transform:translateX(-50%); font-size:12px; line-height:1; filter:drop-shadow(0 1px 2px rgba(0,0,0,0.5));">🍄</div>
                </div>`;

                const marker = new google.maps.marker.AdvancedMarkerElement({
                    map: mapInstance, position: { lat, lng }, content: tag, title: mush.name || '巨菇'
                });

                                marker.addListener('click', () => {
                    if (window.isRouteDrawMode) {
                        window.addPointToRoute({ lat, lng, name: mush.name || '節點' });
                        return;
                    }
                    mapInfoWindow.setContent(buildMushroomMapInfoContent(mush));
                    mapInfoWindow.open(mapInstance, marker);
                });
                mapMarkers.push(marker);
            });
        }

        // ── 純點標記 ──
        if (mapLayerActive.landmark) {
            landmarkList.forEach(lm => {
                if (!lm.coords) return;
                const lmTypeKey = '📍 ' + (lm.type || '純點');
                if (selectedType !== 'all' && lmTypeKey !== selectedType) return;

                const match = lm.coords.match(/(-?\d+(?:\.\d+)?)(?:[\s,，]+)(-?\d+(?:\.\d+)?)/);
                if (!match) return;
                const lat = parseFloat(match[1]), lng = parseFloat(match[2]);

                const tag = document.createElement('div');
                tag.innerHTML = `<div style="position:relative; width:20px; height:24px; cursor:pointer;">
                    <div style="position:absolute; bottom:0; left:50%; transform:translateX(-50%); width:14px; height:14px; background:#3b82f6; border:2px solid white; border-radius:50%; box-shadow:0 2px 5px rgba(0,0,0,0.4);"></div>
                    <div style="position:absolute; top:0; left:50%; transform:translateX(-50%); font-size:11px; line-height:1; filter:drop-shadow(0 1px 2px rgba(0,0,0,0.4));">📍</div>
                </div>`;

                const marker = new google.maps.marker.AdvancedMarkerElement({
                    map: mapInstance, position: { lat, lng }, content: tag, title: lm.note || lm.type || '純點'
                });

                marker.addListener('click', () => {
                    const location = [lm.country, lm.city, lm.district].filter(Boolean).join(' · ');
                    const content = `<div style="min-width:160px; padding:8px 6px 6px; font-family:var(--font-family); text-align:center;">
                        <div style="font-size:11px; font-weight:bold; color:white; background:#3b82f6; padding:2px 8px; border-radius:4px; display:inline-block; margin-bottom:6px;">${escapeHtml(lm.type || '純點')}${lm.subtype ? ' › ' + escapeHtml(lm.subtype) : ''}</div>
                        ${lm.note ? `<div style="font-size:13px; font-weight:bold; color:#1e293b; margin-bottom:4px;">${escapeHtml(lm.note)}</div>` : ''}
                        ${location ? `<div style="font-size:12px; color:#64748b; margin-bottom:8px;">🌍 ${escapeHtml(location)}</div>` : ''}
                        <button onclick="copyCoords('${escapeHtml(lm.coords).replace(/'/g, "\\'")}', this)" style="width:100%; padding:6px 0; background:#f1f5f9; color:#1e293b; border:1.5px solid #e2e8f0; border-radius:6px; font-size:12px; font-weight:bold; cursor:pointer;">📍 複製座標</button>
                    </div>`;
                    mapInfoWindow.setContent(content);
                    mapInfoWindow.open(mapInstance, marker);
                });
                mapMarkers.push(marker);
            });
        }
        
        // ── CoCo 聯名標記 ──
        if (mapLayerActive.coco && typeof cocoSpotList !== 'undefined') {
            cocoSpotList.forEach(s => {
                if (cocoNoBasinMap && cocoNoBasinMap[s.id]) return;
                const lat = parseFloat(s.lat), lng = parseFloat(s.lon);
                if (isNaN(lat) || isNaN(lng)) return;
                const tag = document.createElement('div');
                tag.innerHTML = `<div style="position:relative; width:22px; height:26px; cursor:pointer;">
                    <div style="position:absolute; bottom:0; left:50%; transform:translateX(-50%); width:15px; height:15px; background:#f97316; border:2px solid white; border-radius:50%; box-shadow:0 2px 5px rgba(0,0,0,0.4);"></div>
                    <div style="position:absolute; top:0; left:50%; transform:translateX(-50%); font-size:12px; line-height:1;">🧋</div>
                </div>`;
                const marker = new google.maps.marker.AdvancedMarkerElement({
                    map: mapInstance, position: { lat, lng }, content: tag, title: `${s.storeName} (${s.code})`
                });
                marker.addListener('click', () => {
                    const content = `<div style="min-width:170px; padding:6px; font-family:var(--font-family); text-align:center;">
                        <div style="font-size:11px; font-weight:bold; color:white; background:#f97316; padding:2px 8px; border-radius:4px; display:inline-block; margin-bottom:5px;">🧋 CoCo 聯名 (${escapeHtml(s.code)})</div>
                        <div style="font-size:14px; font-weight:900; color:#1e293b; margin-bottom:3px;">${escapeHtml(s.storeName)}</div>
                        <div style="font-size:12px; color:#64748b; margin-bottom:6px;">📍 ${escapeHtml(s.city)} · ${escapeHtml(s.district)}</div>
                        <div style="font-family:monospace; font-size:11px; color:#475569; background:#f8fafc; padding:3px 6px; border-radius:4px; margin-bottom:8px;">${s.coords}</div>
                        <button onclick="copyCoords('${s.coords}', this)" style="width:100%; padding:6px 0; background:linear-gradient(135deg,#f59e0b,#d97706); color:#fff; border:none; border-radius:6px; font-size:12px; font-weight:bold; cursor:pointer;">📍 複製座標</button>
                    </div>`;
                    mapInfoWindow.setContent(content);
                    mapInfoWindow.open(mapInstance, marker);
                });
                mapMarkers.push(marker);
            });
        }

        // ── 全家聯名標記 ──
        if (mapLayerActive.family && typeof familySpotList !== 'undefined') {
            familySpotList.forEach(s => {
                if (familyNoBasinMap && familyNoBasinMap[s.id]) return;
                const lat = parseFloat(s.lat), lng = parseFloat(s.lon);
                if (isNaN(lat) || isNaN(lng)) return;
                const tag = document.createElement('div');
                tag.innerHTML = `<div style="position:relative; width:22px; height:26px; cursor:pointer;">
                    <div style="position:absolute; bottom:0; left:50%; transform:translateX(-50%); width:15px; height:15px; background:#0284c7; border:2px solid white; border-radius:50%; box-shadow:0 2px 5px rgba(0,0,0,0.4);"></div>
                    <div style="position:absolute; top:0; left:50%; transform:translateX(-50%); font-size:12px; line-height:1;">🏪</div>
                </div>`;
                const marker = new google.maps.marker.AdvancedMarkerElement({
                    map: mapInstance, position: { lat, lng }, content: tag, title: `${s.storeName} (${s.code})`
                });
                marker.addListener('click', () => {
                    const content = `<div style="min-width:170px; padding:6px; font-family:var(--font-family); text-align:center;">
                        <div style="font-size:11px; font-weight:bold; color:white; background:#0284c7; padding:2px 8px; border-radius:4px; display:inline-block; margin-bottom:5px;">🏪 全家聯名 (${escapeHtml(s.code)})</div>
                        <div style="font-size:14px; font-weight:900; color:#1e293b; margin-bottom:3px;">${escapeHtml(s.storeName)}</div>
                        <div style="font-size:12px; color:#64748b; margin-bottom:6px;">📍 ${escapeHtml(s.city)} · ${escapeHtml(s.district)}</div>
                        <div style="font-family:monospace; font-size:11px; color:#475569; background:#f8fafc; padding:3px 6px; border-radius:4px; margin-bottom:8px;">${s.coords}</div>
                        <button onclick="copyCoords('${s.coords}', this)" style="width:100%; padding:6px 0; background:linear-gradient(135deg,#0284c7,#2563eb); color:#fff; border:none; border-radius:6px; font-size:12px; font-weight:bold; cursor:pointer;">📍 複製座標</button>
                    </div>`;
                    mapInfoWindow.setContent(content);
                    mapInfoWindow.open(mapInstance, marker);
                });
                mapMarkers.push(marker);
            });
        }

        // 建立群集
        if (window.markerClusterer && mapMarkers.length > 0) {
            mapClusterer = new markerClusterer.MarkerClusterer({ 
                map: mapInstance, 
                markers: mapMarkers 
            });
        }
    }

    function openMapLightbox(src) {
        const lb = document.getElementById('map-lightbox');
        const img = document.getElementById('map-lightbox-img');
        if (!lb || !img) return;
        img.src = src;
        lb.style.display = 'flex';
    }

    function closeMapLightbox() {
        const lb = document.getElementById('map-lightbox');
        if (lb) lb.style.display = 'none';
    }


// Expose functions to global scope for HTML inline handlers
window.addItem = addItem;
window.applySyncId = applySyncId;
window.autoDetectCountry = autoDetectCountry;
window.checkDatabaseForImage = checkDatabaseForImage;
window.clearPostcardTime = clearPostcardTime;
window.clearProfileAvatar = clearProfileAvatar;
window.closeMapLightbox = closeMapLightbox;
window.closeModal = closeModal;
window.collapseAllPostcardGroups = collapseAllPostcardGroups;
window.collapseAllGoldbasinGroups = collapseAllGoldbasinGroups;
window.copyCoords = copyCoords;
window.deleteItem = deleteItem;
window.deleteLandmark = deleteLandmark;
window.deleteUserProfile = deleteUserProfile;
window.duplicatePostcard = duplicatePostcard;
window.editLandmark = editLandmark;
window.fillAllSlots = fillAllSlots;
window.toggleRoutePanel = toggleRoutePanel;
window.toggleRouteDrawMode = toggleRouteDrawMode;
window.clearCurrentRoute = clearCurrentRoute;
window.downloadCurrentRoute = downloadCurrentRoute;
window.handleRouteUpload = handleRouteUpload;
window.saveRouteToCloud = saveRouteToCloud;
window.loadCloudRoute = loadCloudRoute;
window.downloadCloudRoute = downloadCloudRoute;
window.deleteCloudRoute = deleteCloudRoute;
window.renameCloudRoute = renameCloudRoute;
    let focusMapMarker = null;
    goToMapCoords = function(coords, customTitle = '', customSub = '') {
        const match = String(coords || '').match(/(-?\d+(?:\.\d+)?)(?:[\s,，]+)(-?\d+(?:\.\d+)?)/);
        if (!match) { alert('座標格式無法識別'); return; }
        const lat = parseFloat(match[1]);
        const lng = parseFloat(match[2]);

        let spotTitle = customTitle;
        let spotSub = customSub;
        if (!spotTitle) {
            const eps = 0.0001;
            const fm = (typeof familySpotList !== 'undefined' ? familySpotList : []).find(s => Math.abs(s.lat - lat) < eps && Math.abs(s.lon - lng) < eps);
            const cc = !fm && (typeof cocoSpotList !== 'undefined' ? cocoSpotList : []).find(s => Math.abs(s.lat - lat) < eps && Math.abs(s.lon - lng) < eps);
            if (fm) {
                spotTitle = `🏪 ${fm.storeName} (${fm.code})`;
                spotSub = `${fm.city} · ${fm.district}`;
            } else if (cc) {
                spotTitle = `🧋 ${cc.storeName} (${cc.code})`;
                spotSub = `${cc.city} · ${cc.district}`;
            }
        }

        switchTab('map');
        const waitAndGo = () => {
            if (mapInstance && window.google && google.maps && google.maps.marker) {
                mapInstance.setCenter({ lat, lng });
                mapInstance.setZoom(17);

                if (focusMapMarker) {
                    focusMapMarker.map = null;
                    focusMapMarker = null;
                }
                const pinTag = document.createElement('div');
                pinTag.innerHTML = `<div style="position:relative; width:30px; height:36px; cursor:pointer; filter:drop-shadow(0 3px 6px rgba(0,0,0,0.45));">
                    <div style="position:absolute; bottom:0; left:50%; transform:translateX(-50%); width:22px; height:22px; background:${spotTitle && spotTitle.includes('🏪') ? '#0284c7' : '#ef4444'}; border:3px solid #fff; border-radius:50%;"></div>
                    <div style="position:absolute; top:-2px; left:50%; transform:translateX(-50%); font-size:17px; line-height:1;">📍</div>
                </div>`;

                focusMapMarker = new google.maps.marker.AdvancedMarkerElement({
                    map: mapInstance,
                    position: { lat, lng },
                    content: pinTag,
                    title: spotTitle || coords,
                    zIndex: 9999
                });

                const openFocusInfo = () => {
                    if (!mapInfoWindow) return;
                    const displayCoords = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
                    // 若該座標正好是巨菇，直接顯示巨菇資訊（含認領按鈕）
                    const matchedMush = (typeof dataList !== 'undefined' ? dataList : []).find(m => {
                        if (!m.coords) return false;
                        const mm = String(m.coords).match(/(-?\d+(?:\.\d+)?)(?:[\s,，]+)(-?\d+(?:\.\d+)?)/);
                        return mm && Math.abs(parseFloat(mm[1]) - lat) < 0.00002 && Math.abs(parseFloat(mm[2]) - lng) < 0.00002;
                    });
                    if (matchedMush && !customTitle) {
                        mapInfoWindow.setContent(buildMushroomMapInfoContent(matchedMush));
                        mapInfoWindow.open(mapInstance, focusMapMarker);
                        return;
                    }
                    const content = `<div style="min-width:175px; padding:6px 6px 4px; font-family:var(--font-family); text-align:center;">
                        <div style="font-size:14px; font-weight:900; color:#1e293b; margin-bottom:4px;">${escapeHtml(spotTitle || '📍 指定座標位置')}</div>
                        ${spotSub ? `<div style="font-size:12px; color:#047857; font-weight:700; margin-bottom:4px;">📍 ${escapeHtml(spotSub)}</div>` : ''}
                        <div style="font-family:monospace; font-size:11.5px; color:#475569; background:#f8fafc; padding:3px 6px; border-radius:5px; border:1px solid #e2e8f0; margin-bottom:8px;">${displayCoords}</div>
                        <button onclick="copyCoords('${displayCoords}', this)" style="width:100%; padding:6px 0; background:linear-gradient(135deg, #0ea5e9, #2563eb); color:white; border:none; border-radius:6px; font-size:12px; font-weight:bold; cursor:pointer;">📍 複製座標</button>
                    </div>`;
                    mapInfoWindow.setContent(content);
                    mapInfoWindow.open(mapInstance, focusMapMarker);
                };

                focusMapMarker.addListener('click', openFocusInfo);
                setTimeout(openFocusInfo, 150);
            } else {
                setTimeout(waitAndGo, 300);
            }
        };
        setTimeout(waitAndGo, 200);
    };
window.goToMapCoords = goToMapCoords;
window.handleProfileAvatarUpload = handleProfileAvatarUpload;
window.handleVisionOcrUpload = handleVisionOcrUpload;
window.openAddModal = openAddModal;
window.pasteMushroomCoords = pasteMushroomCoords;
window.saveMushAutoSubmitPref = saveMushAutoSubmitPref;
window.checkNearbyDuplicateMushroom = checkNearbyDuplicateMushroom;
window.switchMushAddToUpdateMode = switchMushAddToUpdateMode;
window.dismissMushDupWarning = dismissMushDupWarning;
window.cancelMushUpdateMode = cancelMushUpdateMode;
window.openClaimModalById = openClaimModalById;
window.openGoogleLensSearch = openGoogleLensSearch;
window.openImageLightbox = openImageLightbox;
window.openMapLightbox = openMapLightbox;
window.openTimeModalById = openTimeModalById;
window.pasteFromClipboard = pasteFromClipboard;
window.renderLandmarks = renderLandmarks;
window.saveAutoDeletePref = saveAutoDeletePref;
window.saveMushroomViewPref = saveMushroomViewPref;
window.saveProfileName = saveProfileName;
window.saveTimeSetterPref = saveTimeSetterPref;
window.saveTimezonePref = saveTimezonePref;
window.saveVisionApiKey = saveVisionApiKey;
window.searchCoordsByName = searchCoordsByName;
window.setPostcardTime = setPostcardTime;
window.shareToLineWindow = shareToLineWindow;
window.showTimeDiff = showTimeDiff;
window.switchTab = switchTab;
window.toggleCollectPostcard = toggleCollectPostcard;
window.togglePcFav = togglePcFav;
window.markPostcardClaimedToday = markPostcardClaimedToday;
window.markGroupClaimedToday = markGroupClaimedToday;
window.copyGroupCoords = copyGroupCoords;
window.setTodayDate = setTodayDate;
window.toggleCardTimeSetter = toggleCardTimeSetter;
window.togglePostcardTimeEdit = togglePostcardTimeEdit;
window.toggleSlot = toggleSlot;
window.setSlotUser = setSlotUser;
window.handleRosterDragStart = handleRosterDragStart;
window.handleRosterDragEnd = handleRosterDragEnd;
window.handleSlotDragOver = handleSlotDragOver;
window.handleSlotDragLeave = handleSlotDragLeave;
window.handleSlotDrop = handleSlotDrop;
window.openSlotPicker = openSlotPicker;
window.closeSlotPicker = closeSlotPicker;
window.triggerOCR = triggerOCR;
window.toggleMapLayer = toggleMapLayer;
window.updateMapMarkers = updateMapMarkers;
window.updateView = updateView;

window.setPostcardSearch = setPostcardSearch;
window.renderPostcardQuickSearch = renderPostcardQuickSearch;
window.setGbViewMode = setGbViewMode;
window.renderGbCalendar = renderGbCalendar;
window.openCustomEventModal = openCustomEventModal;
window.saveCustomEvent = saveCustomEvent;
window.editCustomEvent = editCustomEvent;
window.deleteCustomEventById = deleteCustomEventById;
window.deleteCurrentCustomEvent = deleteCurrentCustomEvent;
window.changeGbCalendarMonth = changeGbCalendarMonth;
window.jumpGbCalendarToday = jumpGbCalendarToday;
window.closeGbCalDayDrawer = closeGbCalDayDrawer;
window.selectGbCalDate = selectGbCalDate;
window.viewGoldbasinActList = viewGoldbasinActList;
window.toggleGbCalFilter = toggleGbCalFilter;
