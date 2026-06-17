const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const tooltip = document.getElementById('tooltip');

let width, height, cx, cy;
let dpr = window.devicePixelRatio || 1;
let interactionPos = null;
let currentTheme = 'theme-bio';
let hoveredRingId = null;
let hoveredSegmentIdx = null;
let hoveredDataAngle = null;
let hoveredRingR = 0;            // radius, width, colour and segment angles of the
let hoveredRingW = 0;            // hovered segment, captured for the click effect
let hoveredRingColorVal = null;
let hoveredSegA1 = 0;
let hoveredSegA2 = 0;
let clickEffect = null;          // { t0, r, w, a1, a2, color } ring-tap raise
let isTimeTraveling = false;
let isPlaying = false;
let travelDate = new Date();

// Magnifier state - scroll zooms in on the cursor so the thin live-data
// segments (weather/seismic/aurora) become legible. Double-click resets.
let zoomLevel = 1;
const MIN_ZOOM = 1;
const MAX_ZOOM = 8;
const ZOOM_STEP = 0.5;
let zoomFocusX = 0; // Canvas-space focal point the zoom expands around
let zoomFocusY = 0;

// Cache keys - version suffix invalidates old cached data
const CACHE_VERSION = 'v4';
// One aggregator call returns every live ring + the summary (keys + location are
// resolved server-side). The iOS WKWebView bundle overrides AGGREGATE_URL via
// window.COSMIC_AGGREGATE_URL before this script runs.
const AGGREGATE_URL = window.COSMIC_AGGREGATE_URL || '/cosmic-api/aggregate';
const AGGREGATE_CACHE_KEY = `cosmic-clock:aggregate:${CACHE_VERSION}`;
const AGGREGATE_REFRESH_MS = 15 * 60 * 1000;

const dynamicRingState = {
    weather: {
        data: [],
        updatedAt: 0,
        locationName: null,
        status: 'idle',
        error: null
    },
    seismic: {
        data: [],
        updatedAt: 0,
        status: 'idle',
        error: null
    },
    aurora: {
        data: [],
        updatedAt: 0,
        status: 'idle',
        error: null
    },
    solar: {
        data: [],
        updatedAt: 0,
        status: 'idle',
        error: null
    },
    asteroids: {
        data: [],
        updatedAt: 0,
        status: 'idle',
        error: null
    }
};

// Helper: Get theme config
function getThemeConfig() {
    return themeConfigs[currentTheme] || themeConfigs['theme-bio'];
}

function setTheme(themeId) {
    document.body.className = themeId;
    currentTheme = themeId;
    
    // Update active state on the swatches
    document.querySelectorAll('.theme-swatch').forEach(sw => {
        sw.classList.toggle('active', sw.dataset.theme === themeId);
    });
}

// Generate Theme Thumbnails
function generateThumbnails() {
    const container = document.getElementById('themeThumbnails');
    if (!container) return;
    
    container.innerHTML = ''; // Clear existing

    Object.keys(themeConfigs).forEach(themeId => {
        const config = themeConfigs[themeId];
        const thumb = document.createElement('div');
        thumb.className = `theme-thumb ${themeId === currentTheme ? 'active' : ''}`;
        thumb.dataset.theme = themeId;
        
        // Format name from ID
        const displayName = themeId.replace('theme-', '').split('-').map(word => 
            word.charAt(0).toUpperCase() + word.slice(1)
        ).join(' ');
        
        const bg = config.bgColor;
        const color = config.centerColor;

        thumb.className = `theme-swatch ${themeId === currentTheme ? 'active' : ''}`;
        thumb.title = displayName;
        thumb.setAttribute('aria-label', displayName);
        thumb.style.background = bg;
        thumb.innerHTML = `<span class="theme-swatch-dot" style="background:${color}"></span>`;

        thumb.addEventListener('click', () => {
            setTheme(themeId);
            document.getElementById('themePickerPanel').classList.remove('visible');
        });

        container.appendChild(thumb);
    });
}

// Theme Picker UI logic
const themePickerToggle = document.getElementById('themePickerToggle');
const themePickerPanel = document.getElementById('themePickerPanel');
const closePicker = document.getElementById('closePicker');

themePickerToggle.addEventListener('click', () => {
    themePickerPanel.classList.add('visible');
});

closePicker.addEventListener('click', () => {
    themePickerPanel.classList.remove('visible');
});

// Close panel when clicking outside
window.addEventListener('mousedown', (e) => {
    if (themePickerPanel.classList.contains('visible') && 
        !themePickerPanel.contains(e.target) && 
        !themePickerToggle.contains(e.target)) {
        themePickerPanel.classList.remove('visible');
    }
});

generateThumbnails();

function loadCachedRingData(key, maxAgeMs) {
    try {
        const raw = localStorage.getItem(key);
        if (!raw) return null;
        const cached = JSON.parse(raw);
        if (!cached || !cached.timestamp || !cached.payload) return null;
        if (Date.now() - cached.timestamp > maxAgeMs) return null;
        return cached.payload;
    } catch (err) {
        return null;
    }
}

function saveCachedRingData(key, payload) {
    try {
        localStorage.setItem(key, JSON.stringify({
            timestamp: Date.now(),
            payload
        }));
    } catch (err) {
        // LocalStorage may be full or unavailable; fail silently.
    }
}

// Location and all live data now come from the server-side /aggregate call
// (resolved from the request IP), so no browser geolocation is needed.

function temperatureToColor(tempF) {
    const minF = 0;
    const maxF = 100;
    const clamped = Math.max(minF, Math.min(maxF, tempF));
    const t = (clamped - minF) / (maxF - minF);
    const hue = 210 - (200 * t);
    return `hsl(${hue}, 80%, 55%)`;
}

function magnitudeToColor(magnitude) {
    const min = 0;
    const max = 7;
    const clamped = Math.max(min, Math.min(max, magnitude || 0));
    const t = clamped / max;
    const hue = 120 - (120 * t);
    return `hsl(${hue}, 70%, 50%)`;
}

function kpToColor(kp) {
    // 0-4: Green to Yellow (Quiet/Unsettled)
    // 5-6: Orange (Storm G1-G2)
    // 7-9: Red (Storm G3-G5)
    if (kp < 5) {
        return `hsl(${140 - (kp * 20)}, 90%, 60%)`;
    } else if (kp < 7) {
        return `hsl(${60 - ((kp - 4) * 20)}, 100%, 50%)`;
    } else {
        return `hsl(${360 - ((kp - 6) * 10)}, 100%, 50%)`; // Reddish-purple
    }
}

function formatHourLabel(isoTime) {
    if (!isoTime) return 'Unknown time';
    const dt = new Date(isoTime);
    return dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function initDynamicRings() {
    // Show a cached summary instantly, then fetch the aggregate for fresh data.
    try {
        const sk = SUMMARY_CACHE_PREFIX + cosmicTimeBucket(new Date());
        const c = JSON.parse(localStorage.getItem(sk) || 'null');
        if (c && c.summary && c.expires > Date.now()) showCosmicSummary(c.summary);
    } catch (_) { /* ignore */ }
    refreshAggregate();
    setInterval(refreshAggregate, AGGREGATE_REFRESH_MS);
}

let aggregateInFlight = false;

// One call returns every live ring + the summary. Soft-fails to last-good cache
// (so the clock stays useful offline); per-ring status is preserved.
async function refreshAggregate() {
    if (aggregateInFlight) return;
    const cached = loadCachedRingData(AGGREGATE_CACHE_KEY, AGGREGATE_REFRESH_MS);
    if (cached) { hydrateAggregatePayload(cached); return; }
    aggregateInFlight = true;
    try {
        const res = await fetch(AGGREGATE_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(gatherCosmicState()),
        });
        if (!res.ok) throw new Error('aggregate ' + res.status);
        const payload = await res.json();
        saveCachedRingData(AGGREGATE_CACHE_KEY, payload);
        hydrateAggregatePayload(payload);
    } catch (err) {
        ['weather', 'seismic', 'aurora', 'solar', 'asteroids'].forEach(k => {
            dynamicRingState[k].status = 'error';
            dynamicRingState[k].error = (err && err.message) || 'aggregate fetch failed';
        });
    } finally {
        aggregateInFlight = false;
    }
}

function hydrateAggregatePayload(payload) {
    const R = payload.rings || {};
    const now = Date.now();
    const locName = (payload.location && payload.location.name) || (typeof defaultLocation !== 'undefined' && defaultLocation.name);

    const wx = R.weather || {};
    if (wx.status === 'ready' && Array.isArray(wx.data)) {
        dynamicRingState.weather = { data: wx.data, locationName: wx.locationName || locName, updatedAt: now, status: 'ready', error: null };
    } else { dynamicRingState.weather.status = wx.status || 'error'; dynamicRingState.weather.error = wx.error || null; }

    const sq = R.seismic || {};
    if (sq.status === 'ready' && Array.isArray(sq.data)) {
        dynamicRingState.seismic = { data: sq.data.map(b => b ? { ...b, date: b.date ? new Date(b.date) : null } : null), updatedAt: now, status: 'ready', error: null };
    } else { dynamicRingState.seismic.status = sq.status || 'error'; dynamicRingState.seismic.error = sq.error || null; }

    const au = R.aurora || {};
    if (au.status === 'ready' && Array.isArray(au.data)) {
        dynamicRingState.aurora = { data: au.data.map(b => b ? { ...b, time: b.time ? new Date(b.time) : null } : null), updatedAt: now, status: 'ready', error: null };
    } else { dynamicRingState.aurora.status = au.status || 'error'; dynamicRingState.aurora.error = au.error || null; }

    const sol = R.solar || {};
    if (sol.status === 'ready' && Array.isArray(sol.data)) {
        dynamicRingState.solar = { data: sol.data.map(b => b ? { ...b, time: b.time ? new Date(b.time) : null } : null), updatedAt: now, status: 'ready', error: null };
    } else { dynamicRingState.solar.status = sol.status || 'error'; dynamicRingState.solar.error = sol.error || null; }

    const neo = R.asteroids || {};
    if (neo.status === 'ready' && Array.isArray(neo.data)) {
        dynamicRingState.asteroids = { data: neo.data, updatedAt: now, status: 'ready', error: null };
    } else { dynamicRingState.asteroids.status = neo.status || 'error'; dynamicRingState.asteroids.error = neo.error || null; }

    if (payload.summary) {
        showCosmicSummary(payload.summary);
        try {
            const sk = SUMMARY_CACHE_PREFIX + cosmicTimeBucket(new Date());
            localStorage.setItem(sk, JSON.stringify({ summary: payload.summary, expires: Date.now() + SUMMARY_TTL_MS }));
        } catch (_) { /* ignore */ }
    }
}

