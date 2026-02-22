-- Create chat_sessions table with updated_at for session expiration
CREATE TABLE IF NOT EXISTS public.chat_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT UNIQUE NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  recent_messages JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Disable RLS since this uses user_id text field (not auth-based)
ALTER TABLE public.chat_sessions ENABLE ROW LEVEL SECURITY;

-- Allow all operations from authenticated and anonymous users via the service role key
-- The API route uses the service role key to manage sessions
CREATE POLICY "Allow all operations on chat_sessions"
  ON public.chat_sessions
  FOR ALL
  USING (true)
  WITH CHECK (true);
