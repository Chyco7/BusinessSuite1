-- ================================================================
-- My BusinessSuite — Supabase Migration 001
-- PostgreSQL 16 · RLS enabled on all tables
-- Run: npx supabase db reset  (local)
-- Run: npx supabase db push   (production)
-- ================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── ENUMS ────────────────────────────────────────────────────────
CREATE TYPE plan_type       AS ENUM ('free','standard','pro','enterprise');
CREATE TYPE invoice_status  AS ENUM ('draft','sent','paid','overdue','cancelled');
CREATE TYPE filing_type     AS ENUM ('vat','paye','cit','pit','cac_annual','pension','nhf','business_premises','nafdac','tin');
CREATE TYPE filing_status   AS ENUM ('due','overdue','filed','exempt','pending');
CREATE TYPE payroll_status  AS ENUM ('draft','approved','processing','completed','failed');
CREATE TYPE staff_status    AS ENUM ('active','on_leave','suspended','terminated');
CREATE TYPE deal_stage      AS ENUM ('lead','qualified','proposal','negotiation','won','lost');
CREATE TYPE transfer_status AS ENUM ('pending','processing','completed','failed','reversed');

-- ── HELPER FUNCTIONS ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION get_my_business_id() RETURNS uuid
LANGUAGE sql STABLE AS $$
  SELECT id FROM businesses WHERE owner_id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION has_role(required_role text) RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM team_members
    WHERE user_id = auth.uid() AND role = required_role AND status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION update_updated_at() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$;

-- ================================================================
-- TABLE: businesses
-- ================================================================
CREATE TABLE businesses (
  id                uuid        DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_id          uuid        REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  rc_number         text        UNIQUE,
  tin               text        UNIQUE,
  vat_number        text,
  scuml_number      text,
  name              text        NOT NULL,
  trading_name      text,
  email             text        NOT NULL,
  phone             text,
  website           text,
  address           jsonb,
  industry          text,
  business_type     text        DEFAULT 'llc',
  date_incorporated date,
  plan              plan_type   DEFAULT 'free',
  compliance_score  integer     DEFAULT 0 CHECK (compliance_score BETWEEN 0 AND 100),
  investor_score    integer     DEFAULT 0 CHECK (investor_score BETWEEN 0 AND 100),
  enabled_modules   text[]      DEFAULT ARRAY['invoicing','compliance'],
  onboarding_done   boolean     DEFAULT false,
  logo_url          text,
  brand_kit         jsonb,
  monthly_revenue   numeric(15,2) DEFAULT 0,
  monthly_expenses  numeric(15,2) DEFAULT 0,
  created_at        timestamptz DEFAULT now(),
  updated_at        timestamptz DEFAULT now()
);
CREATE INDEX idx_businesses_owner ON businesses(owner_id);
ALTER TABLE businesses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owner_full_access" ON businesses
  USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE TRIGGER businesses_updated_at
  BEFORE UPDATE ON businesses FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ================================================================
-- TABLE: team_members
-- ================================================================
CREATE TABLE team_members (
  id          uuid        DEFAULT gen_random_uuid() PRIMARY KEY,
  business_id uuid        REFERENCES businesses(id) ON DELETE CASCADE NOT NULL,
  user_id     uuid        REFERENCES auth.users(id) ON DELETE CASCADE,
  email       text        NOT NULL,
  full_name   text,
  role        text        DEFAULT 'viewer',
  status      text        DEFAULT 'invited',
  invited_at  timestamptz DEFAULT now(),
  joined_at   timestamptz,
  created_at  timestamptz DEFAULT now()
);
CREATE INDEX idx_team_business ON team_members(business_id);
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "team_tenant_isolation" ON team_members
  USING (business_id = get_my_business_id());

-- ================================================================
-- TABLE: contacts
-- ================================================================
CREATE TABLE contacts (
  id              uuid        DEFAULT gen_random_uuid() PRIMARY KEY,
  business_id     uuid        REFERENCES businesses(id) ON DELETE CASCADE NOT NULL,
  full_name       text        NOT NULL,
  company_name    text,
  email           text,
  phone           text,
  address         jsonb,
  contact_type    text        DEFAULT 'client',
  stage           deal_stage,
  tags            text[]      DEFAULT '{}',
  notes           text,
  total_invoiced  numeric(15,2) DEFAULT 0,
  total_paid      numeric(15,2) DEFAULT 0,
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
);
CREATE INDEX idx_contacts_business ON contacts(business_id);
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "contacts_tenant_isolation" ON contacts
  USING (business_id = get_my_business_id())
  WITH CHECK (business_id = get_my_business_id());