function resize() {
    // Re-read every time: devicePixelRatio changes with browser zoom and when the
    // window moves to a different-DPI monitor. A stale dpr makes the backing-store
    // scale disagree with CSS pixels, so the cursor drifts from the hover highlight.
    dpr = window.devicePixelRatio || 1;
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(dpr, dpr);
    cx = width / 2;
    cy = height / 2;
}
window.addEventListener('resize', resize);

// A devicePixelRatio change does not reliably fire 'resize', so watch it directly
function watchPixelRatio() {
    matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`)
        .addEventListener('change', () => { resize(); watchPixelRatio(); }, { once: true });
}
watchPixelRatio();

resize();

// Helper to get ring color based on theme and ring type
function getRingColor(ring, theme) {
    // Check for individual ring color first (skeuomorphic themes have unique colors per ring)
    if (theme.ringColors[ring.id]) return theme.ringColors[ring.id];

    // Also check ring type for special rings (weather, seismic, aurora, events, etc.)
    if (ring.type && theme.ringColors[ring.type]) return theme.ringColors[ring.type];

    // Fall back to category-based colors for non-skeuomorphic themes
    if (['min', 'hr'].includes(ring.id)) return theme.ringColors.time;
    if (['wday', 'day', 'month'].includes(ring.id)) return theme.ringColors.calendar;
    if (['lunar', 'zodiac'].includes(ring.id) || ring.type === 'lunar' || ring.type === 'zodiac') return theme.ringColors.celestial;
    if (ring.type === 'events') return theme.ringColors.events;
    return ring.color;
}

// Mobile ring radii (fractions of maxR). Desktop radii live in data.js `rings`.
const MOBILE_RING_R = {
    min: 0.12, hr: 0.17, wday: 0.23, day: 0.28, month: 0.34,
    lunar: 0.40, seasons: 0.46, quarters: 0.51, zodiac: 0.58,
    retrograde: 0.68, events: 0.73,
    weather: 0.76, seismic: 0.79, aurora: 0.82, solar: 0.85, asteroids: 0.88,
    world: 0.97
};

// Short labels drawn around the rim so each ring is identifiable without hovering
const RING_NAMES = {
    min: 'MIN', hr: 'HR', wday: 'WEEK', day: 'DAY', month: 'MONTH', lunar: 'MOON',
    seasons: 'SEASON', quarters: 'QTR', zodiac: 'ZODIAC', retrograde: '☿ RX',
    events: 'EVENTS', weather: 'WX', seismic: 'QUAKE', aurora: 'AURORA',
    solar: 'SOLAR', asteroids: 'NEO', world: 'WORLD'
};

// The five live + space data rings can be toggled off to keep the dial quiet.
let liveRingsVisible = true;
const LIVE_RING_IDS = new Set(['weather', 'seismic', 'aurora', 'solar', 'asteroids']);

// Single source for where/how wide a ring draws, so hit-testing and rendering agree.
function ringMetrics(ring, isMobile, maxR) {
    const rFrac = isMobile ? (MOBILE_RING_R[ring.id] ?? ring.r) : ring.r;
    const w = isMobile ? ring.w * 0.65 : ring.w;
    return { r: rFrac * maxR, w };
}

// Per-ring progress (0..1) that drives rotation and arc fill. Live-data rings return 0.
function ringProgress(ring, now, minProgress, hrProgress, yearProgress) {
    if (ring.id === 'min') return minProgress / 60;
    if (ring.id === 'hr') return hrProgress / 24;
    if (ring.id === 'wday') return (now.getDay() + hrProgress/24) / 7;
    if (ring.id === 'day') return (now.getDate() - 1 + hrProgress/24) / 31;
    if (ring.id === 'month') return (now.getMonth() + (now.getDate()-1)/31) / 12;
    if (['zodiac', 'events', 'world'].includes(ring.type)) return yearProgress;
    // lunar is static: its 8 phase icons are drawn at fixed angles (New Moon at 12
    // o'clock) and the current phase glows in place, so rotating the ring by an
    // unrelated quantity would drift the highlight off the reading line.
    return 0; // lunar, weather, seismic, aurora draw statically from 12 o'clock
}

// Rim labels: a vertical index up the 12 o'clock spoke so each ring is named.
function drawRingLabels(maxR, isMobile, theme) {
    // On phones the rim labels collapse to overlapping ~7px noise; the ring guide
    // (info button) names every ring instead, so skip them on narrow screens.
    if (width < 600) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.font = `500 ${isMobile ? 7 : 9}px Montserrat`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme.textDim;
    rings.forEach(ring => {
        if (!liveRingsVisible && LIVE_RING_IDS.has(ring.id)) return;
        const name = RING_NAMES[ring.id];
        if (!name) return;
        const { r } = ringMetrics(ring, isMobile, maxR);
        ctx.fillText(name, 6, -r);
    });
    ctx.restore();
}

// At-a-glance summary in the HUD (also the page's text alternative to the canvas).
const MOON_PHASE_NAMES = ["New Moon", "Waxing Crescent", "First Quarter", "Waxing Gibbous",
    "Full Moon", "Waning Gibbous", "Last Quarter", "Waning Crescent"];
let lastNowKey = '';
function updateNowSummary(now, dayOfYear) {
    let next = null;
    for (const ev of allEvents) { if (ev.date > now) { next = ev; break; } }
    let nextText = 'No more 2026 milestones';
    if (next) {
        const days = Math.ceil((next.date - now) / 86400000);
        nextText = `Next: ${next.name} ${days <= 0 ? 'today' : 'in ' + days + (days === 1 ? ' day' : ' days')}`;
    }
    const moon = MOON_PHASE_NAMES[Math.floor(getMoonPhase(now) * 8 + 0.5) % 8];
    const season = (seasonsData.find(s => dayOfYear >= s.start && dayOfYear < s.end) || {}).name || '—';
    const rx = mercuryRetrogradeData.some(p => dayOfYear >= p.start && dayOfYear <= p.end);
    const meta = `${moon} · ${season}${rx ? ' · ☿ Retrograde' : ''}`;

    const key = nextText + '|' + meta;
    if (key === lastNowKey) return;  // skip DOM writes when nothing changed
    lastNowKey = key;
    const ne = document.getElementById('next-event');
    const nm = document.getElementById('now-meta');
    if (ne) ne.textContent = nextText;
    if (nm) nm.textContent = meta;
}

// ---- Cosmic summary: a plain-language "now" note written server-side by Claude.
// The browser sends structured state (never a freeform prompt); the /cosmic-api
// service builds the prompt, calls Haiku, and caches per half hour. We also cache
// the result in localStorage for 30 minutes so a reload doesn't trigger another
// call; a fresh note becomes available once the half-hour bucket rolls over.
// Fails soft: the clock is unaffected if the endpoint is unreachable.
const SUMMARY_CACHE_PREFIX = 'cosmic-clock:summary:v2:';
const SUMMARY_TTL_MS = 30 * 60 * 1000;  // 30 minutes

function cosmicTimeBucket(d) {
    const half = d.getMinutes() < 30 ? 0 : 1;  // new note every half hour
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}-${d.getHours()}-${half}`;
}

function gatherCosmicState() {
    const now = new Date();
    const dayOfYear = (now - new Date(now.getFullYear(), 0, 0)) / 86400000;
    const moonPhase = MOON_PHASE_NAMES[Math.floor(getMoonPhase(now) * 8 + 0.5) % 8];
    const season = (seasonsData.find(s => dayOfYear >= s.start && dayOfYear < s.end) || {}).name || '';
    const retrograde = mercuryRetrogradeData.some(p => dayOfYear >= p.start && dayOfYear <= p.end);
    let nextEvent = '';
    for (const ev of allEvents) {
        if (ev.date > now) {
            const days = Math.ceil((ev.date - now) / 86400000);
            nextEvent = `${ev.name} ${days <= 0 ? 'today' : 'in ' + days + (days === 1 ? ' day' : ' days')}`;
            break;
        }
    }
    const state = {
        timeLabel: now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
        dateLabel: now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }),
        season, moonPhase, retrograde, nextEvent,
        timeBucket: cosmicTimeBucket(now),
    };
    const w = dynamicRingState.weather;
    if (w && w.status === 'ready' && Array.isArray(w.data) && w.data[0]) {
        const cur = w.data[0];
        state.weather = {
            temp: cur.temperature != null ? `${cur.temperature}°${cur.temperatureUnit || ''}` : null,
            conditions: cur.shortForecast || '',
            location: w.locationName || '',
        };
    }
    return state;
}

function showCosmicSummary(text) {
    const el = document.getElementById('cosmic-summary');
    if (!el) return;
    el.textContent = text;
    el.classList.add('visible');
}

// The summary now arrives inside the aggregate payload (hydrateAggregatePayload
// displays + caches it), so no separate summary fetch/timer is needed.

