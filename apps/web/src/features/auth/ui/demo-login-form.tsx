import { useState } from 'react'
import { SubmitButton } from '@/shared/ui/button'
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { Spinner } from '@/shared/ui/spinner'
import { useDemoLogin } from '../model/use-auth-actions'

/** Вход без пароля — доступен только в dev-окружении (решает сервер) */
export function DemoLoginForm() {
  const [name, setName] = useState('')
  const login = useDemoLogin()

  return (
    <form
      className="demo-login"
      aria-busy={login.isPending}
      onSubmit={(e) => {
        e.preventDefault()
        if (!login.isPending) login.mutate(name)
      }}
    >
      <FieldGroup className="gap-3">
        <Field>
          <FieldLabel htmlFor="demo-name">Имя для демо</FieldLabel>
          <Input
            id="demo-name"
            placeholder="Например, Анна"
            autoComplete="nickname"
            aria-describedby="demo-tip"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
          />
          <FieldDescription id="demo-tip">
            Без имени откроется пример с задачами и бюджетом. Укажите имя для отдельного блокнота.
          </FieldDescription>
        </Field>
        <SubmitButton variant="default" size="lg" busy={login.isPending}>
          {login.isPending && <Spinner />}
          {login.isPending ? 'Открываем…' : 'Открыть демо'}
        </SubmitButton>
      </FieldGroup>
    </form>
  )
}
