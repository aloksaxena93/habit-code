// Clone Production to Dev Script
// Copies all production data to dev environment for migration testing
// Usage: PROD_SUPABASE_SERVICE_KEY=your-key node clone-prod-to-dev.js

import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'

dotenv.config()

const PROD_SUPABASE_URL = 'https://lvtqhketgutixmoypxtw.supabase.co'
const PROD_SUPABASE_KEY = process.env.PROD_SUPABASE_SERVICE_KEY
const PROD_USER_ID = 'a4711878-342e-4c05-a31c-07a0492d541b'

const DEV_SUPABASE_URL = process.env.VITE_SUPABASE_URL
const DEV_SUPABASE_KEY = process.env.VITE_SUPABASE_ANON_KEY
const DEV_USER_ID = '00000000-0000-0000-0000-000000000001'

if (!PROD_SUPABASE_KEY) {
  console.error('❌ Missing PROD_SUPABASE_SERVICE_KEY environment variable')
  console.error('Usage: PROD_SUPABASE_SERVICE_KEY=your-key node clone-prod-to-dev.js')
  process.exit(1)
}

if (!DEV_SUPABASE_URL || !DEV_SUPABASE_KEY) {
  console.error('❌ Missing dev Supabase credentials in .env')
  console.error('Required: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY')
  process.exit(1)
}

const prodSupabase = createClient(PROD_SUPABASE_URL, PROD_SUPABASE_KEY)
const devSupabase = createClient(DEV_SUPABASE_URL, DEV_SUPABASE_KEY)

async function cloneProdToDev() {
  try {
    console.log('='.repeat(60))
    console.log('🔄 Clone Production to Dev')
    console.log('='.repeat(60))
    console.log()
    console.log('📋 Configuration:')
    console.log(`   Prod Database: ${PROD_SUPABASE_URL}`)
    console.log(`   Dev Database: ${DEV_SUPABASE_URL}`)
    console.log(`   Prod User ID: ${PROD_USER_ID}`)
    console.log(`   Dev User ID: ${DEV_USER_ID}`)
    console.log()

    // Safety check
    if (PROD_SUPABASE_URL === DEV_SUPABASE_URL) {
      console.error('❌ Prod and Dev databases are the same!')
      console.error('   This operation would delete production data.')
      console.error('   Aborting for safety.')
      process.exit(1)
    }

    console.log('📊 Step 1: Fetching production data...')

    // Fetch production data
    const { data: prodTasks, error: prodTasksError } = await prodSupabase
      .from('tasks')
      .select('*')
      .eq('user_id', PROD_USER_ID)
      .order('created_at', { ascending: true })

    if (prodTasksError) {
      throw new Error(`Failed to fetch prod tasks: ${prodTasksError.message}`)
    }
    console.log(`   ✓ ${prodTasks.length} tasks from production`)

    const taskIds = prodTasks.map(t => t.id)
    let prodSubtasks = []

    if (taskIds.length > 0) {
      const { data: subtasksData, error: subtasksError } = await prodSupabase
        .from('subtasks')
        .select('*')
        .in('task_id', taskIds)
        .order('created_at', { ascending: true })

      if (subtasksError) {
        throw new Error(`Failed to fetch prod subtasks: ${subtasksError.message}`)
      }
      prodSubtasks = subtasksData
    }

    console.log(`   ✓ ${prodSubtasks.length} subtasks from production`)
    console.log()

    if (prodTasks.length === 0) {
      console.log('⚠️  No production data to clone.')
      return
    }

    console.log('⚠️  WARNING: This will DELETE all dev data and replace it with production data!')
    console.log('   Dev database will become an exact copy of production.')
    console.log()
    console.log('Press Ctrl+C to cancel, or wait 5 seconds to continue...')

    await new Promise(resolve => setTimeout(resolve, 5000))
    console.log()

    console.log('🗑️  Step 2: Clearing dev database...')

    // Delete dev subtasks first (foreign key constraints)
    const { error: deleteDevSubtasksError } = await devSupabase
      .from('subtasks')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000') // Delete all

    if (deleteDevSubtasksError) {
      throw new Error(`Failed to delete dev subtasks: ${deleteDevSubtasksError.message}`)
    }
    console.log('   ✓ Deleted all dev subtasks')

    // Delete dev tasks
    const { error: deleteDevTasksError } = await devSupabase
      .from('tasks')
      .delete()
      .eq('user_id', DEV_USER_ID)

    if (deleteDevTasksError) {
      throw new Error(`Failed to delete dev tasks: ${deleteDevTasksError.message}`)
    }
    console.log('   ✓ Deleted all dev tasks')
    console.log()

    console.log('📝 Step 3: Cloning tasks to dev...')

    // Clone tasks with dev user_id
    for (let i = 0; i < prodTasks.length; i++) {
      const task = { ...prodTasks[i], user_id: DEV_USER_ID }
      const { error } = await devSupabase
        .from('tasks')
        .upsert(task, { onConflict: 'id' })

      if (error) {
        console.error(`   ❌ Task ${i + 1}/${prodTasks.length}: ${error.message}`)
      } else {
        console.log(`   ✓ Task ${i + 1}/${prodTasks.length}: ${task.title}`)
      }
    }

    console.log()
    console.log('📝 Step 4: Cloning subtasks to dev...')

    if (prodSubtasks.length > 0) {
      for (let i = 0; i < prodSubtasks.length; i++) {
        const subtask = prodSubtasks[i]
        const { error } = await devSupabase
          .from('subtasks')
          .upsert(subtask, { onConflict: 'id' })

        if (error) {
          console.error(`   ❌ Subtask ${i + 1}/${prodSubtasks.length}: ${error.message}`)
        } else {
          console.log(`   ✓ Subtask ${i + 1}/${prodSubtasks.length}: ${subtask.title}`)
        }
      }
    } else {
      console.log('   (no subtasks to clone)')
    }

    console.log()
    console.log('🎉 Step 5: Verifying clone...')

    const { data: verifyTasks, error: verifyError } = await devSupabase
      .from('tasks')
      .select('id')
      .eq('user_id', DEV_USER_ID)

    if (verifyError) {
      throw new Error(`Failed to verify clone: ${verifyError.message}`)
    }

    console.log(`   ✓ Dev database now has ${verifyTasks.length} tasks`)
    console.log()
    console.log('='.repeat(60))
    console.log('✅ Clone completed successfully!')
    console.log('='.repeat(60))
    console.log()
    console.log('Next steps:')
    console.log('  1. Test your migration in dev environment')
    console.log('  2. Validate results in local app (npm run dev)')
    console.log('  3. If successful, run migration on production')
    console.log()

  } catch (error) {
    console.error()
    console.error('❌ Clone failed:', error.message)
    console.error()
    process.exit(1)
  }
}

cloneProdToDev()