// Draw ring with theme-specific style
function drawThemedRing(r, w, color, progress, theme, isHovered, invertHighlight = false) {
    const style = theme.ringStyle;
    const startA = -Math.PI/2;

    if (invertHighlight && progress > 0 && progress <= 1) {
        // For inverted rings: draw elapsed (dim) and remaining (bright) as separate arcs
        const elapsedEnd = startA + (progress * Math.PI * 2);

        // Elapsed arc (dim) - from 12 o'clock to progress
        ctx.beginPath();
        ctx.arc(0, 0, r, startA, elapsedEnd);
        ctx.strokeStyle = color;
        ctx.globalAlpha = isHovered ? theme.ringOpacity * 1.5 : theme.ringOpacity;
        ctx.lineWidth = w;
        ctx.stroke();

        // Remaining arc (bright) - from progress to 12 o'clock
        ctx.beginPath();
        ctx.arc(0, 0, r, elapsedEnd, startA + Math.PI * 2);
        ctx.strokeStyle = color;
        ctx.globalAlpha = isHovered ? theme.activeOpacity : theme.activeOpacity * 0.85;
        ctx.lineWidth = w;
        ctx.stroke();

        ctx.globalAlpha = 1.0;
        return; // Skip normal drawing for inverted rings
    }

    // Normal ring drawing (non-inverted)
    const bgOpacity = isHovered ? theme.ringOpacity * 2.5 : theme.ringOpacity;

    // Background ring (track)
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.globalAlpha = bgOpacity;
    ctx.lineWidth = w;

    if (style === 'neumorphic' || style === 'neumorphic-dark') {
        // Draw inset shadow effect for neumorphism
        ctx.shadowBlur = 8;
        ctx.shadowColor = theme.neuDarkShadow;
        ctx.shadowOffsetX = 3;
        ctx.shadowOffsetY = 3;
        ctx.stroke();
        ctx.shadowOffsetX = -3;
        ctx.shadowOffsetY = -3;
        ctx.shadowColor = theme.neuLightShadow;
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
    } else if (style === 'cockpit') {
        // Retro CRT/cockpit gauge style with scanline effect
        ctx.stroke();
        // Add subtle glow around the ring
        ctx.shadowBlur = 6;
        ctx.shadowColor = color;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.15;
        ctx.lineWidth = w + 4;
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1.0;
    } else if (style === 'beveled') {
        // Skeuomorphic beveled edge
        ctx.stroke();
        ctx.globalAlpha = 1;
        // Inner bevel (light)
        ctx.beginPath();
        ctx.arc(0, 0, r - w/2 + 1, 0, Math.PI * 2);
        ctx.strokeStyle = theme.bezelLight;
        ctx.lineWidth = 1;
        ctx.stroke();
        // Outer bevel (dark)
        ctx.beginPath();
        ctx.arc(0, 0, r + w/2 - 1, 0, Math.PI * 2);
        ctx.strokeStyle = theme.bezelDark;
        ctx.lineWidth = 1;
        ctx.stroke();
    } else {
        ctx.stroke();
    }
    ctx.globalAlpha = 1.0;

    // Progress arc (filled portion) - for non-inverted rings only
    if (progress > 0 && progress <= 1) {
        ctx.beginPath();
        const progStartA = -Math.PI/2;
        const endA = progStartA + (progress * Math.PI * 2);
        ctx.arc(0, 0, r, progStartA, endA);
        ctx.strokeStyle = color;
        ctx.globalAlpha = theme.activeOpacity;
        ctx.lineWidth = w;

        if (style === 'glow' && theme.glowEnabled) {
            ctx.shadowBlur = theme.shadowBlur;
            ctx.shadowColor = color;
        }
        if (style === 'aurora') {
            ctx.shadowBlur = 20;
            ctx.shadowColor = color;
            ctx.lineWidth = w + 2;
        }
        if (style === 'bold') {
            ctx.lineWidth = w + 4;
        }

        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1.0;
    }
}

function drawAuroraSegments(r, w, theme, now, yearProgress) {
    const segments = dynamicRingState.aurora.data;

    // Draw year-progress background arc (completed portion)
    const totalArc = yearProgress * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, -Math.PI/2, -Math.PI/2 + totalArc);
    ctx.strokeStyle = theme.textDim;
    ctx.globalAlpha = 0.3;
    ctx.lineWidth = w;
    ctx.stroke();
    ctx.globalAlpha = 1.0;

    if (!segments || !Array.isArray(segments)) return;

    // 8 segments spread within the year-progress arc (from 12 o'clock to current date)
    const numSegments = 8;
    const segmentArc = totalArc / numSegments;
    const gap = 0.02;

    for (let i = 0; i < numSegments; i++) {
        const segment = segments[i];
        // Start at 12 o'clock (-π/2), go clockwise within year progress
        const a1 = -Math.PI / 2 + (i * segmentArc) + gap;
        const a2 = a1 + segmentArc - gap * 2;

        if (a2 <= a1) continue; // Skip if segment too small

        ctx.beginPath();
        ctx.arc(0, 0, r, a1, a2);

        if (segment && typeof segment.kp === 'number') {
            const color = kpToColor(segment.kp);
            ctx.strokeStyle = color;
            ctx.lineWidth = w * 1.5;

            if (segment.kp >= 5) {
                ctx.shadowBlur = (segment.kp - 4) * 5;
                ctx.shadowColor = color;
                if (theme.glowEnabled) ctx.globalAlpha = 0.8 + (Math.sin(Date.now() / 500) * 0.2);
            } else {
                ctx.globalAlpha = 0.9;
            }
        } else {
            ctx.strokeStyle = theme.textDim;
            ctx.globalAlpha = 0.3;
            ctx.lineWidth = w;
        }

        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1.0;
    }
}

// Solar wind speed over today, 24 hourly segments (NOAA SWPC). Faster wind =
// hotter colour; coronal-mass-ejection speeds (>600 km/s) glow.
function drawSolarSegments(r, w, theme, now, yearProgress) {
    const segments = dynamicRingState.solar.data;
    const totalArc = yearProgress * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + totalArc);
    ctx.strokeStyle = theme.textDim;
    ctx.globalAlpha = 0.3;
    ctx.lineWidth = w;
    ctx.stroke();
    ctx.globalAlpha = 1.0;
    if (!segments || !Array.isArray(segments)) return;

    const numSegments = 24;
    const segmentArc = totalArc / numSegments;
    const gap = 0.01;
    for (let i = 0; i < numSegments; i++) {
        const segment = segments[i];
        const a1 = -Math.PI / 2 + (i * segmentArc) + gap;
        const a2 = a1 + segmentArc - gap * 2;
        if (a2 <= a1) continue;
        ctx.beginPath();
        ctx.arc(0, 0, r, a1, a2);
        ctx.lineWidth = w * 1.5;
        if (segment && typeof segment.speed === 'number') {
            const t = Math.max(0, Math.min(1, (segment.speed - 300) / 500));
            ctx.strokeStyle = `hsl(${60 - t * 60}, 100%, 60%)`;
            ctx.globalAlpha = 0.4 + Math.min(0.55, (segment.speed - 200) / 800);
            if (segment.speed > 600 && theme.glowEnabled) {
                ctx.shadowBlur = (segment.speed - 600) / 20;
                ctx.shadowColor = ctx.strokeStyle;
            }
        } else {
            ctx.strokeStyle = theme.textDim;
            ctx.globalAlpha = 0.3;
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1.0;
    }
}

// Near-earth objects in the coming week as diamond markers at their approach
// date. Marker size scales with diameter; potentially-hazardous ones glow red.
function drawAsteroidMarkers(r, w, theme, now, yearProgress) {
    const asteroids = dynamicRingState.asteroids.data;
    const startArc = -Math.PI / 2 + yearProgress * Math.PI * 2;
    let sevenDayArc = (7 / 365) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, startArc, startArc + sevenDayArc);
    ctx.strokeStyle = theme.textDim;
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = w;
    ctx.stroke();
    ctx.globalAlpha = 1.0;
    if (!asteroids || !Array.isArray(asteroids)) return;

    const yearStart = new Date(now.getFullYear(), 0, 0);
    asteroids.forEach(obj => {
        if (!obj || !obj.date) return;
        const doy = (new Date(obj.date) - yearStart) / 86400000;
        const a = (doy / 365) * Math.PI * 2 - Math.PI / 2;
        const isHazardous = obj.hazardous;
        const s = 2 + Math.min(6, Math.sqrt(obj.diameterM || 10) / 10);
        const col = isHazardous ? '#ef4444' : '#a78bfa';
        ctx.save();
        ctx.translate(Math.cos(a) * r, Math.sin(a) * r);
        ctx.fillStyle = col;
        if (isHazardous && theme.glowEnabled) {
            ctx.shadowBlur = 10 + Math.sin(Date.now() / 600) * 4;
            ctx.shadowColor = col;
        }
        ctx.beginPath();
        ctx.moveTo(0, -s); ctx.lineTo(s, 0); ctx.lineTo(0, s); ctx.lineTo(-s, 0);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.restore();
    });
}

function drawWeatherSegments(r, w, theme, now, yearProgress) {
    const segments = dynamicRingState.weather.data;

    // Draw year-progress background arc (completed portion)
    const totalArc = yearProgress * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, -Math.PI/2, -Math.PI/2 + totalArc);
    ctx.strokeStyle = theme.textDim;
    ctx.globalAlpha = 0.3;
    ctx.lineWidth = w;
    ctx.stroke();
    ctx.globalAlpha = 1.0;

    if (!segments || !Array.isArray(segments)) return;

    // 24 hourly segments spread within the year-progress arc (from 12 o'clock to current date)
    const numSegments = 24;
    const segmentArc = totalArc / numSegments;
    const gap = 0.01;

    for (let i = 0; i < numSegments; i++) {
        const segment = segments[i];
        // Start at 12 o'clock (-π/2), go clockwise within year progress
        const a1 = -Math.PI / 2 + (i * segmentArc) + gap;
        const a2 = a1 + segmentArc - gap * 2;

        if (a2 <= a1) continue; // Skip if segment too small

        ctx.beginPath();
        ctx.arc(0, 0, r, a1, a2);
        ctx.lineWidth = w * 1.5;

        if (segment && typeof segment.temperature === 'number') {
            ctx.strokeStyle = temperatureToColor(segment.temperature);
            ctx.globalAlpha = segment.isDaytime ? 0.95 : 0.7;
        } else {
            ctx.strokeStyle = theme.textDim;
            ctx.globalAlpha = 0.3;
        }

        ctx.stroke();
        ctx.globalAlpha = 1.0;

        // Precipitation indicator
        if (segment && segment.precipitationChance != null && segment.precipitationChance >= 40) {
            const midA = (a1 + a2) / 2;
            ctx.beginPath();
            ctx.arc(Math.cos(midA) * (r + w * 0.6), Math.sin(midA) * (r + w * 0.6), 3, 0, Math.PI * 2);
            ctx.fillStyle = '#60a5fa';
            ctx.globalAlpha = 0.9;
            ctx.fill();
            ctx.globalAlpha = 1.0;
        }
    }
}

