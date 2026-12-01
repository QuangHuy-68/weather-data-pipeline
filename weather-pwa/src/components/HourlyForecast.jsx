import WeatherIcon from './WeatherIcons'
import { Card, CardHeader, Skeleton } from './ui'

function SunEventIcon({ sunrise }) {
    return (
        <svg className={`size-6 ${sunrise ? 'text-amber-300' : 'text-violet-300'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="3" y1="18" x2="21" y2="18" />
            <path d="M7 18 A5 5 0 0 1 17 18" />
            {sunrise ? (
                <><line x1="12" y1="10" x2="12" y2="3" /><polyline points="9 6 12 3 15 6" /></>
            ) : (
                <><line x1="12" y1="3" x2="12" y2="10" /><polyline points="9 7 12 10 15 7" /></>
            )}
        </svg>
    )
}

export default function HourlyForecast({ data = [], loading = false }) {
    if (loading) {
        return (
            <Card aria-busy="true">
                <Skeleton className="mb-4 h-4 w-32" />
                <div className="flex gap-1.5 overflow-hidden">
                    {Array.from({ length: 8 }).map((_, i) => (
                        <Skeleton key={i} className="h-[112px] w-[60px] shrink-0 rounded-tile" />
                    ))}
                </div>
            </Card>
        )
    }

    if (!data || data.length === 0) return null

    return (
        <Card>
            <CardHeader title="Next 24 hours" meta="Rain chance above 20%" />

            <ol className="no-scrollbar -mx-4 flex snap-x gap-1.5 overflow-x-auto px-4 sm:-mx-5 sm:px-5">
                {data.map((item, index) => {
                    // Mốc thiên văn: bình minh / hoàng hôn
                    if (item.isSunEvent) {
                        const sunrise = item.eventType === 'sunrise'
                        return (
                            <li
                                key={`sun-${index}`}
                                className={`flex w-[64px] shrink-0 snap-start flex-col items-center gap-2 rounded-tile py-3 ${sunrise ? 'bg-amber-300/10' : 'bg-violet-300/10'}`}
                            >
                                <span className="text-xs font-medium text-fg-muted tabular-nums">{item.displayTime}</span>
                                <SunEventIcon sunrise={sunrise} />
                                <span className={`h-4 text-[11px] font-medium ${sunrise ? 'text-amber-200' : 'text-violet-200'}`}>{item.label}</span>
                                <span className="text-[15px] font-medium text-fg tabular-nums">{item.temp}°</span>
                            </li>
                        )
                    }

                    // Giờ tiêu chuẩn
                    const isNow = item.displayTime === 'Now'
                    const showRain = item.rainProb > 20
                    return (
                        <li
                            key={`hour-${index}`}
                            aria-current={isNow ? 'time' : undefined}
                            className={`flex w-[60px] shrink-0 snap-start flex-col items-center gap-2 rounded-tile py-3 ${
                                isNow ? 'bg-white/10 ring-1 ring-inset ring-white/15' : ''
                            }`}
                        >
                            <span className={`text-xs tabular-nums ${isNow ? 'font-semibold text-fg' : 'text-fg-muted'}`}>
                                {item.displayTime}
                            </span>

                            <WeatherIcon code={item.code} isDay={item.isDay} rainProb={item.rainProb} size="sm" />

                            <span className="flex h-4 items-center gap-1">
                                {showRain && (
                                    <>
                                        <span className="flex h-3 w-1 flex-col justify-end overflow-hidden rounded-full bg-white/10" aria-hidden="true">
                                            <span className="w-full rounded-full bg-sky-300" style={{ height: `${Math.max(25, item.rainProb)}%` }} />
                                        </span>
                                        <span className="text-[11px] font-medium text-sky-300 tabular-nums">{item.rainProb}%</span>
                                    </>
                                )}
                            </span>

                            <span className="text-[15px] font-medium text-fg tabular-nums">{item.temp}°</span>
                        </li>
                    )
                })}
            </ol>
        </Card>
    )
}