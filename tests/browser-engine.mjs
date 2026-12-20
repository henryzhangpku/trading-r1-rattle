import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const bytes = readFileSync(new URL('../.build/pages/finance.wasm', import.meta.url));
const {instance} = await WebAssembly.instantiate(bytes);
const {memory,buffer,calculate} = instance.exports;
function call(text) {
  const input = new TextEncoder().encode(text);
  new Uint8Array(memory.buffer,buffer(),input.length).set(input);
  const size = calculate(input.length);
  return new TextDecoder().decode(new Uint8Array(memory.buffer,buffer(),size));
}
const rows = readFileSync(new URL('../examples/dcf.md',import.meta.url),'utf8')
  .split('\n').filter(row => /^\| [0-9]+%/.test(row));
assert.equal(rows.length,5);
for (const row of rows) {
  const [,rate,...values] = row.split('|').map(s => s.trim());
  for (const growth of [1,2,3]) {
    const result = call(`dcf ${parseInt(rate)/100} ${growth/100} 10 11 12`);
    assert.equal(Number(result).toFixed(2),values[growth-1]);
  }
}
assert.equal(call('dcf .02 .02 10 11'), '');
assert.equal(call('risk 252 100 -1 2'), '');
assert.equal(calculate(131073),0);
const fields = Object.fromEntries(call('risk 252 100 120 96 105').split(' ').map(s => s.split('=')));
assert.equal(Number(fields.total_return).toFixed(2),'0.05');
assert.equal(Number(fields.max_drawdown).toFixed(2),'-0.20');
assert.ok(Number(fields.annual_volatility)>0);
console.log('WebAssembly valuation, risk and input tests passed.');
