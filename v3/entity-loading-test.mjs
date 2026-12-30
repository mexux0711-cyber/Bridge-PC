// Import the editor's paint module first to simulate a slow resource request.
import { strict as assert } from 'node:assert'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
assert.equal(globalThis.SuperiorEntityResources, undefined)
globalThis.MobileArt = {} // pixel-art.js is already loaded by the workshop
const paint = await import(pathToFileURL(resolve(process.argv[2] || 'app/assets', 'entity-paint.js')))
assert.equal(typeof paint.surface, 'function')
assert.equal(globalThis.SuperiorEntityResources.textureSize, 64)
assert.equal(typeof globalThis.SuperiorEntityResources.paint, 'function')
console.log('Entity paint can finish its import before the rest of the studio.')
