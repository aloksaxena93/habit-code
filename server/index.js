import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { createClient } from '@supabase/supabase-js'
import Anthropic from '@anthropic-ai/sdk'

// Load environment variables
dotenv.config()

const app = express()
const PORT = process.env.PORT || 3001

// Middleware
app.use(cors())
app.use(express.json())

// Initialize Supabase client
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
)

// Initialize Claude client
const anthropic = new Anthropic({
  apiKey: process.env.CLAUDE_API_KEY,
})

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// AI chat endpoint
app.post('/api/ai', async (req, res) => {
  try {
    const { message } = req.body
    const userId = process.env.DEV_USER_ID // Hardcoded for local dev

    // Fetch user's tasks from database
    const { data: tasks, error: tasksError } = await supabase
      .from('tasks')
      .select(`
        *,
        subtasks (*)
      `)
      .eq('user_id', userId)
      .order('date', { ascending: true })
      .order('task_order', { ascending: true })

    if (tasksError) {
      console.error('Error fetching tasks:', tasksError)
      return res.status(500).json({ error: 'Failed to fetch tasks' })
    }

    // Prepare context for Claude
    const tasksContext = JSON.stringify(tasks, null, 2)
    const currentDate = new Date().toISOString().split('T')[0]

    // System prompt with tools for task operations
    const systemPrompt = `You are an AI assistant for a task management app called Habit Code.

Current date: ${currentDate}

The user has the following tasks:
${tasksContext}

You can help the user:
- Create new tasks
- Modify existing tasks
- Delete tasks
- Mark tasks as complete/incomplete
- Reschedule tasks
- Analyze their habits and provide insights

When creating or modifying tasks, use the tools provided. Always be helpful and concise.`

    // Call Claude API with tools
    const response = await anthropic.messages.create({
      model: 'claude-3-haiku-20240307',
      max_tokens: 2048,
      system: systemPrompt,
      messages: [
        {
          role: 'user',
          content: message
        }
      ],
      tools: [
        {
          name: 'create_task',
          description: 'Create a new task for the user',
          input_schema: {
            type: 'object',
            properties: {
              title: { type: 'string', description: 'Task title' },
              description: { type: 'string', description: 'Task description (optional)' },
              date: { type: 'string', description: 'Date in YYYY-MM-DD format' },
              context: { type: 'string', enum: ['personal', 'work'], description: 'Task context' },
              weight: { type: 'number', description: 'Task weight (1-3), default 1' },
              subtasks: {
                type: 'array',
                items: { type: 'string' },
                description: 'Array of subtask titles (optional)'
              }
            },
            required: ['title', 'date', 'context']
          }
        },
        {
          name: 'update_task',
          description: 'Update an existing task',
          input_schema: {
            type: 'object',
            properties: {
              task_id: { type: 'string', description: 'UUID of the task to update' },
              title: { type: 'string', description: 'New title (optional)' },
              description: { type: 'string', description: 'New description (optional)' },
              date: { type: 'string', description: 'New date in YYYY-MM-DD format (optional)' },
              completed: { type: 'boolean', description: 'Completion status (optional)' },
              weight: { type: 'number', description: 'New weight (optional)' }
            },
            required: ['task_id']
          }
        },
        {
          name: 'delete_task',
          description: 'Delete a task',
          input_schema: {
            type: 'object',
            properties: {
              task_id: { type: 'string', description: 'UUID of the task to delete' }
            },
            required: ['task_id']
          }
        }
      ]
    })

    // Process tool calls if any
    const toolResults = []

    for (const block of response.content) {
      if (block.type === 'tool_use') {
        const { name, input, id } = block
        let result

        try {
          switch (name) {
            case 'create_task': {
              // Get max task_order for the date
              const { data: existingTasks } = await supabase
                .from('tasks')
                .select('task_order')
                .eq('user_id', userId)
                .eq('date', input.date)
                .order('task_order', { ascending: false })
                .limit(1)

              const nextOrder = existingTasks?.length > 0 ? existingTasks[0].task_order + 1 : 0

              // Create the task
              const { data: newTask, error: createError } = await supabase
                .from('tasks')
                .insert({
                  user_id: userId,
                  title: input.title,
                  description: input.description || '',
                  date: input.date,
                  context: input.context,
                  weight: input.weight || 1,
                  task_order: nextOrder,
                  completed: false,
                  is_recurring: false
                })
                .select()
                .single()

              if (createError) throw createError

              // Create subtasks if provided
              if (input.subtasks && input.subtasks.length > 0) {
                const subtasksToInsert = input.subtasks.map((title, index) => ({
                  task_id: newTask.id,
                  title,
                  subtask_order: index,
                  completed: false
                }))

                const { error: subtasksError } = await supabase
                  .from('subtasks')
                  .insert(subtasksToInsert)

                if (subtasksError) throw subtasksError
              }

              result = { success: true, task: newTask }
              break
            }

            case 'update_task': {
              const updates = {}
              if (input.title !== undefined) updates.title = input.title
              if (input.description !== undefined) updates.description = input.description
              if (input.date !== undefined) updates.date = input.date
              if (input.weight !== undefined) updates.weight = input.weight
              if (input.completed !== undefined) {
                updates.completed = input.completed
                updates.completed_at = input.completed ? new Date().toISOString() : null
              }

              const { data: updatedTask, error: updateError } = await supabase
                .from('tasks')
                .update(updates)
                .eq('id', input.task_id)
                .eq('user_id', userId)
                .select()
                .single()

              if (updateError) throw updateError

              result = { success: true, task: updatedTask }
              break
            }

            case 'delete_task': {
              const { error: deleteError } = await supabase
                .from('tasks')
                .delete()
                .eq('id', input.task_id)
                .eq('user_id', userId)

              if (deleteError) throw deleteError

              result = { success: true, deleted_task_id: input.task_id }
              break
            }

            default:
              result = { error: 'Unknown tool' }
          }
        } catch (error) {
          console.error(`Error executing ${name}:`, error)
          result = { error: error.message }
        }

        toolResults.push({
          type: 'tool_result',
          tool_use_id: id,
          content: JSON.stringify(result)
        })
      }
    }

    // If there were tool calls, get Claude's final response
    let finalResponse = response

    if (toolResults.length > 0) {
      finalResponse = await anthropic.messages.create({
        model: 'claude-3-haiku-20240307',
        max_tokens: 1024,
        system: systemPrompt,
        messages: [
          { role: 'user', content: message },
          { role: 'assistant', content: response.content },
          { role: 'user', content: toolResults }
        ]
      })
    }

    // Extract text response
    const textContent = finalResponse.content.find(block => block.type === 'text')
    const assistantMessage = textContent?.text || 'Task completed successfully!'

    res.json({
      message: assistantMessage,
      toolCalls: toolResults.length
    })

  } catch (error) {
    console.error('AI endpoint error:', error)
    res.status(500).json({
      error: 'Failed to process AI request',
      details: error.message
    })
  }
})

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Habit Code server running on http://localhost:${PORT}`)
  console.log(`📊 Using dev user ID: ${process.env.DEV_USER_ID}`)
})
