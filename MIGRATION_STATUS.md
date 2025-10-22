# Database Migration Status

## Architecture

We now have a unified data layer abstraction:
- `useTaskData` - Single place to switch between localStorage and Supabase
- Set `USE_SUPABASE = true/false` in `src/hooks/useTaskData.js` to toggle

## ✅ Migrated to Database (Working)

1. **Create Task** (`src/App.jsx:addTask`)
   - Regular tasks save to Supabase
   - Subtasks included
   - ✅ Persists across refreshes

2. **Delete Task** (`src/App.jsx:handleDeleteClick`)
   - Single task deletion works
   - ✅ Persists across refreshes

3. **Toggle Task Complete** (`src/App.jsx:onToggleTask`)
   - Checkbox state saves to DB
   - ✅ Persists across refreshes

4. **AI Operations** (`server/index.js`)
   - AI creates tasks → DB
   - AI updates tasks → DB
   - AI deletes tasks → DB
   - ✅ Real-time sync via Supabase

## ⚠️ Still Using Local State (Needs Migration)

### High Priority

1. **Edit Task** (`src/hooks/useTaskOperations.js:saveEdit`)
   - Currently: `setAllTasks()` only
   - Needed: Call `updateTask()` from operations
   - Lines: 75-112

2. **Add/Edit/Delete Subtasks** (`src/hooks/useTaskOperations.js`)
   - `addSubTask` (line 243)
   - `toggleSubTask` (line 267)
   - `deleteSubTask` (line 293)
   - `editSubTask` (line 311)
   - All modify local state only

3. **Recurring Tasks** (`src/hooks/useRecurringTasks.js`)
   - `addRecurringTask` - Creates multiple task instances
   - Currently all localStorage
   - Needs full DB implementation

### Medium Priority

4. **Drag & Drop Reorder** (`src/hooks/useDragAndDrop.js`)
   - Changes `task_order` field
   - Need to update DB after drag

5. **Reschedule Tasks** (`src/hooks/useTaskOperations.js`)
   - `rescheduleTaskInstance` (line 124)
   - `rescheduleThisAndFuture` (line 168)
   - Moves tasks between dates

### Low Priority

6. **Delete Recurring Series** (`src/App.jsx:298`)
   - "Delete This and Future Instances"
   - Need to delete by recurring_id + date filter

## Next Steps to Complete Migration

### Quick Wins (Do These Next)

1. **Update Edit Task**
```javascript
// In useTaskOperations, accept `updateTask` as parameter
const saveEdit = async (currentDate) => {
  if (editTitle.trim() === '') return

  await updateTask(editingTaskId, {
    title: editTitle,
    description: editDescription,
    weight: editWeight
  })

  resetEditForm()
}
```

2. **Update Subtask Operations**
```javascript
// Need to add these to useSupabase:
- createSubtask(taskId, title)
- updateSubtask(subtaskId, updates)
- deleteSubtask(subtaskId)
- toggleSubtaskComplete(subtaskId, currentCompleted)
```

### Future Work

3. **Recurring Tasks**
   - Need server-side logic to generate instances
   - Consider CRON job or on-demand generation

4. **Drag & Drop**
   - Batch update task_order for multiple tasks
   - Debounce to avoid too many DB calls

## How to Switch Back to localStorage

If needed, change one line in `src/hooks/useTaskData.js`:
```javascript
const USE_SUPABASE = false  // Change to true/false
```

Everything will work with localStorage again (though some features will break if they expect Supabase-specific features).
