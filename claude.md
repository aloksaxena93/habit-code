# Habit Code - Context Document

**Last Updated:** 2025-10-25

## Product Vision

### The Long-Term Mission

Habit Code is building toward an **AI-powered productivity partner** that helps users not just track tasks, but understand and improve their productivity patterns. The core insight: **productivity isn't just about doing tasks, it's about understanding why tasks don't get done and building systems to address root causes**.

### Inspiration: Cursor/Claude Code Paradigm Applied to Life Management

Just like Cursor and Claude Code have:
- A **planner** that analyzes the codebase and creates a to-do list
- An **executor** that proposes specific changes
- A **human guardrail** that approves/rejects suggestions

Habit Code will have:
- A **planning agent** that understands your goals and patterns
- An **executor** that creates/modifies tasks and schedules
- **You** as the decision-maker who approves the plan

### The Full Vision Flow

**Morning Ritual:**
1. **Reflection Phase** - AI summarizes yesterday's performance
   - "You completed 7/10 tasks. The workout and lunch tasks were skipped."
   - "Why didn't you complete your workout?" (learns from your answer)
2. **Planning Phase** - You free-write about today's intentions
   - "I have a big presentation at 2pm, need to prep. Also want to hit the gym."
3. **Proposal Phase** - Planner inspects your history and proposes tasks
   - "Add 1-hour block for presentation prep at 10am"
   - "Schedule gym for 5pm (you're 70% more likely to go in the evening)"
   - "Modify lunch to 1pm to leave buffer before presentation"
4. **Execution Phase** - You approve/modify, executor creates the tasks

**During the Day:**
- Real-time adjustments: "I have evening plans that might run late"
  - AI automatically adjusts nighttime routine timing
- Mobile sync with smart notifications
  - Text reminders at optimal times based on your patterns

**Habit Coaching:**
- User: "I never eat lunch on time"
- AI: "I notice lunch has been pushed back 3 days in a row. Let's apply atomic habits framework:"
  - Option 1: Meal prep approach (buy containers → batch cook on weekends)
  - Option 2: Standing lunch meetings (accountability)
  - Option 3: Automatic food delivery scheduling
- User selects approach, AI creates supporting task hierarchy
- **Depth Limit:** Max 2-3 levels to prevent recursive task explosion

### Key Design Principles

1. **Human-Centered AI Partnership** - AI assists but never takes over agency
2. **Reflective Practice** - Built-in feedback loops for continuous improvement
3. **Pattern Recognition** - Learn from failures, not just successes
4. **Context-Aware Intelligence** - Understand your life, not just your tasks
5. **Conversational Interface** - Natural language beats rigid forms
6. **Guardrails on Complexity** - Prevent AI from creating overwhelming task trees

## Overview

**Current State:** Personal task and habit tracking application built with React. Supports daily/weekly views, recurring tasks, subtasks, and basic AI task creation.

**Core Purpose:** Help users plan and track daily tasks with minimal friction and maximum flexibility.

## Tech Stack

- **Frontend:** React 19 + Vite 4.5.3
- **Styling:** Vanilla CSS with custom design system
- **Database:** Supabase (PostgreSQL)
- **AI:** Claude API (via Express proxy)
- **Storage:** Dual-layer (Supabase + localStorage cache planned)

**Node Version:** 18.16.0 (Vite 4.5.3 chosen for compatibility)

## Architecture Principles

1. **Simple & Concise** - Favor readable code over clever abstractions
2. **Optimistic UI** - Update instantly, sync DB in background
3. **Modular Hooks** - Each hook has single responsibility
4. **Clean Separation** - Database layer abstracted through `useTaskData`
5. **No Over-Engineering** - Add complexity only when needed

## Key Design Decisions

### Database Strategy
- **Current:** Immediate DB writes with optimistic updates
- **Philosophy:** Prioritize data safety over performance optimization
- **Future:** May add localStorage caching + deferred sync if needed

### State Management
- **Pattern:** Multiple focused hooks vs single global store
- **Why:** Easier to understand, no Redux boilerplate
- **Trade-off:** Some props drilling (acceptable for app size)

### Undo/Redo
- **Implementation:** Operation log tracking create/update/delete
- **UX:** Keyboard shortcuts only (Ctrl+Z, Ctrl+Y)
- **Scope:** Task-level operations only (not subtasks yet)

