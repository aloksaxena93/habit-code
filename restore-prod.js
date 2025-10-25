// Production Database Restore Script
// Restores production data from a backup file
// Usage: PROD_SUPABASE_SERVICE_KEY=your-key node restore-prod.js backups/prod-backup-TIMESTAMP.json

import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'

const PROD_SUPABASE_URL = 'https://lvtqhketgutixmoypxtw.supabase.co'
const PROD_SUPABASE_KEY = process.env.PROD_SUPABASE_SERVICE_KEY

if (!PROD_SUPABASE_KEY) {
  console.error('❌ Missing PROD_SUPABASE_SERVICE_KEY environment variable')
  console.error('Usage: PROD_SUPABASE_SERVICE_KEY=your-key node restore-prod.js <backup-file>')
  process.exit(1)
}

const backupFile = process.argv[2]
if (!backupFile) {
  console.error('❌ Missing backup file argument')
  console.error('Usage: PROD_SUPABASE_SERVICE_KEY=your-key node restore-prod.js <backup-file>')
  console.error()
  console.error('Example:')
  console.error('  node restore-prod.js backups/prod-backup-2025-10-25T14-30-00.json')
  process.exit(1)
}

const supabase = createClient(PROD_SUPABASE_URL, PROD_SUPABASE_KEY)

async function restore() {
  try {
    console.log('='.repeat(60))
    console.log('🔄 Production Database Restore')
    console.log('='.repeat(60))
    console.log()

    // Load backup file
    console.log(`📂 Loading backup: ${backupFile}`)
    const backupData = JSON.parse(readFileSync(backupFile, 'utf8'))

    console.log()
    console.log('📊 Backup Information:')
    console.log(`   Created: ${backupData.metadata.timestamp}`)
    console.log(`   Database: ${backupData.metadata.database_url}`)
    console.log(`   User ID: ${backupData.metadata.user_id}`)
    console.log(`   Users: ${backupData.users.length}`)
    console.log(`   Tasks: ${backupData.tasks.length}`)
    console.log(`   Subtasks: ${backupData.subtasks.length}`)
    console.log()

    // Safety check
    if (backupData.metadata.database_url !== PROD_SUPABASE_URL) {
      console.error('⚠️  WARNING: Backup is from a different database!')
      console.error(`   Backup DB: ${backupData.metadata.database_url}`)
      console.error(`   Current DB: ${PROD_SUPABASE_URL}`)
      console.error()
    }

    console.log('⚠️  WARNING: This will DELETE all existing data and restore from backup!')
    console.log('   This action CANNOT be undone.')
    console.log()
    console.log('Press Ctrl+C to cancel, or wait 10 seconds to continue...')

    await new Promise(resolve => setTimeout(resolve, 10000))
    console.log()

    console.log('🗑️  Step 1: Deleting existing data...')

    // Delete in correct order (subtasks first due to foreign key constraints)
    const { error: deleteSubtasksError } = await supabase
      .from('subtasks')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000') // Delete all

    if (deleteSubtasksError) {
      throw new Error(`Failed to delete subtasks: ${deleteSubtasksError.message}`)
    }
    console.log('   ✓ Deleted all subtasks')

    const { error: deleteTasksError } = await supabase
      .from('tasks')
      .delete()
      .eq('user_id', backupData.metadata.user_id)

    if (deleteTasksError) {
      throw new Error(`Failed to delete tasks: ${deleteTasksError.message}`)
    }
    console.log('   ✓ Deleted all tasks')

    console.log()
    console.log('📝 Step 2: Restoring users...')

    for (const user of backupData.users) {
      const { error } = await supabase
        .from('users')
        .upsert(user, { onConflict: 'id' })

      if (error) {
        console.error(`   ❌ Failed to restore user ${user.id}: ${error.message}`)
      } else {
        console.log(`   ✓ User: ${user.email || user.id}`)
      }
    }

    console.log()
    console.log('📝 Step 3: Restoring tasks...')

    for (let i = 0; i < backupData.tasks.length; i++) {
      const task = backupData.tasks[i]
      const { error } = await supabase
        .from('tasks')
        .upsert(task, { onConflict: 'id' })

      if (error) {
        console.error(`   ❌ Task ${i + 1}/${backupData.tasks.length}: ${error.message}`)
      } else {
        console.log(`   ✓ Task ${i + 1}/${backupData.tasks.length}: ${task.title}`)
      }
    }

    console.log()
    console.log('📝 Step 4: Restoring subtasks...')

    for (let i = 0; i < backupData.subtasks.length; i++) {
      const subtask = backupData.subtasks[i]
      const { error } = await supabase
        .from('subtasks')
        .upsert(subtask, { onConflict: 'id' })

      if (error) {
        console.error(`   ❌ Subtask ${i + 1}/${backupData.subtasks.length}: ${error.message}`)
      } else {
        console.log(`   ✓ Subtask ${i + 1}/${backupData.subtasks.length}: ${subtask.title}`)
      }
    }

    console.log()
    console.log('🎉 Step 5: Verifying restore...')

    const { data: verifyTasks, error: verifyError } = await supabase
      .from('tasks')
      .select('id')
      .eq('user_id', backupData.metadata.user_id)

    if (verifyError) {
      throw new Error(`Failed to verify restore: ${verifyError.message}`)
    }

    console.log(`   ✓ Database now has ${verifyTasks.length} tasks`)
    console.log()
    console.log('='.repeat(60))
    console.log('✅ Restore completed successfully!')
    console.log('='.repeat(60))
    console.log()

  } catch (error) {
    console.error()
    console.error('❌ Restore failed:', error.message)
    console.error()
    console.error('⚠️  Database may be in an inconsistent state!')
    console.error('   Consider running the restore again or checking the data manually.')
    console.error()
    process.exit(1)
  }
}

restore()
