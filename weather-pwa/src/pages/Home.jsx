import { useState, useEffect, useRef } from "react"
import { useWeatherCurrent, useWeatherDaily, useWeatherHourly, useAirQuality } from "../hooks/useWeather"
import { useTheme } from "../context/ThemeContext"
import { useGeolocation } from "../hooks/useGeolocation"
import { useNotification } from "../hooks/useNotification"
import { useInstallPrompt } from "../hooks/useInstallPrompt"
import CitySelector from "../components/CitySelector"
import HourlyForecast from "../components/HourlyForecast"
import AirQualityCard from "../components/AirQualityCard"
import ChatAssistant from "../components/ChatAssistant"
import WeatherRadar from "../components/WeatherRadar"
import { HeroWeatherIcon } from "../components/WeatherIcons"
import { Card, CardHeader, Icon, StatTile, Skeleton } from "../components/ui"
import { chartTooltip, axisProps, gridProps } from "../components/chartTheme"
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"

/* ─────────────────────────────────────────────────────────────
 * Helpers thuần (đưa ra ngoài component để không tạo lại mỗi lần render)
 * ───────────────────────────────────────────────────────────── */

// Nhiệt độ cảm nhận (Apparent Temperature) theo nhiệt độ, độ ẩm và gió
function computeFeelsLike(temp, humidity, wind) {
    if (temp == null) return null
    const e = (humidity / 100) * 6.105 * Math.exp((17.27 * temp) / (237.7 + temp))
    const feels = temp + 0.33 * e - 0.7 * (wind / 3.6) - 4.0
    return Math.round(feels * 10) / 10
}

// Mô tả sức gió theo thang Beaufort
function getWindDescription(speedKmh) {
    if (speedKmh < 5) return "Calm air"
    if (speedKmh < 20) return "Gentle breeze"
    if (speedKmh < 39) return "Moderate breeze"
    if (speedKmh < 62) return "Strong breeze"
    return "Gale-force wind"
}

function getMoonPhase(date = new Date()) {
    let year = date.getFullYear()
    let month = date.getMonth() + 1
    const day = date.getDate()
    if (month < 3) { year--; month += 12 }
    const a = Math.floor(year / 100)
    const b = Math.floor(a / 4)
    const c = 2 - a + b
    const e = Math.floor(365.25 * (year + 4716))
    const f = Math.floor(30.6001 * (month + 1))
    const jd = c + day + e + f - 1524.5
    const daysSinceNew = (jd - 2451549.5) % 29.53058867
    const phase = daysSinceNew < 0 ? daysSinceNew + 29.53058867 : daysSinceNew

    if (phase < 1.84) return { name: "New moon", icon: "🌑", illumination: 0 }
    if (phase < 5.53) return { name: "Waxing crescent", icon: "🌒", illumination: 25 }
    if (phase < 9.22) return { name: "First quarter", icon: "🌓", illumination: 50 }
    if (phase < 12.91) return { name: "Waxing gibbous", icon: "🌔", illumination: 75 }
    if (phase < 16.61) return { name: "Full moon", icon: "🌕", illumination: 100 }
    if (phase < 20.30) return { name: "Waning gibbous", icon: "🌖", illumination: 75 }
    if (phase < 23.99) return { name: "Last quarter", icon: "🌗", illumination: 50 }
    return { name: "Waning crescent", icon: "🌘", illumination: 25 }
}

function getUvRating(uv) {
    if (uv >= 11) return "Extreme"
    if (uv >= 8) return "Very high"
    if (uv >= 6) return "High"
    if (uv >= 3) return "Moderate"
    return "Low"
}

function formatUpdatedTime(time) {
    if (!time) return "just now"
    return time.includes("T") ? time.split("T")[1].slice(0, 5) : time
}