## File Structure

```
src/
  hooks/
    useTaskData.js          # Abstraction layer (Supabase/localStorage)
    useSupabase.js          # Database operations + real-time sync
    useTaskOperations.js    # Task CRUD helpers (reschedule, edit, etc.)
    useRecurringTasks.js    # Recurring task generation logic
    useDragAndDrop.js       # Task reordering (not DB-synced yet)
    useOperationLog.js      # Undo/redo history manager

  utils/
    taskOperations.js       # Pure functions for task state updates
    taskHelpers.js          # Date formatting, task utilities
    dateHelpers.js          # Date navigation logic

  components/
    DayView.jsx             # Single day task list
    WeekView.jsx            # 7-day overview grid
    TaskItem.jsx            # Individual task card with subtasks
    TaskForm.jsx            # Add/edit task modal form
    AIChat.jsx              # AI assistant interface
    modals/                 # Modal dialogs for recurring, reschedule

  App.jsx                   # Main orchestration (417 lines)
  App.css                   # Global styles + component styles

server/
  index.js                  # Express API for Claude LLM proxy
```

## Database Schema

**Tables:**
- `users` - User accounts (dev user: `00000000-0000-0000-0000-000000000001`)
- `tasks` - Main tasks with recurring support
- `subtasks` - Child tasks linked to parent task

**Key Fields:**
- `context` - 'personal' or 'work' (toggle in UI)
- `recurring_id` - Groups recurring task instances
- `task_order` - Display order within a date
- `completed_at` - Timestamp for completion tracking

## Current State

### ✅ Implemented
- Create/edit/delete tasks with optimistic updates
- Subtask management (fully DB-synced)
- Toggle completion (tasks + subtasks)
- Real-time Supabase sync across tabs
- Undo/redo for main operations (Ctrl+Z/Y)
- AI task creation via natural language
- Recurring tasks (localStorage only - not DB-synced)
- Drag & drop reordering (UI only - not DB-synced)
- Context switching (personal/work)
- Day/Week view modes
- Utility functions to reduce code duplication (~30% reduction)

### 🚧 Partial/Needs Work
- **Recurring tasks in DB** - Generated client-side, not persistent
- **Reschedule operations** - Updates local state only
- **Drag & drop persistence** - Order not saved to DB
- **Edit recurring series** - "Edit this and future" not DB-synced

### 📋 Planned
- localStorage caching for instant loads
- Deferred sync with intelligent batching
- Keyboard shortcut for adding tasks
- Error handling with user-facing messages
- Context + Reducer for state management
- Break down App.jsx into feature components

## Important Patterns

### Optimistic Updates
```javascript
// 1. Update UI immediately
setAllTasks(updatedState)

// 2. Sync to database
await supabase.from('tasks').update(...)

// 3. Revert on error
if (error) await fetchTasks()
```

### Operation Logging
```javascript
// Log after successful DB operation
operationLog.logOperation({
  type: 'delete',
  taskId,
  task: deletedTask  // Store for undo
})
```

### Utility Functions
```javascript
// Pure, composable helpers
setAllTasks(updateTaskInDate(allTasks, date, taskId, updates))
setAllTasks(deleteTaskFromDate(allTasks, date, taskId))
```

## Development Workflow

**Running Locally:**
```bash
# Frontend (port 5173)
npm run dev

# Backend (port 3001)
cd server && npm run dev
```

**Environment Variables:**
```bash
# .env
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=xxx
VITE_DEV_USER_ID=00000000-0000-0000-0000-000000000001

# server/.env
ANTHROPIC_API_KEY=xxx
SUPABASE_URL=xxx
SUPABASE_SERVICE_KEY=xxx
DEV_USER_ID=xxx
```

## Production Database Safety Protocol

**CRITICAL:** Production data is live user data and must be treated with extreme caution. Any corruption or data loss is unacceptable.

### Core Principles

1. **Never touch production directly** - Always test migrations in dev first
2. **Always backup before changes** - No exceptions
3. **Have rollback capability** - Every migration must be reversible
4. **Verify before executing** - Double-check commands before running on prod
5. **Clone prod → dev for testing** - Test migrations on real data structure

### Database Environments

