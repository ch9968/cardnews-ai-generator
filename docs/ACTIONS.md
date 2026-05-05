# Server Actions

All data mutations go through Server Actions in `lib/actions/`. One file per domain (e.g., `tasks.ts`, `projects.ts`).

## Standard Pattern

```typescript
'use server'

import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { createTaskSchema } from '@/lib/validations/task'

type ActionResult<T = null> = { data?: T; error?: string }

export async function createTask(
  input: z.infer<typeof createTaskSchema>
): Promise<ActionResult<{ id: string }>> {
  // 1. Validate
  const parsed = createTaskSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  // 2. Auth check
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  // 3. DB operation
  const { data, error } = await supabase
    .from('tasks')
    .insert({ ...parsed.data, user_id: user.id })
    .select()
    .single()
  if (error) return { error: error.message }

  // 4. Revalidate
  revalidatePath('/dashboard')
  return { data: { id: data.id } }
}
```

## Calling from Client

```typescript
import { toast } from 'sonner'

const result = await createTask(formData)
if (result.error) {
  toast.error(result.error)
  return
}
toast.success('Task created')
```

## Rules

- Always validate input with Zod. Schema files go in `lib/validations/`.
- Always check auth with `getUser()` at the start.
- Call `revalidatePath()` after mutations that affect displayed data.
- Keep actions focused — one action per operation (create, update, delete).
- Never expose raw DB errors to users. Map to friendly messages.
