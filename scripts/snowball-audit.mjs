#!/usr/bin/env node
/**
 * Zero-dependency offline CLI:
 *  - node scripts/snowball-audit.mjs summary
 *  - node scripts/snowball-audit.mjs snowball --turns 50 --ctx 24
 *  - node scripts/snowball-audit.mjs config --client zed|aider|continue|roo
 *  - node scripts/snowball-audit.mjs vat --country CH|DE|FR|GR
 * No API keys are ever read or uploaded.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'zed-snowball-2026-12-11.json'), 'utf8'));

const args = process.argv.slice(2);
const cmd = args[0] || 'summary';

function argVal(flag, fallback) {
  const idx = args.indexOf(flag);
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : fallback;
}

if (cmd === 'summary') {
  const m = data.metrics;
  console.log(`[jvlangai.com ${data.date}] Monitored: ${m.monitoredStations} | Online: ${m.onlineStations} (${m.survivalRatePct}%) | >=3d Offline Warning: ${m.warningOffline3dPlus} (${m.warningRatePct}%)`);
  console.log('Verify live green status before topping up: https://jvlangai.com/alive?utm_source=zed_snowball_cli');
} else if (cmd === 'snowball') {
  const turns = Math.max(1, Number(argVal('--turns', 50)));
  const baseCtx = Math.max(1, Number(argVal('--ctx', 24)));
  const perTurn = Number(argVal('--step', 1.5));
  const pricePerM = Number(argVal('--price', 3.0));
  let trueK = 0;
  let fakeK = 0;
  for (let i = 0; i < turns; i++) {
    const ctx = baseCtx + i * perTurn;
    fakeK += ctx;
    trueK += i === 0 ? ctx * 1.25 : (ctx - perTurn) * 0.10 + perTurn * 1.25;
  }
  const trueUsd = (trueK / 1000) * pricePerM;
  const fakeUsd = (fakeK / 1000) * pricePerM;
  console.log(`Turns: ${turns} | BaseCtx: ${baseCtx}K | Step: +${perTurn}K/turn | Rate: $${pricePerM}/1M`);
  console.log(`True Prompt Cache (10% read): $${trueUsd.toFixed(2)}`);
  console.log(`Fake Cache / 5m TTL Miss:     $${fakeUsd.toFixed(2)} (${(fakeUsd / Math.max(0.01, trueUsd)).toFixed(1)}x cost!)`);
  console.log('Compare live cache-passing relays: https://jvlangai.com/alive?utm_source=zed_snowball_cli');
} else if (cmd === 'config') {
  const client = (argVal('--client', 'zed')).toLowerCase();
  const baseUrl = argVal('--base', 'https://YOUR_VERIFIED_RELAY_DOMAIN');
  const templates = {
    zed: JSON.stringify({
      language_models: {
        openai_compatible: {
          "Jvlang-Verified-Relay": {
            api_url: `${baseUrl}/v1`,
            available_models: [{ name: "claude-sonnet-4-6", display_name: "Claude Sonnet (Relay)", max_tokens: 200000 }]
          }
        }
      }
    }, null, 2),
    continue: `name: Jvlang Verified Relay Config
version: 1.0.0
schema: v1
models:
  - name: Claude Sonnet via Verified Relay
    provider: openai
    model: claude-sonnet-4-6
    apiBase: ${baseUrl}/v1
    apiKey: ${YOUR_API_KEY_ENV}
    capabilities:
      - tool_use
`,
    roo: JSON.stringify({
      apiProvider: "openai",
      openAiBaseUrl: `${baseUrl}/v1`,
      openAiModelId: "claude-sonnet-4-6",
      openAiNativeToolCalling: true
    }, null, 2),
    aider: `# macOS / Linux (Aider Anthropic + OpenAI Compatible)
export ANTHROPIC_BASE_URL="${baseUrl}"
export ANTHROPIC_API_KEY="sk-REPLACE_ME"
# Or OpenAI Compatible:
export OPENAI_API_BASE="${baseUrl}/v1"
export OPENAI_API_KEY="sk-REPLACE_ME"
aider --model claude-sonnet-4-6`
  };
  console.log(templates[client] || templates.zed);
} else if (cmd === 'vat') {
  const code = (argVal('--country', 'CH')).toUpperCase();
  const row = data.eeaVat.find(x => x.code === code) || data.eeaVat[0];
  console.log(`${row.name} | ${row.taxLabel} + ${row.fxFeePct}% FX = +${row.effectiveOverheadPct}% effective USD API overhead`);
  console.log('EEA live audit: https://2eu55.github.io/zed-aider-continue-roo-relay-kit/eea-eu.html');
} else {
  console.log('Usage: node scripts/snowball-audit.mjs [summary|snowball|config|vat]');
}
