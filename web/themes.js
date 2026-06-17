// Theme configurations for canvas rendering
const themeConfigs = {
    'theme-bio': {
        ringColors: { time: '#ef4444', calendar: '#10b981', celestial: '#f59e0b', events: '#3b82f6' },
        bgColor: '#050505',
        textColor: '#ffffff',
        textDim: 'rgba(255,255,255,0.5)',
        lineColor: 'rgba(255,255,255,0.3)',
        centerColor: '#ef4444',
        glowEnabled: true,
        shadowBlur: 15,
        ringStyle: 'glow', // glow, flat, beveled, soft
        ringOpacity: 0.12,
        activeOpacity: 1.0
    },
    'theme-glass': {
        ringColors: { time: '#60a5fa', calendar: '#34d399', celestial: '#fbbf24', events: '#a78bfa' },
        bgColor: '#1a1c2c',
        textColor: '#ffffff',
        textDim: 'rgba(255,255,255,0.4)',
        lineColor: 'rgba(255,255,255,0.2)',
        centerColor: '#60a5fa',
        glowEnabled: true,
        shadowBlur: 20,
        ringStyle: 'glow',
        ringOpacity: 0.08,
        activeOpacity: 0.9
    },
    'theme-glass-frost': {
        ringColors: { time: '#0984e3', calendar: '#00b894', celestial: '#fdcb6e', events: '#6c5ce7' },
        bgColor: '#dfe6e9',
        textColor: '#2d3436',
        textDim: 'rgba(45,52,54,0.5)',
        lineColor: 'rgba(45,52,54,0.2)',
        centerColor: '#0984e3',
        glowEnabled: false,
        shadowBlur: 8,
        ringStyle: 'soft',
        ringOpacity: 0.15,
        activeOpacity: 0.7
    },
    'theme-glass-aurora': {
        ringColors: { time: '#00d9ff', calendar: '#00ffa3', celestial: '#ff00ff', events: '#7c3aed' },
        bgColor: '#0f0f23',
        textColor: '#ffffff',
        textDim: 'rgba(255,255,255,0.5)',
        lineColor: 'rgba(0,217,255,0.3)',
        centerColor: '#00d9ff',
        glowEnabled: true,
        shadowBlur: 25,
        ringStyle: 'aurora',
        ringOpacity: 0.1,
        activeOpacity: 1.0
    },
    'theme-skeuo': {
        ringColors: {
            // Inner to outer: warm reds → cool teals (depth progression)
            min: '#ff5252',      // Bright red (innermost)
            hr: '#ff7b52',       // Coral
            wday: '#ffab52',     // Orange
            day: '#ffd152',      // Gold
            month: '#d4e157',    // Lime
            lunar: '#81c784',    // Soft green
            zodiac: '#4db6ac',   // Teal
            events: '#4fc3f7',   // Sky blue
            weather: '#7986cb',  // Indigo
            seismic: '#9575cd',  // Purple
            aurora: '#ba68c8'    // Orchid (outermost)
        },
        bgColor: '#1a1a1a',
        textColor: '#f0f0f0',
        textDim: 'rgba(240,240,240,0.6)',
        lineColor: 'rgba(255,255,255,0.2)',
        centerColor: '#ff5252',
        glowEnabled: false,
        shadowBlur: 0,
        ringStyle: 'beveled',
        ringOpacity: 0.25,
        activeOpacity: 1.0,
        bezelWidth: 3,
        bezelLight: 'rgba(255,255,255,0.4)',
        bezelDark: 'rgba(0,0,0,0.6)'
    },
    'theme-skeuo-brass': {
        ringColors: {
            // Brass/gold tones progressing to aged patina greens
            min: '#ffd700',      // Pure gold (innermost)
            hr: '#f4c430',       // Saffron gold
            wday: '#daa520',     // Goldenrod
            day: '#cd9b1d',      // Antique gold
            month: '#b8860b',    // Dark goldenrod
            lunar: '#9acd32',    // Yellow-green (patina start)
            zodiac: '#6b8e23',   // Olive drab
            events: '#556b2f',   // Dark olive
            weather: '#4682b4',  // Steel blue
            seismic: '#5f9ea0',  // Cadet blue
            aurora: '#20b2aa'    // Light sea green (outermost)
        },
        bgColor: '#1a1408',
        textColor: '#f4d794',
        textDim: 'rgba(244,215,148,0.6)',
        lineColor: 'rgba(255,215,0,0.25)',
        centerColor: '#ffd700',
        glowEnabled: true,
        shadowBlur: 15,
        ringStyle: 'beveled',
        ringOpacity: 0.28,
        activeOpacity: 1.0,
        bezelWidth: 3,
        bezelLight: 'rgba(255,215,0,0.5)',
        bezelDark: 'rgba(0,0,0,0.65)'
    },
    'theme-skeuo-chrome': {
        ringColors: {
            // Chrome blues/cyans → magentas (cool metallic spectrum)
            min: '#00bfff',      // Deep sky blue (innermost)
            hr: '#00ced1',       // Dark turquoise
            wday: '#40e0d0',     // Turquoise
            day: '#48d1cc',      // Medium turquoise
            month: '#7fffd4',    // Aquamarine
            lunar: '#98fb98',    // Pale green
            zodiac: '#dda0dd',   // Plum
            events: '#da70d6',   // Orchid
            weather: '#ba55d3',  // Medium orchid
            seismic: '#9932cc',  // Dark orchid
            aurora: '#8a2be2'    // Blue violet (outermost)
        },
        bgColor: '#12151a',
        textColor: '#e8ecf0',
        textDim: 'rgba(232,236,240,0.6)',
        lineColor: 'rgba(0,191,255,0.2)',
        centerColor: '#00bfff',
        glowEnabled: true,
        shadowBlur: 8,
        ringStyle: 'beveled',
        ringOpacity: 0.22,
        activeOpacity: 1.0,
        bezelWidth: 3,
        bezelLight: 'rgba(255,255,255,0.45)',
        bezelDark: 'rgba(0,0,0,0.55)'
    },
    'theme-skeuo-cockpit': {
        ringColors: {
            // CRT phosphor greens → warning ambers → alert reds
            min: '#39ff14',      // Neon green (innermost)
            hr: '#32cd32',       // Lime green
            wday: '#7fff00',     // Chartreuse
            day: '#adff2f',      // Green-yellow
            month: '#ffff00',    // Yellow
            lunar: '#ffd700',    // Gold
            zodiac: '#ffa500',   // Orange
            events: '#ff8c00',   // Dark orange
            weather: '#ff6347',  // Tomato
            seismic: '#ff4500',  // Orange-red
            aurora: '#dc143c'    // Crimson (outermost)
        },
        bgColor: '#0a0a08',
        textColor: '#39ff14',
        textDim: 'rgba(57,255,20,0.6)',
        lineColor: 'rgba(57,255,20,0.35)',
        centerColor: '#ff4500',
        glowEnabled: true,
        shadowBlur: 18,
        ringStyle: 'cockpit',
        ringOpacity: 0.18,
        activeOpacity: 1.0,
        bezelWidth: 2,
        bezelLight: 'rgba(57,255,20,0.4)',
        bezelDark: 'rgba(0,0,0,0.75)'
    },
    'theme-skeuo-bronze': {
        ringColors: {
            // Warm bronze → cool verdigris patina
            min: '#cd7f32',      // Bronze (innermost)
            hr: '#b87333',       // Copper
            wday: '#a0522d',     // Sienna
            day: '#8b4513',      // Saddle brown
            month: '#6b8e23',    // Olive
            lunar: '#556b2f',    // Dark olive
            zodiac: '#2e8b57',   // Sea green
            events: '#20b2aa',   // Light sea green
            weather: '#5f9ea0',  // Cadet blue
            seismic: '#4682b4',  // Steel blue
            aurora: '#6495ed'    // Cornflower (outermost)
        },
        bgColor: '#151210',
        textColor: '#deb887',
        textDim: 'rgba(222,184,135,0.6)',
        lineColor: 'rgba(205,127,50,0.25)',
        centerColor: '#cd7f32',
        glowEnabled: true,
        shadowBlur: 12,
        ringStyle: 'beveled',
        ringOpacity: 0.26,
        activeOpacity: 1.0,
        bezelWidth: 4,
        bezelLight: 'rgba(222,184,135,0.5)',
        bezelDark: 'rgba(0,0,0,0.6)'
    },
    'theme-skeuo-copper': {
        ringColors: {
            // Polished copper → oxidized teal
            min: '#ff7f50',      // Coral/copper (innermost)
            hr: '#e9967a',       // Dark salmon
            wday: '#f4a460',     // Sandy brown
            day: '#deb887',      // Burlywood
            month: '#d2b48c',    // Tan
            lunar: '#8fbc8f',    // Dark sea green
            zodiac: '#66cdaa',   // Medium aquamarine
            events: '#20b2aa',   // Light sea green
            weather: '#5f9ea0',  // Cadet blue
            seismic: '#4682b4',  // Steel blue
            aurora: '#6495ed'    // Cornflower (outermost)
        },
        bgColor: '#18100e',
        textColor: '#f4a460',
        textDim: 'rgba(244,164,96,0.6)',
        lineColor: 'rgba(255,127,80,0.25)',
        centerColor: '#ff7f50',
        glowEnabled: true,
        shadowBlur: 20,
        ringStyle: 'beveled',
        ringOpacity: 0.24,
        activeOpacity: 1.0,
        bezelWidth: 3,
        bezelLight: 'rgba(255,160,122,0.5)',
        bezelDark: 'rgba(0,0,0,0.55)'
    },
    'theme-skeuo-titanium': {
        ringColors: {
            // Cool grays → soft pastels (industrial elegance)
            min: '#778899',      // Light slate gray (innermost)
            hr: '#708090',       // Slate gray
            wday: '#87ceeb',     // Sky blue
            day: '#b0c4de',      // Light steel blue
            month: '#add8e6',    // Light blue
            lunar: '#e0ffff',    // Light cyan
            zodiac: '#afeeee',   // Pale turquoise
            events: '#98fb98',   // Pale green
            weather: '#dda0dd',  // Plum
            seismic: '#d8bfd8',  // Thistle
            aurora: '#e6e6fa'    // Lavender (outermost)
        },
        bgColor: '#101418',
        textColor: '#d3d3d3',
        textDim: 'rgba(211,211,211,0.6)',
        lineColor: 'rgba(135,206,235,0.2)',
        centerColor: '#87ceeb',
        glowEnabled: false,
        shadowBlur: 0,
        ringStyle: 'beveled',
        ringOpacity: 0.22,
        activeOpacity: 1.0,
        bezelWidth: 2,
        bezelLight: 'rgba(211,211,211,0.35)',
        bezelDark: 'rgba(0,0,0,0.55)'
    },
    'theme-skeuo-rosegold': {
        ringColors: {
            // Warm rose → soft lavender (romantic gradient)
            min: '#ff69b4',      // Hot pink (innermost)
            hr: '#ffb6c1',       // Light pink
            wday: '#ffc0cb',     // Pink
            day: '#f0e68c',      // Khaki
            month: '#ffe4b5',    // Moccasin
            lunar: '#ffdab9',    // Peach puff
            zodiac: '#e6e6fa',   // Lavender
            events: '#dda0dd',   // Plum
            weather: '#d8bfd8',  // Thistle
            seismic: '#c9a0dc',  // Wisteria
            aurora: '#9370db'    // Medium purple (outermost)
        },
        bgColor: '#1a1214',
        textColor: '#ffc0cb',
        textDim: 'rgba(255,192,203,0.6)',
        lineColor: 'rgba(255,182,193,0.25)',
        centerColor: '#ff69b4',
        glowEnabled: true,
        shadowBlur: 14,
        ringStyle: 'beveled',
        ringOpacity: 0.24,
        activeOpacity: 1.0,
        bezelWidth: 2,
        bezelLight: 'rgba(255,192,203,0.45)',
        bezelDark: 'rgba(0,0,0,0.5)'
    },
    'theme-skeuo-gunmetal': {
        ringColors: {
            // Military tactical: muted with strategic accent colors
            min: '#dc143c',      // Crimson (innermost - alert)
            hr: '#cd5c5c',       // Indian red
            wday: '#808080',     // Gray
            day: '#696969',      // Dim gray
            month: '#556b2f',    // Dark olive green
            lunar: '#6b8e23',    // Olive drab
            zodiac: '#8fbc8f',   // Dark sea green
            events: '#4682b4',   // Steel blue
            weather: '#5f9ea0',  // Cadet blue
            seismic: '#708090',  // Slate gray
            aurora: '#778899'    // Light slate gray (outermost)
        },
        bgColor: '#0e1012',
        textColor: '#a9a9a9',
        textDim: 'rgba(169,169,169,0.6)',
        lineColor: 'rgba(169,169,169,0.15)',
        centerColor: '#dc143c',
        glowEnabled: false,
        shadowBlur: 0,
        ringStyle: 'beveled',
        ringOpacity: 0.24,
        activeOpacity: 1.0,
        bezelWidth: 4,
        bezelLight: 'rgba(169,169,169,0.25)',
        bezelDark: 'rgba(0,0,0,0.7)'
    },
    'theme-skeuo-platinum': {
        ringColors: {
            // Premium light theme: rich jewel tones on white
            min: '#4169e1',      // Royal blue (innermost)
            hr: '#6495ed',       // Cornflower blue
            wday: '#4682b4',     // Steel blue
            day: '#5f9ea0',      // Cadet blue
            month: '#2e8b57',    // Sea green
            lunar: '#3cb371',    // Medium sea green
            zodiac: '#9acd32',   // Yellow-green
            events: '#daa520',   // Goldenrod
            weather: '#cd853f',  // Peru
            seismic: '#bc8f8f',  // Rosy brown
            aurora: '#9932cc'    // Dark orchid (outermost)
        },
        bgColor: '#f5f5f5',
        textColor: '#2f4f4f',
        textDim: 'rgba(47,79,79,0.6)',
        lineColor: 'rgba(65,105,225,0.2)',
        centerColor: '#4169e1',
        glowEnabled: false,
        shadowBlur: 0,
        ringStyle: 'beveled',
        ringOpacity: 0.3,
        activeOpacity: 0.9,
        bezelWidth: 2,
        bezelLight: 'rgba(255,255,255,0.9)',
        bezelDark: 'rgba(0,0,0,0.2)'
    },
    'theme-skeuo-obsidian': {
        ringColors: {
            // Deep volcanic: purples/magentas glowing from darkness
            min: '#9400d3',      // Dark violet (innermost)
            hr: '#8b008b',       // Dark magenta
            wday: '#800080',     // Purple
            day: '#9932cc',      // Dark orchid
            month: '#ba55d3',    // Medium orchid
            lunar: '#da70d6',    // Orchid
            zodiac: '#ee82ee',   // Violet
            events: '#ff00ff',   // Magenta
            weather: '#00ced1',  // Dark turquoise
            seismic: '#00bfff',  // Deep sky blue
            aurora: '#7fffd4'    // Aquamarine (outermost)
        },
        bgColor: '#080808',
        textColor: '#e6e6fa',
        textDim: 'rgba(230,230,250,0.6)',
        lineColor: 'rgba(148,0,211,0.25)',
        centerColor: '#9400d3',
        glowEnabled: true,
        shadowBlur: 25,
        ringStyle: 'beveled',
        ringOpacity: 0.2,
        activeOpacity: 1.0,
        bezelWidth: 2,
        bezelLight: 'rgba(230,230,250,0.2)',
        bezelDark: 'rgba(0,0,0,0.75)'
    },
    'theme-skeuo-amber': {
        ringColors: {
            // Fossilized amber: warm yellows → deep browns → greens
            min: '#ffbf00',      // Amber (innermost)
            hr: '#ff8c00',       // Dark orange
            wday: '#ff7f00',     // Orange
            day: '#ff6600',      // Safety orange
            month: '#cc5500',    // Burnt orange
            lunar: '#8b4513',    // Saddle brown
            zodiac: '#556b2f',   // Dark olive
            events: '#6b8e23',   // Olive drab
            weather: '#228b22',  // Forest green
            seismic: '#2e8b57',  // Sea green
            aurora: '#20b2aa'    // Light sea green (outermost)
        },
        bgColor: '#141008',
        textColor: '#ffd700',
        textDim: 'rgba(255,215,0,0.6)',
        lineColor: 'rgba(255,140,0,0.3)',
        centerColor: '#ff8c00',
        glowEnabled: true,
        shadowBlur: 22,
        ringStyle: 'beveled',
        ringOpacity: 0.24,
        activeOpacity: 1.0,
        bezelWidth: 3,
        bezelLight: 'rgba(255,215,0,0.55)',
        bezelDark: 'rgba(0,0,0,0.55)'
    },
    'theme-skeuo-jade': {
        ringColors: {
            // Jade spectrum: emeralds → teals → deep ocean
            min: '#00ff7f',      // Spring green (innermost)
            hr: '#00fa9a',       // Medium spring green
            wday: '#3cb371',     // Medium sea green
            day: '#2e8b57',      // Sea green
            month: '#20b2aa',    // Light sea green
            lunar: '#48d1cc',    // Medium turquoise
            zodiac: '#40e0d0',   // Turquoise
            events: '#00ced1',   // Dark turquoise
            weather: '#5f9ea0',  // Cadet blue
            seismic: '#4682b4',  // Steel blue
            aurora: '#6495ed'    // Cornflower (outermost)
        },
        bgColor: '#080f0c',
        textColor: '#98fb98',
        textDim: 'rgba(152,251,152,0.6)',
        lineColor: 'rgba(0,250,154,0.25)',
        centerColor: '#00fa9a',
        glowEnabled: true,
        shadowBlur: 15,
        ringStyle: 'beveled',
        ringOpacity: 0.22,
        activeOpacity: 1.0,
        bezelWidth: 3,
        bezelLight: 'rgba(152,251,152,0.45)',
        bezelDark: 'rgba(0,0,0,0.6)'
    },
    'theme-skeuo-onyx': {
        ringColors: {
            // Precious stones on black: gold → silver → ruby → sapphire
            min: '#ffd700',      // Gold (innermost)
            hr: '#daa520',       // Goldenrod
            wday: '#c0c0c0',     // Silver
            day: '#a9a9a9',      // Dark gray
            month: '#dc143c',    // Crimson
            lunar: '#b22222',    // Fire brick
            zodiac: '#8b0000',   // Dark red
            events: '#00bfff',   // Deep sky blue
            weather: '#1e90ff',  // Dodger blue
            seismic: '#4169e1',  // Royal blue
            aurora: '#00ffff'    // Cyan (outermost)
        },
        bgColor: '#050505',
        textColor: '#ffd700',
        textDim: 'rgba(255,215,0,0.6)',
        lineColor: 'rgba(255,215,0,0.3)',
        centerColor: '#ffd700',
        glowEnabled: true,
        shadowBlur: 18,
        ringStyle: 'beveled',
        ringOpacity: 0.2,
        activeOpacity: 1.0,
        bezelWidth: 3,
        bezelLight: 'rgba(255,215,0,0.45)',
        bezelDark: 'rgba(0,0,0,0.7)'
    },
    'theme-swiss': {
        ringColors: { time: '#d52b1e', calendar: '#000000', celestial: '#d52b1e', events: '#000000' },
        bgColor: '#f0f0f0',
        textColor: '#000000',
        textDim: 'rgba(0,0,0,0.5)',
        lineColor: 'rgba(0,0,0,0.2)',
        centerColor: '#d52b1e',
        glowEnabled: false,
        shadowBlur: 0,
        ringStyle: 'flat',
        ringOpacity: 0.15,
        activeOpacity: 1.0
    },
    'theme-swiss-railway': {
        ringColors: { time: '#ff0000', calendar: '#000000', celestial: '#000000', events: '#ff0000' },
        bgColor: '#ffffff',
        textColor: '#000000',
        textDim: 'rgba(0,0,0,0.4)',
        lineColor: 'rgba(0,0,0,0.15)',
        centerColor: '#ff0000',
        glowEnabled: false,
        shadowBlur: 0,
        ringStyle: 'flat',
        ringOpacity: 0.1,
        activeOpacity: 1.0,
        secondHand: true
    },
    'theme-swiss-poster': {
        ringColors: { time: '#ff3b30', calendar: '#ffffff', celestial: '#ff3b30', events: '#ffffff' },
        bgColor: '#1a1a1a',
        textColor: '#ffffff',
        textDim: 'rgba(255,255,255,0.5)',
        lineColor: 'rgba(255,59,48,0.4)',
        centerColor: '#ff3b30',
        glowEnabled: true,
        shadowBlur: 10,
        ringStyle: 'bold',
        ringOpacity: 0.15,
        activeOpacity: 1.0
    },
    'theme-neu': {
        ringColors: { time: '#6d5dfc', calendar: '#a3b1c6', celestial: '#6d5dfc', events: '#a3b1c6' },
        bgColor: '#e0e5ec',
        textColor: '#444444',
        textDim: 'rgba(68,68,68,0.5)',
        lineColor: 'rgba(68,68,68,0.15)',
        centerColor: '#6d5dfc',
        glowEnabled: false,
        shadowBlur: 0,
        ringStyle: 'neumorphic',
        ringOpacity: 0.2,
        activeOpacity: 0.8,
        neuLightShadow: 'rgba(255,255,255,0.7)',
        neuDarkShadow: 'rgba(163,177,198,0.7)'
    },
    'theme-neu-light': {
        ringColors: { time: '#6d5dfc', calendar: '#7f8c8d', celestial: '#9b59b6', events: '#3498db' },
        bgColor: '#e0e5ec',
        textColor: '#444444',
        textDim: 'rgba(68,68,68,0.5)',
        lineColor: 'rgba(68,68,68,0.1)',
        centerColor: '#6d5dfc',
        glowEnabled: false,
        shadowBlur: 0,
        ringStyle: 'neumorphic',
        ringOpacity: 0.25,
        activeOpacity: 0.85,
        neuLightShadow: 'rgba(255,255,255,0.8)',
        neuDarkShadow: 'rgba(163,177,198,0.6)'
    },
    'theme-neu-dark': {
        ringColors: { time: '#7c6aef', calendar: '#5a5a6e', celestial: '#9b7aef', events: '#6a6aef' },
        bgColor: '#2d2d3a',
        textColor: '#e0e0e0',
        textDim: 'rgba(224,224,224,0.5)',
        lineColor: 'rgba(224,224,224,0.1)',
        centerColor: '#7c6aef',
        glowEnabled: false,
        shadowBlur: 0,
        ringStyle: 'neumorphic-dark',
        ringOpacity: 0.2,
        activeOpacity: 0.9,
        neuLightShadow: 'rgba(60,60,80,0.5)',
        neuDarkShadow: 'rgba(0,0,0,0.6)'
    },

    // ========================================
    // NEW DESIGN STYLE THEMES
    // ========================================

    // --- ART DECO: 1920s glamour, geometric elegance ---
    'theme-artdeco': {
        ringColors: {
            min: '#d4af37',      // Gold (innermost)
            hr: '#c5a028',       // Dark gold
            wday: '#b8860b',     // Dark goldenrod
            day: '#ffd700',      // Bright gold
            month: '#daa520',    // Goldenrod
            lunar: '#f0e68c',    // Khaki
            zodiac: '#ffe4b5',   // Moccasin
            events: '#cd853f',   // Peru
            weather: '#8b4513',  // Saddle brown
            seismic: '#a0522d',  // Sienna
            aurora: '#d2691e'    // Chocolate (outermost)
        },
        bgColor: '#0a0a0a',
        textColor: '#d4af37',
        textDim: 'rgba(212,175,55,0.5)',
        lineColor: 'rgba(212,175,55,0.4)',
        centerColor: '#d4af37',
        glowEnabled: true,
        shadowBlur: 12,
        ringStyle: 'artdeco',
        ringOpacity: 0.18,
        activeOpacity: 1.0,
        bezelWidth: 2,
        bezelLight: 'rgba(255,215,0,0.6)',
        bezelDark: 'rgba(0,0,0,0.8)'
    },

    // --- SYNTHWAVE/CYBERPUNK: 80s retro-futuristic neon ---
    'theme-synthwave': {
        ringColors: {
            min: '#ff00ff',      // Magenta (innermost)
            hr: '#ff1493',       // Deep pink
            wday: '#ff69b4',     // Hot pink
            day: '#da70d6',      // Orchid
            month: '#00ffff',    // Cyan
            lunar: '#00ced1',    // Dark turquoise
            zodiac: '#7b68ee',   // Medium slate blue
            events: '#9370db',   // Medium purple
            weather: '#4169e1',  // Royal blue
            seismic: '#0000ff',  // Blue
            aurora: '#8a2be2'    // Blue violet (outermost)
        },
        bgColor: '#0d001a',
        textColor: '#ff00ff',
        textDim: 'rgba(255,0,255,0.5)',
        lineColor: 'rgba(0,255,255,0.4)',
        centerColor: '#00ffff',
        glowEnabled: true,
        shadowBlur: 30,
        ringStyle: 'synthwave',
        ringOpacity: 0.15,
        activeOpacity: 1.0
    },

    // --- BRUTALIST: Raw concrete, exposed structure ---
    'theme-brutalist': {
        ringColors: {
            min: '#808080',      // Gray (innermost)
            hr: '#6b6b6b',       // Darker gray
            wday: '#555555',     // Even darker
            day: '#3d3d3d',      // Charcoal
            month: '#2a2a2a',    // Near black
            lunar: '#a0a0a0',    // Light gray
            zodiac: '#b0b0b0',   // Lighter gray
            events: '#c8c8c8',   // Very light gray
            weather: '#d8d8d8',  // Almost white
            seismic: '#e8e8e8',  // Near white
            aurora: '#f0f0f0'    // White (outermost)
        },
        bgColor: '#1a1a1a',
        textColor: '#ffffff',
        textDim: 'rgba(255,255,255,0.4)',
        lineColor: 'rgba(255,255,255,0.2)',
        centerColor: '#ffffff',
        glowEnabled: false,
        shadowBlur: 0,
        ringStyle: 'brutalist',
        ringOpacity: 0.35,
        activeOpacity: 0.9
    },

    // --- WABI-SABI: Japanese minimalist, natural imperfection ---
    'theme-wabisabi': {
        ringColors: {
            min: '#8b7355',      // Tan/earth (innermost)
            hr: '#a89078',       // Warm stone
            wday: '#c4b7a6',     // Light stone
            day: '#d4c8b8',      // Pale stone
            month: '#e8ddd0',    // Cream
            lunar: '#6b8e6b',    // Moss green
            zodiac: '#7a9a7a',   // Sage
            events: '#4a7c59',   // Forest
            weather: '#536b53',  // Dark sage
            seismic: '#8b8589',  // Dusty mauve
            aurora: '#a69f9a'    // Warm gray (outermost)
        },
        bgColor: '#faf8f5',
        textColor: '#4a4a4a',
        textDim: 'rgba(74,74,74,0.4)',
        lineColor: 'rgba(139,115,85,0.3)',
        centerColor: '#8b7355',
        glowEnabled: false,
        shadowBlur: 0,
        ringStyle: 'wabisabi',
        ringOpacity: 0.3,
        activeOpacity: 0.75
    },

    // --- RETRO TERMINAL: Classic phosphor CRT ---
    'theme-terminal': {
        ringColors: {
            min: '#00ff00',      // Bright green (innermost)
            hr: '#00dd00',       // Medium green
            wday: '#00bb00',     // Darker green
            day: '#009900',      // Even darker
            month: '#007700',    // Dark green
            lunar: '#33ff33',    // Light green
            zodiac: '#66ff66',   // Lighter green
            events: '#99ff99',   // Very light green
            weather: '#ccffcc',  // Pale green
            seismic: '#22ee22',  // Bright
            aurora: '#11dd11'    // Outermost
        },
        bgColor: '#0a0f0a',
        textColor: '#00ff00',
        textDim: 'rgba(0,255,0,0.4)',
        lineColor: 'rgba(0,255,0,0.5)',
        centerColor: '#00ff00',
        glowEnabled: true,
        shadowBlur: 8,
        ringStyle: 'terminal',
        ringOpacity: 0.12,
        activeOpacity: 1.0
    }
};
