import type {
  StepCommand,
  TaskCreateInput,
  TaskDTO,
  TaskListQuery,
  TaskUpdateInput,
} from '@balance/contracts'
import { http, withQuery } from '@/shared/api'

export const taskApi = {
  get: (id: string) => http.get<TaskDTO>(`/tasks/${encodeURIComponent(id)}`),
  list: (query: TaskListQuery) => http.get<TaskDTO[]>(withQuery('/tasks', { ...query })),
  create: (input: TaskCreateInput) => http.post<TaskDTO>('/tasks', input),
  update: (id: string, input: TaskUpdateInput) => http.patch<TaskDTO>(`/tasks/${id}`, input),
  step: (id: string, command: StepCommand) => http.post<TaskDTO>('/tasks/' + id + '/steps', command),
  remove: (id: string) => http.delete(`/tasks/${id}`),
}