```
Development Database: https://smnwqlxujrntfgfruodw.supabase.co
  User ID: 00000000-0000-0000-0000-000000000001
  Purpose: Local testing, experimentation, breaking things safely

Production Database: https://lvtqhketgutixmoypxtw.supabase.co
  User ID: a4711878-342e-4c05-a31c-07a0492d541b
  Purpose: Live user data - HANDLE WITH CARE
```

### Available Safety Scripts

Located in project root:

**1. backup-prod.js** - Create timestamped backup of production
```bash
PROD_SUPABASE_SERVICE_KEY=your-key node backup-prod.js
```
- Creates `backups/prod-backup-TIMESTAMP.json`
- Backs up all users, tasks, and subtasks
- Read-only operation (100% safe)
- **Run before ANY production changes**

**2. restore-prod.js** - Restore production from backup
```bash
PROD_SUPABASE_SERVICE_KEY=your-key node restore-prod.js backups/prod-backup-TIMESTAMP.json
```
- Deletes current production data
- Restores from backup file
- 10-second warning before execution
- **Use only for rollbacks or disaster recovery**

**3. clone-prod-to-dev.js** - Copy production data to dev
```bash
PROD_SUPABASE_SERVICE_KEY=your-key node clone-prod-to-dev.js
```
- Deletes dev database
- Clones production data to dev
- Maps prod user ID → dev user ID
- **Use before testing migrations**

**4. migrate-to-prod.js** - Migrate dev data to production (initial setup only)
```bash
PROD_SUPABASE_SERVICE_KEY=your-key node migrate-to-prod.js
```
- Used for initial production deployment
- Not for regular use (prefer direct prod changes via tested migrations)

### Standard Migration Workflow

When you need to change production database structure or data:

```bash
# Step 1: Backup production (always!)
PROD_SUPABASE_SERVICE_KEY=xxx node backup-prod.js

# Step 2: Clone prod data to dev for testing
PROD_SUPABASE_SERVICE_KEY=xxx node clone-prod-to-dev.js

# Step 3: Test migration in dev
# - Run migration script against dev database
# - Verify data integrity in local app (npm run dev)
# - Check for any errors or data corruption

# Step 4: If tests pass, backup production again (fresh backup)
PROD_SUPABASE_SERVICE_KEY=xxx node backup-prod.js

# Step 5: Run migration on production
# - Execute the same migration script against prod
# - Use service_role key for production

# Step 6: Verify production
# - Visit production URL
# - Verify data looks correct
# - Test critical functionality

# Step 7: If something went wrong, rollback
PROD_SUPABASE_SERVICE_KEY=xxx node restore-prod.js backups/prod-backup-TIMESTAMP.json
```

### Backup Best Practices

- **Frequency:** Before every production change (no exceptions)
- **Storage:** Backups stored in `backups/` (gitignored)
- **Retention:** Keep last 10 backups, delete older ones manually
- **Naming:** Auto-timestamped: `prod-backup-2025-10-25T14-30-00.json`
- **Size:** Each backup ~10-50 KB (JSON format)

### What Requires Backups

✅ **Always backup before:**
- Database schema changes (adding/removing columns)
- Data migrations (bulk updates)
- Supabase SQL scripts
- Production deployments with DB changes
- Testing new features that write to DB

❌ **No backup needed for:**
- Code-only changes (no DB impact)
- Frontend styling updates
- Vercel redeployments without DB changes
- Reading production data

### Emergency Procedures

**If production data is corrupted:**
1. Don't panic
2. Immediately create a backup of current state (even if corrupted)
3. Identify most recent good backup in `backups/`
4. Run restore script
5. Verify restoration was successful
6. Investigate root cause before re-attempting change

**If production is down:**
1. Check Vercel deployment logs
2. Check Supabase dashboard for outages
3. Verify environment variables in Vercel
4. Check browser console for errors
5. Rollback to last working deployment in Vercel

### Safety Checklist for Claude/AI

When working with production database, Claude should:
- [ ] Ask for explicit confirmation before any prod DB operation
- [ ] Suggest backup before proceeding
- [ ] Recommend testing in dev first
- [ ] Provide rollback instructions
- [ ] Never assume prod changes are safe
- [ ] Be extra cautious with DELETE or UPDATE operations
- [ ] Verify the database URL before executing commands

