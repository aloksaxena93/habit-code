// Migration script to copy data from dev to production
// Usage: node migrate-to-prod.js

import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'

// Load dev environment variables
dotenv.config()

const DEV_USER_ID = '00000000-0000-0000-0000-000000000001'
const PROD_USER_ID = 'a4711878-342e-4c05-a31c-07a0492d541b'

// Prompt user for production credentials
console.log('='.repeat(60))
console.log('🚀 Habit Code - Dev to Production Migration')
console.log('='.repeat(60))
console.log()

// Check if we have dev credentials
if (!process.env.VITE_SUPABASE_URL || !process.env.VITE_SUPABASE_ANON_KEY) {
  console.error('❌ Missing dev Supabase credentials in .env file')
  console.error('Required: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY')
  process.exit(1)
}

// Get production credentials from command line arguments or environment
const PROD_SUPABASE_URL = process.env.PROD_SUPABASE_URL || 'https://lvtqhketgutixmoypxtw.supabase.co'
const PROD_SUPABASE_KEY = process.env.PROD_SUPABASE_SERVICE_KEY

if (!PROD_SUPABASE_KEY) {
  console.error('❌ Missing production Supabase service key')
  console.error('Please set PROD_SUPABASE_SERVICE_KEY environment variable')
  console.error()
  console.error('Usage:')
  console.error('  PROD_SUPABASE_SERVICE_KEY=your-key node migrate-to-prod.js')
  console.error()
  console.error('Get your service key from:')
  console.error('  Supabase Dashboard → Settings → API → service_role key')
  process.exit(1)
}

if (process.env.VITE_SUPABASE_URL === PROD_SUPABASE_URL) {
  console.error('❌ Dev and Prod URLs are the same!')
  console.error(`   Dev: ${process.env.VITE_SUPABASE_URL}`)
  console.error(`   Prod: ${PROD_SUPABASE_URL}`)
  console.error()
  console.error('Migration aborted to prevent data issues.')
  process.exit(1)
}

console.log('📋 Configuration:')
console.log(`   Dev Database: ${process.env.VITE_SUPABASE_URL}`)
console.log(`   Prod Database: ${PROD_SUPABASE_URL}`)
console.log(`   Dev User ID: ${DEV_USER_ID}`)
console.log(`   Prod User ID: ${PROD_USER_ID}`)
console.log()

// Create Supabase clients
const devSupabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
)

const prodSupabase = createClient(
  PROD_SUPABASE_URL,
  PROD_SUPABASE_KEY
)

async function migrate() {
  try {
    console.log('📊 Step 1: Fetching data from dev database...')

    // Fetch all tasks for dev user
    const { data: tasks, error: tasksError } = await devSupabase
      .from('tasks')
      .select('*')
      .eq('user_id', DEV_USER_ID)
      .order('created_at', { ascending: true })

    if (tasksError) {
      throw new Error(`Failed to fetch tasks: ${tasksError.message}`)
    }

    console.log(`   ✓ Found ${tasks.length} tasks`)

    // Fetch all subtasks for those tasks
    const taskIds = tasks.map(t => t.id)
    let subtasks = []

    if (taskIds.length > 0) {
      const { data: subtasksData, error: subtasksError } = await devSupabase
        .from('subtasks')
        .select('*')
        .in('task_id', taskIds)
        .order('created_at', { ascending: true })

      if (subtasksError) {
        throw new Error(`Failed to fetch subtasks: ${subtasksError.message}`)
      }

      subtasks = subtasksData
    }

    console.log(`   ✓ Found ${subtasks.length} subtasks`)
    console.log()

    if (tasks.length === 0) {
      console.log('⚠️  No tasks found in dev database. Nothing to migrate.')
      return
    }

    // Confirm before proceeding
    console.log('⚠️  WARNING: This will insert data into your PRODUCTION database.')
    console.log('   Existing data will not be deleted, but duplicates may be created.')
    console.log()
    console.log('Press Ctrl+C to cancel, or wait 5 seconds to continue...')

    await new Promise(resolve => setTimeout(resolve, 5000))
    console.log()

    console.log('📝 Step 2: Creating user in production database...')

    // Insert user (if not exists)
    const { error: userError } = await prodSupabase
      .from('users')
      .upsert({
        id: PROD_USER_ID,
        email: 'aloksaxena93@gmail.com',
        created_at: new Date().toISOString()
      }, {
        onConflict: 'id'
      })

    if (userError) {
      throw new Error(`Failed to create user: ${userError.message}`)
    }

    console.log(`   ✓ User ${PROD_USER_ID} ready`)
    console.log()

    console.log('📝 Step 3: Migrating tasks...')

    // Insert tasks with updated user_id
    for (let i = 0; i < tasks.length; i++) {
      const task = { ...tasks[i], user_id: PROD_USER_ID }
      const { error: taskError } = await prodSupabase
        .from('tasks')
        .upsert(task, {
          onConflict: 'id'
        })

      if (taskError) {
        console.error(`   ❌ Failed to insert task ${task.id}: ${taskError.message}`)
      } else {
        console.log(`   ✓ Task ${i + 1}/${tasks.length}: ${task.title}`)
      }
    }

    console.log()
    console.log('📝 Step 4: Migrating subtasks...')

    // Insert subtasks
    if (subtasks.length > 0) {
      for (let i = 0; i < subtasks.length; i++) {
        const subtask = subtasks[i]
        const { error: subtaskError } = await prodSupabase
          .from('subtasks')
          .upsert(subtask, {
            onConflict: 'id'
          })

        if (subtaskError) {
          console.error(`   ❌ Failed to insert subtask ${subtask.id}: ${subtaskError.message}`)
        } else {
          console.log(`   ✓ Subtask ${i + 1}/${subtasks.length}: ${subtask.title}`)
        }
      }
    } else {
      console.log('   (no subtasks to migrate)')
    }

    console.log()
    console.log('🎉 Step 5: Verifying migration...')

    // Verify the migration
    const { data: verifyTasks, error: verifyError } = await prodSupabase
      .from('tasks')
      .select('id')
      .eq('user_id', PROD_USER_ID)

    if (verifyError) {
      throw new Error(`Failed to verify migration: ${verifyError.message}`)
    }

    console.log(`   ✓ Production database now has ${verifyTasks.length} tasks`)
    console.log()
    console.log('='.repeat(60))
    console.log('✅ Migration completed successfully!')
    console.log('='.repeat(60))
    console.log()
    console.log('Next steps:')
    console.log('  1. Visit your production URL to verify the data')
    console.log('  2. Update VITE_DEV_USER_ID in Vercel to:', PROD_USER_ID)
    console.log()

  } catch (error) {
    console.error()
    console.error('❌ Migration failed:', error.message)
    console.error()
    process.exit(1)
  }
}

// Run the migration
migrate()
