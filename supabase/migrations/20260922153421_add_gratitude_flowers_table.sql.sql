/*
# Add gratitude_flowers table and message column to support contacts

## New Tables
- `gratitude_flowers` — persists flowers planted in the Gratitude Garden game,
  so they survive when the user navigates away and comes back. Each flower stores
  the gratitude message the user wrote, its position, and flower type.

## Modified Tables
- `support_contacts` — no structural changes needed (phone + email already exist
  for call/message/location-share links).

## Security
- RLS enabled on gratitude_flowers, owner-scoped CRUD.
*/

CREATE TABLE IF NOT EXISTS gratitude_flowers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  message text NOT NULL DEFAULT '',
  flower_type text NOT NULL DEFAULT '🌸',
  position_x float NOT NULL DEFAULT 50,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE gratitude_flowers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_flowers" ON gratitude_flowers;
CREATE POLICY "select_own_flowers" ON gratitude_flowers FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_flowers" ON gratitude_flowers;
CREATE POLICY "insert_own_flowers" ON gratitude_flowers FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_flowers" ON gratitude_flowers;
CREATE POLICY "delete_own_flowers" ON gratitude_flowers FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_flowers_user ON gratitude_flowers(user_id, created_at DESC);
