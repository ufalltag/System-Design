import { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Modal } from '@/components/ui/modal'
import type { ProjectState, ProjectStore } from '@/store/types'
import { localDate } from '../onboarding/assessment'

const display = (date: string) => date.split('-').reverse().join('.')
type Props = { active: ProjectState; save: ProjectStore['saveCommitment'] }

export function CommitmentPanel({ active, save }: Props) {
  const [open, setOpen] = useState(false)
  const { commitment: c } = active
  const met = c?.result === 'met'
  return (
    <section className="grid gap-3 rounded-lg border border-border bg-card p-4">
      <h2>Показ напарнику</h2>
      {c ? (
        <p role="status">
          {display(c.date)} ·{' '}
          {met ? 'Обещание выполнено' : c.sent ? 'Сообщение отправлено' : 'Отправка не подтверждена'}
          {!met && c.result === 'moved' && ' · Показ перенесён'}
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">По желанию подготовь сообщение и отправь его сам.</p>
      )}
      {c && !met && c.date < localDate() && <p>Дата прошла. Выбрать новую?</p>}
      {c?.sent && !met && (
        <Button variant="outline" onClick={() => save({ ...c, result: 'met' })}>
          Выполнил обещание
        </Button>
      )}
      <Button variant="outline" onClick={() => setOpen(true)}>
        {!c ? 'Договориться о показе' : met ? 'Договориться снова' : 'Изменить или перенести'}
      </Button>
      {open && <Editor active={active} save={save} close={() => setOpen(false)} />}
    </section>
  )
}

function Editor({ active, save, close }: Props & { close: () => void }) {
  const today = localDate()
  const previous = active.commitment?.result === 'met' ? undefined : active.commitment
  const [date, setDate] = useState(
    previous?.date ??
      (active.answers.targetDate && active.answers.targetDate > today ? active.answers.targetDate : today),
  )
  const [message, setMessage] = useState(
    previous?.message ??
      `К ${display(date)} покажу ${active.project.name}. Результат — рабочая версия, которую можно попробовать. Спроси меня в этот день, получилось ли.`,
  )
  const lastDate = useRef(date)
  const [notice, setNotice] = useState('')
  const area = useRef<HTMLTextAreaElement>(null)
  const moved = !!previous && previous.date !== date
  const changed = moved || previous?.message !== message
  const valid = date.length === 10 && date >= today && !!message.trim()
  function finish(sent: boolean) {
    save({ date, message, sent, result: moved ? 'moved' : previous?.result })
    close()
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(message)
      setNotice('Скопировано. Отправь сообщение в удобном мессенджере.')
    } catch {
      area.current?.focus()
      area.current?.select()
      setNotice('Буфер обмена недоступен. Скопируй выделенный текст вручную.')
    }
  }
  return (
    <Modal title="Обещание напарнику" close={close}>
      <Field
        type="date"
        label="Дата показа"
        min={today}
        value={date}
        error={date.length !== 10 || date < today ? 'Выбери сегодня или будущую дату' : undefined}
        onChange={(e) => {
          const next = e.target.value
          if (next) {
            setMessage(message.replace(display(lastDate.current), display(next)))
            lastDate.current = next
          }
          setDate(next)
          setNotice('')
        }}
      />
      <label className="grid gap-2 text-sm font-medium">
        Сообщение
        <textarea
          ref={area}
          rows={6}
          className="w-full min-w-0 rounded-md border p-3 text-base font-normal"
          value={message}
          onChange={(e) => {
            setMessage(e.target.value)
            setNotice('')
          }}
        />
      </label>
      {!message.trim() && <p role="alert">Введи сообщение.</p>}
      <p role="status" className="text-sm text-muted-foreground">
        {notice || 'ShipIt ничего не отправляет. После изменения текста или даты подтверди отправку заново.'}
      </p>
      <Button variant="outline" disabled={!valid} onClick={copy}>
        Скопировать
      </Button>
      <Button disabled={!valid} onClick={() => finish(true)}>
        Я отправил сообщение
      </Button>
      <Button variant="outline" disabled={!valid} onClick={() => finish(!changed && !!previous?.sent)}>
        {moved ? 'Перенести показ' : 'Сохранить'}
      </Button>
      <Button variant="outline" onClick={close}>
        {previous ? 'Отмена' : 'Пропустить'}
      </Button>
    </Modal>
  )
}
