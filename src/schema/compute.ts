import { z } from 'zod'

export const credentialsSchema = z.object({
  username: z
    .string()
    .min(1, 'Username is required')
    .min(3, 'Username must be at least 3 characters')
    .max(10, 'Username must be at max 10 characters')
    .regex(
      /^[a-zA-Z0-9_]+$/,
      'Username can only contain letters, numbers, and underscores',
    )
    .trim(), // Sanitization: Removes leading/trailing spaces
  password: z
    .string()
    .min(1, 'Password is required')
    .min(4, 'Password must be at least 4 characters')
    .max(12, 'Password must be at max 12 characters')
    .trim(), // Sanitization: Removes leading/trailing spaces
})
