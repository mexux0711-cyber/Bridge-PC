// Validate the proposed data with the same type/shape guard the app calls after signature verification.
'use strict'
const fs = require('node:fs')
const assert = require('node:assert/strict')
require('../app/assets/definitions.js')
const data = JSON.parse(fs.readFileSync(process.argv[2] || 'bedrock/review/candidate.json','utf8'))
if (data?.components?.length === 0) {
  assert.throws(() => SuperiorDefinitions.check(data))
  console.log('No eligible changes. An empty candidate cannot be installed.')
} else {
  SuperiorDefinitions.check(data)
  assert(Buffer.byteLength(JSON.stringify(data),'utf8') <= 170000)
  console.log('Accepted unsigned review data in memory only:', data.components.length)
}