### gitignore Protection

The following are gitignored to prevent accidental commits:
- `backups/` - Contains production data snapshots
- `*.backup.json` - Any backup files
- `.env` and `server/.env` - Contain service keys

**Never commit:**
- Production service keys
- Backup files with real data
- Production database URLs in code (use env vars)

## Known Issues / TODOs

1. **Recurring tasks not in database** - Blocks AI from working with recurring tasks
2. **Reschedule doesn't persist** - Loses changes on refresh
3. **No error boundaries** - App crashes aren't caught gracefully
4. **Props drilling in App.jsx** - 24+ props passed to DayView
5. **Undo doesn't work for subtasks** - Only main task operations logged

## Code Style Guidelines

- **Concise over verbose** - Prefer `setAllTasks(deleteTask(...))` over 10-line update blocks
- **Pure functions when possible** - Easier to test and reason about
- **Async/await over promises** - More readable error handling
- **Comments for "why" not "what"** - Code should be self-documenting
- **No emoji in code** - Unless explicitly requested by user

## Testing Strategy

**Current:** Manual testing only (no test suite)

**When to add tests:**
1. After Context/Reducer refactor (architecture stabilizes)
2. Before production deployment
3. When onboarding collaborators

**What to test first:**
- Utility functions (pure, easy to test)
- Database operations (mock Supabase)
- Custom hooks (use react-hooks testing library)

## Refactoring Roadmap

**Priority order based on impact:**
1. Implement recurring tasks in DB (fixes critical gap)
2. Add reschedule DB sync (completes migration)
3. Error handling + user feedback (production-ready)
4. Context + Reducer (reduces complexity)
5. Break down App.jsx (improves maintainability)
6. Add TypeScript gradually (catches bugs early)

## AI Assistant Notes

The AI chat feature uses Claude API with function calling:
- `create_task` - Add new task to database
- `update_task` - Modify existing task
- `delete_task` - Remove task from database

