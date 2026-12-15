export interface Post {
  id: string
  giver_id: string
  title: string
  description: string | null
  status: 'AVAILABLE' | 'PENDING' | 'COMPLETED'
  created_at: string
  distance_m?: number
}
