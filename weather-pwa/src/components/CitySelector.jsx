// src/components/CitySelector.jsx
import { useState, useEffect, useRef } from 'react'
import { Icon } from './ui'

const PRESET_CITIES = [
    { id: 'HCM', name: 'TP. Hồ Chí Minh' },
    { id: 'HN', name: 'Hà Nội' },
    { id: 'DN', name: 'Đà Nẵng' },
    { id: 'CT', name: 'Cần Thơ' },
    { id: 'HP', name: 'Hải Phòng' },
]

export default function CitySelector({
    selectedCity,
    customLocation,
    onSelectCity,
    onSelectCustomLocation,
    isGPSActive,
    onSelectGPS,
    loadingGPS,
}) {
    const [query, setQuery] = useState('')
    const [results, setResults] = useState([])
    const [loadingSearch, setLoadingSearch] = useState(false)
    const [isOpen, setIsOpen] = useState(false)
    const searchContainerRef = useRef(null)

    // Đóng dropdown khi click ra ngoài
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
                setIsOpen(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    // Tìm kiếm có debounce qua Open-Meteo Geocoding API
    useEffect(() => {
        const q = query.trim()
        if (q.length < 2) {
            setResults([])
            setLoadingSearch(false)
            return
        }

        setLoadingSearch(true)
        const timer = setTimeout(() => {
            fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`)
                .then(res => res.json())
                .then(data => {
                    setResults(data.results || [])
                    setLoadingSearch(false)
                    setIsOpen(true)
                })
                .catch(() => {
                    setResults([])
                    setLoadingSearch(false)
                })
        }, 350)

        return () => clearTimeout(timer)
    }, [query])

    const clearSearch = () => {
        setQuery('')
        setResults([])
        setIsOpen(false)
    }

    const handleSelectResult = (item) => {
        onSelectCustomLocation({
            name: item.name,
            country: item.country,
            lat: item.latitude,
            lon: item.longitude,
        })
        clearSearch()
    }

    const handleKeyDown = (e) => {
        if (e.key === 'Escape') clearSearch()
        if (e.key === 'Enter' && results.length > 0) handleSelectResult(results[0])
    }

    const showDropdown = isOpen && query.trim().length >= 2

    return (
        <div className="space-y-3">
            {/* Ô tìm kiếm toàn cầu */}
            <div ref={searchContainerRef} className="relative">
                <label htmlFor="city-search" className="sr-only">Search for a city</label>
                <span className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-fg-muted">
                    {loadingSearch ? (
                        <span className="block size-4 animate-spin rounded-full border-2 border-white/20 border-t-(--accent)" />
                    ) : (
                        <Icon name="search" size={16} />
                    )}
                </span>
                <input
                    id="city-search"
                    type="search"
                    autoComplete="off"
                    value={query}
                    onChange={(e) => {
                        setQuery(e.target.value)
                        setIsOpen(true)
                    }}
                    onFocus={() => {
                        if (results.length > 0) setIsOpen(true)
                    }}
                    onKeyDown={handleKeyDown}
                    placeholder="Search a city, e.g. Đà Lạt, Tokyo, Paris"
                    className="search-field [&::-webkit-search-cancel-button]:hidden"
                    aria-expanded={showDropdown}
                    aria-controls="city-search-results"
                />
                {query && (
                    <button
                        type="button"
                        onClick={clearSearch}
                        className="absolute right-3 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-fg-muted hover:bg-white/10 hover:text-fg"
                        aria-label="Clear search"
                    >
                        <Icon name="x" size={15} />
                    </button>
                )}

                {showDropdown && (
                    <div
                        id="city-search-results"
                        className="surface-strong animate-pop absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-[18px] p-1.5"
                    >
                        {loadingSearch ? (
                            <p className="px-3 py-3 text-center text-[13px] text-fg-muted">Searching…</p>
                        ) : results.length > 0 ? (
                            <ul className="no-scrollbar max-h-72 space-y-0.5 overflow-y-auto">
                                {results.map((item) => (
                                    <li key={item.id}>
                                        <button
                                            type="button"
                                            onClick={() => handleSelectResult(item)}
                                            className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-white/8"
                                        >
                                            <Icon name="pin" size={16} className="text-fg-subtle group-hover:text-(--accent)" />
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate text-sm font-medium text-fg">{item.name}</span>
                                                <span className="block truncate text-xs text-fg-muted">
                                                    {[item.admin1, item.country].filter(Boolean).join(', ')}
                                                </span>
                                            </span>
                                            {item.country_code && (
                                                <span className="shrink-0 text-xs font-medium text-fg-subtle">{item.country_code}</span>
                                            )}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="px-3 py-3 text-center text-[13px] text-fg-muted">
                                No places match “{query.trim()}”. Check the spelling or try a nearby city.
                            </p>
                        )}
                    </div>
                )}
            </div>

            {/* Chip chọn nhanh: cuộn ngang trên mobile, xuống dòng trên màn lớn */}
            <div
                role="group"
                aria-label="Quick locations"
                className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
            >
                <button
                    type="button"
                    className="chip"
                    onClick={onSelectGPS}
                    disabled={loadingGPS}
                    aria-pressed={isGPSActive}
                >
                    <Icon name="locate" size={15} />
                    {loadingGPS ? 'Locating…' : 'My location'}
                </button>

                {PRESET_CITIES.map((city) => (
                    <button
                        key={city.id}
                        type="button"
                        className="chip"
                        onClick={() => onSelectCity(city.id)}
                        aria-pressed={!isGPSActive && !customLocation && selectedCity === city.id}
                    >
                        {city.name}
                    </button>
                ))}

                {customLocation && !isGPSActive && (
                    <span className="chip" aria-pressed="true" aria-current="location">
                        <Icon name="pin" size={15} />
                        {customLocation.name}
                    </span>
                )}
            </div>
        </div>
    )
}