**Limitations:**
- Can't handle recurring tasks yet (not in DB)
- No undo for AI operations (should add)
- No context awareness (can't see what user is looking at)

## Success Metrics

**What "good" looks like:**
- Tasks load instantly (<100ms perceived)
- No visible lag on create/delete/toggle
- Undo feels instant and reliable
- Code is easy to navigate and modify
- Adding new features doesn't require refactoring existing code

## Path to the Vision: Incremental Roadmap

### Phase 1: Foundation (Current → +1 month)
**Goal:** Solid task management base with complete DB persistence

- ✅ Task CRUD with optimistic updates
- ✅ Subtask management
- ✅ Drag & drop reordering with persistence
- 🚧 Recurring tasks fully in DB
- 🚧 Context switching (personal/work)
- 📋 Task completion history tracking
- 📋 Basic analytics (completion rates by day/week)

**Why first:** Can't build AI coaching without reliable data foundation

### Phase 2: Reflection Assistant (+2-3 months)
**Goal:** AI that understands yesterday and helps plan today

**Features:**
- Morning summary: "Yesterday you completed X/Y tasks"
- Reflection prompts: "Why didn't [task] get done?"
- Store reflection data as task metadata
- Pattern detection: "Workouts skipped 4 days in a row"

**Technical:**
- New DB table: `reflections` (date, task_id, reason, sentiment)
- LLM prompt: "Analyze yesterday's task completion and generate friendly summary"
- Tools for AI: `fetchTaskHistory()`, `getCompletionPatterns()`

**UX:**
- Morning modal: "Before we plan today, let's reflect on yesterday"
- Simple free-text input: "Why didn't workout happen?"
- AI generates empathetic response (not judgmental)

### Phase 3: Planning Assistant (+4-6 months)
**Goal:** Natural language → structured task list

**Features:**
- Free-form planning input: "Big presentation at 2pm, need to prep. Want to hit gym."
- AI parses and proposes tasks with times
- User reviews and approves/modifies
- Executor creates approved tasks

**Technical:**
- LLM with tool use:
  - `proposeTask(title, time, duration, subtasks)`
  - `checkScheduleConflicts(date, time)`
  - `getHistoricalPreferences(taskType)` → "User prefers gym at 5pm"
- Staged approval UI (like Cursor's accept/reject)
- Batch task creation on approval

**Key Challenge:** Prompt engineering to prevent over-planning
- System prompt: "Propose 3-7 tasks max, focus on high-impact activities"
- Complexity budget per planning session

### Phase 4: Adaptive Intelligence (+7-9 months)
**Goal:** AI learns patterns and adjusts proactively

**Features:**
- "I have evening plans" → auto-adjust nighttime tasks
- Detect recurring failures (lunch always pushed back)
- Suggest interventions based on detected patterns
- Mobile notifications at learned optimal times

**Technical:**
- Pattern analysis: `detectTaskPatterns(taskType, dateRange)`
- Time-series data on task completion by time of day
- Notification service (SMS/push via Twilio or similar)
- Adjustment rules engine

**Data Model:**
```javascript
patterns: {
  task_type: "lunch",
  success_rate: 0.3,
  common_failure_time: "12:00-14:00",
  success_time: "14:30-15:30",
  blockers: ["meetings run long", "forget"]
}
```

### Phase 5: Habit Coach (+10-12 months)
**Goal:** Atomic habits framework coaching

**Features:**
- Dialogue: "I never eat lunch on time" → coaching conversation
- AI suggests habit-building approaches
- Creates supporting task hierarchies (depth limited)
- Tracks habit formation metrics

**Technical:**
- Atomic habits knowledge base in system prompt
- Decision tree for habit interventions
- Depth-limited task generation (max 3 levels)
- Habit tracking table: `habits` (goal, approach, milestones, progress)

**Example Flow:**
```
User: "I want to eat lunch on time"
AI: "I see this is challenging. Here are 3 approaches:"
  1. Make-it-obvious: Calendar blocking with notifications
  2. Make-it-easy: Meal prep on Sundays
  3. Make-it-attractive: Lunch buddy accountability

User: Selects #2
AI: Proposes task tree:
  - Buy meal prep containers [this weekend]
    - Research container options [tonight]
  - Block Sunday 2-4pm for batch cooking [recurring]
  - Plan 3 easy recipes [this week]

User: Approves (with modifications)
Executor: Creates tasks with dependencies
```

### Technical Architecture for Full Vision

**AI Tool Ecosystem:**
```javascript
// Context gathering
- fetchTaskHistory(dateRange, filters)
- getCompletionPatterns(taskType, metric)
- getUserReflections(dateRange)
- getActiveHabits()

// Task manipulation
- proposeTask(data)  // Returns staged task for approval
- createTask(data)   // Actually creates after approval
- modifyTask(id, changes)
- bulkCreateTasks(tasks[])  // For approved plans

// Pattern analysis
- detectAnomaly(taskType)  // "lunch always late"
- suggestIntervention(problem, framework)  // atomic habits
- getOptimalTime(taskType)  // "user completes workouts at 5pm 80% of time"

// Habit coaching
- generateHabitPlan(goal, approach)
- trackHabitProgress(habitId)
```

**Data Model Extensions:**
```sql
-- Reflections on why tasks weren't completed
reflections (
  id, task_id, date, reason_text,
  sentiment, learned_blocker
)

-- Pattern detection results
task_patterns (
  task_type, time_of_day,
  success_rate, common_blockers
)

-- Habit tracking
habits (
  id, goal, framework_approach,
  start_date, milestones, progress
)

-- AI conversation context
conversation_history (
  id, session_id, role, message,
  tool_calls, created_at
)
```

**Challenges & Mitigations:**

| Challenge | Mitigation Strategy |
|-----------|-------------------|
| Recursive task explosion | Hard limit: max 3 levels, max 20 tasks per plan |
| AI becoming nagging parent | Empathetic prompting: curious, not judgmental |
| Over-planning paralysis | Planning intensity slider in settings |
| Privacy concerns | All AI processing server-side, user owns data |
| Prompt drift | Version control on system prompts, A/B test changes |

## Questions for Discussion

- Should we add keyboard shortcut for "Add Task" (e.g., Ctrl+N)?
- Do we need offline mode, or is optimistic UI enough?
- Should AI operations go through undo/redo system?
- Is it worth adding analytics/telemetry?
- When should we add real authentication?
- How do we measure "helpfulness" of AI suggestions to tune prompts?
