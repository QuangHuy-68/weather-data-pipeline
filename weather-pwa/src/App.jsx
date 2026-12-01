import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { ThemeProvider, useTheme } from './context/ThemeContext'
import BottomNav from './components/BottomNav'
import WeatherBackground from './components/WeatherBackground'
import Home from './pages/Home'
import Forecast from './pages/Forecast'

function AppContent() {
    const { p, weatherSource } = useTheme()

    return (
        // --accent: màu nhấn theo thời tiết, mọi component con dùng qua var(--accent)
        <div className="relative min-h-dvh text-fg" style={{ '--accent': p('accent') }}>
            {/* Nền trời động đặt ở cấp App → giữ nguyên khi chuyển trang */}
            <WeatherBackground current={weatherSource.current} hourly={weatherSource.hourly} />

            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/forecast" element={<Forecast />} />
            </Routes>

            <BottomNav />
        </div>
    )
}

export default function App() {
    return (
        <ThemeProvider>
            <BrowserRouter>
                <AppContent />
            </BrowserRouter>
        </ThemeProvider>
    )
}