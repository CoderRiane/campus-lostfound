import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/useToast'
import { requestJson, getAuthHeaders } from '@/lib/api'
import { LoginCard } from '@/components/LoginCard'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { HandHeart, Phone, Clock, FileText, MessageSquare } from 'lucide-react'
import type { ClaimRecord } from '@/types'

export default function MyClaimsPage() {
  const { isLoggedIn } = useAuth()
  const { addToast } = useToast()
  const [claims, setClaims] = useState<ClaimRecord[]>([])

  const loadClaims = useCallback(async () => {
    if (!isLoggedIn) return
    const { response, data } = await requestJson<ClaimRecord[]>('/api/me/claims', {
      headers: getAuthHeaders(),
    })
    if (response.ok && data) setClaims(data)
  }, [isLoggedIn])

  useEffect(() => { loadClaims() }, [loadClaims])

  async function cancelClaim(claimId: number) {
    const { response, data } = await requestJson(`/api/me/claims/${claimId}/cancel`, {
      method: 'POST', headers: getAuthHeaders(),
    })
    if (!response.ok) { addToast((data as { message?: string })?.message || '取消失败', 'error'); return }
    addToast('认领已取消', 'success')
    await loadClaims()
  }

  if (!isLoggedIn) {
    return <LoginCard />
  }

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/5 via-background to-accent/5 border p-8">
        <div className="space-y-2">
          <Badge variant="secondary">User Center</Badge>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">我的认领</h1>
          <p className="text-muted-foreground">查看认领申请状态与审核结果</p>
        </div>
      </section>

      <div className="space-y-4">
        {claims.length === 0 ? (
          <div className="rounded-lg border border-dashed p-12 text-center text-muted-foreground">
            当前账号还没有提交过认领申请
          </div>
        ) : claims.map(claim => (
          <Card key={claim.id} className="animate-fade-in">
            <CardContent className="p-5">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <Badge variant={
                  claim.status === '已通过' ? 'success' :
                  claim.status === '已拒绝' || claim.status === '已取消' ? 'destructive' :
                  'warning'
                }>
                  {claim.status}
                </Badge>
                <span className="text-sm text-muted-foreground">物品ID：{claim.itemId}</span>
              </div>

              <h3 className="text-base font-semibold mb-2">{claim.itemTitle}</h3>

              <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground mb-3">
                <span className="flex items-center gap-1"><Phone className="h-3.5 w-3.5" />{claim.contactPhone}</span>
                <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />预约：{claim.appointmentTime}</span>
              </div>

              {claim.evidenceSummary && (
                <div className="flex items-start gap-2 text-sm text-muted-foreground mb-2">
                  <FileText className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>辅助证明：{claim.evidenceSummary}</span>
                </div>
              )}

              <div className="flex items-start gap-2 text-sm">
                <MessageSquare className="h-4 w-4 shrink-0 mt-0.5 text-muted-foreground" />
                <span>{claim.claimDescription}</span>
              </div>

              {claim.reviewRemark && (
                <div className="mt-2 rounded-md bg-muted p-3 text-sm text-muted-foreground">
                  审核说明：{claim.reviewRemark}
                </div>
              )}

              {claim.status === '待审核' && (
                <div className="mt-3 pt-3 border-t">
                  <Button size="sm" variant="destructive" onClick={() => cancelClaim(claim.id)}>
                    取消认领
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