// Cảnh báo thời tiết theo thứ tự ưu tiên (giữ nguyên logic cũ, chỉ đổi phần trình bày)
function getWeatherAlert({ current, hourly, overrideMode }) {
    if (!current) return null

    const currentRainProb = hourly?.[0]?.rainProb || 0
    const weatherCode = hourly?.[0]?.code ?? current?.weather_code ?? 0
    const wind = current.wind_speed ?? 0
    const isRainCode = (weatherCode >= 51 && weatherCode <= 67) || (weatherCode >= 80 && weatherCode <= 82)

    const next4Hours = (hourly || []).slice(0, 4)
    const peakRainSlot = next4Hours.find(h => (h.rainProb || 0) >= 60)
    const maxUpcomingRain = next4Hours.length > 0 ? Math.max(...next4Hours.map(h => h.rainProb || 0)) : 0

    if (overrideMode === "clear") {
        return {
            tone: "#2f9bff", icon: "sun", level: "Clear sky",
            title: "Clear skies and mild sunshine",
            desc: "Fresh, clean air. Good conditions for outdoor activities.",
        }
    }

    if (weatherCode >= 95) {
        return {
            tone: "#a78bfa", icon: "storm", level: "Severe warning",
            title: "Thunderstorm warning",
            desc: "Lightning and strong squalls nearby. Stay indoors and avoid open areas.",
        }
    }

    const isPouringNow = current.precipitation > 0
    const isHighChance = currentRainProb >= 40 || (isRainCode && currentRainProb >= 30)
    const isImminentRain = maxUpcomingRain >= 60
    if (isPouringNow || isHighChance || isImminentRain) {
        return {
            tone: "#60a5fa", icon: "umbrella",
            level: isPouringNow || currentRainProb >= 80 || maxUpcomingRain >= 80 ? "Heavy rain" : "Rain advisory",
            title: isPouringNow
                ? "It's raining now"
                : isImminentRain
                    ? `Heavy rain likely (${maxUpcomingRain}%)`
                    : "Rain advisory",
            desc: isPouringNow
                ? `${current.precipitation} mm recorded in the past hour. Roads may be slippery, so take an umbrella.`
                : peakRainSlot
                    ? `Rain chance peaks at ${maxUpcomingRain}% around ${peakRainSlot.displayTime || peakRainSlot.time}. Take an umbrella or raincoat.`
                    : `Rain chance is ${currentRainProb}%. Keep rain gear handy.`,
        }
    }

    if (weatherCode >= 71 && weatherCode <= 77) {
        return {
            tone: "#7dd3fc", icon: "snow", level: "Winter alert",
            title: "Snow advisory",
            desc: "Snow and frost are building up. Watch for icy roads and reduced grip.",
        }
    }

    if (wind >= 35) {
        return {
            tone: "#fbbf24", icon: "wind", level: "Wind advisory",
            title: "Strong wind advisory",
            desc: `Sustained winds of ${wind} km/h. Secure loose objects and drive with care.`,
        }
    }

    if (current.temperature >= 33) {
        return {
            tone: "#fb923c", icon: "thermometer", level: "Heat warning",
            title: "Heat warning",
            desc: "High heat and strong sun. Stay in the shade, drink water often and use sun protection.",
        }
    }

    if (weatherCode === 45 || weatherCode === 48) {
        return {
            tone: "#94a3b8", icon: "fog", level: "Low visibility",
            title: "Dense fog advisory",
            desc: "Visibility on the road is poor. Use low-beam lights and keep a longer stopping distance.",
        }
    }

    if (current.temperature <= 5) {
        const freezing = current.temperature <= 0
        return {
            tone: "#22d3ee", icon: "snow",
            level: freezing ? "Freeze warning" : "Cold advisory",
            title: freezing ? "Below-freezing temperatures" : "Cold weather advisory",
            desc: freezing
                ? `It's ${current.temperature}°C. Wear several warm layers to protect against frostbite.`
                : `It's ${current.temperature}°C. Wear a warm jacket and scarf before heading out.`,
        }
    }

    return null
}

/* ─────────────────────────────────────────────────────────────
 * Menu xem trước bầu trời / thời tiết (thay cho dropdown "Theme" cũ)
 * ───────────────────────────────────────────────────────────── */
