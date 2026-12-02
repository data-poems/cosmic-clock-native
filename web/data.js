// 2026 edition: event dates and Mercury retrograde windows are fixed to 2026.
// Event type colors
const eventColors = {
    meteor: '#a855f7',      // Purple
    eclipse: '#ef4444',     // Red
    equinox: '#22c55e',     // Green
    solstice: '#f59e0b',    // Amber
    lunar: '#e0e7ff',       // Light blue
    olympics: '#0ea5e9',    // Sky blue
    worldcup: '#10b981',    // Emerald
    sports: '#6366f1',      // Indigo
    holiday: '#ec4899',     // Pink
    political: '#64748b',   // Slate
};

const defaultLocation = {
    name: 'New York, NY',
    latitude: 40.7128,
    longitude: -74.0060
};

// Expanded events database
const eventsData = {
    astronomical: [
        { date: new Date(2026, 0, 3), name: "Quadrantids Meteor Shower Peak", type: 'meteor' },
        { date: new Date(2026, 0, 3), name: "Full Moon (Wolf Moon)", type: 'lunar' },
        { date: new Date(2026, 1, 17), name: "Annular Solar Eclipse", type: 'eclipse' },
        { date: new Date(2026, 2, 3), name: "Total Lunar Eclipse (Blood Moon)", type: 'eclipse' },
        { date: new Date(2026, 2, 20), name: "Spring Equinox", type: 'equinox' },
        { date: new Date(2026, 3, 22), name: "Lyrids Meteor Shower Peak", type: 'meteor' },
        { date: new Date(2026, 4, 6), name: "Eta Aquariids Meteor Shower", type: 'meteor' },
        { date: new Date(2026, 5, 21), name: "Summer Solstice", type: 'solstice' },
        { date: new Date(2026, 7, 12), name: "Perseids Meteor Shower Peak", type: 'meteor' },
        { date: new Date(2026, 7, 12), name: "Total Solar Eclipse", type: 'eclipse' },
        { date: new Date(2026, 7, 28), name: "Partial Lunar Eclipse", type: 'eclipse' },
        { date: new Date(2026, 8, 22), name: "Autumn Equinox", type: 'equinox' },
        { date: new Date(2026, 9, 21), name: "Orionids Meteor Shower Peak", type: 'meteor' },
        { date: new Date(2026, 10, 17), name: "Leonids Meteor Shower Peak", type: 'meteor' },
        { date: new Date(2026, 11, 13), name: "Geminids Meteor Shower Peak", type: 'meteor' },
        { date: new Date(2026, 11, 21), name: "Winter Solstice", type: 'solstice' },
    ],
    sports: [
        { date: new Date(2026, 1, 6), name: "Winter Olympics Opening (Milan)", type: 'olympics' },
        { date: new Date(2026, 1, 8), name: "Super Bowl LX", type: 'sports' },
        { date: new Date(2026, 3, 6), name: "The Masters Golf", type: 'sports' },
        { date: new Date(2026, 5, 11), name: "FIFA World Cup Opening (USA)", type: 'worldcup' },
        { date: new Date(2026, 5, 29), name: "Wimbledon Begins", type: 'sports' },
        { date: new Date(2026, 6, 19), name: "FIFA World Cup Final", type: 'worldcup' },
        { date: new Date(2026, 9, 1), name: "MLB World Series", type: 'sports' },
    ],
    cultural: [
        { date: new Date(2026, 0, 1), name: "New Year's Day", type: 'holiday' },
        { date: new Date(2026, 0, 19), name: "Martin Luther King Jr. Day", type: 'holiday' },
        { date: new Date(2026, 0, 26), name: "Australia Day", type: 'holiday' },
        { date: new Date(2026, 1, 17), name: "Chinese New Year (Horse)", type: 'holiday' },
        { date: new Date(2026, 1, 14), name: "Valentine's Day", type: 'holiday' },
        { date: new Date(2026, 2, 17), name: "St. Patrick's Day", type: 'holiday' },
        { date: new Date(2026, 3, 5), name: "Easter Sunday", type: 'holiday' },
        { date: new Date(2026, 3, 22), name: "Earth Day", type: 'holiday' },
        { date: new Date(2026, 4, 5), name: "Cinco de Mayo", type: 'holiday' },
        { date: new Date(2026, 4, 10), name: "Mother's Day (US)", type: 'holiday' },
        { date: new Date(2026, 4, 25), name: "Memorial Day", type: 'holiday' },
        { date: new Date(2026, 5, 21), name: "Father's Day (US)", type: 'holiday' },
        { date: new Date(2026, 6, 1), name: "Canada Day", type: 'holiday' },
        { date: new Date(2026, 6, 4), name: "US Independence Day", type: 'holiday' },
        { date: new Date(2026, 6, 14), name: "Bastille Day", type: 'holiday' },
        { date: new Date(2026, 8, 7), name: "Labor Day (US)", type: 'holiday' },
        { date: new Date(2026, 9, 12), name: "Columbus Day", type: 'holiday' },
        { date: new Date(2026, 9, 31), name: "Halloween", type: 'holiday' },
        { date: new Date(2026, 10, 3), name: "US Midterm Elections", type: 'political' },
        { date: new Date(2026, 10, 11), name: "Veterans Day", type: 'holiday' },
        { date: new Date(2026, 10, 26), name: "Thanksgiving (US)", type: 'holiday' },
        { date: new Date(2026, 11, 25), name: "Christmas Day", type: 'holiday' },
        { date: new Date(2026, 11, 31), name: "New Year's Eve", type: 'holiday' },
    ]
};

