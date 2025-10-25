# Habit Code - Context Document

**Last Updated:** 2025-10-22

## Overview

Habit Code is a personal task and habit tracking application built with React. It supports daily/weekly views, recurring tasks, subtasks, and AI-powered task management through natural language.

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

## Questions for Discussion

- Should we add keyboard shortcut for "Add Task" (e.g., Ctrl+N)?
- Do we need offline mode, or is optimistic UI enough?
- Should AI operations go through undo/redo system?
- Is it worth adding analytics/telemetry?
- When should we add real authentication?
