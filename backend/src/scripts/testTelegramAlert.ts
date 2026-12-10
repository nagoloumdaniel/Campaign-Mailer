/**
 * Sends one alert per layer to the Telegram chat, to check the bot, the chat
 * and the message format from a terminal.
 *
 *   npm run alerts:test --workspace backend -- --force
 *
 * --force skips the production filter (outside production nothing is sent).
 * Without TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID set to real values, nothing
 * is sent and the script says so.
 */
import {
  LAYERS,
  resetAlerts,
  sendAlert,
  telegramConfig,
} from '../services/telegramAlerts.js'

const force = process.argv.includes('--force') || process.argv.includes('--forcer')

if (!telegramConfig()) {
  console.log(
    'Telegram is not configured (TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID missing or A_REMPLIR). Nothing sent.',
  )
  process.exit(0)
}

if (!force && process.env.NODE_ENV !== 'production') {
  console.log(
    'Not in production: nothing is sent. Pass --force to send the test alerts anyway.',
  )
  process.exit(0)
}

resetAlerts()

for (const layer of LAYERS) {
  await sendAlert({
    layer,
    title: `Test alert (${layer})`,
    message: 'Sent by npm run alerts:test. Nothing is wrong.',
    context: { path: '/test', service: layer === 'service' ? 'Test service' : undefined },
    force,
  })
  console.log(`sent: ${layer}`)
}
