import WeatherApp from './components/WeatherApp.jsx'

function App() {
  return (
    // min-h-screen -> page always fills the viewport, even when content is short
    // bg-gradient-to-br -> diagonal (top-left to bottom-right) background gradient
    // flex flex-col -> stack header/main/footer vertically
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-slate-100">
      <header className="px-6 py-6 sm:px-10">
        <div className="mx-auto max-w-3xl">
          <p className="text-xs uppercase tracking-[0.3em] text-amber-300/80">
            Live Forecast
          </p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-semibold tracking-tight">
            Weather Report
          </h1>
        </div>
      </header>

      {/* flex-1 -> main grows to push the footer down, even on short screens */}
      <main className="flex-1 px-6 sm:px-10">
        <div className="mx-auto max-w-3xl">
          <WeatherApp />
        </div>
      </main>

      <footer className="px-6 py-6 sm:px-10 text-center text-xs text-slate-400">
        Data from OpenWeatherMap · Designed and Developed by Kirubha
      </footer>
    </div>
  )
}

export default App
