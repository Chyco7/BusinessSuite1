// Core business types — supplement auto-generated database.types.ts

export interface Business {
  id: string; owner_id: string; name: string; trading_name?: string
  rc_number?: string; tin?: string; vat_number?: string
  email: string; phone?: string; address?: Address
  industry?: string; business_type: string; plan: Plan
  compliance_score: number; investor_score: number
  enabled_modules: string[]; onboarding_done: boolean
  logo_url?: string; brand_kit?: BrandKit
  created_at: string; updated_at: string
}

export interface Address {
  street: string; city: string; state: string; lga?: string; postal?: string
}

export type Plan = 'free' | 'standard' | 'pro' | 'enterprise'

export interface Invoice {
  id: string; business_id: string; client_id?: string
  invoice_number: string; status: InvoiceStatus
  line_items: LineItem[]; subtotal: number; vat_rate: number
  vat_amount: number; discount_amount: number; total: number
  currency: string; issue_date: string; due_date: string
  paid_at?: string; paystack_reference?: string; payment_link?: string
  pdf_url?: string; notes?: string; created_at: string; updated_at: string
  client?: Contact
}

export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled'

export interface LineItem {
  description: string; qty: number; unit_price: number; amount: number
}

export interface Contact {
  id: string; business_id: string; full_name: string; company_name?: string
  email?: string; phone?: string; contact_type: string
  total_invoiced: number; total_paid: number; created_at: string
}

export interface Staff {
  id: string; business_id: string; full_name: string
  email?: string; phone?: string; department?: string; role_title?: string
  bank_name?: string; account_number?: string; bank_code?: string
  gross_salary: number; paye_monthly?: number; pension_employee?: number
  nhf?: number; net_pay?: number; status: StaffStatus
  employment_type: string; start_date?: string; created_at: string
}

export type StaffStatus = 'active' | 'on_leave' | 'suspended' | 'terminated'

export interface ComplianceFiling {
  id: string; business_id: string; type: FilingType; period: string
  due_date: string; status: FilingStatus; amount_due?: number
  filed_at?: string; reference?: string; penalty: number
}

export type FilingType = 'vat' | 'paye' | 'cit' | 'pit' | 'cac_annual' | 'pension' | 'nhf' | 'business_premises' | 'nafdac' | 'tin'
export type FilingStatus = 'due' | 'overdue' | 'filed' | 'exempt' | 'pending'

export interface BrandKit {
  tagline: string
  colors: { primary: string; secondary: string; accent: string }
  fonts: { heading: string; body: string }
  voice: string; logoSvg: string; brandValues: string[]
}

// Placeholder — replace with `npx supabase gen types typescript --local`
export type Database = {
  public: {
    Tables: {
      businesses: { Row: Business; Insert: Partial<Business>; Update: Partial<Business> }
      invoices:   { Row: Invoice;  Insert: Partial<Invoice>;  Update: Partial<Invoice>  }
      staff:      { Row: Staff;    Insert: Partial<Staff>;    Update: Partial<Staff>    }
      contacts:   { Row: Contact;  Insert: Partial<Contact>;  Update: Partial<Contact>  }
      compliance_filings: { Row: ComplianceFiling; Insert: Partial<ComplianceFiling>; Update: Partial<ComplianceFiling> }
    }
  }
}
