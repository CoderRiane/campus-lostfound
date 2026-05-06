import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { MapPin, Clock, User, Phone, ShieldAlert, EyeOff } from 'lucide-react'
import type { Item } from '@/types'

interface ItemCardProps {
  item: Item
  onClaim?: (item: Item) => void
}

const statusVariant = (status: string) => {
  switch (status) {
    case '已归还': return 'success' as const
    case '已下架': return 'secondary' as const
    case '已移交警方': return 'destructive' as const
    case '认领处理中': return 'warning' as const
    default: return 'default' as const
  }
}

const typeVariant = (type: string) => {
  return type === '招领' ? 'default' : 'outline'
}

export function ItemCard({ item, onClaim }: ItemCardProps) {
  const isFoundItem = item.type === '招领'
  const showPublicSpecs = !isFoundItem && (item.quantity || item.brand || item.material || item.model)
  const description = isFoundItem
    ? '为防止冒领，详细特征仅在认领审核时核验。'
    : item.description

  return (
    <div className="group rounded-lg border bg-card p-5 transition-shadow hover:shadow-md animate-fade-in">
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <Badge variant={typeVariant(item.type)}>{item.type}</Badge>
        <Badge variant="secondary">{item.category}</Badge>
        <Badge variant={statusVariant(item.status)}>{item.status}</Badge>
        {item.valuable && (
          <Badge variant="warning">
            <ShieldAlert className="mr-1 h-3 w-3" />
            贵重物品
          </Badge>
        )}
        {item.sensitive && (
          <Badge variant="outline">
            <EyeOff className="mr-1 h-3 w-3" />
            隐私物品
          </Badge>
        )}
      </div>

      <h3 className="text-base font-semibold mb-2">{item.title}</h3>

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground mb-2">
        <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{item.location}</span>
        <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{item.eventTime}</span>
        {item.publisherName && (
          <span className="flex items-center gap-1"><User className="h-3.5 w-3.5" />{item.publisherName}</span>
        )}
        {item.type === '寻物' && item.publisherPhone && (
          <span className="flex items-center gap-1"><Phone className="h-3.5 w-3.5" />{item.publisherPhone}</span>
        )}
      </div>

      {item.imageUrl && !item.sensitive && !isFoundItem && (
        <img
          src={item.imageUrl}
          alt={item.title}
          className="mt-2 w-full max-h-48 object-cover rounded-md border"
          loading="lazy"
        />
      )}
      {item.sensitive && item.imageUrl && !isFoundItem && (
        <div className="mt-2 rounded-md border border-dashed p-3 text-sm text-muted-foreground bg-muted/50">
          该物品已标记为隐私物品，图片默认隐藏
        </div>
      )}

      {showPublicSpecs && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-sm text-muted-foreground">
          {item.quantity && <span>数量：{item.quantity}</span>}
          {item.brand && <span>品牌：{item.brand}</span>}
          {item.material && <span>材质：{item.material}</span>}
          {item.model && <span>型号：{item.model}</span>}
        </div>
      )}

      <p className="mt-2 text-sm leading-relaxed">{description}</p>

      {onClaim && item.type === '招领' && item.status !== '已归还' && item.status !== '已下架' && item.status !== '已移交警方' && (
        <div className="mt-3 pt-3 border-t">
          <p className="mb-2 text-xs text-muted-foreground">
            认领时请补充未公开的细节特征，系统将据此进行核验。
          </p>
          <Button size="sm" onClick={() => onClaim(item)}>
            发起认领
          </Button>
        </div>
      )}
    </div>
  )
}
