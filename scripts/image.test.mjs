import {test} from 'node:test';import assert from 'node:assert/strict';import {imageType,MAX_IMAGE} from '../lib/image.mjs';
test('detects accepted signatures',()=>{assert.equal(imageType(Uint8Array.of(137,80,78,71,13,10,26,10)),'image/png');assert.equal(imageType(Uint8Array.of(255,216,255)),'image/jpeg');assert.equal(imageType(new TextEncoder().encode('RIFF0000WEBP')),'image/webp');});
test('rejects unsupported and short bytes',()=>{for(const value of ['<svg>','GIF89a','RIFF',''])assert.equal(imageType(new TextEncoder().encode(value)),null);assert.equal(MAX_IMAGE,2097152);});