const TIME_OPTIONS = [
    { id: null, label: "Auto" },
    { id: "sunrise", label: "Sunrise" },
    { id: "noon", label: "Daylight" },
    { id: "sunset", label: "Sunset" },
    { id: "midnight", label: "Midnight" },
]
const WEATHER_OPTIONS = [
    { id: null, label: "Live" },
    { id: "rainy", label: "Rain" },
    { id: "stormy", label: "Storm" },
    { id: "snowy", label: "Snow" },
    { id: "foggy", label: "Fog" },
    { id: "clear", label: "Clear" },
]

function SceneMenu({ overrideMode, setOverrideMode, overrideTime, setOverrideTime }) {
    const [open, setOpen] = useState(false)
    const ref = useRef(null)
    const isOverridden = Boolean(overrideMode || overrideTime)
    const activeLabel = WEATHER_OPTIONS.find(o => o.id === overrideMode)?.label
        || TIME_OPTIONS.find(o => o.id === overrideTime)?.label

    // Đóng khi click ra ngoài hoặc bấm Esc
    useEffect(() => {
        if (!open) return
        const onPointer = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
        const onKey = (e) => { if (e.key === "Escape") setOpen(false) }
        document.addEventListener("mousedown", onPointer)
        document.addEventListener("keydown", onKey)
        return () => {
            document.removeEventListener("mousedown", onPointer)
            document.removeEventListener("keydown", onKey)
        }
    }, [open])

    return (
        <div ref={ref} className="relative">
            <button
                type="button"
                className="icon-btn"
                aria-pressed={isOverridden}
                aria-expanded={open}
                aria-haspopup="dialog"
                aria-label="Preview sky and weather effects"
                onClick={() => setOpen(v => !v)}
            >
                <Icon name="sliders" size={16} />
                {isOverridden && <span>{activeLabel}</span>}
            </button>

            {open && (
                <div
                    role="dialog"
                    aria-label="Preview conditions"
                    className="surface-strong animate-pop absolute right-0 top-full z-50 mt-2 w-[min(18rem,calc(100vw-2rem))] origin-top-right rounded-card p-4"
                >
                    <div className="mb-3 flex items-start justify-between gap-3">
                        <div>
                            <p className="text-sm font-semibold text-fg">Preview conditions</p>
                            <p className="mt-0.5 text-xs text-fg-muted">Try the sky and weather effects. Data stays live.</p>
                        </div>
                        <button type="button" className="-m-1 p-1 text-fg-muted hover:text-fg" aria-label="Close" onClick={() => setOpen(false)}>
                            <Icon name="x" size={16} />
                        </button>
                    </div>

                    <p className="mb-2 text-xs font-medium text-fg-muted">Time of day</p>
                    <div className="mb-4 flex flex-wrap gap-1.5">
                        {TIME_OPTIONS.map(o => (
                            <button key={String(o.id)} type="button" className="chip h-8 px-3" aria-pressed={overrideTime === o.id} onClick={() => setOverrideTime(o.id)}>
                                {o.label}
                            </button>
                        ))}
                    </div>

                    <p className="mb-2 text-xs font-medium text-fg-muted">Weather</p>
                    <div className="flex flex-wrap gap-1.5">
                        {WEATHER_OPTIONS.map(o => (
                            <button key={String(o.id)} type="button" className="chip h-8 px-3" aria-pressed={overrideMode === o.id} onClick={() => setOverrideMode(o.id)}>
                                {o.label}
                            </button>
                        ))}
                    </div>

                    {isOverridden && (
                        <button
                            type="button"
                            className="mt-4 flex h-9 w-full items-center justify-center gap-2 rounded-full border border-line-strong text-[13px] font-medium text-fg hover:bg-white/5"
                            onClick={() => { setOverrideMode(null); setOverrideTime(null) }}
                        >
                            <Icon name="refresh" size={15} />
                            Back to live weather
                        </button>
                    )}
                </div>
            )}
        </div>
    )
}