function drawSeismicSegments(r, w, theme, now, yearProgress) {
    const segments = dynamicRingState.seismic.data;

    // Draw year-progress background arc (completed portion)
    const totalArc = yearProgress * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, -Math.PI/2, -Math.PI/2 + totalArc);
    ctx.strokeStyle = theme.textDim;
    ctx.globalAlpha = 0.3;
    ctx.lineWidth = w;
    ctx.stroke();
    ctx.globalAlpha = 1.0;

    if (!segments || !Array.isArray(segments)) return;

    // 7 daily segments spread within the year-progress arc (from 12 o'clock to current date)
    const numSegments = 7;
    const segmentArc = totalArc / numSegments;
    const gap = 0.03;

    for (let i = 0; i < numSegments; i++) {
        const segment = segments[i];
        // Start at 12 o'clock (-π/2), go clockwise within year progress
        const a1 = -Math.PI / 2 + (i * segmentArc) + gap;
        const a2 = a1 + segmentArc - gap * 2;

        if (a2 <= a1) continue; // Skip if segment too small

        const magnitude = segment && segment.maxMag ? segment.maxMag : 0;
        const alpha = segment && segment.count ? Math.min(0.4 + (segment.count / 20), 0.95) : 0.3;

        ctx.beginPath();
        ctx.arc(0, 0, r, a1, a2);
        ctx.strokeStyle = segment ? magnitudeToColor(magnitude) : theme.textDim;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = w * 1.5;
        ctx.stroke();
        ctx.globalAlpha = 1.0;

        // Major earthquake indicator
        if (segment && segment.topEvent && magnitude >= 5) {
            const midA = (a1 + a2) / 2;
            ctx.beginPath();
            ctx.arc(Math.cos(midA) * (r + w * 0.6), Math.sin(midA) * (r + w * 0.6), 4, 0, Math.PI * 2);
            ctx.fillStyle = magnitudeToColor(magnitude);
            ctx.shadowBlur = 6;
            ctx.shadowColor = magnitudeToColor(magnitude);
            ctx.fill();
            ctx.shadowBlur = 0;
        }
    }
}

// Time Travel Logic
const timeScrubber = document.getElementById('timeScrubber');
const timeTravelLabel = document.getElementById('timeTravelLabel');
const resetTime = document.getElementById('resetTime');
const playPauseBtn = document.getElementById('playPause');
const playIcon = document.getElementById('playIcon');

// Update play/pause icon based on state
function updatePlayIcon() {
    if (isPlaying) {
        playIcon.classList.remove('fa-play');
        playIcon.classList.add('fa-pause');
        playPauseBtn.classList.add('active');
    } else {
        playIcon.classList.remove('fa-pause');
        playIcon.classList.add('fa-play');
        playPauseBtn.classList.remove('active');
    }
}

// Play/Pause button handler
playPauseBtn.addEventListener('click', () => {
    isPlaying = !isPlaying;

    if (isPlaying) {
        // If starting playback and not already time traveling, start from current date
        if (!isTimeTraveling) {
            isTimeTraveling = true;
            travelDate = new Date();
        }
    }

    updatePlayIcon();
});

timeScrubber.addEventListener('input', (e) => {
    isTimeTraveling = true;
    isPlaying = false; // Stop playback when manually scrubbing
    updatePlayIcon();

    const dayOfYear = parseFloat(e.target.value);

    // Set travel date to 2026 + dayOfYear
    travelDate = new Date(2026, 0, 1);
    travelDate.setHours(dayOfYear * 24);

    timeTravelLabel.innerText = travelDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
});

resetTime.addEventListener('click', () => {
    isTimeTraveling = false;
    isPlaying = false;
    updatePlayIcon();
    timeTravelLabel.innerText = "Live Mode";
    // Returning to live also collapses the panel back to the FAB on mobile.
    document.body.classList.remove('tt-open');
});

// On mobile the time-travel panel is collapsed behind a FAB so the controls
// aren't present constantly; the FAB toggles it. (Desktop hides the FAB and
// keeps the bar always visible.)
const timeTravelToggle = document.getElementById('timeTravelToggle');
if (timeTravelToggle) {
    timeTravelToggle.addEventListener('click', () => {
        document.body.classList.toggle('tt-open');
    });
}

