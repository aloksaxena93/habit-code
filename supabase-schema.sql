-- Habit Code Database Schema
-- Run this in Supabase SQL Editor: https://supabase.com/dashboard/project/smnwqlxujrntfgfruodw/sql

-- Enable UUID extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tasks table
CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,

  -- Task details
  title TEXT NOT NULL,
  description TEXT,
  context TEXT NOT NULL CHECK (context IN ('personal', 'work')),
  weight NUMERIC(4,2) DEFAULT 1,

  -- Date and completion
  date DATE NOT NULL,
  completed BOOLEAN DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),

  -- Ordering (for drag-and-drop)
  task_order INTEGER DEFAULT 0,

  -- Recurring task info
  is_recurring BOOLEAN DEFAULT FALSE,
  recurring_id UUID, -- Links instances of the same recurring task
  recurrence_frequency TEXT CHECK (recurrence_frequency IN ('daily', 'weekly')),
  recurrence_end_date DATE,
  selected_days_of_week INTEGER[], -- Array of 0-6 for Sun-Sat

  -- Overrides (for edited recurring instances)
  is_override BOOLEAN DEFAULT FALSE
);

-- Subtasks table
CREATE TABLE subtasks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  completed BOOLEAN DEFAULT FALSE,
  subtask_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_tasks_user_date ON tasks(user_id, date);
CREATE INDEX idx_tasks_recurring ON tasks(recurring_id) WHERE recurring_id IS NOT NULL;
CREATE INDEX idx_subtasks_task ON subtasks(task_id);

-- Insert a test user for local development
INSERT INTO users (id, email)
VALUES ('00000000-0000-0000-0000-000000000001', 'dev@test.com')
ON CONFLICT (id) DO NOTHING;

-- Insert some sample tasks for testing
INSERT INTO tasks (user_id, title, description, context, date, weight, completed, task_order)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'Morning workout', 'Go for a run', 'personal', CURRENT_DATE, 2, false, 0),
  ('00000000-0000-0000-0000-000000000001', 'Review code', 'Review PRs from team', 'work', CURRENT_DATE, 1, false, 1),
  ('00000000-0000-0000-0000-000000000001', 'Read for 30min', 'Continue current book', 'personal', CURRENT_DATE, 1, true, 2);

-- Insert sample subtasks
INSERT INTO subtasks (task_id, title, completed, subtask_order)
SELECT
  t.id,
  unnest(ARRAY['Warmup', 'Run 5k', 'Cooldown']),
  unnest(ARRAY[true, false, false]),
  unnest(ARRAY[0, 1, 2])
FROM tasks t
WHERE t.title = 'Morning workout'
LIMIT 1;

-- Display success message
SELECT 'Database schema created successfully!' as status;
