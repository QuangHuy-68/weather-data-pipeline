const ICONS = {
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
    pin: <><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></>,
    locate: <><circle cx="12" cy="12" r="7" /><circle cx="12" cy="12" r="2.5" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></>,
    bell: <><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></>,
    sliders: <><path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1" /><circle cx="15" cy="6" r="2" /><circle cx="9" cy="12" r="2" /><circle cx="17" cy="18" r="2" /></>,
    download: <><path d="M12 3v12m0 0-4-4m4 4 4-4" /><path d="M5 21h14" /></>,
    x: <path d="M18 6 6 18M6 6l12 12" />,
    play: <path d="M7 5v14l11-7Z" />,
    pause: <path d="M8 5v14M16 5v14" />,
    thermometer: <path d="M14 14.76V4.5a2 2 0 0 0-4 0v10.26a4 4 0 1 0 4 0Z" />,
    droplet: <path d="M12 2.7s6 6.3 6 11.3a6 6 0 0 1-12 0c0-5 6-11.3 6-11.3Z" />,
    wind: <path d="M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7" />,
    umbrella: <><path d="M22 12a10 10 0 0 0-20 0Z" /><path d="M12 12v7a2 2 0 0 0 4 0" /></>,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
    moon: <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" />,
    snow: <path d="M12 2v20M4.2 7l15.6 10M4.2 17 19.8 7M9 4l3 2 3-2M9 20l3-2 3 2" />,
    fog: <path d="M4 9h16M2 13h20M6 17h12" />,
    storm: <><path d="M17.5 17A4.5 4.5 0 0 0 17 8h-.9A6 6 0 1 0 6 14.3" /><path d="m13 11-3 5h4l-3 5" /></>,
    alert: <><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4M12 17h.01" /></>,
    sparkle: <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z" />,
    home: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V20h14V9.5" /></>,
    chart: <><path d="M3 3v18h18" /><path d="m7 15 4-4 3 3 5-6" /></>,
    leaf: <><path d="M5 20c0-9 6-15 15-15 0 9-6 15-15 15Z" /><path d="m5 20 8-8" /></>,
    refresh: <><path d="M20 11a8 8 0 1 0-2.3 5.7" /><path d="M20 4v7h-7" /></>,
}

export function Icon({ name, size = 16, strokeWidth = 1.75, className = '', ...rest }) {
    return (
        <svg 
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={`shrink-0 ${className}`}
            {...rest}
        >
            {ICONS[name]}
        </svg>
    )
}

export function Card({ as: Tag = 'section', className = '', children, ...rest }) {
    return ( 
        <Tag className={`card ${className}`} {...rest}>
            {children}
        </Tag>
    )
}

export function CardHeader({ title, icon, meta, children }) {
    return (
        <header className="mb-4 flex items-center justify-between gap-3"> 
            <div className="flex min-w-0 items-center gap-2">
                {icon && <Icon name={icon} size={16} className="text-(--accent)" />}
                <h2 className="truncate text-[15px] font-semibold text-fg">{title}</h2>
            </div>
            {meta && <span className="shrink-0 text-xs text-fg-muted">{meta}</span>}
            {children}
        </header>
    )
}

export function Meter({ value = 0, tone = 'accent', label }) {
    const pct = Math.min(100, Math.max(0, value))

    if (tone === 'uv') {
        return (
            <div className="relative h-1.5 rounded-full bg-linear-to-r from-emerald-400 via-yellow-300 via-45% to-fuchsia-500" role="meter" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
                <span 
                    className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#0b1628] bg-white"
                    style={{ left: `${pct}%` }}
                />
            </div>
        )
    }

    return (
        <div className="h-1.5 overflow-hidden rounded-full bg-white/10" role="meter" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
            <div className="h-full rounded-full bg-(--accent)" style={{ width: `${pct}%` }} />
        </div>
    )
}

export function StatTile({ icon, label, value, unit, caption, meter, meterTone, compact = false }) {
    return (
        <div className="card flex flex-col gap-3 p-4">
            <div className="flex items-center gap-2 text-fg-muted">
                <Icon name={icon} size={15} />
                <span className="text-xs font-medium">{label}</span>
            </div>
            <p className={`tabular-nums leading-none text-fg ${compact ? 'text-lg font-medium' : 'text-[28px] font-light'}`}>
                {value}
                {unit && <span className="ml-1 text-sm font-normal text-fg-muted">{unit}</span>}
            </p>
            {meter != null && <Meter value={meter} tone={meterTone} label={label} />}
            {caption && <p className="mt-auto text-xs leading-snug text-fg-muted">{caption}</p>}
        </div>
    )
}

export function Skeleton({ className = '' }) {
    return <div className={`skeleton animate-shimmer ${className}`} aria-hidden="true" />
}