CREATE TRIGGER contacts_updated_at
  BEFORE UPDATE ON contacts FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ================================================================
-- TABLE: invoices
-- ================================================================
CREATE TABLE invoices (
  id                  uuid            DEFAULT gen_random_uuid() PRIMARY KEY,
  business_id         uuid            REFERENCES businesses(id) ON DELETE CASCADE NOT NULL,
  client_id           uuid            REFERENCES contacts(id) ON DELETE SET NULL,
  invoice_number      text            NOT NULL,
  status              invoice_status  DEFAULT 'draft',
  line_items          jsonb           NOT NULL DEFAULT '[]',
  subtotal            numeric(15,2)   NOT NULL DEFAULT 0,
  vat_rate            numeric(5,4)    DEFAULT 0.075,
  vat_amount          numeric(15,2)   DEFAULT 0,
  discount_amount     numeric(15,2)   DEFAULT 0,
  total               numeric(15,2)   NOT NULL DEFAULT 0,
  currency            text            DEFAULT 'NGN',
  issue_date          date            NOT NULL DEFAULT CURRENT_DATE,
  due_date            date            NOT NULL,
  paid_at             timestamptz,
  paystack_reference  text            UNIQUE,
  payment_link        text,
  payment_method      text,
  pdf_url             text,
  notes               text,
  created_at          timestamptz     DEFAULT now(),
  updated_at          timestamptz     DEFAULT now()
);
CREATE INDEX idx_invoices_business  ON invoices(business_id);
CREATE INDEX idx_invoices_status    ON invoices(business_id, status);
CREATE INDEX idx_invoices_paystack  ON invoices(paystack_reference) WHERE paystack_reference IS NOT NULL;
CREATE INDEX idx_invoices_due       ON invoices(due_date) WHERE status != 'paid';
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "invoices_tenant_isolation" ON invoices
  USING (business_id = get_my_business_id())
  WITH CHECK (business_id = get_my_business_id());
CREATE TRIGGER invoices_updated_at
  BEFORE UPDATE ON invoices FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Auto-compute invoice totals
CREATE OR REPLACE FUNCTION compute_invoice_totals() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE sub numeric;
BEGIN
  SELECT COALESCE(SUM((item->>'amount')::numeric),0) INTO sub
  FROM jsonb_array_elements(NEW.line_items) AS item;
  NEW.subtotal    := sub;
  NEW.vat_amount  := ROUND(sub * NEW.vat_rate, 2);
  NEW.total       := sub + NEW.vat_amount - COALESCE(NEW.discount_amount, 0);
  RETURN NEW;
END;
$$;
CREATE TRIGGER invoices_compute_totals
  BEFORE INSERT OR UPDATE OF line_items, vat_rate, discount_amount ON invoices
  FOR EACH ROW EXECUTE FUNCTION compute_invoice_totals();

-- ================================================================
-- TABLE: staff
-- ================================================================
CREATE TABLE staff (
  id                uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  business_id       uuid          REFERENCES businesses(id) ON DELETE CASCADE NOT NULL,
  full_name         text          NOT NULL,
  email             text,
  phone             text,
  bvn_hash          text,
  nin_hash          text,
  account_number    text,
  bank_name         text,
  bank_code         text,
  employee_id       text,
  department        text,
  role_title        text,
  employment_type   text          DEFAULT 'full_time',
  start_date        date,
  status            staff_status  DEFAULT 'active',
  gross_salary      numeric(15,2) NOT NULL,
  basic_salary      numeric(15,2),
  housing           numeric(15,2),
  transport         numeric(15,2),
  paye_monthly      numeric(15,2),
  pension_employee  numeric(15,2),
  pension_employer  numeric(15,2),
  nhf_monthly       numeric(15,2),
  net_pay           numeric(15,2),
  paye_code         text,
  pension_rsa       text,
  created_at        timestamptz   DEFAULT now(),
  updated_at        timestamptz   DEFAULT now()
);
CREATE INDEX idx_staff_business ON staff(business_id);
CREATE INDEX idx_staff_status   ON staff(business_id, status);
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff_hr_admin" ON staff
  USING (business_id = get_my_business_id() AND (has_role('admin') OR has_role('hr')))
  WITH CHECK (business_id = get_my_business_id() AND (has_role('admin') OR has_role('hr')));
