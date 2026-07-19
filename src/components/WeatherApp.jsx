import { useEffect, useState } from 'react'
import axios from 'axios'
import { getWeatherTheme } from '../utils/weatherTheme.js'

const API_KEY = import.meta.env.VITE_WEATHER_API_KEY
const WEATHER_URL = 'https://api.openweathermap.org/data/2.5/weather'
const FORECAST_URL = 'https://api.openweathermap.org/data/2.5/forecast'
// Free, keyless IP-geolocation lookup — used once on load to find the
// visitor's approximate city so the app has something to show immediately.
const IP_LOOKUP_URL = 'https://ipapi.co/json/'

function WeatherApp() {
  const [city, setCity] = useState('')
  const [weather, setWeather] = useState(null)
  const [loading, setLoading] = useState(false)   // true only during a manual search
  const [locating, setLocating] = useState(true)  // true only during the initial IP lookup
  const [locationSource, setLocationSource] = useState(null) // 'gps' | 'ip' | null
  const [error, setError] = useState('')
  const [now, setNow] = useState(new Date())
  const [forecast, setForecast] = useState([])

  // Ticks once a second so the "local time in <city>" clock stays live
  // without re-fetching the API.
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  // Runs once, on first render: prefer the browser's GPS/WiFi-based location
  // (navigator.geolocation) since it's accurate to street level. IP lookup
  // is only a fallback — IP geolocation in India commonly resolves to the
  // ISP's regional gateway city (e.g. Chennai) rather than where the device
  // actually is, so someone in Coimbatore or Madurai can get shown Chennai.
  useEffect(() => {
    const loadFromGps = () =>
      new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
          reject(new Error('Geolocation unsupported'))
          return
        }
        navigator.geolocation.getCurrentPosition(
          (position) => resolve(position.coords),
          (err) => reject(err),
          { enableHighAccuracy: true, timeout: 8000, maximumAge: 5 * 60 * 1000 }
        )
      })

    const loadFromIp = async () => {
      const { data } = await axios.get(IP_LOOKUP_URL)
      if (!data?.latitude || !data?.longitude) throw new Error('IP lookup had no coordinates')
      return { latitude: data.latitude, longitude: data.longitude, city: data.city }
    }

    const loadInitialLocation = async () => {
      try {
        const coords = await loadFromGps()
        await fetchWeather({ lat: coords.latitude, lon: coords.longitude })
        fetchForecast({ lat: coords.latitude, lon: coords.longitude })
        setLocationSource('gps')
      } catch {
        try {
          const coords = await loadFromIp()
          await fetchWeather({ lat: coords.latitude, lon: coords.longitude })
          fetchForecast({ lat: coords.latitude, lon: coords.longitude })
          if (coords.city) setCity(coords.city)
          setLocationSource('ip')
        } catch {
          // Both failed — silent, app just waits for a manual search.
        }
      } finally {
        setLocating(false)
      }
    }

    loadInitialLocation()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Shared fetch used by both the IP-based initial load and manual search.
  // Accepts either { city: 'chennai' } or { lat, lon }.
  const fetchWeather = async (query) => {
    setError('')
    try {
      const params = new URLSearchParams({
        units: 'metric',
        appid: API_KEY,
        ...(query.city ? { q: query.city } : { lat: query.lat, lon: query.lon }),
      })
      const { data } = await axios.get(`${WEATHER_URL}?${params.toString()}`)
      setWeather(data)
    } catch (err) {
      setWeather(null)
      if (err.response?.status === 404) {
        setError(`We couldn't find "${query.city}". Check the spelling and try again.`)
      } else if (err.response?.status === 401) {
        setError('Invalid or missing API key. Check your .env file.')
      } else {
        setError('Something went wrong while fetching the weather. Please try again.')
      }
      throw err
    }
  }

  // Groups the forecast API's 3-hour steps into one summary per day —
  // picks the reading closest to midday for the icon/description, and the
  // min/max across all of that day's steps for the high/low.
  const fetchForecast = async (query) => {
    try {
      const params = new URLSearchParams({
        units: 'metric',
        appid: API_KEY,
        ...(query.city ? { q: query.city } : { lat: query.lat, lon: query.lon }),
      })
      const { data } = await axios.get(`${FORECAST_URL}?${params.toString()}`)

      const byDay = {}
      for (const entry of data.list) {
        const day = entry.dt_txt.split(' ')[0]
        if (!byDay[day]) byDay[day] = []
        byDay[day].push(entry)
      }

      const summaries = Object.entries(byDay)
        .slice(0, 5)
        .map(([day, entries]) => {
          const noonEntry =
            entries.find((e) => e.dt_txt.includes('12:00:00')) ||
            entries[Math.floor(entries.length / 2)]
          const temps = entries.map((e) => e.main.temp)
          return {
            day,
            icon: noonEntry.weather[0].icon,
            description: noonEntry.weather[0].description,
            high: Math.round(Math.max(...temps)),
            low: Math.round(Math.min(...temps)),
          }
        })

      setForecast(summaries)
    } catch {
      setForecast([]) // forecast is a bonus panel — fail quietly, don't block the main card
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const trimmed = city.trim()
    if (!trimmed) {
      setError('Please enter a city name.')
      return
    }
    setLoading(true)
    try {
      await fetchWeather({ city: trimmed })
      fetchForecast({ city: trimmed })
      setLocationSource(null)

    } catch {
      // error state already set inside fetchWeather
    } finally {
      setLoading(false)
    }
  }

  const isNight = weather?.weather?.[0]?.icon?.endsWith('n')
  const theme = getWeatherTheme(weather?.weather?.[0]?.main, isNight)

  // weather.timezone is the city's UTC offset in seconds. Adding it to the
  // current instant and then formatting *as UTC* gives that city's wall-clock
  // time, live, without needing a timezone-name lookup.
  const cityTime = weather
    ? new Date(now.getTime() + weather.timezone * 1000).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'UTC',
      })
    : null

  return (
    <section className="space-y-6 pb-16">
      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
        <label htmlFor="city-input" className="sr-only">
          City name
        </label>
        <input
          id="city-input"
          type="text"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="Search a city, e.g. Coimbatore"
          className={`flex-1 rounded-xl bg-white/10 border border-white/20 px-4 py-3
                     text-sm sm:text-base placeholder:text-slate-400
                     focus:outline-none focus:ring-2 ${theme.ring}
                     backdrop-blur-sm transition`}
        />
        <button
          type="submit"
          disabled={loading}
          className={`rounded-xl px-6 py-3 text-sm sm:text-base font-medium
                     text-slate-900 transition ${theme.accentBg} ${theme.accentBgHover}
                     active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed`}
        >
          {loading ? 'Searching…' : 'Search'}
        </button>
      </form>

      {locating && !weather && (
       <p className="text-sm text-slate-400">Requesting your location…</p>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          {error}
        </p>
      )}

      {weather && (
        <article className="overflow-hidden rounded-3xl border border-white/10 shadow-2xl shadow-black/30">
          {/* Hero panel — gradient + copy react to the live condition */}
          <div className={`bg-gradient-to-br ${theme.gradient} p-6 sm:p-10`}>
            <div className="flex flex-wrap items-start justify-between gap-6">
              <div className="min-w-0 flex-1">
                <p className={`text-xs uppercase tracking-[0.25em] ${theme.accentText}`}>
                  {theme.label} · Local time {cityTime}
                  {locationSource === 'gps' && ' · Precise location'}
                  {locationSource === 'ip' && ' · Approximate location'}
                </p>
                <h2 className="mt-2 text-3xl sm:text-4xl font-semibold text-white truncate">
                  {weather.name}, {weather.sys?.country}
                </h2>
                <p className="mt-1 capitalize text-white/80">
                  {weather.weather?.[0]?.description}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <img
                  src={`https://openweathermap.org/img/wn/${weather.weather?.[0]?.icon}@2x.png`}
                  alt={weather.weather?.[0]?.description || 'weather icon'}
                  className="h-20 w-20 drop-shadow-lg"
                />
                <span className="text-5xl sm:text-6xl font-bold text-white tracking-tight">
                  {Math.round(weather.main?.temp)}°
                </span>
              </div>
            </div>
          </div>

          {/* Stats panel — sits on the dark card body, separate from the
              condition-colored hero, so the numbers stay readable
              regardless of which gradient is active above */}
          <div className="bg-slate-900/90 p-6 sm:p-8 backdrop-blur-sm">
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
              <Stat label="Feels like" value={`${Math.round(weather.main?.feels_like)}°C`} />
              <Stat label="Humidity" value={`${weather.main?.humidity}%`} />
              <Stat label="Wind" value={`${weather.wind?.speed} m/s`} />
              <Stat label="Pressure" value={`${weather.main?.pressure} hPa`} />
            </dl>
          </div>
        </article>
      )}
      {forecast.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {forecast.map((f) => (
            <div
              key={f.day}
              className="rounded-2xl border border-white/10 bg-white/5 p-4 text-center backdrop-blur-sm"
            >
              <p className="text-xs uppercase tracking-wide text-slate-400">
                {new Date(f.day).toLocaleDateString('en-US', { weekday: 'short' })}
              </p>
              <img
                src={`https://openweathermap.org/img/wn/${f.icon}.png`}
                alt={f.description}
                className="mx-auto h-10 w-10"
              />
              <p className="text-sm font-medium text-white">
                {f.high}° <span className="text-slate-400">{f.low}°</span>
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

function Stat({ label, value }) {
  return (
    <div className="rounded-xl bg-white/5 py-3">
      <dt className="text-xs uppercase tracking-wide text-slate-400">{label}</dt>
      <dd className="mt-1 text-lg font-medium text-white">{value}</dd>
    </div>
  )
}

export default WeatherApp
