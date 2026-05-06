import { Link, useLocation } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { useAuth } from '@/hooks/useAuth'
import {
  Search,
  PackageOpen,
  HandHeart,
  ShieldCheck,
  LogOut,
  LayoutDashboard,
} from 'lucide-react'

const navItems = [
  { path: '/', label: '首页', icon: LayoutDashboard },
  { path: '/my-items', label: '我的发布', icon: PackageOpen },
  { path: '/my-claims', label: '我的认领', icon: HandHeart },
  { path: '/admin', label: '管理后台', icon: ShieldCheck },
]

export function Navbar() {
  const location = useLocation()
  const { user, logout, isLoggedIn } = useAuth()

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/80 backdrop-blur-md">
      <div className="container flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
            <Search className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <span className="text-base font-bold tracking-tight">失物招领</span>
            <span className="ml-1.5 text-xs text-muted-foreground hidden sm:inline">Campus Lost & Found</span>
          </div>
        </Link>

        <nav className="flex items-center gap-1">
          {navItems.map(item => {
            const Icon = item.icon
            const isActive = location.pathname === item.path
            return (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  'flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                )}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{item.label}</span>
              </Link>
            )
          })}

          {isLoggedIn && (
            <div className="ml-3 flex items-center gap-2 border-l pl-3">
              <span className="text-sm text-muted-foreground hidden md:inline">
                {user?.realName}
                <Badge role={user?.role} />
              </span>
              <button
                onClick={logout}
                className="flex items-center gap-1 rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                title="退出登录"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
        </nav>
      </div>
    </header>
  )
}

function Badge({ role }: { role?: string }) {
  if (role === 'ADMIN') {
    return <span className="ml-1 rounded bg-accent px-1.5 py-0.5 text-[10px] font-bold text-accent-foreground">管理员</span>
  }
  return null
}
