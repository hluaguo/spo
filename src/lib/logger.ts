import { createConsola } from "consola"

export const logger = createConsola({
  level: process.env.DEBUG ? 4 : 3,
  formatOptions: {
    date: true,
    colors: true,
  },
})

export function createTaskLogger(task: string) {
  return logger.withTag(task)
}
