export interface User {
  id: number
  username: string
  realName: string
  phone: string
  role: 'ADMIN' | 'USER'
  status: string
}

export interface Item {
  id: number
  type: string
  title: string
  category: string
  location: string
  eventTime: string
  publisherId: number | null
  publisherName: string | null
  publisherPhone: string | null
  description: string
  quantity: string | null
  brand: string | null
  material: string | null
  model: string | null
  imageUrl: string | null
  sensitive: boolean
  valuable: boolean
  status: string
  createdAt: string
}

export interface ClaimRecord {
  id: number
  itemId: number
  itemTitle: string
  claimerUserId: number
  claimerName: string
  contactPhone: string
  claimDescription: string
  appointmentTime: string
  evidenceSummary: string | null
  status: string
  reviewRemark: string | null
  createdAt: string
  updatedAt: string
}

export interface HandoverRecord {
  id: number
  itemId: number
  itemTitle: string
  policeStation: string
  receiptNumber: string
  handlerName: string
  remark: string | null
  createdAt: string
}

export interface DashboardData {
  totalItems: number
  lostItems: number
  foundItems: number
  completedItems: number
  categoryStats: Array<{ category: string; count: number }>
  statusStats: Array<{ status: string; count: number }>
}

export interface PageResponse<T> {
  content: T[]
  totalPages: number
  totalElements: number
  page: number
  size: number
  first: boolean
  last: boolean
}