// Flatten for rendering
const allEvents = [
    ...eventsData.astronomical,
    ...eventsData.sports,
    ...eventsData.cultural
].sort((a,b) => a.date - b.date);

// Accurate zodiac constellation data
const zodiacData = [
    {
        name: "Aries", start: 80,
        stars: [[0.3,0.2],[0.5,0.35],[0.7,0.5],[0.65,0.7]],
        lines: [[0,1],[1,2],[2,3]]
    },
    {
        name: "Taurus", start: 110,
        stars: [[0.15,0.4],[0.3,0.45],[0.45,0.5],[0.6,0.45],[0.75,0.35],[0.5,0.6],[0.55,0.75]],
        lines: [[0,1],[1,2],[2,3],[3,4],[2,5],[5,6]]
    },
    {
        name: "Gemini", start: 141,
        stars: [[0.25,0.15],[0.35,0.3],[0.3,0.5],[0.25,0.7],[0.75,0.15],[0.65,0.3],[0.7,0.5],[0.75,0.7]],
        lines: [[0,1],[1,2],[2,3],[4,5],[5,6],[6,7],[1,5]]
    },
    {
        name: "Cancer", start: 172,
        stars: [[0.3,0.3],[0.45,0.45],[0.55,0.45],[0.7,0.3],[0.5,0.65]],
        lines: [[0,1],[1,2],[2,3],[1,4],[2,4]]
    },
    {
        name: "Leo", start: 204,
        stars: [[0.2,0.35],[0.35,0.2],[0.5,0.25],[0.65,0.35],[0.7,0.5],[0.55,0.65],[0.4,0.6],[0.3,0.5]],
        lines: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,0]]
    },
    {
        name: "Virgo", start: 235,
        stars: [[0.2,0.3],[0.35,0.4],[0.5,0.35],[0.65,0.25],[0.55,0.55],[0.7,0.7],[0.4,0.65]],
        lines: [[0,1],[1,2],[2,3],[2,4],[4,5],[4,6],[1,6]]
    },
    {
        name: "Libra", start: 266,
        stars: [[0.3,0.3],[0.5,0.4],[0.7,0.3],[0.35,0.65],[0.65,0.65]],
        lines: [[0,1],[1,2],[0,3],[2,4],[3,4]]
    },
    {
        name: "Scorpio", start: 297,
        stars: [[0.15,0.4],[0.25,0.5],[0.4,0.55],[0.55,0.5],[0.7,0.45],[0.8,0.35],[0.85,0.5],[0.75,0.6]],
        lines: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7]]
    },
    {
        name: "Sagittarius", start: 327,
        stars: [[0.3,0.7],[0.4,0.5],[0.5,0.55],[0.6,0.45],[0.7,0.3],[0.55,0.35],[0.45,0.4]],
        lines: [[0,1],[1,2],[2,3],[3,4],[3,5],[5,6],[6,1]]
    },
    {
        name: "Capricorn", start: 356,
        stars: [[0.2,0.35],[0.35,0.3],[0.55,0.35],[0.7,0.45],[0.75,0.6],[0.55,0.7],[0.35,0.6]],
        lines: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,0]]
    },
    {
        name: "Aquarius", start: 20,
        stars: [[0.2,0.3],[0.35,0.35],[0.5,0.4],[0.65,0.35],[0.8,0.4],[0.45,0.55],[0.55,0.65],[0.65,0.75]],
        lines: [[0,1],[1,2],[2,3],[3,4],[2,5],[5,6],[6,7]]
    },
    {
        name: "Pisces", start: 50,
        stars: [[0.15,0.5],[0.3,0.4],[0.45,0.45],[0.55,0.5],[0.7,0.55],[0.8,0.45],[0.5,0.65]],
        lines: [[0,1],[1,2],[2,3],[3,4],[4,5],[2,6],[3,6]]
    }
].sort((a,b) => a.start - b.start);

