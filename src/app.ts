import { Hono } from 'hono'

const app = new Hono()

type TelegramUpdate = {
  message?: {
    chat?: { id?: number }
    text?: string
  }
}

app.get('/', (c) => {
  return c.text('Hello Hono!')
})

app.get('/marco', (c) => {
  return c.text('polo')
})

app.post('/telegram/webhook', async (c) => {
  const botToken = process.env.TELEGRAM_BOT_TOKEN
  const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET

  if (!botToken || !webhookSecret) {
    return c.json({ ok: false, error: 'Telegram bot is not configured' }, 500)
  }

  if (c.req.header('X-Telegram-Bot-Api-Secret-Token') !== webhookSecret) {
    return c.json({ ok: false, error: 'Unauthorized' }, 401)
  }

  let update: TelegramUpdate
  try {
    update = await c.req.json<TelegramUpdate>()
  } catch {
    return c.json({ ok: false, error: 'Invalid JSON' }, 400)
  }

  const message = update.message
  if (typeof message?.chat?.id !== 'number' || typeof message.text !== 'string') {
    return c.json({ ok: true })
  }

  try {
    const telegramResponse = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: message.chat.id, text: message.text })
    })
    const result = await telegramResponse.json() as { ok?: boolean }

    if (!telegramResponse.ok || result.ok !== true) {
      return c.json({ ok: false, error: 'Telegram message delivery failed' }, 502)
    }
  } catch {
    return c.json({ ok: false, error: 'Telegram message delivery failed' }, 502)
  }

  return c.json({ ok: true })
})

export default app
