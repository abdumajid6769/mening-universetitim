import {test} from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {randomBytes} from 'node:crypto'
import {tmpdir} from 'node:os'
import {mkdtempSync,writeFileSync,existsSync,rmSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {spawnSync} from 'node:child_process'
test('Encrypted snapshot preserves history, removes sessions and rejects a wrong key or existing file',t=>{
 const dir=mkdtempSync(join(tmpdir(),'panel-test-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const source=join(dir,'db.sqlite'),key=join(dir,'key'),target=join(dir,'restored.sqlite')
 const db=new DatabaseSync(source)
 db.exec('CREATE TABLE president_editor_sessions(id);INSERT INTO president_editor_sessions VALUES(1); CREATE TABLE president_editor_attempts(id);CREATE TABLE president_profile(id);INSERT INTO president_profile VALUES(1); CREATE TABLE president_history(id);INSERT INTO president_history VALUES(55)')
 db.close()
 const run=(...args)=>spawnSync(process.execPath,['ops/snapshot.mjs',...args],{encoding:'utf8',windowsHide:true,env:{...process.env,PRESIDENT_DB_PATH:source,PANEL_KEY_FILE:key,PANEL_BACKUPS:dir}})
 const secret=randomBytes(32)
 writeFileSync(key,secret)
 const r=run('save')
 assert.equal(r.status,0)
 const restore=()=>run('restore',r.stdout.trim(),target)
 writeFileSync(key,randomBytes(32))
 assert.notEqual(restore().status,0)
 assert(!existsSync(target))
 writeFileSync(key,secret)
 assert.equal(restore().status,0)
 assert.notEqual(restore().status,0)
 const check=new DatabaseSync(target,{readOnly:true})
 assert.equal(check.prepare('SELECT id FROM president_history').get().id,55)
 assert.equal(check.prepare('SELECT id FROM president_editor_sessions').get(),undefined)
 check.close()
})