CREATE TRIGGER staff_updated_at
  BEFORE UPDATE ON staff FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- PAYE trigger — Finance Act 2024
CREATE OR REPLACE FUNCTION compute_staff_deductions() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  annual      numeric := NEW.gross_salary * 12;
  pension_ee  numeric := annual * 0.08;
  pension_er  numeric := annual * 0.10;
  nhf_a       numeric := annual * 0.025;
  cra         numeric;
  taxable     numeric;
  paye_a      numeric := 0;
  rem         numeric;
BEGIN
  cra     := GREATEST(200000, annual * 0.01) + (annual * 0.20);
  taxable := GREATEST(0, annual - pension_ee - nhf_a - cra);
  rem     := taxable;
  paye_a  := paye_a + LEAST(rem, 300000)   * 0.07;  rem := GREATEST(0, rem - 300000);
  paye_a  := paye_a + LEAST(rem, 300000)   * 0.11;  rem := GREATEST(0, rem - 300000);
  paye_a  := paye_a + LEAST(rem, 500000)   * 0.15;  rem := GREATEST(0, rem - 500000);
  paye_a  := paye_a + LEAST(rem, 500000)   * 0.19;  rem := GREATEST(0, rem - 500000);
  paye_a  := paye_a + LEAST(rem, 1600000)  * 0.21;  rem := GREATEST(0, rem - 1600000);
  paye_a  := paye_a + rem                  * 0.24;
  NEW.basic_salary     := ROUND(NEW.gross_salary * 0.60, 2);
  NEW.housing          := ROUND(NEW.gross_salary * 0.20, 2);
  NEW.transport        := ROUND(NEW.gross_salary * 0.20, 2);
  NEW.pension_employee := ROUND(pension_ee / 12, 2);
  NEW.pension_employer := ROUND(pension_er / 12, 2);
  NEW.nhf_monthly      := ROUND(nhf_a / 12, 2);
  NEW.paye_monthly     := ROUND(paye_a / 12, 2);
  NEW.net_pay          := ROUND(NEW.gross_salary - ROUND(paye_a/12,2) - ROUND(pension_ee/12,2) - ROUND(nhf_a/12,2), 2);
  RETURN NEW;
END;
$$;
CREATE TRIGGER staff_compute_deductions
  BEFORE INSERT OR UPDATE OF gross_salary ON staff
  FOR EACH ROW EXECUTE FUNCTION compute_staff_deductions();

-- ================================================================
-- TABLE: payroll_runs
-- ================================================================
CREATE TABLE payroll_runs (
  id                    uuid            DEFAULT gen_random_uuid() PRIMARY KEY,
  business_id           uuid            REFERENCES businesses(id) ON DELETE CASCADE NOT NULL,
  period                text            NOT NULL,
  period_start          date            NOT NULL,
  period_end            date            NOT NULL,
  status                payroll_status  DEFAULT 'draft',
  total_gross           numeric(15,2)   DEFAULT 0,
  total_paye            numeric(15,2)   DEFAULT 0,
  total_pension_ee      numeric(15,2)   DEFAULT 0,
  total_pension_er      numeric(15,2)   DEFAULT 0,
  total_nhf             numeric(15,2)   DEFAULT 0,
  total_net             numeric(15,2)   DEFAULT 0,
  staff_count           integer         DEFAULT 0,
  flutterwave_batch_id  text,
  transfer_status       transfer_status DEFAULT 'pending',
  authorized_by         uuid            REFERENCES auth.users(id),
  authorized_at         timestamptz,
  processed_at          timestamptz,
  payroll_lines         jsonb           DEFAULT '[]',
  notes                 text,
  created_at            timestamptz     DEFAULT now(),
  updated_at            timestamptz     DEFAULT now()
);
CREATE INDEX idx_payroll_business ON payroll_runs(business_id);
ALTER TABLE payroll_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "payroll_admin_hr" ON payroll_runs
  USING (business_id = get_my_business_id() AND (has_role('admin') OR has_role('hr')))
  WITH CHECK (business_id = get_my_business_id() AND (has_role('admin') OR has_role('hr')));
CREATE TRIGGER payroll_updated_at
  BEFORE UPDATE ON payroll_runs FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ================================================================
