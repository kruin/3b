'use strict';
const fs=require('fs'),assert=require('assert/strict'),{PGlite}=require('@electric-sql/pglite');
(async()=>{
  const db=new PGlite();
  try{
    await db.exec(`create role anon; create role authenticated;
      create schema auth; create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as
        $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;
      insert into auth.users values ('10000000-0000-0000-0000-000000000001'),('20000000-0000-0000-0000-000000000002');`);
    const sql=fs.readFileSync(__dirname+'/supabase/migrations/202611290001_waaier_personal_tables.sql','utf8');
    await db.exec(sql);await db.exec(sql); // Re-running setup must not destroy measurements.
    const user=async id=>{await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);await db.exec('set role authenticated');};
    const save=(id,revision,payload)=>db.query('select public.save_waaier_table($1,$2,$3::jsonb) as saved',[id,revision,JSON.stringify(payload)]);
    const payload={format:'3B-tafel',version:1,tableName:'Tafel 7 · west',state:{},basis:{},integrity:{algorithm:'SHA-256',payloadHash:'a'.repeat(64)}};
    await user('10000000-0000-0000-0000-000000000001');
    const first=(await save(null,0,payload)).rows[0].saved;
    assert.equal(first.revision,1);assert.equal((await db.query('select * from public.waaier_tables')).rows.length,1);
    await assert.rejects(db.exec("update public.waaier_tables set revision=99"),e=>e.code==='42501');
    await user('20000000-0000-0000-0000-000000000002');
    assert.equal((await db.query('select * from public.waaier_tables')).rows.length,0);
    assert.equal((await db.query('select * from public.waaier_table_versions')).rows.length,0);
    await assert.rejects(save(first.id,1,payload),e=>e.code==='42501');
    const second=(await save(null,0,{...payload,tableName:'Andere tafel'})).rows[0].saved;assert.notEqual(first.id,second.id);
    await user('10000000-0000-0000-0000-000000000001');
    const updated=(await save(first.id,1,{...payload,tableName:'Nieuw'})).rows[0].saved;assert.equal(updated.revision,2);
    await assert.rejects(save(first.id,1,{...payload,tableName:'Verouderde overschrijving'}),e=>e.code==='40001');
    const versions=(await db.query('select name,revision from public.waaier_table_versions order by revision')).rows;
    assert.deepEqual(versions,[{name:payload.tableName,revision:1},{name:'Nieuw',revision:2}]);
    assert.equal((await db.query('select name from public.waaier_tables')).rows[0].name,'Nieuw');
    await assert.rejects(db.exec('delete from public.waaier_table_versions'),e=>e.code==='42501');
    await assert.rejects(save(null,0,{...payload,format:'anders'}),e=>e.code==='22023');
    await assert.rejects(save(null,0,{...payload,integrity:null}),e=>e.code==='22023');
    await assert.rejects(save(null,0,{...payload,tableName:''}),e=>e.code==='22023');
    await assert.rejects(save(null,0,{...payload,extra:'a'.repeat(5242881)}),e=>e.code==='22023');
    await user('');await assert.rejects(save(null,0,payload),e=>e.code==='42501');
    await db.exec('reset role;set role anon');
    await assert.rejects(db.query('select * from public.waaier_tables'),e=>e.code==='42501');
    await assert.rejects(save(null,0,payload),e=>e.code==='42501');
    console.log('SQL: own rows only; other user and anonymous denied; direct writes denied; immutable versions; stale revision rejected atomically; payload limits; repeatable setup.');
  }finally{await db.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
