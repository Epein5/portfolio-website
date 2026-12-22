#!/usr/bin/env node
// Validate or copy the approved hand-drawn sources. No render or network step.
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const assert = require('node:assert/strict')
const builtin = fs.realpathSync(path.join(__dirname, '..', 'assets'))

function verify(root) {
  const turn = path.join(root, 'Drawn-Turn-02')
  const sheets = path.join(root, 'Avatar-v10-Run')
  const lines = name => fs.readFileSync(path.join(turn, name), 'utf8').trim().split(/\r?\n/)
  const names = new Set()
  for (const row of lines('SHA256SUMS')) {
    const [, sha, file] = row.match(/^([0-9a-f]{64})  (cels\/\d\d.png|cels-sheet.png|cels.tsv|exposure.ffconcat)$/) || []
    assert(file, 'Unexpected manifest entry')
    const bytes = fs.readFileSync(path.join(turn, file))
    assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'), sha, file)
    names.add(file)
  }
  const frames = lines('exposure.ffconcat')
  assert.equal(frames.shift(), 'ffconcat version 1.0')
  for (const row of frames) {
    assert(row.startsWith('file cels/') && names.has(row.slice(5)), row)
  }
  assert.equal(frames.length, 150)
  assert.equal(new Set(frames).size, 70)
  for (const name of ['art/angles.png', 'preview/02-original.png', 'PROMPTS.md']) {
    assert(fs.statSync(path.join(sheets, name)).size > 0, name)
  }
  console.log('Verified the five views, original drawing and 70 turn drawings across 150 exposures.')
}

function start(target) {
  verify(builtin)
  const folder = path.resolve(target)
  const parent = path.dirname(folder)
  fs.mkdirSync(parent, {recursive: true})
  const destination = path.join(fs.realpathSync(parent), path.basename(folder))
  if (destination === builtin || destination.startsWith(builtin + path.sep)) {
    throw Error('Choose a new folder outside the skill assets')
  }
  fs.mkdirSync(destination, {mode: 0o700})
  for (const name of ['Avatar-v10-Run', 'Drawn-Turn-02']) {
    fs.cpSync(path.join(builtin, name), path.join(destination, name), {
      recursive: true, force: false, errorOnExist: true,
    })
  }
  verify(destination)
}

const [command, folder] = process.argv.slice(2)
if (command === 'verify') verify(folder ? fs.realpathSync(folder) : builtin)
else if (command === 'start' && folder) start(folder)
else throw Error('Usage: node scripts/avatar.cjs verify [folder] | start NEW_FOLDER')
