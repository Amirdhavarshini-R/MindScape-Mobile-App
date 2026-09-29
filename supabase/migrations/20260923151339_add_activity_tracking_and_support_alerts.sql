/*
# Add post-game feelings and support alerts

## Overview
This migration adds two things:
1. A `post_game_feeling` column to `game_scores` so we can record how a user
   felt after playing a game, plus a `game_session_id` to group multiple score
   inserts for a single play session.
2. A new `support_alerts` table that logs when an alert was sent to a user's
   support circle because the user has been sad (mood score <= 2) for too many
   consecutive check-ins.

## Modified Tables
- `game_scores`
  - Added `post_game_feeling` (text, nullable) — one of: "better", "same", "worse",
    or a short free-text note the user writes after finishing a game.
  - Added `game_session_id` (uuid, nullable) — groups score rows belonging to the
    same play-through so the Reports screen can join feelings to games cleanly.

## New Tables
- `support_alerts`
  - `id` uuid primary key
  - `user_id` uuid (owner, defaults to auth.uid())
  - `alert_type` text — the kind of alert, e.g. 'sad_streak_5'
  - `message` text — the message that was sent
  - `consecutive_count` integer — the streak length that triggered the alert
  - `created_at` timestamptz

## Security
- RLS enabled on `support_alerts` with owner-scoped CRUD.
- No policy changes needed on `game_scores` (existing policies already cover the
  new nullable columns).
*/

-- 1. Add columns to game_scores
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_name = 'game_scores' AND column_name = 'post_game_feeling') THEN
    ALTER TABLE game_scores ADD COLUMN post_game_feeling text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_name = 'game_scores' AND column_name = 'game_session_id') THEN
    ALTER TABLE game_scores ADD COLUMN game_session_id uuid;
  END IF;
END $$;

-- 2. Create support_alerts table
CREATE TABLE IF NOT EXISTS support_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  alert_type text NOT NULL DEFAULT 'sad_streak',
  message text NOT NULL DEFAULT '',
  consecutive_count integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE support_alerts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_alerts" ON support_alerts;
CREATE POLICY "select_own_alerts" ON support_alerts FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_alerts" ON support_alerts;
CREATE POLICY "insert_own_alerts" ON support_alerts FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_alerts" ON support_alerts;
CREATE POLICY "delete_own_alerts" ON support_alerts FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_support_alerts_user ON support_alerts(user_id, created_at DESC);
