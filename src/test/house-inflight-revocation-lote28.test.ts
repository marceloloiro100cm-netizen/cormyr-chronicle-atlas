import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
describe('Lote 28 · revogação durante operação assíncrona',()=>{
 it('commit transacional confere vínculo depois de o Narrador revogar edição',()=>{
  const sql=readFileSync(resolve(process.cwd(),'drizzle/migrations/0039_house_commander_transaction.sql'),'utf8');
  expect(sql).toContain('AND m.can_edit AND p.user_id=p_actor AND p.active');
  expect(sql).toContain("PERFORM pg_advisory_xact_lock");
  expect(sql).toContain("SELECT * INTO current_row FROM public.noble_house_sheets WHERE house_id=p_house FOR UPDATE");
  expect(sql).toContain("coalesce(current_row.version,0)<>p_version");
 });
});
