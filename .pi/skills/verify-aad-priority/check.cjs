#!/usr/bin/env node
// Bounded exhaustive check of the production adapter. No CLI processes or Azure access.
const assert = require('node:assert/strict');
const { setImmediate: drain } = require('node:timers/promises');
require('ts-node/register/transpile-only');
const { AzCliAadDirectory } = require('../../../src/aad/az-cli-adapter.ts');

const guid = '550e8400-e29b-41d4-a716-446655440000';
// ADR-0001, in priority order. CLI query name -> AAD Object type.
const types = { user: 'user', group: 'group', sp: 'servicePrincipal', app: 'app' };
const queries = Object.keys(types);
const replies = {
  match: query => JSON.stringify({ displayName: `Found ${query}` }),
  unnamed: () => '{}',
  empty: () => '{"displayName":""}',
  malformed: () => '{',
  error: () => { throw new Error('CLI failure'); },
};

function* orders(remaining) {
  if (!remaining.length) yield [];
  for (const query of remaining) {
    for (const tail of orders(remaining.filter(q => q !== query))) yield [query, ...tail];
  }
}

function* combinations(index = 0) {
  if (index === queries.length) {
    yield {};
    return;
  }
  for (const reply of Object.keys(replies)) {
    for (const rest of combinations(index + 1)) yield { [queries[index]]: reply, ...rest };
  }
}

async function check(platform, outcomes, order) {
  const calls = [];
  const finish = new Map();
  const directory = new AzCliAadDirectory({
    platform, getTimeoutMs: () => 5000,
    execFile: async (_file, args) => {
      const [command, query] = platform === 'win32' ? args.slice(4) : args;
      calls.push(`${command} ${query}`);
      if (command === 'account') {
        if (!outcomes) throw new Error('CLI unavailable');
        return { stdout: '', stderr: '' };
      }
      await new Promise(resolve => finish.set(query, resolve));
      return { stdout: replies[outcomes[query]](query), stderr: '' };
    },
  });

  let settlement;
  directory.lookup(guid).then(
    value => { settlement = { value }; },
    error => { settlement = { error }; },
  );
  // Let all promise continuations run between external completions. Do not
  // await lookup itself: a missed completion must fail, not hang the check.
  await drain();
  const expectedCalls = ['account show'];
  if (outcomes) expectedCalls.push(...queries.map(q => `ad ${q}`));
  assert.deepEqual([...calls].sort(), expectedCalls.sort(), 'Unexpected fan-out before first reply');
  for (const query of order) {
    finish.get(query)();
    await drain();
  }
  assert.equal(calls.length, expectedCalls.length, 'Unexpected extra CLI calls');
  assert(settlement, 'Lookup still pending after all replies');
  assert(!('error' in settlement), `Lookup rejected: ${settlement.error}`);
  const result = settlement.value;
  const winner = queries.find(query => outcomes?.[query] === 'match');
  if (winner) {
    assert.equal(result?.type, types[winner], `Expected ${types[winner]}, got ${JSON.stringify(result)}`);
    assert.equal(result.displayName, `Found ${winner}`);
  } else {
    assert.equal(result, null, 'No usable reply must give null');
  }
  directory.dispose();
}

async function main() {
  const schedules = [...orders(queries)];
  assert.equal(schedules.length, 24);
  let count = 0;
  for (const platform of ['win32', 'linux']) {
    try {
      await check(platform, null, []);
    } catch (error) {
      console.error('Counterexample:', { platform, account: 'unavailable' });
      throw error;
    }
    for (const outcomes of combinations()) {
      for (const order of schedules) {
        try {
          await check(platform, outcomes, order);
        } catch (error) {
          console.error('Counterexample:', { platform, outcomes, order });
          throw error;
        }
        count++;
      }
    }
  }
  assert.equal(count, 30000);
  console.log(`PASS: ${count} priority cases (2 platforms × 625 reply vectors × 24 orders) + 2 unavailable CLI cases`);
}

main().catch(error => { console.error(error); process.exitCode = 1; });
