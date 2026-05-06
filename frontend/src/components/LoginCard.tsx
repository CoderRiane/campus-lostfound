import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/useToast'
import { requestJson, getAuthHeaders } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Select } from '@/components/ui/select'
import { LogIn, UserPlus } from 'lucide-react'
import type { User } from '@/types'

export function LoginCard() {
  const { saveUser } = useAuth()
  const { addToast } = useToast()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    const form = new FormData(e.currentTarget)
    const payload = Object.fromEntries(form.entries())

    const url = mode === 'login' ? '/api/auth/login' : '/api/auth/register'
    const { response, data } = await requestJson<User>(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })

    setLoading(false)
    if (!response.ok) {
      addToast((data as { message?: string })?.message || '操作失败', 'error')
      return
    }
    if (data) {
      saveUser(data)
      addToast(mode === 'login' ? '登录成功' : '注册成功并已登录', 'success')
    }
  }

  async function handleMeTest() {
    const { response, data } = await requestJson<User>('/api/auth/me', {
      headers: getAuthHeaders(),
    })
    if (response.ok && data) {
      addToast(`当前用户：${data.realName}（${data.role === 'ADMIN' ? '管理员' : '普通用户'}）`, 'info')
    } else {
      addToast('请先登录', 'error')
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {mode === 'login' ? <LogIn className="h-5 w-5" /> : <UserPlus className="h-5 w-5" />}
          {mode === 'login' ? '登录' : '注册'}
        </CardTitle>
        <CardDescription>
          {mode === 'login' ? '登录后可发布信息和提交认领申请' : '创建账号以使用全部功能'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-3">
          <Input name="username" placeholder="用户名" required />
          <Input name="password" type="password" placeholder="密码" required />
          {mode === 'register' && (
            <>
              <Input name="realName" placeholder="真实姓名" required />
              <Input name="phone" placeholder="联系电话" required />
              <Select name="role" defaultValue="USER">
                <option value="USER">普通用户</option>
                <option value="ADMIN">管理员</option>
              </Select>
            </>
          )}
          <div className="flex gap-2">
            <Button type="submit" className="flex-1" disabled={loading}>
              {loading ? '处理中...' : mode === 'login' ? '登录' : '注册'}
            </Button>
            <Button type="button" variant="outline" onClick={handleMeTest}>
              验证
            </Button>
          </div>
        </form>
        <p className="mt-3 text-center text-sm text-muted-foreground">
          {mode === 'login' ? (
            <>没有账号？<button className="text-primary hover:underline" onClick={() => setMode('register')}>立即注册</button></>
          ) : (
            <>已有账号？<button className="text-primary hover:underline" onClick={() => setMode('login')}>去登录</button></>
          )}
        </p>
        <p className="mt-2 text-center text-xs text-muted-foreground">
          默认账号：admin / admin123 或 student01 / admin123
        </p>
      </CardContent>
    </Card>
  )
}
