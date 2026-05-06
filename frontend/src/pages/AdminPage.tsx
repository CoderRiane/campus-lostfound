import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/useToast'
import { requestJson, getAuthHeaders } from '@/lib/api'
import { LoginCard } from '@/components/LoginCard'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import {
  ShieldCheck, Search, BarChart3, TrendingUp, PackageCheck,
  PackageSearch, ArrowRightLeft, RotateCcw, Users, HandHeart,
  Building2, FileText, CheckCircle, XCircle, ChevronLeft, ChevronRight,
} from 'lucide-react'
import type { DashboardData, Item, ClaimRecord, User, HandoverRecord, PageResponse } from '@/types'

const PAGE_SIZE = 5
const CATEGORIES = ['证件', '电子产品', '文具', '生活用品', '服饰', '书籍资料', '其他']
const ITEM_STATUSES = ['招领中', '寻找中', '认领处理中', '已归还', '已下架', '已移交警方']
const CLAIM_STATUSES = ['待审核', '已通过', '已拒绝', '已取消']

export default function AdminPage() {
  const { isLoggedIn, isAdmin } = useAuth()
  const { addToast } = useToast()

  const [dashboard, setDashboard] = useState<DashboardData | null>(null)

  // Item management
  const [items, setItems] = useState<PageResponse<Item> | null>(null)
  const [itemPage, setItemPage] = useState(0)
  const [itemKeyword, setItemKeyword] = useState('')
  const [itemType, setItemType] = useState('')
  const [itemStatus, setItemStatus] = useState('')
  const [itemLocation, setItemLocation] = useState('')

  // Claim management
  const [claims, setClaims] = useState<PageResponse<ClaimRecord> | null>(null)
  const [claimPage, setClaimPage] = useState(0)
  const [claimKeyword, setClaimKeyword] = useState('')
  const [claimStatus, setClaimStatus] = useState('')
  const [claimItemsById, setClaimItemsById] = useState<Record<number, Item>>({})

  // User management
  const [users, setUsers] = useState<PageResponse<User> | null>(null)
  const [userPage, setUserPage] = useState(0)
  const [userKeyword, setUserKeyword] = useState('')
  const [userRole, setUserRole] = useState('')
  const [userStatus, setUserStatus] = useState('')

  // Handover
  const [handovers, setHandovers] = useState<PageResponse<HandoverRecord> | null>(null)
  const [handoverPage, setHandoverPage] = useState(0)

  const loadDashboard = useCallback(async () => {
    const { data } = await requestJson<DashboardData>('/api/dashboard')
    if (data) setDashboard(data)
  }, [])

  const loadItems = useCallback(async () => {
    if (!isLoggedIn || !isAdmin) return
    const params = new URLSearchParams()
    if (itemKeyword) params.set('keyword', itemKeyword)
    if (itemType) params.set('type', itemType)
    if (itemStatus) params.set('status', itemStatus)
    if (itemLocation) params.set('location', itemLocation)
    params.set('page', String(itemPage))
    params.set('size', String(PAGE_SIZE))
    const { response, data } = await requestJson<PageResponse<Item>>(`/api/admin/items?${params}`, {
      headers: getAuthHeaders(),
    })
    if (response.ok && data) setItems(data)
  }, [isLoggedIn, isAdmin, itemKeyword, itemType, itemStatus, itemLocation, itemPage])

  const loadClaims = useCallback(async () => {
    if (!isLoggedIn || !isAdmin) return
    const params = new URLSearchParams()
    if (claimKeyword) params.set('keyword', claimKeyword)
    if (claimStatus) params.set('status', claimStatus)
    params.set('page', String(claimPage))
    params.set('size', String(PAGE_SIZE))
    const { response, data } = await requestJson<PageResponse<ClaimRecord>>(`/api/admin/claims?${params}`, {
      headers: getAuthHeaders(),
    })
    if (!response.ok || !data) return
    setClaims(data)

    const itemIds = Array.from(new Set((data.content || []).map(claim => claim.itemId)))
    if (itemIds.length === 0) {
      setClaimItemsById({})
      return
    }

    const itemResults = await Promise.all(itemIds.map(async itemId => {
      const { response: itemResponse, data: itemData } = await requestJson<Item>(`/api/admin/items/${itemId}`, {
        headers: getAuthHeaders(),
      })
      return itemResponse.ok && itemData ? [itemId, itemData] as const : null
    }))

    const nextItems: Record<number, Item> = {}
    itemResults.forEach(entry => {
      if (entry) nextItems[entry[0]] = entry[1]
    })
    setClaimItemsById(nextItems)
  }, [isLoggedIn, isAdmin, claimKeyword, claimStatus, claimPage])

  const loadUsers = useCallback(async () => {
    if (!isLoggedIn || !isAdmin) return
    const params = new URLSearchParams()
    if (userKeyword) params.set('keyword', userKeyword)
    if (userRole) params.set('role', userRole)
    if (userStatus) params.set('status', userStatus)
    params.set('page', String(userPage))
    params.set('size', String(PAGE_SIZE))
    const { response, data } = await requestJson<PageResponse<User>>(`/api/admin/users?${params}`, {
      headers: getAuthHeaders(),
    })
    if (response.ok && data) setUsers(data)
  }, [isLoggedIn, isAdmin, userKeyword, userRole, userStatus, userPage])

  const loadHandovers = useCallback(async () => {
    if (!isLoggedIn || !isAdmin) return
    const params = new URLSearchParams()
    params.set('page', String(handoverPage))
    params.set('size', String(PAGE_SIZE))
    const { response, data } = await requestJson<PageResponse<HandoverRecord>>(`/api/admin/handovers?${params}`, {
      headers: getAuthHeaders(),
    })
    if (response.ok && data) setHandovers(data)
  }, [isLoggedIn, isAdmin, handoverPage])

  const loadAll = useCallback(async () => {
    await Promise.all([loadDashboard(), loadItems(), loadClaims(), loadUsers(), loadHandovers()])
  }, [loadDashboard, loadItems, loadClaims, loadUsers, loadHandovers])

  useEffect(() => {
    if (isLoggedIn && isAdmin) loadAll()
  }, [isLoggedIn, isAdmin, loadAll])

  async function updateItemStatus(itemId: number, status: string) {
    const { response, data } = await requestJson(`/api/items/${itemId}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify({ status }),
    })
    if (!response.ok) { addToast((data as { message?: string })?.message || '更新失败', 'error'); return }
    addToast('状态已更新', 'success')
    await loadAll()
  }

  async function reviewClaim(claimId: number, action: 'approve' | 'reject') {
    const remark = window.prompt(action === 'approve' ? '填写通过说明' : '填写拒绝说明') || ''
    const { response, data } = await requestJson(`/api/claims/${claimId}/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify({ reviewRemark: remark }),
    })
    if (!response.ok) { addToast((data as { message?: string })?.message || '处理失败', 'error'); return }
    addToast(action === 'approve' ? '已通过' : '已拒绝', 'success')
    await loadAll()
  }

  async function updateUserStatus(userId: number, status: string) {
    const { response, data } = await requestJson(`/api/admin/users/${userId}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify({ status }),
    })
    if (!response.ok) { addToast((data as { message?: string })?.message || '更新失败', 'error'); return }
    addToast('用户状态已更新', 'success')
    await loadUsers()
  }

  async function handleHandover(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const payload = {
      itemId: Number(form.get('itemId')),
      policeStation: form.get('policeStation'),
      receiptNumber: form.get('receiptNumber'),
      handlerName: form.get('handlerName'),
      remark: form.get('remark') || null,
    }
    const { response, data } = await requestJson('/api/admin/handovers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify(payload),
    })
    if (!response.ok) { addToast((data as { message?: string })?.message || '登记失败', 'error'); return }
    addToast('移交已登记', 'success')
    ;(e.target as HTMLFormElement).reset()
    await loadAll()
  }

  function Pagination({ pageData, onChange }: { pageData: PageResponse<unknown> | null, onChange: (p: number) => void }) {
    if (!pageData || !pageData.totalElements) return null
    return (
      <div className="flex items-center justify-end gap-3 mt-4">
        <span className="text-sm text-muted-foreground">
          第 {(pageData.page || 0) + 1} / {pageData.totalPages} 页，共 {pageData.totalElements} 条
        </span>
        <Button size="sm" variant="outline" disabled={pageData.first} onClick={() => onChange(pageData.page - 1)}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button size="sm" variant="outline" disabled={pageData.last} onClick={() => onChange(pageData.page + 1)}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    )
  }

  if (!isLoggedIn || !isAdmin) {
    return <LoginCard />
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/5 via-background to-accent/5 border p-8">
        <div className="space-y-2">
          <Badge variant="secondary">Admin Console</Badge>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-2">
            <ShieldCheck className="h-7 w-7 text-primary" />
            管理后台
          </h1>
          <p className="text-muted-foreground">认领审核、物品状态维护、用户管理、派出所移交</p>
        </div>
      </section>

      {/* Dashboard Stats */}
      {dashboard && (
        <>
          <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: '总信息数', value: dashboard.totalItems, icon: BarChart3, color: 'text-primary' },
              { label: '寻物数', value: dashboard.lostItems, icon: PackageSearch, color: 'text-accent' },
              { label: '招领数', value: dashboard.foundItems, icon: PackageCheck, color: 'text-success' },
              { label: '已归还', value: dashboard.completedItems, icon: ArrowRightLeft, color: 'text-muted-foreground' },
            ].map(stat => (
              <Card key={stat.label} className="animate-fade-in">
                <CardContent className="p-5 flex items-center gap-4">
                  <div className={stat.color}><stat.icon className="h-8 w-8" /></div>
                  <div>
                    <p className="text-2xl font-bold">{stat.value}</p>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </section>

          <section className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base"><TrendingUp className="h-4 w-4" />分类统计</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {dashboard.categoryStats.map(stat => {
                    const max = Math.max(...dashboard.categoryStats.map(s => s.count), 1)
                    return (
                      <div key={stat.category} className="flex items-center gap-3">
                        <span className="w-20 text-sm text-muted-foreground truncate">{stat.category}</span>
                        <div className="flex-1 h-2.5 rounded-full bg-muted overflow-hidden">
                          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.max(8, (stat.count / max) * 100)}%` }} />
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
                <CardTitle className="flex items-center gap-2 text-base"><BarChart3 className="h-4 w-4" />状态统计</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {dashboard.statusStats.map(stat => {
                    const max = Math.max(...dashboard.statusStats.map(s => s.count), 1)
                    return (
                      <div key={stat.status} className="flex items-center gap-3">
                        <span className="w-20 text-sm text-muted-foreground truncate">{stat.status}</span>
                        <div className="flex-1 h-2.5 rounded-full bg-muted overflow-hidden">
                          <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${Math.max(8, (stat.count / max) * 100)}%` }} />
                        </div>
                        <span className="w-8 text-sm text-right">{stat.count}</span>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </section>
        </>
      )}

      {/* Item Management */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><PackageSearch className="h-5 w-5" />物品管理</CardTitle>
          <CardDescription>管理所有物品信息与状态</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">
            <Input placeholder="关键词" value={itemKeyword} onChange={e => setItemKeyword(e.target.value)} />
            <Select value={itemType} onChange={e => setItemType(e.target.value)}>
              <option value="">全部类型</option>
              <option value="招领">招领</option>
              <option value="寻物">寻物</option>
            </Select>
            <Select value={itemStatus} onChange={e => setItemStatus(e.target.value)}>
              <option value="">全部状态</option>
              {ITEM_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </Select>
            <Input placeholder="地点" value={itemLocation} onChange={e => setItemLocation(e.target.value)} />
            <div className="flex gap-2">
              <Button size="sm" onClick={() => { setItemPage(0); loadItems() }}><Search className="h-4 w-4" /></Button>
              <Button size="sm" variant="outline" onClick={() => { setItemKeyword(''); setItemType(''); setItemStatus(''); setItemLocation(''); setItemPage(0) }}>
                <RotateCcw className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div className="space-y-3">
            {items?.content?.map(item => (
              <div key={item.id} className="rounded-lg border p-4 animate-fade-in">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <Badge variant={item.type === '招领' ? 'default' : 'outline'}>{item.type}</Badge>
                  <Badge variant="secondary">{item.category}</Badge>
                  <Badge>{item.status}</Badge>
                  <span className="text-sm font-medium">#{item.id} {item.title}</span>
                  <span className="text-xs text-muted-foreground ml-auto">发布人：{item.publisherName || '未知'}</span>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <Select
                    className="w-40 h-9 text-sm"
                    defaultValue={item.status}
                    onChange={e => updateItemStatus(item.id, e.target.value)}
                  >
                    {ITEM_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </Select>
                </div>
              </div>
            )) || <div className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">暂无数据</div>}
          </div>
          <Pagination pageData={items} onChange={setItemPage} />
        </CardContent>
      </Card>

      {/* Claim Review */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><HandHeart className="h-5 w-5" />认领审核</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3 mb-4">
            <Input placeholder="搜索" value={claimKeyword} onChange={e => setClaimKeyword(e.target.value)} className="max-w-xs" />
            <Select value={claimStatus} onChange={e => setClaimStatus(e.target.value)} className="w-32">
              <option value="">全部状态</option>
              {CLAIM_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </Select>
            <Button size="sm" onClick={() => { setClaimPage(0); loadClaims() }}><Search className="h-4 w-4" /></Button>
          </div>
          <div className="space-y-3">
            {claims?.content?.map(claim => (
              <div key={claim.id} className="rounded-lg border p-4 animate-fade-in">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <Badge variant={claim.status === '已通过' ? 'success' : claim.status === '已拒绝' || claim.status === '已取消' ? 'destructive' : 'warning'}>
                    {claim.status}
                  </Badge>
                  <span className="text-sm font-medium">{claim.itemTitle}</span>
                  <span className="text-xs text-muted-foreground">申请人：{claim.claimerName} | {claim.contactPhone}</span>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-md bg-muted/40 p-3 text-sm">
                    <p className="font-medium text-foreground">申请信息</p>
                    <p className="mt-2 text-muted-foreground">认领依据：{claim.claimDescription}</p>
                    <p className="mt-2 text-muted-foreground">预约时间：{claim.appointmentTime}</p>
                    <p className="mt-2 text-muted-foreground">辅助证明：{claim.evidenceSummary || '无'}</p>
                    {claim.reviewRemark && (
                      <p className="mt-2 text-muted-foreground">审核说明：{claim.reviewRemark}</p>
                    )}
                  </div>
                  <div className="rounded-md border p-3 text-sm">
                    <p className="font-medium text-foreground">物品原始特征</p>
                    {claimItemsById[claim.itemId] ? (
                      <div className="mt-2 space-y-2 text-muted-foreground">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={claimItemsById[claim.itemId].type === '招领' ? 'default' : 'outline'}>{claimItemsById[claim.itemId].type}</Badge>
                          <Badge variant="secondary">{claimItemsById[claim.itemId].category}</Badge>
                          <Badge>{claimItemsById[claim.itemId].status}</Badge>
                          {claimItemsById[claim.itemId].valuable && <Badge variant="warning">贵重物品</Badge>}
                          {claimItemsById[claim.itemId].sensitive && <Badge variant="outline">隐私物品</Badge>}
                        </div>
                        <p>地点：{claimItemsById[claim.itemId].location}</p>
                        <p>时间：{claimItemsById[claim.itemId].eventTime}</p>
                        <p>详细特征：{claimItemsById[claim.itemId].description}</p>
                        {(claimItemsById[claim.itemId].quantity || claimItemsById[claim.itemId].brand || claimItemsById[claim.itemId].material || claimItemsById[claim.itemId].model) && (
                          <div className="flex flex-wrap gap-x-4 gap-y-1">
                            {claimItemsById[claim.itemId].quantity && <span>数量：{claimItemsById[claim.itemId].quantity}</span>}
                            {claimItemsById[claim.itemId].brand && <span>品牌：{claimItemsById[claim.itemId].brand}</span>}
                            {claimItemsById[claim.itemId].material && <span>材质：{claimItemsById[claim.itemId].material}</span>}
                            {claimItemsById[claim.itemId].model && <span>型号：{claimItemsById[claim.itemId].model}</span>}
                          </div>
                        )}
                        {claimItemsById[claim.itemId].imageUrl && (
                          <img
                            src={claimItemsById[claim.itemId].imageUrl ?? undefined}
                            alt={claimItemsById[claim.itemId].title}
                            className="max-h-48 rounded-md border object-cover"
                            loading="lazy"
                          />
                        )}
                      </div>
                    ) : (
                      <p className="mt-2 text-muted-foreground">正在加载物品详情...</p>
                    )}
                  </div>
                </div>
                {claim.status === '待审核' && (
                  <div className="mt-2 flex gap-2">
                    <Button size="sm" variant="success" onClick={() => reviewClaim(claim.id, 'approve')}>
                      <CheckCircle className="mr-1 h-3.5 w-3.5" />通过
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => reviewClaim(claim.id, 'reject')}>
                      <XCircle className="mr-1 h-3.5 w-3.5" />拒绝
                    </Button>
                  </div>
                )}
              </div>
            )) || <div className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">暂无数据</div>}
          </div>
          <Pagination pageData={claims} onChange={setClaimPage} />
        </CardContent>
      </Card>

      {/* User Management & Handover */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Users className="h-5 w-5" />用户管理</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2 mb-4">
              <Input placeholder="搜索" value={userKeyword} onChange={e => setUserKeyword(e.target.value)} className="flex-1" />
              <Select value={userRole} onChange={e => setUserRole(e.target.value)} className="w-24">
                <option value="">角色</option>
                <option value="ADMIN">管理员</option>
                <option value="USER">用户</option>
              </Select>
              <Button size="sm" onClick={() => { setUserPage(0); loadUsers() }}><Search className="h-4 w-4" /></Button>
            </div>
            <div className="space-y-3">
              {users?.content?.map(u => (
                <div key={u.id} className="rounded-lg border p-3 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">{u.realName}</span>
                      <Badge variant={u.role === 'ADMIN' ? 'default' : 'secondary'}>{u.role}</Badge>
                      <Badge variant={u.status === '正常' ? 'success' : 'destructive'}>{u.status}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{u.username} | {u.phone}</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => updateUserStatus(u.id, u.status === '正常' ? '禁用' : '正常')}>
                    {u.status === '正常' ? '禁用' : '启用'}
                  </Button>
                </div>
              ))}
            </div>
            <Pagination pageData={users} onChange={setUserPage} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Building2 className="h-5 w-5" />派出所移交</CardTitle>
            <CardDescription>贵重物品超期无人认领时登记移交</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleHandover} className="space-y-3 mb-4">
              <Input name="itemId" type="number" placeholder="物品ID" required />
              <Input name="policeStation" placeholder="接收派出所" required />
              <Input name="receiptNumber" placeholder="回执编号" required />
              <Input name="handlerName" placeholder="经办人" required />
              <Textarea name="remark" placeholder="备注" className="min-h-[60px]" />
              <Button type="submit" size="sm"><FileText className="mr-1.5 h-3.5 w-3.5" />登记移交</Button>
            </form>
            <div className="space-y-2">
              {handovers?.content?.map(record => (
                <div key={record.id} className="rounded-lg border p-3 text-sm">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="outline">物品ID {record.itemId}</Badge>
                    <span className="font-medium">{record.itemTitle}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {record.policeStation} | 回执：{record.receiptNumber} | 经办：{record.handlerName}
                  </p>
                </div>
              ))}
            </div>
            <Pagination pageData={handovers} onChange={setHandoverPage} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
