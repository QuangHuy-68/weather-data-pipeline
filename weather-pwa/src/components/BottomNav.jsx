import { NavLink } from 'react-router-dom'
import { Icon } from './ui'

const navItems = [
    { path: '/', label: 'Today', icon: 'home' },
    { path: '/forecast', label: 'AI forecast', icon: 'chart' },
]

export default function BottomNav() {
    return (
        <nav
            aria-label="Main"
            className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-[max(env(safe-area-inset-bottom),12px)]"
        >
            <div className="surface-strong pointer-events-auto flex items-center gap-1 rounded-full p-1">
                {navItems.map(item => (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        end
                        className={({ isActive }) =>
                            `flex h-10 items-center gap-2 rounded-full px-4 text-[13px] font-medium transition-colors ${
                                isActive
                                    ? 'bg-(--accent)/20 text-fg'
                                    : 'text-fg-muted hover:bg-white/5 hover:text-fg'
                            }`
                        }
                    >
                        {({ isActive }) => (
                            <>
                                <Icon name={item.icon} size={17} className={isActive ? 'text-(--accent)' : ''} />
                                <span>{item.label}</span>
                            </>
                        )}
                    </NavLink>
                ))}
            </div>
        </nav>
    )
}