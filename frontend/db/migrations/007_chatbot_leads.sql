-- Chatbot enquiries reuse customer_requests and the existing email retry queue.
ALTER TABLE public.customer_requests
  DROP CONSTRAINT IF EXISTS customer_requests_request_type_check;
ALTER TABLE public.customer_requests
  ADD CONSTRAINT customer_requests_request_type_check
  CHECK (request_type IN ('booking', 'roadside', 'finance', 'insurance', 'contact', 'chatbot'));

ALTER TABLE public.customer_requests
  ADD COLUMN IF NOT EXISTS language TEXT CHECK (language IN ('en', 'te')),
  ADD COLUMN IF NOT EXISTS consented_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS lead_status TEXT NOT NULL DEFAULT 'New'
    CHECK (lead_status IN ('New', 'Contacted', 'In Progress', 'Completed', 'Cancelled')),
  ADD COLUMN IF NOT EXISTS assigned_to TEXT,
  ADD COLUMN IF NOT EXISTS conversation_id UUID;

CREATE TABLE IF NOT EXISTS public.customer_request_notes (
  id UUID PRIMARY KEY,
  request_id UUID NOT NULL REFERENCES public.customer_requests(id) ON DELETE CASCADE,
  note TEXT NOT NULL CHECK (length(note) <= 4000),
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.customer_request_notes ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.customer_request_notes FROM PUBLIC, anon, authenticated;
