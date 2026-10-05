CREATE TABLE public.booking_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_ref TEXT NOT NULL,
  sender TEXT NOT NULL CHECK (sender IN ('admin','customer')),
  body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  read_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX booking_messages_ref_created_idx ON public.booking_messages (booking_ref, created_at);

GRANT SELECT, INSERT ON public.booking_messages TO anon;
GRANT SELECT, INSERT, UPDATE ON public.booking_messages TO authenticated;
GRANT ALL ON public.booking_messages TO service_role;

ALTER TABLE public.booking_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read booking messages"
  ON public.booking_messages FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Anyone can send booking messages"
  ON public.booking_messages FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

ALTER PUBLICATION supabase_realtime ADD TABLE public.booking_messages;