// src/components/AirQualityCard.jsx
import { getAQILevel } from '../hooks/useWeather'
import { Card, CardHeader, Skeleton } from './ui'

// Màu theo thang US AQI (độc lập với class trong getAQILevel)
function aqiColor(aqi) {
    if (aqi <= 50) return '#34d399'
    if (aqi <= 100) return '#facc15'
    if (aqi <= 150) return '#fb923c'
    if (aqi <= 200) return '#f43f5e'
    return '#a855f7'
}

// Dải màu đúng tỉ lệ các ngưỡng 50/100/150/200 trên thang 0–300
const AQI_SCALE = 'linear-gradient(90deg, #34d399 0%, #34d399 13%, #facc15 20%, #facc15 30%, #fb923c 37%, #fb923c 47%, #f43f5e 53%, #f43f5e 63%, #a855f7 72%, #7e22ce 100%)'

export default function AirQualityCard({ data, loading }) {
    if (loading) {
        return (
            <Card aria-busy="true">
                <Skeleton className="mb-5 h-4 w-28" />
                <Skeleton className="h-10 w-24 rounded-xl" />
                <Skeleton className="mt-4 h-2 w-full" />
                <div className="mt-5 grid grid-cols-3 gap-2">
                    {[0, 1, 2].map(i => <Skeleton key={i} className="h-16 rounded-tile" />)}
                </div>
            </Card>
        )
    }

    if (!data) return null

    const { aqi, pm2_5, pm10, ozone } = data
    const aqiInfo = getAQILevel(aqi)
    const tone = aqiColor(aqi)
    const gaugePercent = Math.min(100, Math.max(0, (aqi / 300) * 100))

    const pollutants = [
        { label: 'PM2.5', value: pm2_5 },
        { label: 'PM10', value: pm10 },
        { label: 'Ozone', value: ozone },
    ]

    return (
        <Card style={{ '--tone': tone }}>
            <CardHeader title="Air quality" icon="leaf">
                <span className="shrink-0 rounded-full bg-(--tone)/15 px-2.5 py-1 text-xs font-medium text-(--tone)">
                    {aqiInfo.label}
                </span>
            </CardHeader>

            <div className="flex items-baseline gap-2">
                <span className="text-[44px] font-extralight leading-none tracking-tight text-fg tabular-nums">{aqi}</span>
                <span className="text-sm text-fg-muted">US AQI</span>
            </div>

            {/* Thang đo có kim chỉ */}
            <div className="mt-4">
                <div className="relative h-2 rounded-full" style={{ background: AQI_SCALE }}>
                    <span
                        className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[#0b1628] bg-white shadow"
                        style={{ left: `${gaugePercent}%` }}
                        aria-hidden="true"
                    />
                </div>
                <div className="mt-1.5 flex justify-between text-[11px] text-fg-subtle tabular-nums" aria-hidden="true">
                    <span>0</span><span>100</span><span>200</span><span>300</span>
                </div>
            </div>

            <p className="mt-3 text-[13px] leading-relaxed text-fg-muted">{aqiInfo.advice}</p>

            <dl className="mt-4 grid grid-cols-3 gap-2">
                {pollutants.map(item => (
                    <div key={item.label} className="tile px-3 py-2.5">
                        <dt className="text-xs text-fg-muted">{item.label}</dt>
                        <dd className="mt-1.5 text-lg font-medium leading-none text-fg tabular-nums">{item.value}</dd>
                        <dd className="mt-1 text-[11px] text-fg-subtle">µg/m³</dd>
                    </div>
                ))}
            </dl>
        </Card>
    )
}