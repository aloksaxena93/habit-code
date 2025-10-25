// Production Database Backup Script
// Creates timestamped JSON backups of all production data
// Usage: PROD_SUPABASE_SERVICE_KEY=your-key node backup-prod.js

import { createClient } from '@supabase/supabase-js'
import { writeFileSync, mkdirSync } from 'fs'
import { join } from 'path'

const PROD_SUPABASE_URL = 'https://lvtqhketgutixmoypxtw.supabase.co'
const PROD_SUPABASE_KEY = process.env.PROD_SUPABASE_SERVICE_KEY
const PROD_USER_ID = 'a4711878-342e-4c05-a31c-07a0492d541b'

if (!PROD_SUPABASE_KEY) {
  console.error('❌ Missing PROD_SUPABASE_SERVICE_KEY environment variable')
  console.error('Usage: PROD_SUPABASE_SERVICE_KEY=your-key node backup-prod.js')
  process.exit(1)
}

const supabase = createClient(PROD_SUPABASE_URL, PROD_SUPABASE_KEY)

async function backup() {
  try {
    console.log('='.repeat(60))
    console.log('💾 Production Database Backup')
    console.log('='.repeat(60))
    console.log()
    console.log(`Database: ${PROD_SUPABASE_URL}`)
    console.log(`User ID: ${PROD_USER_ID}`)
    console.log()

    // Create backups directory if it doesn't exist
    const backupsDir = join(process.cwd(), 'backups')
    try {
      mkdirSync(backupsDir, { recursive: true })
    } catch (err) {
      // Directory might already exist
    }

    // Generate timestamp for backup filename
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('.')[0]
    const backupFile = join(backupsDir, `prod-backup-${timestamp}.json`)

    console.log('📊 Fetching production data...')

    // Fetch all users
    const { data: users, error: usersError } = await supabase
      .from('users')
      .select('*')

    if (usersError) throw new Error(`Failed to fetch users: ${usersError.message}`)
    console.log(`   ✓ ${users.length} users`)

    // Fetch all tasks
    const { data: tasks, error: tasksError } = await supabase
      .from('tasks')
      .select('*')
      .eq('user_id', PROD_USER_ID)
      .order('created_at', { ascending: true })

    if (tasksError) throw new Error(`Failed to fetch tasks: ${tasksError.message}`)
    console.log(`   ✓ ${tasks.length} tasks`)

    // Fetch all subtasks
    const taskIds = tasks.map(t => t.id)
    let subtasks = []

    if (taskIds.length > 0) {
      const { data: subtasksData, error: subtasksError } = await supabase
        .from('subtasks')
        .select('*')
        .in('task_id', taskIds)
        .order('created_at', { ascending: true })

      if (subtasksError) throw new Error(`Failed to fetch subtasks: ${subtasksError.message}`)
      subtasks = subtasksData
    }

    console.log(`   ✓ ${subtasks.length} subtasks`)
    console.log()

    // Create backup object
    const backup = {
      metadata: {
        timestamp: new Date().toISOString(),
        database_url: PROD_SUPABASE_URL,
        user_id: PROD_USER_ID,
        version: '1.0'
      },
      users,
      tasks,
      subtasks
    }

    // Write to file
    writeFileSync(backupFile, JSON.stringify(backup, null, 2))

    console.log('✅ Backup created successfully!')
    console.log()
    console.log(`📁 File: ${backupFile}`)
    console.log(`📊 Size: ${(JSON.stringify(backup).length / 1024).toFixed(2)} KB`)
    console.log()
    console.log('='.repeat(60))
    console.log()
    console.log('💡 To restore from this backup, run:')
    console.log(`   PROD_SUPABASE_SERVICE_KEY=your-key node restore-prod.js ${backupFile}`)
    console.log()

  } catch (error) {
    console.error()
    console.error('❌ Backup failed:', error.message)
    console.error()
    process.exit(1)
  }
}

backup()
