import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/useToast'
import { requestJson, getAuthHeaders } from '@/lib/api'
import { ItemCard } from '@/components/ItemCard'
import { LoginCard } from '@/components/LoginCard'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Search, Plus, HandHeart, BarChart3, PackageCheck,
  PackageSearch, ArrowRightLeft, RotateCcw, TrendingUp,
} from 'lucide-react'
import type { Item, DashboardData, ClaimRecord } from '@/types'

const CATEGORIES = ['证件', '电子产品', '文具', '生活用品', '服饰', '书籍资料', '其他']
const STATUSES = ['招领中', '寻找中', '认领处理中', '已归还', '已下架', '已移交警方']

export default function HomePage() {
  const { isLoggedIn, user } = useAuth()
  const { addToast } = useToast()

  const [dashboard, setDashboard] = useState<DashboardData | null>(null)
  const [items, setItems] = useState<Item[]>([])
  const [claims, setClaims] = useState<ClaimRecord[]>([])
  const [claimTarget, setClaimTarget] = useState<Item | null>(null)
  const [activeTab, setActiveTab] = useState<'search' | 'publish' | 'claim'>('search')

  // Filters
  const [keyword, setKeyword] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [locationFilter, setLocationFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const loadDashboard = useCallback(async () => {
    const { data } = await requestJson<DashboardData>('/api/dashboard')
    if (data) setDashboard(data)
  }, [])

  const loadItems = useCallback(async () => {
    const params = new URLSearchParams()
    if (keyword) params.set('keyword', keyword)
    if (typeFilter) params.set('type', typeFilter)
    if (categoryFilter) params.set('category', categoryFilter)
    if (locationFilter) params.set('location', locationFilter)
    if (statusFilter) params.set('status', statusFilter)
    const url = params.toString() ? `/api/items?${params}` : '/api/items'
    const { data } = await requestJson<Item[]>(url)
    if (data) setItems(data)
  }, [keyword, typeFilter, categoryFilter, locationFilter, statusFilter])

  const loadClaims = useCallback(async () => {
    const { data } = await requestJson<ClaimRecord[]>('/api/claims')
    if (data) setClaims(data)
  }, [])

  useEffect(() => {
    loadDashboard()
    loadItems()
    loadClaims()
  }, [loadDashboard, loadItems, loadClaims])

  async function handlePublish(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!isLoggedIn) { addToast('请先登录', 'error'); return }
    const form = new FormData(e.currentTarget)
    const imageFile = form.get('imageFile') as File
    const payload: Record<string, unknown> = {
      type: form.get('type'),
      title: form.get('title'),
      category: form.get('category'),
      eventTime: form.get('eventTime'),
      location: form.get('location'),
      description: form.get('description'),
      quantity: form.get('quantity') || null,
      brand: form.get('brand') || null,
      material: form.get('material') || null,
      model: form.get('model') || null,
      imageUrl: '',
      sensitive: form.get('sensitive') === 'on',
      valuable: form.get('valuable') === 'on',
    }

    if (imageFile && imageFile.size > 0) {
      const uploadForm = new FormData()
      uploadForm.append('file', imageFile)
      const { response: uploadRes, data: uploadData } = await requestJson<{ url?: string }>('/api/uploads', {
        method: 'POST', body: uploadForm,
      })
      if (!uploadRes.ok) { addToast('图片上传失败', 'error'); return }
      payload.imageUrl = uploadData?.url || ''
    }

    const { response, data } = await requestJson<Item>('/api/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify(payload),
    })
    if (!response.ok) { addToast((data as { message?: string })?.message || '发布失败', 'error'); return }
    addToast('发布成功', 'success')
    ;(e.target as HTMLFormElement).reset()
    await Promise.all([loadDashboard(), loadItems()])
  }

  async function handleClaimSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!isLoggedIn) { addToast('请先登录', 'error'); return }
    if (!claimTarget) { addToast('请先选择要认领的物品', 'error'); return }
    const form = new FormData(e.currentTarget)
    const payload = {
      itemId: claimTarget.id,
      contactPhone: form.get('contactPhone'),
      appointmentTime: form.get('appointmentTime'),
      evidenceSummary: form.get('evidenceSummary') || null,
      claimDescription: form.get('claimDescription'),
    }
    const { response, data } = await requestJson('/api/claims', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify(payload),
    })
    if (!response.ok) { addToast((data as { message?: string })?.message || '认领失败', 'error'); return }
    addToast('认领申请已提交', 'success')
    setClaimTarget(null)
    ;(e.target as HTMLFormElement).reset()
    await Promise.all([loadDashboard(), loadItems(), loadClaims()])
  }

  const statCards = dashboard ? [
    { label: '总信息数', value: dashboard.totalItems, icon: BarChart3, color: 'text-primary' },
    { label: '寻物数', value: dashboard.lostItems, icon: PackageSearch, color: 'text-accent' },
    { label: '招领数', value: dashboard.foundItems, icon: PackageCheck, color: 'text-success' },
    { label: '已归还', value: dashboard.completedItems, icon: ArrowRightLeft, color: 'text-muted-foreground' },
  ] : []

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/5 via-background to-accent/5 border p-8 md:p-12">
        <div className="flex flex-col md:flex-row items-center gap-8">
          <div className="flex-1 space-y-4">
            <div className="flex items-center gap-2">
              <Badge variant="secondary">Campus Lost & Found</Badge>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
              校园失物招领平台
            </h1>
            <p className="text-lg text-muted-foreground max-w-lg">
              让每一件失物都有归途。发布寻物信息、浏览招领物品、提交认领申请，一键完成。
            </p>
            <div className="flex gap-3">
              <Button onClick={() => setActiveTab('publish')}>
                <Plus className="mr-1.5 h-4 w-4" />
                发布信息
              </Button>
              <Button variant="outline" onClick={() => setActiveTab('search')}>
                <Search className="mr-1.5 h-4 w-4" />
                搜索物品
              </Button>
            </div>
          </div>
          <div className="hidden md:block w-72 h-52 rounded-xl overflow-hidden border shadow-lg">
            <img src="/images/hero-banner.png" alt="校园失物招领" className="w-full h-full object-cover" />
          </div>
        </div>
      </section>

      {/* Stats */}
      {dashboard && (
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {statCards.map(stat => (
            <Card key={stat.label} className="animate-fade-in">
              <CardContent className="p-5 flex items-center gap-4">
                <div className={`${stat.color}`}>
                  <stat.icon className="h-8 w-8" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </section>
      )}

      {/* Category & Status Stats */}
      {dashboard && (dashboard.categoryStats.length > 0 || dashboard.statusStats.length > 0) && (
        <section className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <TrendingUp className="h-4 w-4" />
                分类统计
              </CardTitle>
              <CardDescription>物品按分类分布</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {dashboard.categoryStats.map(stat => {
                  const max = Math.max(...dashboard.categoryStats.map(s => s.count), 1)
                  const width = Math.max(8, Math.round((stat.count / max) * 100))
                  return (
                    <div key={stat.category} className="flex items-center gap-3">
                      <span className="w-20 text-sm text-muted-foreground truncate">{stat.category}</span>
                      <div className="flex-1 h-2.5 rounded-full bg-muted overflow-hidden">
                        <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${width}%` }} />
                      </div>
                      <span className="w-8 text-sm text-right">{stat.count}</span>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <BarChart3 className="h-4 w-4" />
                状态统计
              </CardTitle>
              <CardDescription>物品流转状态总览</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {dashboard.statusStats.map(stat => {
                  const max = Math.max(...dashboard.statusStats.map(s => s.count), 1)
                  const width = Math.max(8, Math.round((stat.count / max) * 100))
                  return (
                    <div key={stat.status} className="flex items-center gap-3">
                      <span className="w-20 text-sm text-muted-foreground truncate">{stat.status}</span>
                      <div className="flex-1 h-2.5 rounded-full bg-muted overflow-hidden">
                        <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${width}%` }} />
                      </div>
                      <span className="w-8 text-sm text-right">{stat.count}</span>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </section>
      )}

      {/* Auth Card - shown when not logged in */}
      {!isLoggedIn && (
        <section>
          <LoginCard />
        </section>
      )}

      {/* Tabs */}
      <section>
        <div className="flex gap-1 border-b mb-6">
          {[
            { key: 'search' as const, label: '检索物品', icon: Search },
            { key: 'publish' as const, label: '发布信息', icon: Plus },
            { key: 'claim' as const, label: '认领申请', icon: HandHeart },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.key
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search Tab */}
        {activeTab === 'search' && (
          <div className="space-y-6">
            <Card>
              <CardContent className="p-4">
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
                  <Input placeholder="关键词" value={keyword} onChange={e => setKeyword(e.target.value)} />
                  <Select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
                    <option value="">全部类型</option>
                    <option value="招领">招领</option>
                    <option value="寻物">寻物</option>
                  </Select>
                  <Select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}>
                    <option value="">全部分类</option>
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </Select>
                  <Input placeholder="地点" value={locationFilter} onChange={e => setLocationFilter(e.target.value)} />
                  <Select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                    <option value="">全部状态</option>
                    {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </Select>
                  <Button onClick={loadItems}>
                    <Search className="mr-1.5 h-4 w-4" />
                    查询
                  </Button>
                  <Button variant="outline" onClick={() => { setKeyword(''); setTypeFilter(''); setCategoryFilter(''); setLocationFilter(''); setStatusFilter('') }}>
                    <RotateCcw className="mr-1.5 h-4 w-4" />
                    重置
                  </Button>
                </div>
              </CardContent>
            </Card>
            <div className="grid gap-4">
              {items.length === 0 ? (
                <div className="rounded-lg border border-dashed p-12 text-center text-muted-foreground">
                  暂无符合条件的物品信息
                </div>
              ) : (
                items.map(item => (
                  <ItemCard
                    key={item.id}
                    item={item}
                    onClaim={item => { setClaimTarget(item); setActiveTab('claim') }}
                  />
                ))
              )}
            </div>
          </div>
        )}

        {/* Publish Tab */}
        {activeTab === 'publish' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5" />
                发布失物/招领信息
              </CardTitle>
              <CardDescription>填写物品详细信息，支持图片上传</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handlePublish} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Select name="type" required>
                  <option value="招领">招领</option>
                  <option value="寻物">寻物</option>
                </Select>
                <Input name="title" placeholder="物品名称" required />
                <Select name="category" required>
                  <option value="">选择分类</option>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </Select>
                <Input name="eventTime" placeholder="时间，如 2026-04-02 14:30" required />
                <Input name="location" placeholder="地点，如图书馆二楼" required />
                <Input name="quantity" placeholder="数量" />
                <Input name="brand" placeholder="品牌" />
                <Input name="material" placeholder="材质" />
                <Input name="model" placeholder="型号/规格" />
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="sensitive" className="rounded" />
                    隐私物品
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="valuable" className="rounded" />
                    贵重物品
                  </label>
                </div>
                <Input name="imageFile" type="file" accept=".jpg,.jpeg,.png" className="col-span-full" />
                <Textarea name="description" placeholder="详细特征描述" className="col-span-full" required />
                <div className="col-span-full flex justify-end gap-3">
                  <Button type="submit" disabled={!isLoggedIn}>
                    {isLoggedIn ? '提交发布' : '请先登录'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Claim Tab */}
        {activeTab === 'claim' && (
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <HandHeart className="h-5 w-5" />
                  认领申请
                </CardTitle>
                <CardDescription>
                  {claimTarget
                    ? `当前认领：${claimTarget.title}`
                    : '请先从检索列表选择招领信息'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {claimTarget ? (
                  <form onSubmit={handleClaimSubmit} className="space-y-3">
                    <Input name="contactPhone" placeholder="联系电话" required />
                    <Input name="appointmentTime" placeholder="预约时间，如 2026-04-08 15:00" required />
                    <Input name="evidenceSummary" placeholder="辅助证明（购买记录等）" />
                    <Textarea name="claimDescription" placeholder="认领依据：请填写未公开的颜色、划痕、挂件、配件数量等特征" required />
                    <Button type="submit" disabled={!isLoggedIn}>
                      {isLoggedIn ? '提交认领' : '请先登录'}
                    </Button>
                  </form>
                ) : (
                  <div className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
                    请先在"检索物品"中选择一条招领信息
                  </div>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>认领记录</CardTitle>
                <CardDescription>近期认领申请状态</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {claims.length === 0 ? (
                    <div className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
                      暂无认领记录
                    </div>
                  ) : claims.map(claim => (
                    <div key={claim.id} className="rounded-lg border p-4 animate-fade-in">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant={
                          claim.status === '已通过' ? 'success' :
                          claim.status === '已拒绝' || claim.status === '已取消' ? 'destructive' :
                          'warning'
                        }>
                          {claim.status}
                        </Badge>
                        <span className="text-sm font-medium">{claim.itemTitle}</span>
                      </div>
                      <p className="text-sm text-muted-foreground">{claim.claimDescription}</p>
                      {claim.reviewRemark && (
                        <p className="mt-1 text-sm text-muted-foreground">审核说明：{claim.reviewRemark}</p>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </section>
    </div>
  )
}
