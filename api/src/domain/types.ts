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

export interface Loan {
  id: string
  post_id: string
  request_id: string
  lender_id: string
  borrower_id: string
  handed_over_at: string | null
  due_at: string | null
  returned_at: string | null
  loan_status: 'ACTIVE' | 'RETURNED'
  fine_status: 'NONE' | 'CHARGING' | 'CHARGED' | 'FAILED'
  fine_attempts: number
  fine_accrued_cents: number | null
  fine_charge_id: string | null
  fine_claimed_at: string | null
  fine_charged_at: string | null
  fine_failure_code: string | null
  lender_waived_fee: boolean
  consent_at: string | null
  consent_daily_fee_cents: number | null
  consent_max_fee_cents: number | null
  consent_max_late_days: number | null
  borrower_billing_customer_token: string | null
  borrower_payment_method_id: string | null
}
