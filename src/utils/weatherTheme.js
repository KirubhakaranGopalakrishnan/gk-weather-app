// Maps OpenWeatherMap's "main" condition (+ day/night) to a fully-formed
// set of Tailwind classes. Every value below is a COMPLETE class string,
// never built with template-literal concatenation — Tailwind's v4 scanner
// finds classes by reading raw file text, so a class only "exists" for it
// if it appears whole, in one piece, somewhere in the source.
const THEMES = {
  night: {
    label: 'Clear night',
    gradient: 'from-slate-950 via-indigo-950 to-slate-900',
    accentText: 'text-amber-200',
    accentBg: 'bg-amber-300',
    accentBgHover: 'hover:bg-amber-200',
    ring: 'focus:ring-amber-300/70',
  },
  clear: {
    label: 'Clear sky',
    gradient: 'from-sky-400 via-sky-500 to-blue-600',
    accentText: 'text-amber-100',
    accentBg: 'bg-amber-300',
    accentBgHover: 'hover:bg-amber-200',
    ring: 'focus:ring-amber-200/80',
  },
  clouds: {
    label: 'Cloudy',
    gradient: 'from-slate-500 via-slate-600 to-slate-700',
    accentText: 'text-sky-100',
    accentBg: 'bg-sky-300',
    accentBgHover: 'hover:bg-sky-200',
    ring: 'focus:ring-sky-200/70',
  },
  rain: {
    label: 'Rainy',
    gradient: 'from-slate-700 via-blue-900 to-slate-900',
    accentText: 'text-sky-200',
    accentBg: 'bg-sky-400',
    accentBgHover: 'hover:bg-sky-300',
    ring: 'focus:ring-sky-300/70',
  },
  drizzle: {
    label: 'Drizzle',
    gradient: 'from-slate-600 via-blue-800 to-slate-800',
    accentText: 'text-sky-200',
    accentBg: 'bg-sky-400',
    accentBgHover: 'hover:bg-sky-300',
    ring: 'focus:ring-sky-300/70',
  },
  thunderstorm: {
    label: 'Storm',
    gradient: 'from-slate-900 via-purple-950 to-slate-950',
    accentText: 'text-violet-200',
    accentBg: 'bg-violet-400',
    accentBgHover: 'hover:bg-violet-300',
    ring: 'focus:ring-violet-300/70',
  },
  snow: {
    label: 'Snow',
    gradient: 'from-slate-100 via-blue-100 to-slate-200',
    accentText: 'text-blue-700',
    accentBg: 'bg-blue-500',
    accentBgHover: 'hover:bg-blue-400',
    ring: 'focus:ring-blue-400/70',
  },
  mist: {
    label: 'Misty',
    gradient: 'from-slate-400 via-slate-500 to-slate-600',
    accentText: 'text-slate-100',
    accentBg: 'bg-slate-300',
    accentBgHover: 'hover:bg-slate-200',
    ring: 'focus:ring-slate-200/70',
  },
}

const GROUP_ALIASES = {
  clear: 'clear',
  clouds: 'clouds',
  rain: 'rain',
  drizzle: 'drizzle',
  thunderstorm: 'thunderstorm',
  snow: 'snow',
  mist: 'mist',
  fog: 'mist',
  haze: 'mist',
  smoke: 'mist',
  dust: 'mist',
}

export function getWeatherTheme(main, isNight) {
  if (isNight) return THEMES.night
  const key = GROUP_ALIASES[(main || '').toLowerCase()] || 'clouds'
  return THEMES[key]
}