-- TABLE: compliance_filings
-- ================================================================
CREATE TABLE compliance_filings (
  id            uuid            DEFAULT gen_random_uuid() PRIMARY KEY,
  business_id   uuid            REFERENCES businesses(id) ON DELETE CASCADE NOT NULL,
  type          filing_type     NOT NULL,
  period        text            NOT NULL,
  due_date      date            NOT NULL,
  status        filing_status   DEFAULT 'due',
  amount_due    numeric(15,2),
  amount_paid   numeric(15,2),
  filed_at      timestamptz,
  reference     text,
  receipt_url   text,
  penalty       numeric(15,2)   DEFAULT 0,
  notes         text,
  created_at    timestamptz     DEFAULT now(),
  updated_at    timestamptz     DEFAULT now()
);
CREATE INDEX idx_compliance_business ON compliance_filings(business_id);
CREATE INDEX idx_compliance_status   ON compliance_filings(business_id, status);
CREATE INDEX idx_compliance_due      ON compliance_filings(due_date) WHERE status IN ('due','overdue');
ALTER TABLE compliance_filings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "compliance_tenant_isolation" ON compliance_filings
  USING (business_id = get_my_business_id())
  WITH CHECK (business_id = get_my_business_id());
CREATE TRIGGER compliance_updated_at
  BEFORE UPDATE ON compliance_filings FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Auto-mark overdue filings (set up pg_cron in Supabase Dashboard → Extensions)
CREATE OR REPLACE FUNCTION mark_overdue_filings() RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  UPDATE compliance_filings SET status='overdue', updated_at=now()
  WHERE status='due' AND due_date < CURRENT_DATE;
END;
$$;

-- Recompute compliance score after any filing change
CREATE OR REPLACE FUNCTION recompute_compliance_score() RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  biz_id    uuid := COALESCE(NEW.business_id, OLD.business_id);
  total_f   integer; filed_f   integer; overdue_p integer; score integer;
BEGIN
  SELECT COUNT(*), COUNT(*) FILTER (WHERE status='filed')
  INTO total_f, filed_f
  FROM compliance_filings
  WHERE business_id = biz_id AND due_date > NOW() - INTERVAL '12 months';
  SELECT COUNT(*) * 10 INTO overdue_p
  FROM compliance_filings WHERE business_id = biz_id AND status='overdue';
  score := CASE WHEN total_f=0 THEN 50
    ELSE GREATEST(0, ROUND((filed_f::numeric/total_f)*100) - overdue_p) END;
  UPDATE businesses SET compliance_score=LEAST(100,score), updated_at=now() WHERE id=biz_id;
  RETURN COALESCE(NEW,OLD);
END;
$$;
CREATE TRIGGER compliance_score_update
  AFTER INSERT OR UPDATE OR DELETE ON compliance_filings
  FOR EACH ROW EXECUTE FUNCTION recompute_compliance_score();

-- ================================================================
-- TABLE: transactions
-- ================================================================
CREATE TABLE transactions (
  id              uuid        DEFAULT gen_random_uuid() PRIMARY KEY,
  business_id     uuid        REFERENCES businesses(id) ON DELETE CASCADE NOT NULL,
  invoice_id      uuid        REFERENCES invoices(id)   ON DELETE SET NULL,
  payroll_run_id  uuid        REFERENCES payroll_runs(id) ON DELETE SET NULL,
  type            text        NOT NULL,
  category        text,
  amount          numeric(15,2) NOT NULL,
  direction       text        NOT NULL CHECK (direction IN ('credit','debit')),
  currency        text        DEFAULT 'NGN',
  description     text,
  reference       text,
  gateway         text,
  gateway_fee     numeric(15,2) DEFAULT 0,
  metadata        jsonb       DEFAULT '{}',
  transaction_date date       DEFAULT CURRENT_DATE,
  created_at      timestamptz DEFAULT now()
);
CREATE INDEX idx_tx_business ON transactions(business_id);
CREATE INDEX idx_tx_date     ON transactions(business_id, transaction_date DESC);
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tx_tenant_isolation" ON transactions
  USING (business_id = get_my_business_id());

-- ================================================================
-- TABLE: documents
-- ================================================================
CREATE TABLE documents (
  id              uuid        DEFAULT gen_random_uuid() PRIMARY KEY,
  business_id     uuid        REFERENCES businesses(id) ON DELETE CASCADE NOT NULL,
  name            text        NOT NULL,
  category        text        NOT NULL,
  storage_path    text        NOT NULL,
  file_size_kb    integer,
  mime_type       text,
  expires_at      date,
  is_confidential boolean     DEFAULT false,
  requires_esign  boolean     DEFAULT false,
  signed_at       timestamptz,
  signed_by       text,
  esign_reference text,
  tags            text[]      DEFAULT '{}',
  uploaded_by     uuid        REFERENCES auth.users(id),
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
);
CREATE INDEX idx_docs_business ON documents(business_id);
CREATE INDEX idx_docs_expiry   ON documents(expires_at) WHERE expires_at IS NOT NULL;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "docs_tenant_isolation" ON documents
  USING (business_id = get_my_business_id())
  WITH CHECK (business_id = get_my_business_id());