// Seasons data (Northern Hemisphere, day of year boundaries)
const seasonsData = [
    { name: 'Winter', start: 0, end: 79, color: '#60a5fa' },      // Jan 1 - Mar 19
    { name: 'Spring', start: 79, end: 172, color: '#4ade80' },    // Mar 20 - Jun 20
    { name: 'Summer', start: 172, end: 266, color: '#fbbf24' },   // Jun 21 - Sep 22
    { name: 'Autumn', start: 266, end: 355, color: '#f97316' },   // Sep 23 - Dec 20
    { name: 'Winter', start: 355, end: 365, color: '#60a5fa' }    // Dec 21 - Dec 31
];

// Quarters data (calendar quarters)
const quartersData = [
    { name: 'Q1', start: 0, end: 90, color: '#8b5cf6' },
    { name: 'Q2', start: 90, end: 181, color: '#06b6d4' },
    { name: 'Q3', start: 181, end: 273, color: '#84cc16' },
    { name: 'Q4', start: 273, end: 365, color: '#f43f5e' }
];

// Mercury Retrograde periods for 2026
const mercuryRetrogradeData = [
    { start: 56, end: 79, name: 'Feb 26 - Mar 20' },     // Verified 2026 ephemeris
    { start: 180, end: 204, name: 'Jun 29 - Jul 23' },
    { start: 297, end: 317, name: 'Oct 24 - Nov 13' },
];

// Major world / geopolitical events — the outermost ring.
// CURATED: only verifiable, dated events go here. Never invent conflict or
// political claims. Seeded with confirmed scheduled items; the GDELT live feed
// (added separately) augments this with recent headlines in the elapsed arc.
// Schema: { date, name, type: 'election'|'summit'|'conflict'|'headline', location? }
const worldEventsData = [
    { date: new Date(2026, 10, 3), name: "US Midterm Elections", type: 'election', location: 'United States' },
];

// Marker color per world-event type
const worldEventColors = {
    election: '#38bdf8',   // sky blue
    summit:   '#a78bfa',   // violet
    conflict: '#ef4444',   // red
    headline: '#fbbf24',   // amber
};

const rings = [
    { id: 'min', divisions: 60, r: 0.14, w: 10, color: '#ef4444', static: true },
    { id: 'hr',  divisions: 24, r: 0.19, w: 12, color: '#ef4444', static: true },
    { id: 'wday', divisions: 7, r: 0.26, w: 16, color: '#10b981', labels: ['SUN','MON','TUE','WED','THU','FRI','SAT'] },
    { id: 'day',  divisions: 31, r: 0.31, w: 12, color: '#10b981' },
    { id: 'month', divisions: 12, r: 0.37, w: 20, color: '#10b981', labels: ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'] },
    { id: 'lunar', divisions: 29, r: 0.44, w: 16, color: '#f59e0b', type: 'lunar' },
    { id: 'seasons', divisions: 4, r: 0.50, w: 14, color: '#22c55e', type: 'seasons' },
    { id: 'quarters', divisions: 4, r: 0.55, w: 12, color: '#8b5cf6', type: 'quarters' },
    { id: 'zodiac', divisions: 12, r: 0.62, w: 45, color: '#f59e0b', type: 'zodiac' },
    { id: 'retrograde', divisions: 365, r: 0.72, w: 8, color: '#ec4899', type: 'retrograde' },
    { id: 'events', divisions: 365, r: 0.77, w: 8, color: '#3b82f6', type: 'events' },
    { id: 'weather', divisions: 365, r: 0.80, w: 8, color: '#38bdf8', type: 'weather' },
    { id: 'seismic', divisions: 365, r: 0.84, w: 8, color: '#f97316', type: 'seismic' },
    { id: 'aurora', divisions: 365, r: 0.87, w: 8, color: '#10b981', type: 'aurora' },
    { id: 'solar', divisions: 365, r: 0.90, w: 8, color: '#fde68a', type: 'solar' },
    { id: 'asteroids', divisions: 365, r: 0.93, w: 8, color: '#a78bfa', type: 'asteroids' },
    { id: 'world', divisions: 365, r: 0.97, w: 7, color: '#dc2626', type: 'world' }
];

function getMoonPhase(date) {
    const knownNewMoon = new Date(2026, 0, 18).getTime();
    const now = date.getTime();
    const diffDays = (now - knownNewMoon) / (1000 * 60 * 60 * 24);
    const cycle = 29.53059;
    let phase = (diffDays % cycle) / cycle;
    if (phase < 0) phase += 1;
    return phase;
}
