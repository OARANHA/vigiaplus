import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assessRlsReadiness, TENANT_RLS_TABLES, type RlsPreflightInput } from '../lib/tenant/rls-preflight';

test('preflight rejects unrestricted USING even with restricted WITH CHECK', () => {
  const predicate = "tenant_id = nullif(current_setting('app.tenant_id', true),'')::integer";
  const input: RlsPreflightInput = {
    role: { role: 'tenant_app', superuser: false, bypassRls: false },
    tables: TENANT_RLS_TABLES.map(name => ({ name, owner: 'migrator', rlsEnabled: true, forceRls: false })),
    policies: TENANT_RLS_TABLES.map(table => ({ table, qualification: predicate, withCheck: predicate })),
    connectionDriver: 'transactional',
  };
  assert.deepEqual(assessRlsReadiness(input), []);
  for (const qualification of ['true', '(true)', '( TRUE )']) {
    input.policies[0].qualification = qualification;
    assert.ok(assessRlsReadiness(input).some(issue => issue.includes('Política permissiva')));
  }
});
