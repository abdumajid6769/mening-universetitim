import {DatabaseSync, backup} from 'node:sqlite'
import {randomBytes,createCipheriv,createDecipheriv} from 'node:crypto'
import {readFileSync,writeFileSync,linkSync,mkdtempSync,unlinkSync,rmdirSync,existsSync,mkdirSync} from 'node:fs'
import {resolve,join,dirname} from 'node:path'
import assert from 'node:assert/strict'

process.umask(0o077)
const [op,input,target]=process.argv.slice(2)
const {PRESIDENT_DB_PATH:dbFile,PANEL_KEY_FILE,CREDENTIALS_DIRECTORY,PANEL_BACKUPS}=process.env
const key=readFileSync(PANEL_KEY_FILE||join(CREDENTIALS_DIRECTORY,'snapshot'))
assert.equal(key.length,32,'Expected 32 binary bytes')
assert(op==='save'&&dbFile&&PANEL_BACKUPS&&!input || op==='restore'&&input&&target?.endsWith('.sqlite'))
const saving=op==='save'
const dest=saving?join(PANEL_BACKUPS,'panel-'+Date.now()+'.gcm'):resolve(target)
assert(!existsSync(dest),'Destination must be new')
mkdirSync(dirname(dest),{recursive:true})
const work=mkdtempSync(join(dirname(dest),'.work-'))
const temp=join(work,'panel.sqlite')
const packed=join(work,'panel.gcm')
const magic=Buffer.from('PANEL01')
try{
 if(saving){
  const source=new DatabaseSync(dbFile,{readOnly:true})
  try{await backup(source,temp)}finally{source.close()}
 }else{
  const file=readFileSync(input)
  assert(file.subarray(0,7).equals(magic))
  const decipher=createDecipheriv('aes-256-gcm',key,file.subarray(7,19))
  decipher.setAAD(magic)
  decipher.setAuthTag(file.subarray(-16))
  const plain=Buffer.concat([decipher.update(file.subarray(19,-16)),decipher.final()])
  writeFileSync(temp,plain,{flag:'wx'})
 }
 const db=new DatabaseSync(temp)
 try{
  db.exec('PRAGMA journal_mode=DELETE; PRAGMA secure_delete=ON; BEGIN IMMEDIATE; DELETE FROM president_editor_sessions; DELETE FROM president_editor_attempts; COMMIT')
  assert(db.prepare('SELECT id FROM president_profile WHERE id=1').get())
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
  assert.equal(db.prepare('PRAGMA foreign_key_check').get(),undefined)
 }finally{db.close()}
 if(saving){
  const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv)
  cipher.setAAD(magic)
  const encrypted=Buffer.concat([magic,iv,cipher.update(readFileSync(temp)),cipher.final(),cipher.getAuthTag()])
  writeFileSync(packed,encrypted,{flag:'wx'})
 }
 linkSync(saving?packed:temp,dest)
 console.log(dest)
}finally{
 for(const p of [packed,temp,temp+'-journal',temp+'-shm',temp+'-wal'])if(existsSync(p))unlinkSync(p)
 rmdirSync(work)
}
