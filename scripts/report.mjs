import { readFileSync } from 'node:fs'
const workflow = JSON.parse(readFileSync('automation/wafra-demo.json', 'utf8'))
const input = JSON.parse(readFileSync(process.argv[2], 'utf8'))
if (input.format !== 'wafra-summary-v1' || input.mode !== 'demo')
  throw Error('Export a demo summary in Settings')
const url = 'http://127.0.0.1:5678/webhook-test/wafra-demo-summary'
if (!workflow.nodes.some((n) => n.parameters.path === 'wafra-demo-summary')) throw Error('Missing workflow')
const r = await fetch(url, {
  method: 'POST',
  body: JSON.stringify(input),
  headers: { 'content-type': 'application/json' },
  redirect: 'error',
  signal: AbortSignal.timeout(10000),
})
if (!r.ok) throw Error('Start the test webhook in local n8n first')
console.log(await r.json())
