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
import { MapPin, Clock, Edit3, ArrowDownUp, EyeOff, ShieldAlert, X, Save } from 'lucide-react'
import type { Item } from '@/types'

const CATEGORIES = ['证件', '电子产品', '文具', '生活用品', '服饰', '书籍资料', '其他']

export default function MyItemsPage() {
  const { isLoggedIn, user } = useAuth()
  const { addToast } = useToast()
  const [items, setItems] = useState<Item[]>([])
  const [editingItem, setEditingItem] = useState<Item | null>(null)

  const loadItems = useCallback(async () => {
    if (!isLoggedIn) return
    const { response, data } = await requestJson<Item[]>('/api/me/items', {
      headers: getAuthHeaders(),
    })
    if (response.ok && data) setItems(data)
  }, [isLoggedIn])

  useEffect(() => { loadItems() }, [loadItems])

  function canEdit(item: Item) {
    return item.status !== '认领处理中' && item.status !== '已归还' && item.status !== '已移交警方'
  }
  function canDeactivate(item: Item) {
    return item.status !== '已下架' && item.status !== '已归还' && item.status !== '已移交警方'
  }

  async function deactivateItem(itemId: number) {
    const { response, data } = await requestJson(`/api/me/items/${itemId}/deactivate`, {
      method: 'POST', headers: getAuthHeaders(),
    })
    if (!response.ok) { addToast((data as { message?: string })?.message || '下架失败', 'error'); return }
    addToast('已下架', 'success')
    await loadItems()
  }

  async function reactivateItem(itemId: number) {
    const { response, data } = await requestJson(`/api/me/items/${itemId}/reactivate`, {
      method: 'POST', headers: getAuthHeaders(),
    })
    if (!response.ok) { addToast((data as { message?: string })?.message || '上架失败', 'error'); return }
    addToast('已重新上架', 'success')
    await loadItems()
  }

  async function handleEditSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!editingItem) return
    const form = new FormData(e.currentTarget)
    const imageFile = form.get('imageFile') as File
    const removeImage = form.get('removeImage') === 'on'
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
      imageUrl: removeImage ? '' : (editingItem.imageUrl || ''),
      sensitive: form.get('sensitive') === 'on',
      valuable: form.get('valuable') === 'on',
    }

    if (!removeImage && imageFile && imageFile.size > 0) {
      const uploadForm = new FormData()
      uploadForm.append('file', imageFile)
      const { response: uploadRes, data: uploadData } = await requestJson<{ url?: string }>('/api/uploads', {
        method: 'POST', body: uploadForm,
      })
      if (!uploadRes.ok) { addToast('图片上传失败', 'error'); return }
      payload.imageUrl = uploadData?.url || ''
    }

    const { response, data } = await requestJson(`/api/me/items/${editingItem.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify(payload),
    })
    if (!response.ok) { addToast((data as { message?: string })?.message || '保存失败', 'error'); return }
    addToast('修改已保存', 'success')
    setEditingItem(null)
    await loadItems()
  }

  if (!isLoggedIn) {
    return <LoginCard />
  }

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/5 via-background to-accent/5 border p-8">
        <div className="space-y-2">
          <Badge variant="secondary">User Center</Badge>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">我的发布</h1>
          <p className="text-muted-foreground">查看和管理当前账号已发布的寻物和招领信息</p>
        </div>
      </section>

      {/* Edit Form */}
      {editingItem && (
        <Card className="border-primary/30">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Edit3 className="h-5 w-5" />
                编辑：{editingItem.title}
              </CardTitle>
              <Button variant="ghost" size="icon" onClick={() => setEditingItem(null)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleEditSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select name="type" defaultValue={editingItem.type} required>
                <option value="招领">招领</option>
                <option value="寻物">寻物</option>
              </Select>
              <Input name="title" defaultValue={editingItem.title} required />
              <Select name="category" defaultValue={editingItem.category} required>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </Select>
              <Input name="eventTime" defaultValue={editingItem.eventTime} required />
              <Input name="location" defaultValue={editingItem.location} required />
              <Input name="quantity" defaultValue={editingItem.quantity || ''} />
              <Input name="brand" defaultValue={editingItem.brand || ''} />
              <Input name="material" defaultValue={editingItem.material || ''} />
              <Input name="model" defaultValue={editingItem.model || ''} />
              <Input name="imageFile" type="file" accept=".jpg,.jpeg,.png" className="col-span-full" />
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="removeImage" className="rounded" />
                  清空图片
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="sensitive" defaultChecked={editingItem.sensitive} className="rounded" />
                  隐私物品
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="valuable" defaultChecked={editingItem.valuable} className="rounded" />
                  贵重物品
                </label>
              </div>
              <Textarea name="description" defaultValue={editingItem.description} className="col-span-full" required />
              <div className="col-span-full flex justify-end gap-3">
                <Button variant="outline" onClick={() => setEditingItem(null)}>取消</Button>
                <Button type="submit"><Save className="mr-1.5 h-4 w-4" />保存修改</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Items List */}
      <div className="space-y-4">
        {items.length === 0 ? (
          <div className="rounded-lg border border-dashed p-12 text-center text-muted-foreground">
            当前账号还没有发布过物品信息
          </div>
        ) : items.map(item => (
          <div key={item.id} className="rounded-lg border bg-card p-5 animate-fade-in">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <Badge variant={item.type === '招领' ? 'default' : 'outline'}>{item.type}</Badge>
              <Badge variant="secondary">{item.category}</Badge>
              <Badge variant={
                item.status === '已归还' ? 'success' :
                item.status === '已下架' ? 'secondary' :
                item.status === '认领处理中' ? 'warning' :
                'default'
              }>{item.status}</Badge>
              {item.valuable && <Badge variant="warning"><ShieldAlert className="mr-1 h-3 w-3" />贵重</Badge>}
              {item.sensitive && <Badge variant="outline"><EyeOff className="mr-1 h-3 w-3" />隐私</Badge>}
            </div>

            <h3 className="text-base font-semibold mb-2">{item.title}</h3>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground mb-2">
              <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{item.location}</span>
              <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{item.eventTime}</span>
            </div>

            {item.imageUrl && !item.sensitive && (
              <img src={item.imageUrl} alt={item.title} className="mt-2 w-full max-h-48 object-cover rounded-md border" loading="lazy" />
            )}
            {item.sensitive && item.imageUrl && (
              <div className="mt-2 rounded-md border border-dashed p-3 text-sm text-muted-foreground bg-muted/50">
                隐私物品，图片默认隐藏
              </div>
            )}

            <p className="mt-2 text-sm">{item.description}</p>

            <div className="mt-3 pt-3 border-t flex flex-wrap gap-2">
              {canEdit(item) && (
                <Button size="sm" variant="outline" onClick={() => setEditingItem(item)}>
                  <Edit3 className="mr-1.5 h-3.5 w-3.5" />编辑
                </Button>
              )}
              {item.status === '已下架' && (
                <Button size="sm" variant="success" onClick={() => reactivateItem(item.id)}>
                  <ArrowDownUp className="mr-1.5 h-3.5 w-3.5" />重新上架
                </Button>
              )}
              {canDeactivate(item) && (
                <Button size="sm" variant="destructive" onClick={() => deactivateItem(item.id)}>
                  下架
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