-- ================================================================
-- TABLE: inventory_items
-- ================================================================
CREATE TABLE inventory_items (
  id              uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  business_id     uuid          REFERENCES businesses(id) ON DELETE CASCADE NOT NULL,
  name            text          NOT NULL,
  sku             text,
  category        text,
  unit            text          DEFAULT 'piece',
  stock_qty       integer       NOT NULL DEFAULT 0,
  reorder_level   integer       DEFAULT 0,
  unit_cost       numeric(15,2) NOT NULL DEFAULT 0,
  unit_price      numeric(15,2),
  stock_value     numeric(15,2) GENERATED ALWAYS AS (stock_qty * unit_cost) STORED,
  supplier        text,
  notes           text,
  created_at      timestamptz   DEFAULT now(),
  updated_at      timestamptz   DEFAULT now()
);
CREATE INDEX idx_inventory_business   ON inventory_items(business_id);
CREATE INDEX idx_inventory_low_stock  ON inventory_items(business_id) WHERE stock_qty <= reorder_level;
ALTER TABLE inventory_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "inventory_tenant_isolation" ON inventory_items
  USING (business_id = get_my_business_id())
  WITH CHECK (business_id = get_my_business_id());

-- ================================================================
-- TABLE: crm_deals
-- ================================================================
CREATE TABLE crm_deals (
  id              uuid        DEFAULT gen_random_uuid() PRIMARY KEY,
  business_id     uuid        REFERENCES businesses(id) ON DELETE CASCADE NOT NULL,
  contact_id      uuid        REFERENCES contacts(id)  ON DELETE SET NULL,
  title           text        NOT NULL,
  value           numeric(15,2) DEFAULT 0,
  stage           deal_stage  DEFAULT 'lead',
  probability     integer     DEFAULT 20 CHECK (probability BETWEEN 0 AND 100),
  expected_close  date,
  closed_at       date,
  assigned_to     uuid        REFERENCES auth.users(id),
  notes           text,
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
);
CREATE INDEX idx_deals_business ON crm_deals(business_id);
CREATE INDEX idx_deals_stage    ON crm_deals(business_id, stage);
ALTER TABLE crm_deals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "deals_tenant_isolation" ON crm_deals
  USING (business_id = get_my_business_id())
  WITH CHECK (business_id = get_my_business_id());

-- ================================================================
-- TABLE: bulk_payments
-- ================================================================
CREATE TABLE bulk_payments (
  id                    uuid            DEFAULT gen_random_uuid() PRIMARY KEY,
  business_id           uuid            REFERENCES businesses(id) ON DELETE CASCADE NOT NULL,
  description           text            NOT NULL,
  total_amount          numeric(15,2)   NOT NULL,
  beneficiary_count     integer         NOT NULL,
  status                transfer_status DEFAULT 'pending',
  flutterwave_batch_id  text,
  source_account        text,
  recipients            jsonb           NOT NULL DEFAULT '[]',
  failed_count          integer         DEFAULT 0,
  success_count         integer         DEFAULT 0,
  authorized_by         uuid            REFERENCES auth.users(id),
  processed_at          timestamptz,
  created_at            timestamptz     DEFAULT now(),
  updated_at            timestamptz     DEFAULT now()
);
CREATE INDEX idx_bulk_business ON bulk_payments(business_id);
ALTER TABLE bulk_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "bulk_admin_only" ON bulk_payments
  USING (business_id = get_my_business_id() AND has_role('admin'))
  WITH CHECK (business_id = get_my_business_id() AND has_role('admin'));

-- ================================================================
-- SEED (local dev only — remove before production push)
-- ================================================================
-- After running `npx supabase start`, create a user in Studio → Auth → Users,
-- then uncomment and update the UUID below:
--
-- INSERT INTO businesses (owner_id, name, email, industry, plan, compliance_score)
-- VALUES ('YOUR-AUTH-USER-UUID', 'NextGen Ventures Limited', 'info@nextgen.ng', 'Technology', 'standard', 73);