function draw() {
    const theme = getThemeConfig();
    // Landscape phones are wider than 768px but very short, so a width-only check
    // leaves them on the desktop layout. Treat short viewports as compact too.
    const shortViewport = height < 520;
    const isMobile = width < 768 || shortViewport;
    const maxR = Math.min(width, height) / 2 * (shortViewport ? 0.70 : isMobile ? 0.85 : 0.9);

    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.scale(dpr, dpr);
    ctx.fillStyle = theme.bgColor;
    ctx.fillRect(0, 0, width, height);

    // Magnifier: scale everything that follows around the cursor focal point
    if (zoomLevel > 1) {
        ctx.translate(zoomFocusX, zoomFocusY);
        ctx.scale(zoomLevel, zoomLevel);
        ctx.translate(-zoomFocusX, -zoomFocusY);
    }

    const realNow = new Date();

    if (isPlaying) {
        travelDate = new Date(travelDate.getTime() + 1000 * 60 * 30);
        const dayOfYear = (travelDate - new Date(2026, 0, 0)) / (1000 * 60 * 60 * 24);
        // Stop at year-end instead of running past Dec 31 forever
        if (dayOfYear >= 364) {
            travelDate = new Date(2026, 11, 31, 23, 59);
            isPlaying = false;
            updatePlayIcon();
        }
        timeScrubber.value = Math.min(dayOfYear, 364);
        timeTravelLabel.innerText = travelDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }

    const now = isTimeTraveling ? travelDate : realNow;
    
    if (!isTimeTraveling) {
        const liveDoy = (realNow - new Date(realNow.getFullYear(), 0, 0)) / (1000 * 60 * 60 * 24);
        timeScrubber.value = liveDoy;
    }

    const ms = now.getMilliseconds();
    const sec = now.getSeconds();
    const minProgress = now.getMinutes() + sec/60;
    const hrProgress = now.getHours() + minProgress/60;
    const dayOfYear = (now - new Date(now.getFullYear(), 0, 0)) / (1000 * 60 * 60 * 24);
    const yearProgress = dayOfYear / 365;

    document.getElementById('clock-display').innerText = now.toLocaleTimeString('en-GB');
    document.getElementById('date-display').innerText = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    document.getElementById('progress-display').innerText = `YEAR PROGRESS: ${(yearProgress*100).toFixed(4)}%`;
    updateNowSummary(now, dayOfYear);

    // Process Interaction First
    if (interactionPos) {
        // Undo the magnifier transform so hit-testing matches what's drawn
        let hitX = interactionPos.x;
        let hitY = interactionPos.y;
        if (zoomLevel > 1) {
            hitX = (interactionPos.x - zoomFocusX) / zoomLevel + zoomFocusX;
            hitY = (interactionPos.y - zoomFocusY) / zoomLevel + zoomFocusY;
        }
        const dx = hitX - cx; const dy = hitY - cy;
        const dist = Math.sqrt(dx*dx + dy*dy);
        const screenAngle = Math.atan2(dy, dx) + Math.PI/2;
        let normScreenAngle = screenAngle < 0 ? screenAngle + Math.PI*2 : screenAngle;

        hoveredRingId = null; hoveredSegmentIdx = null; hoveredDataAngle = null;

        // Pick the CLOSEST ring within tolerance. The rings are densely spaced
        // (~7px apart on mobile), so a plain "first/last match wins" biased every
        // tap toward the outer ring and made inner rings hard to hit. Nearest-edge
        // selection lets a finger land near a thin outer ring without stealing
        // taps meant for the inner ones. Finger slop is generous on touch.
        let best = null, bestDelta = Infinity;
        rings.forEach(ring => {
            if (!liveRingsVisible && LIVE_RING_IDS.has(ring.id)) return;
            const { r, w } = ringMetrics(ring, isMobile, maxR);
            const tol = w / 2 + (isMobile ? 14 : 7);
            const delta = Math.abs(dist - r);
            if (delta > tol || delta >= bestDelta) return;

            // Un-rotate the screen angle by the ring's own rotation to recover the data angle
            const rv = ringProgress(ring, now, minProgress, hrProgress, yearProgress);
            const rot = ring.static ? 0 : -rv * Math.PI * 2;
            let dataA = normScreenAngle - rot;
            while (dataA < 0) dataA += Math.PI*2;
            while (dataA >= Math.PI*2) dataA -= Math.PI*2;

            let segmentCount = ring.divisions;
            if (ring.type === 'weather') segmentCount = 24;
            else if (ring.type === 'seismic') segmentCount = 7;
            else if (ring.type === 'aurora') segmentCount = 8;
            else if (ring.type === 'solar') segmentCount = 24;
            else if (ring.type === 'asteroids') segmentCount = 7;

            let segIdx;
            if (['weather', 'seismic', 'aurora', 'solar', 'asteroids'].includes(ring.type)) {
                // Year-proportional rings: only a candidate inside the filled arc.
                const totalArc = yearProgress * Math.PI * 2;
                if (dataA > totalArc) return;
                segIdx = Math.min(segmentCount - 1, Math.floor((dataA / totalArc) * segmentCount));
            } else {
                segIdx = Math.floor((dataA / (Math.PI*2)) * segmentCount);
            }

            best = { ring, dataA, segIdx, r, w };
            bestDelta = delta;
        });

        if (best) {
            hoveredRingId = best.ring.id;
            hoveredDataAngle = best.dataA;
            hoveredSegmentIdx = best.segIdx;
            hoveredRingR = best.r;
            hoveredRingW = best.w;
            hoveredRingColorVal = getRingColor(best.ring, theme);
            showTooltipContent(best.ring, best.segIdx, interactionPos.x, interactionPos.y, best.dataA);
        } else {
            hideTooltip();
            hoveredRingR = 0;
        }
    }

    // Reading Line
    ctx.beginPath();
    ctx.moveTo(cx, cy - maxR * 0.05);
    ctx.lineTo(cx, cy - maxR * 0.85);
    ctx.lineWidth = theme.ringStyle === 'flat' ? 2 : 1;
    ctx.strokeStyle = theme.lineColor;
    ctx.stroke();

    rings.forEach(ring => {
        if (!liveRingsVisible && LIVE_RING_IDS.has(ring.id)) return;
        const { r, w } = ringMetrics(ring, isMobile, maxR);
        const isHoveredRing = hoveredRingId === ring.id;
        const ringColor = getRingColor(ring, theme);

        const val = ringProgress(ring, now, minProgress, hrProgress, yearProgress);
        let rotation = ring.static ? 0 : -val * Math.PI * 2;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rotation);

        if (['min','hr'].includes(ring.id)) {
            // Time rings: elapsed portion is bright (normal)
            drawThemedRing(r, w, ringColor, val, theme, isHoveredRing, false);
        } else if (['wday','day','month'].includes(ring.id)) {
            // Calendar rings: invert so elapsed is bright, remaining is dim
            drawThemedRing(r, w, ringColor, val, theme, isHoveredRing, true);
        } else {
            drawThemedRing(r, w, ringColor, 0, theme, isHoveredRing);
        }

        if (isHoveredRing && hoveredSegmentIdx !== null && hoveredDataAngle !== null) {
            let a1, a2;

            // Special handling for zodiac - use actual sign boundaries
            if (ring.type === 'zodiac') {
                // Use the stored precise dataAngle from hover detection
                const dayFromAngle = (hoveredDataAngle / (Math.PI * 2)) * 365;

                // Find the zodiac sign
                const sign = zodiacData.find((s, i) => {
                    const next = zodiacData[i + 1] ? zodiacData[i + 1].start : 365 + zodiacData[0].start;
                    return (dayFromAngle >= s.start && dayFromAngle < next) ||
                           (s.name === "Capricorn" && (dayFromAngle >= 356 || dayFromAngle < 20));
                });

                if (sign) {
                    const signIdx = zodiacData.indexOf(sign);
                    const signEnd = zodiacData[signIdx + 1] ? zodiacData[signIdx + 1].start : 365 + zodiacData[0].start;
                    a1 = (sign.start / 365) * Math.PI * 2 - Math.PI/2;
                    a2 = (signEnd / 365) * Math.PI * 2 - Math.PI/2;
                } else {
                    // Fallback to uniform divisions
                    a1 = (hoveredSegmentIdx / ring.divisions) * Math.PI * 2 - Math.PI/2;
                    a2 = ((hoveredSegmentIdx + 1) / ring.divisions) * Math.PI * 2 - Math.PI/2;
                }
            } else if (ring.type === 'weather' || ring.type === 'seismic' || ring.type === 'aurora' || ring.type === 'solar') {
                // Year-proportional segment counts for live data rings
                let segCount = (ring.type === 'weather' || ring.type === 'solar') ? 24 : ring.type === 'seismic' ? 7 : 8;
                let gap = ring.type === 'seismic' ? 0.03 : (ring.type === 'aurora' ? 0.02 : 0.01);
                let totalArc = yearProgress * Math.PI * 2;
                let segArc = totalArc / segCount;
                a1 = -Math.PI/2 + (hoveredSegmentIdx * segArc) + gap;
                a2 = a1 + segArc - gap * 2;
            } else if (ring.type === 'asteroids') {
                // Highlight the nearest marker's angular position, not a uniform slot.
                const ast = dynamicRingState.asteroids.data || [];
                const ys = new Date((isTimeTraveling ? travelDate : new Date()).getFullYear(), 0, 0);
                const seg = ast[hoveredSegmentIdx];
                if (seg && seg.date) {
                    const midA = ((new Date(seg.date) - ys) / 86400000 / 365) * Math.PI * 2 - Math.PI/2;
                    a1 = midA - 0.04; a2 = midA + 0.04;
                } else { a1 = a2 = 0; }
            } else {
                // Uniform divisions for other rings
                a1 = (hoveredSegmentIdx / ring.divisions) * Math.PI * 2 - Math.PI/2;
                a2 = ((hoveredSegmentIdx + 1) / ring.divisions) * Math.PI * 2 - Math.PI/2;
            }

            // Crisp, minimal activation: a subtle lift inside the ring band plus a
            // clean 2px outer edge. The old w+6 stroke with a 15px glow bulged past
            // wide rings (zodiac) and read as broken geometry.
            ctx.beginPath(); ctx.arc(0, 0, r, a1, a2);
            ctx.strokeStyle = theme.textColor;
            ctx.lineWidth = w;
            ctx.globalAlpha = 0.28;
            ctx.stroke();
            ctx.globalAlpha = 1;
            ctx.beginPath(); ctx.arc(0, 0, r + w / 2, a1, a2);
            ctx.lineWidth = 2;
            ctx.strokeStyle = theme.textColor;
            ctx.stroke();

            // Stash the segment's screen-space angles so a tap can raise it.
            hoveredSegA1 = a1 + rotation;
            hoveredSegA2 = a2 + rotation;
        }


        if (ring.labels) {
            ctx.textAlign = "center"; ctx.textBaseline = "middle";
            ring.labels.forEach((label, i) => {
                const a = ((i + 0.5) / ring.divisions) * Math.PI * 2 - Math.PI/2;
                let diff = Math.abs((i/ring.divisions) - val);
                if (diff > 0.5) diff = 1 - diff;
                const isNow = diff < (0.5 / ring.divisions);
                ctx.fillStyle = isNow ? theme.textColor : theme.textDim;
                
                // Responsive font sizing
                const baseSize = width < 768 ? 9 : 13;
                const dimSize = width < 768 ? 7 : 9;
                ctx.font = isNow ? `400 ${baseSize}px Montserrat` : `200 ${dimSize}px Montserrat`;
                
                ctx.save();
                ctx.translate(Math.cos(a)*r, Math.sin(a)*r);
                ctx.rotate(a + Math.PI/2);
                ctx.fillText(label, 0, 0);
                ctx.restore();
            });
        }

        if (ring.type === 'lunar') {
            const currentPhase = getMoonPhase(now);
            const moonR = w/2 - 3;
            // Moon colors based on theme
            const moonBg = theme.bgColor === '#ffffff' || theme.bgColor === '#f0f0f0' || theme.bgColor === '#e0e5ec' || theme.bgColor === '#dfe6e9' ? '#ddd' : '#111';
            const moonActive = theme.textColor;
            const moonInactive = theme.textDim;

            for(let i=0; i<8; i++) {
                const a = (i/8) * Math.PI*2 - Math.PI/2;
                let pDiff = Math.abs((i/8) - currentPhase);
                if (pDiff > 0.5) pDiff = 1 - pDiff;
                const isActive = pDiff < 0.06;

                ctx.save();
                ctx.translate(Math.cos(a)*r, Math.sin(a)*r);

                // Background circle
                ctx.beginPath();
                ctx.arc(0, 0, moonR, 0, Math.PI*2);
                ctx.fillStyle = moonBg;
                ctx.fill();

                ctx.fillStyle = isActive ? moonActive : moonInactive;

                if (i === 0) {
                    // New Moon - just background circle (already drawn)
                } else if (i === 4) {
                    // Full Moon - filled circle
                    ctx.beginPath();
                    ctx.arc(0, 0, moonR, 0, Math.PI*2);
                    ctx.fill();
                } else if (i === 2) {
                    // First Quarter - right half
                    ctx.beginPath();
                    ctx.arc(0, 0, moonR, -Math.PI/2, Math.PI/2);
                    ctx.fill();
                } else if (i === 6) {
                    // Last Quarter - left half
                    ctx.beginPath();
                    ctx.arc(0, 0, moonR, Math.PI/2, -Math.PI/2);
                    ctx.fill();
                } else {
                    // Crescents (1,3,5,7) - small dot
                    ctx.beginPath();
                    ctx.arc(0, 0, 3, 0, Math.PI*2);
                    ctx.fill();
                }

                ctx.restore();
            }
        }

        if (ring.type === 'zodiac') {
            const zodiacColor = getRingColor(ring, theme);
            zodiacData.forEach((sign, i) => {
                const startA = (sign.start / 365) * Math.PI*2 - Math.PI/2;
                const signEnd = zodiacData[i+1] ? zodiacData[i+1].start : 365 + zodiacData[0].start;
                const isActiveSign = (dayOfYear >= sign.start && dayOfYear < signEnd) ||
                                    (sign.name === "Capricorn" && (dayOfYear >= 356 || dayOfYear < 20));

                // Draw active sign highlight
                if (isActiveSign) {
                    ctx.beginPath();
                    ctx.arc(0, 0, r, startA, (signEnd/365)*Math.PI*2 - Math.PI/2);
                    ctx.strokeStyle = zodiacColor;
                    ctx.globalAlpha = 0.4;
                    ctx.lineWidth = w;
                    if (theme.glowEnabled) {
                        ctx.shadowBlur = 10;
                        ctx.shadowColor = zodiacColor;
                    }
                    ctx.stroke();
                    ctx.shadowBlur = 0;
                    ctx.globalAlpha = 1.0;
                }

                // Draw constellation
                ctx.save();
                const midA = startA + (Math.PI/12);
                ctx.translate(Math.cos(midA)*r, Math.sin(midA)*r);
                ctx.rotate(midA + Math.PI/2);

                // Constellation size - ensure minimum readable size on mobile
                const baseSize = isMobile ? Math.max(w * 0.8, 18) : w * 0.5;
                const s = baseSize;
                ctx.strokeStyle = isActiveSign ? theme.textColor : theme.textDim;
                ctx.lineWidth = isActiveSign ? (isMobile ? 1.2 : 1.5) : 1;

                // Draw constellation lines
                ctx.beginPath();
                sign.lines.forEach(l => {
                    const x1 = (sign.stars[l[0]][0] - 0.5) * s;
                    const y1 = (sign.stars[l[0]][1] - 0.5) * s;
                    const x2 = (sign.stars[l[1]][0] - 0.5) * s;
                    const y2 = (sign.stars[l[1]][1] - 0.5) * s;
                    ctx.moveTo(x1, y1);
                    ctx.lineTo(x2, y2);
                });
                ctx.stroke();

                // Draw star dots
                const starRadius = isMobile ? (isActiveSign ? 2.5 : 2) : (isActiveSign ? 2 : 1.5);
                sign.stars.forEach((star, si) => {
                    ctx.beginPath();
                    const sx = (star[0] - 0.5) * s;
                    const sy = (star[1] - 0.5) * s;
                    ctx.arc(sx, sy, starRadius, 0, Math.PI*2);
                    ctx.fillStyle = isActiveSign ? theme.textColor : theme.textDim;
                    ctx.fill();
                });

                ctx.restore();
            });
        }

        // Seasons ring
        if (ring.type === 'seasons') {
            seasonsData.forEach(season => {
                const a1 = (season.start / 365) * Math.PI * 2 - Math.PI/2;
                const a2 = (season.end / 365) * Math.PI * 2 - Math.PI/2;
                const isActive = dayOfYear >= season.start && dayOfYear < season.end;

                ctx.beginPath();
                ctx.arc(0, 0, r, a1, a2);
                ctx.strokeStyle = season.color;
                ctx.globalAlpha = isActive ? 0.9 : 0.4;
                ctx.lineWidth = isActive ? w + 4 : w;
                if (isActive && theme.glowEnabled) {
                    ctx.shadowBlur = 12;
                    ctx.shadowColor = season.color;
                }
                ctx.stroke();
                ctx.shadowBlur = 0;
                ctx.globalAlpha = 1.0;

                // Label
                const midA = (a1 + a2) / 2;
                ctx.save();
                ctx.translate(Math.cos(midA) * r, Math.sin(midA) * r);
                ctx.rotate(midA + Math.PI/2);
                ctx.fillStyle = isActive ? theme.textColor : theme.textDim;
                ctx.font = isActive ? '600 9px Montserrat' : '300 7px Montserrat';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(season.name.substring(0, 3).toUpperCase(), 0, 0);
                ctx.restore();
            });
        }

        // Quarters ring
        if (ring.type === 'quarters') {
            quartersData.forEach(quarter => {
                const a1 = (quarter.start / 365) * Math.PI * 2 - Math.PI/2;
                const a2 = (quarter.end / 365) * Math.PI * 2 - Math.PI/2;
                const isActive = dayOfYear >= quarter.start && dayOfYear < quarter.end;

                ctx.beginPath();
                ctx.arc(0, 0, r, a1, a2);
                ctx.strokeStyle = quarter.color;
                ctx.globalAlpha = isActive ? 0.9 : 0.35;
                ctx.lineWidth = isActive ? w + 2 : w;
                if (isActive && theme.glowEnabled) {
                    ctx.shadowBlur = 10;
                    ctx.shadowColor = quarter.color;
                }
                ctx.stroke();
                ctx.shadowBlur = 0;
                ctx.globalAlpha = 1.0;

                // Label
                const midA = (a1 + a2) / 2;
                ctx.save();
                ctx.translate(Math.cos(midA) * r, Math.sin(midA) * r);
                ctx.rotate(midA + Math.PI/2);
                ctx.fillStyle = isActive ? theme.textColor : theme.textDim;
                ctx.font = isActive ? '700 10px Montserrat' : '400 8px Montserrat';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(quarter.name, 0, 0);
                ctx.restore();
            });
        }

        // Mercury Retrograde ring
        if (ring.type === 'retrograde') {
            // Draw background arc (year progress)
            const totalArc = yearProgress * Math.PI * 2;
            ctx.beginPath();
            ctx.arc(0, 0, r, -Math.PI/2, -Math.PI/2 + totalArc);
            ctx.strokeStyle = theme.textDim;
            ctx.globalAlpha = 0.2;
            ctx.lineWidth = w;
            ctx.stroke();
            ctx.globalAlpha = 1.0;

            // Draw retrograde periods
            mercuryRetrogradeData.forEach(period => {
                const a1 = (period.start / 365) * Math.PI * 2 - Math.PI/2;
                const a2 = (period.end / 365) * Math.PI * 2 - Math.PI/2;
                const isActive = dayOfYear >= period.start && dayOfYear <= period.end;

                ctx.beginPath();
                ctx.arc(0, 0, r, a1, a2);
                ctx.strokeStyle = '#ec4899'; // Pink for retrograde
                ctx.globalAlpha = isActive ? 1.0 : 0.6;
                ctx.lineWidth = isActive ? w + 4 : w;
                if (isActive && theme.glowEnabled) {
                    ctx.shadowBlur = 15;
                    ctx.shadowColor = '#ec4899';
                }
                ctx.stroke();
                ctx.shadowBlur = 0;
                ctx.globalAlpha = 1.0;

                // Mercury symbol at center of retrograde period
                const midA = (a1 + a2) / 2;
                ctx.save();
                ctx.translate(Math.cos(midA) * r, Math.sin(midA) * r);
                ctx.fillStyle = isActive ? '#ec4899' : theme.textDim;
                ctx.font = isActive ? '12px serif' : '10px serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('☿', 0, 0);
                ctx.restore();
            });
        }

        if (ring.type === 'events') {
            allEvents.forEach(ev => {
                const doy = (ev.date - new Date(2026,0,0)) / 86400000;
                const a = (doy / 365) * Math.PI*2 - Math.PI/2;
                const isToday = ev.date.toDateString() === now.toDateString();
                const eventColor = eventColors[ev.type] || getRingColor(ring, theme);

                ctx.beginPath();
                ctx.arc(Math.cos(a)*r, Math.sin(a)*r, isToday ? 6 : 4, 0, Math.PI*2);
                ctx.fillStyle = isToday ? theme.textColor : eventColor;
                if (isToday && theme.glowEnabled) {
                    ctx.shadowBlur = 12;
                    ctx.shadowColor = eventColor;
                }
                ctx.fill();
                ctx.shadowBlur = 0;
            });
        }

        if (ring.type === 'world') {
            // Background track already drawn by drawThemedRing above; just place markers
            worldEventsData.forEach(ev => {
                const doy = (ev.date - new Date(2026, 0, 0)) / 86400000;
                const a = (doy / 365) * Math.PI * 2 - Math.PI / 2;
                const isToday = ev.date.toDateString() === now.toDateString();
                const col = worldEventColors[ev.type] || ring.color;

                ctx.save();
                ctx.translate(Math.cos(a) * r, Math.sin(a) * r);
                ctx.rotate(a + Math.PI / 2);
                ctx.fillStyle = isToday ? theme.textColor : col;
                if (isToday && theme.glowEnabled) { ctx.shadowBlur = 12; ctx.shadowColor = col; }
                // Diamond marker, distinct from the round event dots one ring in
                const s = isToday ? 5.5 : 4.5;
                ctx.beginPath();
                ctx.moveTo(0, -s); ctx.lineTo(s, 0); ctx.lineTo(0, s); ctx.lineTo(-s, 0);
                ctx.closePath();
                ctx.fill();
                ctx.shadowBlur = 0;
                ctx.restore();
            });
        }

        if (ring.type === 'weather') {
            drawWeatherSegments(r, w, theme, now, yearProgress);
        }

        if (ring.type === 'seismic') {
            drawSeismicSegments(r, w, theme, now, yearProgress);
        }

        if (ring.type === 'aurora') {
            drawAuroraSegments(r, w, theme, now, yearProgress);
        }
        if (ring.type === 'solar') {
            drawSolarSegments(r, w, theme, now, yearProgress);
        }
        if (ring.type === 'asteroids') {
            drawAsteroidMarkers(r, w, theme, now, yearProgress);
        }
        ctx.restore();
    });

    drawRingLabels(maxR, isMobile, theme);

    // Ring-tap raise: the tapped segment lifts off the dial (a slight outward
    // pop with a drop shadow underneath and a rim light on its leading edge),
    // then settles. A quiet 3D "you pressed this" cue.
    if (clickEffect) {
        const p = (Date.now() - clickEffect.t0) / 430;
        if (p >= 1) {
            clickEffect = null;
        } else {
            const { r, w, a1, a2, color } = clickEffect;
            const k = Math.sin(p * Math.PI);     // 0 -> 1 -> 0, a rise and settle
            const lift = k * 9;
            ctx.save();
            ctx.translate(cx, cy);
            ctx.lineCap = 'round';
            // base shadow where the segment normally sits (depth)
            ctx.beginPath(); ctx.arc(0, 0, r, a1, a2);
            ctx.strokeStyle = 'rgba(0,0,0,0.5)';
            ctx.lineWidth = w;
            ctx.globalAlpha = k * 0.5;
            ctx.stroke();
            // the raised segment, nudged outward with a soft drop shadow
            ctx.shadowColor = 'rgba(0,0,0,0.55)';
            ctx.shadowBlur = k * 9;
            ctx.shadowOffsetY = k * 4;
            ctx.beginPath(); ctx.arc(0, 0, r + lift, a1, a2);
            ctx.strokeStyle = color;
            ctx.lineWidth = w;
            ctx.globalAlpha = 0.6 + k * 0.4;
            ctx.stroke();
            ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
            // rim light along the raised outer edge
            ctx.beginPath(); ctx.arc(0, 0, r + lift + w / 2, a1, a2);
            ctx.strokeStyle = `rgba(255,255,255,${k * 0.6})`;
            ctx.lineWidth = 1.5;
            ctx.globalAlpha = 1;
            ctx.stroke();
            ctx.restore();
            ctx.globalAlpha = 1;
            ctx.lineCap = 'butt';
        }
    }

    // Enhanced theme-specific center pulse
    const heartbeat = 1 - (ms / 1000);
    const centerColor = theme.centerColor;
    const style = theme.ringStyle;

    // Parse center color for rgba
    const hexToRgb = (hex) => {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
        } : {r: 239, g: 68, b: 68};
    };
    const rgb = hexToRgb(centerColor);

    if (style === 'glow' || style === 'aurora') {
        // Bioluminescent / Aurora: Multi-layered expanding pulse
        for (let i = 0; i < 3; i++) {
            const layer = (heartbeat + i * 0.33) % 1;
            const size = maxR * (0.03 + layer * 0.08);
            const alpha = (1 - layer) * 0.6;
            ctx.beginPath();
            ctx.arc(cx, cy, size, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
            ctx.shadowBlur = 30 * (1 - layer);
            ctx.shadowColor = centerColor;
            ctx.fill();
        }
        ctx.shadowBlur = 0;
    } else if (style === 'beveled') {
        // Skeuomorphic: Solid metallic orb with 3D highlights
        const baseSize = maxR * 0.05;
        // Outer shadow
        ctx.beginPath();
        ctx.arc(cx, cy, baseSize + 2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fill();
        // Main orb
        const gradient = ctx.createRadialGradient(cx - baseSize * 0.3, cy - baseSize * 0.3, 0, cx, cy, baseSize);
        gradient.addColorStop(0, `rgba(${rgb.r + 40}, ${rgb.g + 40}, ${rgb.b + 40}, 1)`);
        gradient.addColorStop(0.7, centerColor);
        gradient.addColorStop(1, `rgba(${Math.max(0, rgb.r - 40)}, ${Math.max(0, rgb.g - 40)}, ${Math.max(0, rgb.b - 40)}, 1)`);
        ctx.beginPath();
        ctx.arc(cx, cy, baseSize, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();
        // Pulsing glow ring
        ctx.beginPath();
        ctx.arc(cx, cy, baseSize * (1 + heartbeat * 0.3), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${heartbeat * 0.4})`;
        ctx.lineWidth = 3;
        if (theme.glowEnabled) {
            ctx.shadowBlur = 15 * heartbeat;
            ctx.shadowColor = centerColor;
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
    } else if (style === 'cockpit') {
        // Cockpit: CRT scanline pulse with digital artifacts
        const baseSize = maxR * 0.04;
        // Main glow
        for (let i = 0; i < 4; i++) {
            ctx.beginPath();
            ctx.arc(cx, cy, baseSize + i * 4, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${(1 - i * 0.2) * heartbeat * 0.8})`;
            ctx.lineWidth = 2;
            ctx.stroke();
        }
        // Core dot
        ctx.beginPath();
        ctx.arc(cx, cy, baseSize * 0.6, 0, Math.PI * 2);
        ctx.fillStyle = centerColor;
        ctx.shadowBlur = 20;
        ctx.shadowColor = centerColor;
        ctx.fill();
        ctx.shadowBlur = 0;
        // Scanline effect
        ctx.globalAlpha = 0.3 * heartbeat;
        ctx.fillStyle = centerColor;
        ctx.fillRect(cx - baseSize * 2, cy - 1 + (heartbeat * 8), baseSize * 4, 2);
        ctx.globalAlpha = 1.0;
    } else if (style === 'neumorphic' || style === 'neumorphic-dark') {
        // Neumorphic: Soft embossed pulse
        const baseSize = maxR * 0.045;
        // Outer inset shadow
        ctx.beginPath();
        ctx.arc(cx, cy, baseSize + 3, 0, Math.PI * 2);
        ctx.fillStyle = theme.neuDarkShadow;
        ctx.shadowBlur = 6;
        ctx.shadowColor = theme.neuDarkShadow;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 2;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
        // Main core with gradient
        const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, baseSize);
        gradient.addColorStop(0, centerColor);
        gradient.addColorStop(1, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${0.4 + heartbeat * 0.6})`);
        ctx.beginPath();
        ctx.arc(cx, cy, baseSize, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();
    } else if (style === 'flat' || style === 'bold') {
        // Swiss/Flat: Clean geometric pulse
        const baseSize = maxR * 0.035;
        // Outer ring
        ctx.beginPath();
        ctx.arc(cx, cy, baseSize * (1.5 + heartbeat * 0.5), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${heartbeat * 0.6})`;
        ctx.lineWidth = style === 'bold' ? 4 : 2;
        ctx.stroke();
        // Solid core
        ctx.beginPath();
        ctx.arc(cx, cy, baseSize, 0, Math.PI * 2);
        ctx.fillStyle = centerColor;
        ctx.fill();
    } else if (style === 'soft') {
        // Glass Frost: Subtle diffuse pulse
        const baseSize = maxR * 0.04;
        ctx.beginPath();
        ctx.arc(cx, cy, baseSize, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${0.4 + heartbeat * 0.4})`;
        ctx.shadowBlur = 12 * heartbeat;
        ctx.shadowColor = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.6)`;
        ctx.fill();
        ctx.shadowBlur = 0;
    } else {
        // Default: Simple pulsing orb
        const baseSize = maxR * 0.04;
        ctx.beginPath();
        ctx.arc(cx, cy, baseSize, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${0.3 + heartbeat * 0.5})`;
        if (theme.glowEnabled) {
            ctx.shadowBlur = 20 * heartbeat;
            ctx.shadowColor = centerColor;
        }
        ctx.fill();
        ctx.shadowBlur = 0;
    }

    // Swiss Railway second hand
    if (theme.secondHand) {
        const secAngle = (sec / 60) * Math.PI * 2 - Math.PI/2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(secAngle);
        // Second hand line
        ctx.beginPath();
        ctx.moveTo(0, maxR * 0.05);
        ctx.lineTo(0, -maxR * 0.7);
        ctx.strokeStyle = theme.centerColor;
        ctx.lineWidth = 3;
        ctx.stroke();
        // Lollipop end
        ctx.beginPath();
        ctx.arc(0, -maxR * 0.65, 8, 0, Math.PI*2);
        ctx.fillStyle = theme.centerColor;
        ctx.fill();
        ctx.restore();
    }

    requestAnimationFrame(draw);
}

function showTooltipContent(ring, idx, x, y, dataA) {
    tooltip.style.display = 'block';
    
    // Improved tooltip positioning
    if (window.innerWidth > 768) {
        // Desktop: Follow cursor but keep on screen
        tooltip.style.left = x + 'px'; 
        tooltip.style.top = y + 'px';
        tooltip.style.bottom = 'auto';
        tooltip.style.right = 'auto';
        tooltip.style.transform = 'none';
    } else {
        // Mobile: Fixed at bottom of screen to avoid covering the clock/touch point
        tooltip.style.left = '50%';
        tooltip.style.top = 'auto';
        tooltip.style.bottom = '20px';
        tooltip.style.right = 'auto';
        tooltip.style.transform = 'translateX(-50%)';
        tooltip.style.width = '90%';
        tooltip.style.textAlign = 'center';
    }
    
    let title = ring.id.toUpperCase(); let body = `Index: ${idx + 1}`;
    if (ring.id === 'month' && ring.labels[idx]) { title = "MONTH"; body = ring.labels[idx]; }
    else if (ring.id === 'wday' && ring.labels[idx]) { title = "WEEKDAY"; body = ring.labels[idx]; }
    else if (ring.type === 'zodiac') {
        const dayFromA = (dataA / (Math.PI*2)) * 365;
        const sign = zodiacData.find((s,i) => {
            const next = zodiacData[i+1] ? zodiacData[i+1].start : 365 + zodiacData[0].start;
            return (dayFromA >= s.start && dayFromA < next) || (s.name === "Capricorn" && (dayFromA >= 356 || dayFromA < 20));
        }) || zodiacData[0];
        title = "ZODIAC"; body = sign.name;
    } else if (ring.type === 'lunar') {
        const p = ["New Moon", "Waxing Crescent", "First Quarter", "Waxing Gibbous", "Full Moon", "Waning Gibbous", "Last Quarter", "Waning Crescent"];
        title = "LUNAR PHASE"; body = p[Math.floor((dataA / (Math.PI*2)) * 8) % 8];
    } else if (ring.type === 'events') {
        const dCheck = (dataA / (Math.PI*2)) * 365;
        let closest = null; let minD = 3;
        allEvents.forEach(ev => {
            const ed = (ev.date - new Date(2026,0,0)) / 86400000;
            let d = Math.abs(ed - dCheck); if (d > 300) d = 365 - d;
            if (d < minD) { minD = d; closest = ev; }
        });
        if (closest) {
            const typeColor = eventColors[closest.type] || '#3b82f6';
            title = closest.name;
            body = `Date: ${closest.date.toLocaleDateString()}<br>Type: <span style="color:${typeColor}">${closest.type.toUpperCase()}</span>`;
        }
        else { title = "EVENTS"; body = "Hover markers for 2026 milestones"; }
    } else if (ring.type === 'world') {
        const dCheck = (dataA / (Math.PI*2)) * 365;
        let closest = null; let minD = 6;  // sparse markers, wider catch
        worldEventsData.forEach(ev => {
            const ed = (ev.date - new Date(2026,0,0)) / 86400000;
            let d = Math.abs(ed - dCheck); if (d > 300) d = 365 - d;
            if (d < minD) { minD = d; closest = ev; }
        });
        if (closest) {
            const typeColor = worldEventColors[closest.type] || '#dc2626';
            title = closest.name;
            body = `Date: ${closest.date.toLocaleDateString()}<br>` +
                   (closest.location ? `${closest.location}<br>` : '') +
                   `Type: <span style="color:${typeColor}">${closest.type.toUpperCase()}</span>`;
        } else {
            title = "WORLD";
            body = "Major political &amp; world events";
        }
    } else if (ring.type === 'weather') {
        const data = dynamicRingState.weather.data || [];
        const segment = idx >= 0 && idx < data.length ? data[idx] : null;
        const locationName = dynamicRingState.weather.locationName || defaultLocation.name;
        title = `WEATHER · ${locationName}`;
        if (segment) {
            const tempUnit = segment.temperatureUnit || 'F';
            const precip = segment.precipitationChance != null ? `${segment.precipitationChance}%` : 'N/A';
            body = `${formatHourLabel(segment.startTime)}<br>${segment.temperature}°${tempUnit} · ${segment.shortForecast}<br>Precip: ${precip}`;
        } else if (dynamicRingState.weather.status === 'error') {
            body = dynamicRingState.weather.error || 'Weather data unavailable';
        } else if (dynamicRingState.weather.status === 'loading') {
            body = 'Loading forecast...';
        } else {
            body = `Hour ${idx + 1} of 24`;
        }
    } else if (ring.type === 'seismic') {
        const data = dynamicRingState.seismic.data || [];
        const segment = idx >= 0 && idx < data.length ? data[idx] : null;
        title = "SEISMIC ACTIVITY";
        if (segment) {
            const dateLabel = segment.date
                ? segment.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                : 'Unknown';
            const topEvent = segment.topEvent
                ? `${segment.topEvent.magnitude.toFixed(1)} · ${segment.topEvent.place || 'Unknown'}`
                : 'No major events';
            body = `Date: ${dateLabel}<br>Events: ${segment.count}<br>Top: ${topEvent}`;
        } else if (dynamicRingState.seismic.status === 'error') {
            body = dynamicRingState.seismic.error || 'Seismic data unavailable';
        } else if (dynamicRingState.seismic.status === 'loading') {
            body = 'Loading seismic feed...';
        } else {
            body = `Day ${idx + 1} of 7`;
        }
    } else if (ring.type === 'aurora') {
        const data = dynamicRingState.aurora.data || [];
        const segment = idx >= 0 && idx < data.length ? data[idx] : null;
        title = "AURORA (Kp Index)";
        if (segment && segment.time) {
            const timeLabel = segment.time instanceof Date
                ? segment.time.toLocaleTimeString('en-US', {hour: 'numeric', minute: '2-digit'})
                : 'Unknown time';
            let intensity = "Quiet";
            if (segment.kp >= 5) intensity = "Storm (G1)";
            if (segment.kp >= 6) intensity = "Storm (G2)";
            if (segment.kp >= 7) intensity = "Severe (G3+)";

            body = `Time: ${timeLabel}<br>Kp Index: ${segment.kp}<br>Status: ${intensity}`;
        } else if (dynamicRingState.aurora.status === 'error') {
            body = dynamicRingState.aurora.error || 'Aurora data unavailable';
        } else if (dynamicRingState.aurora.status === 'loading') {
            body = 'Loading NOAA feed...';
        } else {
            body = `Bucket ${idx + 1} of 8 (3-hour periods)`;
        }
    } else if (ring.type === 'solar') {
        const data = dynamicRingState.solar.data || [];
        const segment = idx >= 0 && idx < data.length ? data[idx] : null;
        title = "SOLAR WIND";
        if (segment && typeof segment.speed === 'number') {
            const tl = segment.time instanceof Date
                ? segment.time.toLocaleTimeString('en-US', {hour: 'numeric', minute: '2-digit'}) : '';
            const lvl = segment.speed >= 600 ? 'Fast (CME-class)' : segment.speed >= 450 ? 'Elevated' : 'Nominal';
            body = `Time: ${tl}<br>Speed: ${Math.round(segment.speed)} km/s<br>Status: ${lvl}`;
        } else if (dynamicRingState.solar.status === 'error') {
            body = dynamicRingState.solar.error || 'Solar wind data unavailable';
        } else {
            body = `Hour ${idx + 1} of 24 · NOAA SWPC solar wind`;
        }
    } else if (ring.type === 'asteroids') {
        const ast = dynamicRingState.asteroids.data || [];
        const ys = new Date((isTimeTraveling ? travelDate : new Date()).getFullYear(), 0, 0);
        const dCheck = (dataA / (Math.PI * 2)) * 365;
        let closest = null, minDelta = 4;
        ast.forEach(o => {
            if (!o || !o.date) return;
            const dl = Math.abs((new Date(o.date) - ys) / 86400000 - dCheck);
            if (dl < minDelta) { minDelta = dl; closest = o; }
        });
        title = "NEAR-EARTH OBJECT";
        if (closest) {
            const dist = closest.missDistanceKm ? `${Math.round(closest.missDistanceKm / 1000)}k km` : 'N/A';
            const diam = closest.diameterM ? `~${Math.round(closest.diameterM)} m` : 'N/A';
            const hz = closest.hazardous
                ? '<span style="color:#ef4444">Hazardous</span>'
                : '<span style="color:#a78bfa">Non-hazardous</span>';
            body = `${closest.name}<br>Closest: ${new Date(closest.date).toLocaleDateString()}<br>Miss: ${dist}<br>Diameter: ${diam}<br>${hz}`;
        } else if (dynamicRingState.asteroids.status === 'error') {
            body = dynamicRingState.asteroids.error || 'NEO data unavailable';
        } else {
            body = 'NASA near-earth objects, next 7 days';
        }
    } else if (ring.type === 'seasons') {
        const dayFromA = (dataA / (Math.PI * 2)) * 365;
        const season = seasonsData.find(s => dayFromA >= s.start && dayFromA < s.end);
        if (season) {
            title = "SEASON";
            body = `${season.name}`;
        } else {
            title = "SEASON";
            body = "Winter"; // Default for edge case
        }
    } else if (ring.type === 'quarters') {
        const dayFromA = (dataA / (Math.PI * 2)) * 365;
        const quarter = quartersData.find(q => dayFromA >= q.start && dayFromA < q.end);
        if (quarter) {
            title = "CALENDAR QUARTER";
            body = `${quarter.name} (${quarter.start === 0 ? 'Jan' : quarter.start === 90 ? 'Apr' : quarter.start === 181 ? 'Jul' : 'Oct'} - ${quarter.end === 90 ? 'Mar' : quarter.end === 181 ? 'Jun' : quarter.end === 273 ? 'Sep' : 'Dec'})`;
        } else {
            title = "CALENDAR QUARTER";
            body = "Q1";
        }
    } else if (ring.type === 'retrograde') {
        const dayFromA = (dataA / (Math.PI * 2)) * 365;
        const retrograde = mercuryRetrogradeData.find(r => dayFromA >= r.start && dayFromA <= r.end);
        if (retrograde) {
            title = "MERCURY RETROGRADE";
            body = `☿ ${retrograde.name}<br>Communications may be disrupted`;
        } else {
            title = "MERCURY RETROGRADE";
            body = "Not currently in retrograde";
        }
    } else if (ring.id === 'hr') { title = "HOUR"; body = `${idx}:00`; }
    else if (ring.id === 'min') { title = "MINUTE"; body = `${idx}`; }
    tooltip.innerHTML = `<h3>${title}</h3><div class="content">${body}</div>`;
}

function hideTooltip() {
    tooltip.style.display = 'none';
    hoveredRingId = null;
    hoveredSegmentIdx = null;
    hoveredDataAngle = null;
    interactionPos = null;
}

function setPos(e) {
    const rect = canvas.getBoundingClientRect();
    let cx_, cy_;

    if (e.touches && e.touches.length > 0) {
        cx_ = e.touches[0].clientX;
        cy_ = e.touches[0].clientY;
    } else if (e.changedTouches && e.changedTouches.length > 0) {
        cx_ = e.changedTouches[0].clientX;
        cy_ = e.changedTouches[0].clientY;
    } else {
        cx_ = e.clientX;
        cy_ = e.clientY;
    }

    interactionPos = { x: cx_ - rect.left, y: cy_ - rect.top };
}

// Mouse events
canvas.addEventListener('mousemove', setPos);
canvas.addEventListener('mouseleave', hideTooltip);

// Touch events - improved handling
canvas.addEventListener('touchstart', (e) => {
    setPos(e);
}, { passive: true });

canvas.addEventListener('touchmove', (e) => {
    // Two or more fingers = a pinch/pan: let the browser zoom natively.
    // (Preventing default on every touchmove is what blocked zoom on mobile.)
    if (e.touches.length >= 2) return;
    e.preventDefault();
    setPos(e);
}, { passive: false });

canvas.addEventListener('touchend', (e) => {
    // Tap-to-inspect: a tap on a ring locks its tooltip open; a tap on empty
    // space dismisses it. hoveredRingId reflects the last drawn frame.
    if (hoveredRingId === null) hideTooltip();
}, { passive: true });

canvas.addEventListener('touchcancel', hideTooltip);

// Hide tooltip when tapping outside canvas
document.addEventListener('touchstart', (e) => {
    if (!canvas.contains(e.target)) {
        hideTooltip();
    }
}, { passive: true });

// Magnifier controls
function updateZoomDisplay() {
    const zoomDisplay = document.getElementById('zoom-display');
    if (!zoomDisplay) return;
    zoomDisplay.innerText = zoomLevel > 1 ? `${zoomLevel.toFixed(1)}×` : 'FULL VIEW';
    zoomDisplay.classList.toggle('zoomed', zoomLevel > 1);   // hide the pill at 1x
}

canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    // Expand around wherever the cursor is
    zoomFocusX = e.clientX - rect.left;
    zoomFocusY = e.clientY - rect.top;
    const delta = e.deltaY > 0 ? -ZOOM_STEP : ZOOM_STEP;
    zoomLevel = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoomLevel + delta));
    updateZoomDisplay();
}, { passive: false });

// Reset magnifier on double-click
canvas.addEventListener('dblclick', () => {
    zoomLevel = 1;
    updateZoomDisplay();
});

// Tap or click a ring → the tapped segment lifts off the dial and settles.
canvas.addEventListener('click', () => {
    if (hoveredRingId && hoveredRingR > 0) {
        clickEffect = {
            t0: Date.now(),
            r: hoveredRingR,
            w: hoveredRingW,
            a1: hoveredSegA1,
            a2: hoveredSegA2,
            color: hoveredRingColorVal || '#ffffff'
        };
    }
});

// ---- Ring guide overlay (first-run onboarding + reopenable reference) ----
const RING_INFO = {
    min:        'The current minute within the hour',
    hr:         'The hour of the day',
    wday:       'The day of the week, Sunday to Saturday',
    day:        'The day of the month',
    month:      'The twelve months, with today marked',
    lunar:      'The lunar phase, new moon to full',
    seasons:    'Spring, summer, autumn and winter',
    quarters:   'The four calendar quarters',
    zodiac:     'The twelve zodiac signs',
    retrograde: 'When Mercury runs retrograde',
    events:     '2026 milestones, from eclipses to holidays',
    weather:    'Your next 24 hours of weather (live)',
    seismic:    'Earthquakes over the past week (live)',
    aurora:     'Geomagnetic activity, the Kp index (live)',
    solar:      'Solar wind speed through today (live)',
    asteroids:  'Near-earth asteroids this week (live)',
    world:      'Notable world and political events',
};

const ringGuide = document.getElementById('ringGuide');

function buildRingGuide() {
    const list = document.getElementById('guideList');
    if (!list) return;
    const theme = getThemeConfig();           // dots match the active theme
    list.innerHTML = rings.map(ring => {
        const color = getRingColor(ring, theme);
        const name = RING_NAMES[ring.id] || ring.id;
        const desc = RING_INFO[ring.id] || '';
        return `<li><span class="guide-dot" style="background:${color}"></span>` +
               `<span class="guide-text"><span class="guide-name">${name}</span>` +
               `<span class="guide-desc">${desc}</span></span></li>`;
    }).join('');
}

function openGuide() {
    if (!ringGuide) return;
    buildRingGuide();
    ringGuide.hidden = false;
    requestAnimationFrame(() => ringGuide.classList.add('visible'));
}
function closeGuide() {
    if (!ringGuide) return;
    ringGuide.classList.remove('visible');
    setTimeout(() => { ringGuide.hidden = true; }, 300);
}

const infoIcon = document.getElementById('infoIcon');
infoIcon.addEventListener('click', (e) => { e.preventDefault(); openGuide(); });
const guideCloseBtn = document.getElementById('guideClose');
if (guideCloseBtn) guideCloseBtn.addEventListener('click', closeGuide);
if (ringGuide) ringGuide.addEventListener('click', (e) => { if (e.target === ringGuide) closeGuide(); });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeGuide(); });

// Export Functionality
const exportButton = document.getElementById('exportButton');
exportButton.addEventListener('click', () => {
    const link = document.createElement('a');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    link.download = `cosmic-clock-${currentTheme}-${timestamp}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
});

// Toggle the live + space data rings (keeps the dial quiet when you want it).
const liveRingsToggle = document.getElementById('liveRingsToggle');
if (liveRingsToggle) {
    liveRingsToggle.addEventListener('click', () => {
        liveRingsVisible = !liveRingsVisible;
        liveRingsToggle.setAttribute('aria-pressed', String(liveRingsVisible));
        liveRingsToggle.classList.toggle('dimmed', !liveRingsVisible);
    });
}

// Keyboard navigation
window.addEventListener('keydown', (e) => {
    if (e.key === 't' || e.key === 'T') {
        const keys = Object.keys(themeConfigs);
        const currentIndex = keys.indexOf(currentTheme);
        const nextIndex = (currentIndex + 1) % keys.length;
        setTheme(keys[nextIndex]);
    } else if (e.key === 'i' || e.key === 'I' || e.key === '?') {
        openGuide();
    } else if (e.key === 'e' || e.key === 'E') {
        exportButton.click();
    }
});

initDynamicRings();

// Start Animation
requestAnimationFrame(draw);

// The ring guide stays reachable from the info button; it no longer interrupts
// on load (no first-run modal).
