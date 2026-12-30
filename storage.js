(()=>{
'use strict'
const key='framewall-state',store='photos'
const fields='text mode layout ratio res format grain textOpacity textSize density gap quality start end seed'.split(' ')
function loadSettings(){
 try{
  const raw=localStorage.getItem(key)
  if(!raw)return {}
  const saved=JSON.parse(raw)
  if(!Object.hasOwn(WallEngine.RATIOS,saved.ratio)||!WallEngine.resolutions.includes(saved.res))throw Error('无效画布参数')
  return Object.fromEntries(fields.filter(k=>Object.hasOwn(saved,k)).map(k=>[k,saved[k]]))
 }catch(error){console.warn('读取排版失败',error);return {}}
}
function saveSettings(s){
 try{localStorage.setItem(key,JSON.stringify(s,fields));return true}
 catch(error){console.warn('保存排版失败',error);return false}
}
let connection
function open(){
 if(connection)return connection
 connection=new Promise((resolve,reject)=>{
  const req=indexedDB.open('framewall-db',1)
  req.onupgradeneeded=()=>req.result.createObjectStore(store,{keyPath:'id'})
  req.onerror=()=>reject(req.error)
  req.onblocked=()=>reject(Error('数据库被其他标签页占用'))
  req.onsuccess=()=>{
   const db=req.result
   db.onversionchange=()=>{db.close();connection=null}
   resolve(db)
  }
 })
 return connection
}
// Only transaction completion guarantees the write survived quota checks.
async function run(method,arg){
 try{
  const db=await open()
  return await new Promise((resolve,reject)=>{
   const tx=db.transaction(store,method==='getAll'?'readonly':'readwrite')
   const table=tx.objectStore(store),req=arg===undefined?table[method]():table[method](arg)
   tx.oncomplete=()=>resolve(req.result)
   tx.onabort=()=>reject(tx.error||Error('本地保存已中止'))
  })
 }catch(error){console.warn('照片存储失败',error);throw error}
}
window.WallStorage={loadSettings,saveSettings,loadPhotos:async()=> (await run('getAll')).sort((a,b)=>a.createdAt-b.createdAt),putPhoto:p=>run('put',p),deletePhoto:id=>run('delete',id),clearPhotos:()=>run('clear')}
})()
