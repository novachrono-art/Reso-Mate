export type PostStatus = 'AVAILABLE' | 'PENDING' | 'COMPLETED'
export type RequestStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'CANCELED'

export interface PublicUser {
  id: string
  email: string
  display_name: string
  created_at: string
}

export interface Post {
  id: string
  giver_id: string
  type: 'GIVE'
  title: string
  description: string | null
  status: PostStatus
  created_at: string
  distance_m?: number
}

export interface ItemRequest {
  id: string
  post_id: string
  requester_id: string
  status: RequestStatus
  created_at: string
  room_id?: string
}

export interface ChatRoom {
  id: string
  post_id: string
  request_id: string
  participant_one_id: string
  participant_two_id: string
  created_at: string
}

export interface Message {
  id: string
  room_id: string
  sender_id: string
  body: string
  created_at: string
}