// Nền card hero cho các chế độ chữ trắng: tối, gần như đục, chỉ ánh màu thời tiết ở góc trên trái
const HERO_SURFACE = {
    rainy:  "from-blue-600/45 via-[#0c1a33]/90 to-[#08111f]/95 border-blue-300/25",
    stormy: "from-violet-600/45 via-[#140f2b]/90 to-[#0a0818]/95 border-violet-300/25",
    hot:    "from-orange-500/40 via-[#1f1410]/90 to-[#0f0a08]/95 border-orange-300/25",
    foggy:  "from-slate-400/35 via-[#141c2b]/90 to-[#0b111c]/95 border-slate-300/25",
    cloudy: "from-zinc-400/30 via-[#151b26]/90 to-[#0b0f17]/95 border-zinc-300/25",
    snowy:  "from-sky-400/40 via-[#0e1a30]/90 to-[#081020]/95 border-sky-300/25",
}

/* ─────────────────────────────────────────────────────────────
 * Trang chính
 * ───────────────────────────────────────────────────────────── */
export default function Home() {
    const { setWeatherData, p, weatherMode, overrideMode, setOverrideMode, overrideTime, setOverrideTime } = useTheme()

    // 1. Location state (lưu localStorage)
    const [selectedCity, setSelectedCity] = useState(() => localStorage.getItem("weather_selected_city") || "HCM")
    const [customLocation, setCustomLocation] = useState(() => {
        try {
            const saved = localStorage.getItem("weather_custom_location")
            return saved ? JSON.parse(saved) : null
        } catch {
            return null
        }
    })
    const [isGPSActive, setIsGPSActive] = useState(false)

    // 2. GPS
    const { coords, loading: loadingGPS, error: gpsError, getLocation, clearCoords } = useGeolocation()

    // 3. Push notification + PWA install
    const { permission, requestPermission, sendNotification } = useNotification()
    const { isInstallable, promptInstall } = useInstallPrompt()
    const lastAlertKey = useRef("")

    const isUsingGPS = isGPSActive && coords?.lat != null && coords?.lon != null
    const activeLat = isUsingGPS ? coords.lat : customLocation ? customLocation.lat : null
    const activeLon = isUsingGPS ? coords.lon : customLocation ? customLocation.lon : null
    const activeCityId = (isUsingGPS || customLocation) ? null : selectedCity
    const activeName = isUsingGPS
        ? "Your GPS Location"
        : customLocation ? `${customLocation.name}${customLocation.country ? `, ${customLocation.country}` : ""}` : null

    // 4. Data
    const { data: current, loading: loadingCurrent } = useWeatherCurrent({ city: activeCityId, lat: activeLat, lon: activeLon, name: activeName })
    const { data: daily, loading: loadingDaily } = useWeatherDaily({ limit: 7, city: activeCityId, lat: activeLat, lon: activeLon })
    const { data: hourly, loading: loadingHourly } = useWeatherHourly({ city: activeCityId, lat: activeLat, lon: activeLon })
    const { data: aqiData, loading: loadingAQI } = useAirQuality({ city: activeCityId, lat: activeLat, lon: activeLon })

    const handleSelectCity = (cityId) => {
        setIsGPSActive(false)
        clearCoords()
        setCustomLocation(null)
        localStorage.removeItem("weather_custom_location")
        setSelectedCity(cityId)
        localStorage.setItem("weather_selected_city", cityId)
    }

    const handleSelectCustomLocation = (loc) => {
        setIsGPSActive(false)
        clearCoords()
        setCustomLocation(loc)
        localStorage.setItem("weather_custom_location", JSON.stringify(loc))
    }

    const handleSelectGPS = () => {
        setCustomLocation(null)
        localStorage.removeItem("weather_custom_location")
        getLocation()
    }

    useEffect(() => {
        if (coords) setIsGPSActive(true)
    }, [coords])

    const handleAlertClick = async () => {
        if (permission === "granted") {
            sendNotification("Weather alerts are on", {
                body: `You'll get alerts for ${current?.location || "your selected location"}.`,
                icon: "/pwa-192x192.png",
                badge: "/favicon.svg",
            })
        } else {
            await requestPermission()
        }
    }

    // Tự động gửi thông báo khi thời tiết xấu (chống spam theo trạng thái)
    useEffect(() => {
        if (!current || permission !== "granted") return

        const condition = current.precipitation > 0 ? "rain" : current.temperature >= 33 ? "heat" : current.temperature <= 5 ? "cold" : "normal"
        const alertKey = `${current.location}_${condition}`
        if (alertKey === lastAlertKey.current) return
        lastAlertKey.current = alertKey

        const opts = { icon: "/pwa-192x192.png", badge: "/favicon.svg" }
        if (current.precipitation > 0) {
            sendNotification(`Rain in ${current.location}`, { ...opts, body: `${current.precipitation} mm recorded. Take an umbrella or raincoat.` })
        } else if (current.temperature >= 33) {
            sendNotification(`Heat warning: ${current.location}`, { ...opts, body: `It's ${current.temperature}°C outside. Drink water and avoid long sun exposure.` })
        } else if (current.temperature <= 5) {
            sendNotification(`Cold warning: ${current.location}`, { ...opts, body: `It's ${current.temperature}°C outside. Dress in warm layers.` })
        }
    }, [current, permission, sendNotification])

    useEffect(() => {
        if (current) setWeatherData(current, hourly)
    }, [current, hourly, setWeatherData])

    /* ── Dữ liệu hiển thị ── */
    const alert = getWeatherAlert({ current, hourly, overrideMode })

    const formattedDaily = Array.isArray(daily) ? daily.map(d => {
        const date = d.date ? new Date(`${d.date}T00:00`) : null
        return {
            ...d,
            day: date ? date.toLocaleDateString("en-GB", { weekday: "short" }) : "",
            fullDate: date ? date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" }) : "",
            rain: d.total_precipitation ?? 0,
            temp: d.avg_temperature ? Math.round(d.avg_temperature * 10) / 10 : 0,
        }
    }) : []
    const tooltipLabel = (label, payload) => payload?.[0]?.payload?.fullDate ?? label

    const feelsLikeTemp = current ? computeFeelsLike(current.temperature, current.humidity, current.wind_speed ?? 0) : null
    const feelsLikeDiff = feelsLikeTemp != null && current ? feelsLikeTemp - current.temperature : 0
    const feelsLikeDesc = feelsLikeDiff > 1.5 ? "Humidity makes it feel warmer" : feelsLikeDiff < -1.5 ? "Wind makes it feel cooler" : "Close to the actual temperature"

    const moon = getMoonPhase()
    const uvVal = current?.uv_index ?? 0
    const uvRating = getUvRating(uvVal)

    const todayMax = daily?.[0]?.max_temperature ?? (current ? Math.round(current.temperature + 2) : 32)
    const todayMin = daily?.[0]?.min_temperature ?? (current ? Math.round(current.temperature - 3) : 24)
    const nextRainProb = hourly?.[0]?.rainProb ?? 0

    const todayLabel = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })
    const place = current?.location || "your area"
    const briefing = current?.precipitation > 0
        ? `Rain is falling in ${place}. Roads are wet, so take an umbrella.`
        : nextRainProb >= 40
            ? `Rain is likely soon in ${place}. Bring laundry in before midday.`
            : `Mostly dry in ${place} today, with a high near ${todayMax}°C.`

    // Card hero: trời quang → card sáng + chữ ink; chế độ khác → nền tối đậm + chữ trắng
    // (không phụ thuộc theme sáng/tối nên luôn đủ tương phản)
    const heroLight = weatherMode === "clear"
    const heroSurface = heroLight
        ? `${p("gradient")} ${p("border")} ${p("glow")}`
        : `${HERO_SURFACE[weatherMode] ?? HERO_SURFACE.cloudy} shadow-black/50`
    const heroText = heroLight ? "text-ink" : "text-white"
    const heroMuted = heroLight ? "text-ink/70" : "text-white/75"
    const heroChip = heroLight ? "bg-white/60 border-white/80 text-ink" : "bg-white/15 border-white/25 text-white"

    return (
        <main className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-32 pt-[max(env(safe-area-inset-top),16px)] sm:px-6 lg:px-8">

            {/* ── App bar ── */}
            <header className="mb-5 flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-(--accent)/20 text-(--accent) ring-1 ring-inset ring-(--accent)/40">
                        <Icon name="sun" size={20} />
                    </span>
                    <div className="on-sky min-w-0 leading-tight">
                        <p className="text-[15px] font-semibold text-white">SkyPulse</p>
                        <p className="flex items-center gap-1.5 truncate text-xs text-white/80">
                            <span className="relative flex size-1.5" title="Live data">
                                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                                <span className="relative inline-flex size-1.5 rounded-full bg-emerald-400" />
                            </span>
                            {todayLabel}
                        </p>
                    </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                    {isInstallable && (
                        <button type="button" className="icon-btn" onClick={promptInstall} aria-label="Install app">
                            <Icon name="download" size={16} />
                            <span className="hidden sm:inline">Install</span>
                        </button>
                    )}
                    <SceneMenu
                        overrideMode={overrideMode}
                        setOverrideMode={setOverrideMode}
                        overrideTime={overrideTime}
                        setOverrideTime={setOverrideTime}
                    />
                    <button
                        type="button"
                        className="icon-btn"
                        aria-pressed={permission === "granted"}
                        aria-label={permission === "granted" ? "Weather alerts on. Send a test alert" : "Turn on weather alerts"}
                        title={permission === "granted" ? "Alerts on (click to test)" : "Turn on weather alerts"}
                        onClick={handleAlertClick}
                    >
                        <Icon name="bell" size={16} />
                    </button>
                </div>
            </header>

            {/* ── Tìm kiếm & chọn địa điểm ── */}
            <CitySelector
                selectedCity={selectedCity}
                customLocation={customLocation}
                onSelectCity={handleSelectCity}
                onSelectCustomLocation={handleSelectCustomLocation}
                isGPSActive={isGPSActive}
                onSelectGPS={handleSelectGPS}
                loadingGPS={loadingGPS}
            />

            {gpsError && (
                <div role="alert" className="mt-3 flex items-start gap-2.5 rounded-tile border border-amber-400/30 bg-amber-400/10 px-3.5 py-3 text-[13px] text-amber-200">
                    <Icon name="alert" size={16} className="mt-0.5 text-amber-300" />
                    <span>{gpsError} Showing the selected city instead.</span>
                </div>
            )}

            <div className="mt-5 grid gap-4 lg:grid-cols-12 lg:gap-5">

                {/* ═════ Cột trái: hiện tại ═════ */}
                <div className="min-w-0 space-y-4 lg:col-span-7">
                    {loadingCurrent ? (
                        <>
                            <div className="card rounded-hero p-6">
                                <Skeleton className="h-4 w-40" />
                                <Skeleton className="mt-5 h-24 w-48 rounded-2xl" />
                                <Skeleton className="mt-5 h-4 w-56" />
                            </div>
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                {Array.from({ length: 6 }).map((_, i) => (
                                    <Skeleton key={i} className="h-32 rounded-card" />
                                ))}
                            </div>
                        </>
                    ) : current ? (
                        <>
                            {/* ── Hero ── */}
                            <section
                                aria-label="Current conditions"
                                className={`relative overflow-hidden rounded-hero border bg-linear-to-br p-5 shadow-xl backdrop-blur-xl sm:p-7 ${heroSurface}`}
                            >
                                {heroLight && (
                                    <div
                                        aria-hidden="true"
                                        className="pointer-events-none absolute -right-12 -top-12 size-56 rounded-full blur-2xl"
                                        style={{ background: "radial-gradient(circle, rgba(255,217,102,0.5) 0%, rgba(191,230,255,0.2) 45%, transparent 70%)" }}
                                    />
                                )}

                                <div className="relative flex items-start justify-between gap-4">
                                    <div className="min-w-0">
                                        <h1 className={`flex items-center gap-1.5 text-base font-medium ${heroText}`}>
                                            <Icon name={isUsingGPS ? "locate" : "pin"} size={16} className={heroMuted} />
                                            <span className="truncate">{current.location}</span>
                                        </h1>
                                        <p className={`mt-0.5 text-xs ${heroMuted}`}>Updated {formatUpdatedTime(current.time)}</p>
                                    </div>
                                    <div className="-mr-1 -mt-1 shrink-0 origin-top-right scale-110 sm:scale-125">
                                        <HeroWeatherIcon
                                            code={hourly?.[0]?.code ?? current?.weather_code ?? 0}
                                            isDay={current?.is_day ?? hourly?.[0]?.isDay ?? 1}
                                            rainProb={current?.precipitation > 0 ? 80 : nextRainProb}
                                            weatherMode={weatherMode}
                                        />
                                    </div>
                                </div>

                                <div className="relative mt-4 flex items-start">
                                    <span className={`text-[88px] font-light leading-[0.85] tracking-[-0.045em] tabular-nums sm:text-[112px] ${heroText}`}>
                                        {Math.round(current.temperature)}
                                    </span>
                                    <span className="mt-2 text-2xl font-light text-(--accent) sm:text-3xl">°C</span>
                                </div>

                                <p className={`relative mt-3 text-lg font-medium ${heroText}`}>{p("name")}</p>

                                <div className="relative mt-3 flex flex-wrap items-center gap-2 text-[13px]">
                                    <span className={`rounded-full border px-2.5 py-1 font-medium tabular-nums ${heroChip}`}>H {todayMax}°</span>
                                    <span className={`rounded-full border px-2.5 py-1 font-medium tabular-nums ${heroChip}`}>L {todayMin}°</span>
                                    <span className={`ml-1 ${heroMuted}`}>Feels like {feelsLikeTemp ?? current.temperature}°</span>
                                </div>
                            </section>

                            {/* ── Cảnh báo ── */}
                            {alert && (
                                <div role="status" className="surface relative overflow-hidden rounded-card p-4 pl-5" style={{ "--tone": alert.tone }}>
                                    <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-(--tone)" />
                                    <div className="flex gap-3">
                                        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-(--tone)/15 text-(--tone)">
                                            <Icon name={alert.icon} size={18} />
                                        </span>
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                                <h3 className="text-sm font-semibold text-fg">{alert.title}</h3>
                                                <span className="rounded-full bg-(--tone)/15 px-2 py-0.5 text-[11px] font-medium text-(--tone)">{alert.level}</span>
                                            </div>
                                            <p className="mt-1 text-[13px] leading-relaxed text-fg-muted">{alert.desc}</p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* ── Tóm tắt trong ngày ── */}
                            <div className="surface flex items-start gap-3 rounded-card p-4">
                                <Icon name="sparkle" size={18} className="mt-0.5 text-(--accent)" />
                                <div className="min-w-0">
                                    <p className="text-sm font-semibold text-fg">Daily briefing</p>
                                    <p className="mt-0.5 text-[13px] leading-relaxed text-fg-muted">{briefing}</p>
                                </div>
                            </div>

                            <HourlyForecast data={hourly} loading={loadingHourly} />

                            {/* ── Chỉ số chi tiết ── */}
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                <StatTile icon="thermometer" label="Feels like" value={`${feelsLikeTemp ?? current.temperature}°`} caption={feelsLikeDesc} />
                                <StatTile
                                    icon="droplet" label="Humidity" value={current.humidity} unit="%"
                                    meter={current.humidity}
                                    caption={current.humidity > 80 ? "Very humid" : current.humidity > 60 ? "Comfortable" : "Dry air"}
                                />
                                <StatTile icon="wind" label="Wind" value={current.wind_speed ?? 0} unit="km/h" caption={getWindDescription(current.wind_speed ?? 0)} />
                                <StatTile
                                    icon="umbrella" label="Precipitation" value={current.precipitation} unit="mm"
                                    caption={current.precipitation > 0 ? "Rain in the past hour" : nextRainProb > 0 ? `${nextRainProb}% chance of rain` : "No rain in the past hour"}
                                />
                                <StatTile
                                    icon="sun" label="UV index" value={uvVal}
                                    meter={(Math.min(uvVal, 11) / 11) * 100} meterTone="uv"
                                    caption={uvVal >= 6 ? `${uvRating}. Wear sunscreen` : `${uvRating}. Little sun risk`}
                                />
                                <StatTile icon="moon" label="Moon" value={`${moon.icon} ${moon.name}`} compact caption={`${moon.illumination}% illuminated`} />
                            </div>
                        </>
                    ) : (
                        <Card role="alert" className="flex items-start gap-3">
                            <Icon name="alert" size={18} className="mt-0.5 text-rose-300" />
                            <div>
                                <p className="text-sm font-semibold text-fg">Weather data is unavailable</p>
                                <p className="mt-1 text-[13px] text-fg-muted">The weather service didn't respond. Check your connection, then reload or choose another city.</p>
                                <button type="button" className="chip mt-3" onClick={() => window.location.reload()}>
                                    <Icon name="refresh" size={15} />
                                    Reload
                                </button>
                            </div>
                        </Card>
                    )}
                </div>

                {/* ═════ Cột phải: xu hướng & bản đồ ═════ */}
                <div className="min-w-0 space-y-4 lg:col-span-5">
                    <Card>
                        <CardHeader title="7-day temperature" meta="Daily average, °C" />
                        {loadingDaily ? (
                            <Skeleton className="h-[170px] rounded-tile" />
                        ) : (
                            <ResponsiveContainer width="100%" height={170}>
                                <AreaChart data={formattedDaily} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="weatherTempGradient" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor={p("accent")} stopOpacity={0.35} />
                                            <stop offset="100%" stopColor={p("accent")} stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid {...gridProps} />
                                    <XAxis dataKey="day" {...axisProps} />
                                    <YAxis {...axisProps} domain={["dataMin - 1", "dataMax + 1"]} allowDecimals={false} tickFormatter={(v) => `${v}°`} width={40} />
                                    <Tooltip {...chartTooltip} labelFormatter={tooltipLabel} formatter={(v) => [`${v}°C`, "Average"]} cursor={{ stroke: "rgba(255,255,255,0.2)" }} />
                                    <Area type="monotone" dataKey="temp" stroke={p("accent")} strokeWidth={2.5} fill="url(#weatherTempGradient)" activeDot={{ r: 4, strokeWidth: 0 }} />
                                </AreaChart>
                            </ResponsiveContainer>
                        )}
                    </Card>

                    <Card>
                        <CardHeader title="Daily rainfall" meta="Total, mm" />
                        {loadingDaily ? (
                            <Skeleton className="h-[150px] rounded-tile" />
                        ) : (
                            <ResponsiveContainer width="100%" height={150}>
                                <BarChart data={formattedDaily} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                                    <CartesianGrid {...gridProps} />
                                    <XAxis dataKey="day" {...axisProps} />
                                    <YAxis {...axisProps} allowDecimals={false} width={32} />
                                    <Tooltip {...chartTooltip} labelFormatter={tooltipLabel} formatter={(v) => [`${v} mm`, "Rainfall"]} cursor={{ fill: "rgba(255,255,255,0.05)" }} />
                                    <Bar dataKey="rain" fill={p("accent")} fillOpacity={0.85} radius={[6, 6, 0, 0]} maxBarSize={28} />
                                </BarChart>
                            </ResponsiveContainer>
                        )}
                    </Card>

                    <AirQualityCard data={aqiData} loading={loadingAQI} />

                    <WeatherRadar
                        lat={isUsingGPS ? coords.lat : current?.lat}
                        lon={isUsingGPS ? coords.lon : current?.lon}
                        locationName={current?.location || selectedCity}
                    />
                </div>
            </div>

            <ChatAssistant
                current={current}
                hourly={hourly}
                daily={daily}
                aqi={aqiData}
                location={current?.location || selectedCity}
                onSelection={handleSelectCustomLocation}
            />
        </main>
    )
}