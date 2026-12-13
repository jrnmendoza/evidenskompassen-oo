// Run locally. Never overwrite an existing key. Only the digest enters the SQL editor.
import { randomBytes, createHash } from 'node:crypto';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
const directory = join(homedir(), '.config', 'evidenskompassen-oo');
mkdirSync(directory, { recursive: true, mode: 0o700 });
const filename = join(
  directory,
  process.argv.includes('--rotate') ? 'admin-key-' + Date.now() + '.txt' : 'admin-key.txt',
);
const key = 'oo_' + randomBytes(32).toString('base64url');
writeFileSync(filename, key + '\n', { mode: 0o600, flag: 'wx' });
console.error('Key saved to', filename);
const hash = createHash('sha256').update(key).digest('hex');
console.log(`insert into jc_internal.admin_access(singleton,key_digest)
values (true,decode('${hash}','hex'))
on conflict (singleton) do update set key_digest=excluded.key_digest;`);
