(()=>{
'use strict'
const E=window.WallEngine,$=id=>document.getElementById(id),all=q=>document.querySelectorAll(q)
const s={text:'2026',mode:'grid-mask',fillMode:'exact',layout:'auto',ratio:'9:16',res:'4K',format:'PNG',grain:24,textOpacity:100,textSize:76,density:2,gap:0,quality:94,start:E.PRESETS[0][1],end:E.PRESETS[0][2],seed:14,photosVersion:0}
const db=window.WallStorage
Object.assign(s,db.loadSettings())
$('text').value=s.text
let settingsTimer,lastTime=0
function persist(){
 clearTimeout(settingsTimer)
 if(!db.saveSettings(s))notify('无法保存排版设置')
}
window.addEventListener('pagehide',persist)
document.addEventListener('visibilitychange',()=>{if(document.hidden)persist()})
const canvas=document.querySelector('canvas'),demos=E.createDemoPhotos().map(image=>({image,isDemo:true}))
let photos=[...demos],zoom=100,frame,timer,busy=true
function notify(msg){clearTimeout(timer);$('toast').textContent=msg;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,3200)}
function resize(){
 const view=$('view'),scale=Math.min(view.clientWidth/canvas.width,view.clientHeight/canvas.height)*zoom/100
 canvas.style.width=canvas.width*scale+'px';canvas.style.height=canvas.height*scale+'px';$('zoom').textContent=zoom+'%'
}
function photoStatus({slots,unique}){
 if(!photos.length)return '请导入照片'
 if(photos[0].isDemo)return '示例素材 · 导入你的照片自动替换'
 const prefix=`本地 ${photos.length} 张 · `
 if(photos.length<slots)return prefix+`循环填满 ${slots} 格`
 if(photos.length>slots)return prefix+`已展示 ${unique} 张`
 return prefix+'刚好铺满'
}
function render(){
 const {width,height}=E.getExportDimensions(s.ratio,s.res)
 $('dimensions').textContent=`${width} × ${height} px`
 const factor=(window.innerWidth<=900?720:1080)/Math.max(width,height)
 canvas.width=Math.round(width*factor);canvas.height=Math.round(height*factor)
 try{
  const stats=E.renderCollage(canvas,photos.map(p=>p.image),s)
  $('dimensions').textContent+=` · 占 ${stats.slots} 张`
  $('status').textContent=photoStatus(stats)
 }catch(error){$('status').textContent=error.message;notify(error.message)}
 resize()
}
function refresh(){
 $('fillModeWrap').hidden=s.mode!=='masonry-overlay'
 $('density').parentElement.hidden=s.mode==='masonry-overlay'&&s.fillMode==='exact'
 $('resHint').hidden=!['8K','16K'].includes(s.res)
 clearTimeout(settingsTimer);settingsTimer=setTimeout(persist,250)
 all('[data-key] button').forEach(b=>b.setAttribute('aria-pressed',(b.value||b.textContent)===s[b.parentElement.dataset.key]))
 for(const id of ['start','end']){$(id).value=s[id];$(id).nextElementSibling.textContent=s[id]}
 all('#colors button').forEach((b,i)=>b.classList.toggle('selected',E.PRESETS[i][1]===s.start&&E.PRESETS[i][2]===s.end))
 $('textSize').parentElement.hidden=s.mode==='grid-mask';$('qualityRange').hidden=s.format==='PNG'
 $('prev').disabled=$('next').disabled=!/^\d{1,4}$/.test(s.text)
 cancelAnimationFrame(frame);frame=requestAnimationFrame(render)
}
function slider(parent,key,[name,min,max,suffix]){
 const label=document.createElement('label');label.className='slider'
 label.innerHTML=`<span>${name}</span><input type="range" id="${key}" min="${min}" max="${max}" value="${s[key]}"><output></output>`
 $(parent).append(label)
 const el=$(key)
 function update(){s[key]=Number(el.value);el.nextElementSibling.value=el.value+suffix;el.style.setProperty('--progress',100*(el.value-min)/(max-min)+'%')}
 update();el.oninput=()=>{update();refresh()}
}
slider('texture','grain',['颗粒质感',0,48,''])
slider('texture','textSize',['文字大小',40,100,'%'])
slider('texture','textOpacity',['不透明度',20,100,'%'])
slider('layoutRanges','density',['照片密度',1,8,''])
slider('layoutRanges','gap',['网格间距',0,8,'px'])
slider('qualityRange','quality',['图片质量',70,100,'%'])
for(const ratio of Object.keys(E.RATIOS)){
 const b=document.createElement('button'),[w,h]=ratio.split(':').map(Number),k=21/Math.max(w,h)
 b.value=ratio;b.innerHTML=`<i style="width:${w*k}px;height:${h*k}px"></i>${ratio}`;$('ratios').append(b)
}
for(const [name,a,b] of E.PRESETS){
 const btn=document.createElement('button');btn.title=name;btn.setAttribute('aria-label',name);btn.style.background=`linear-gradient(125deg,${a},${b})`
 btn.onclick=()=>{s.start=a;s.end=b;refresh()};$('colors').append(btn)
}
all('[data-key] button').forEach(b=>b.onclick=()=>{s[b.parentElement.dataset.key]=b.value||b.textContent;refresh()})
for(const id of ['start','end','text'])$(id).oninput=()=>{s[id]=$(id).value.toUpperCase();refresh()}
for(const [id,n] of [['prev',-1],['next',1]])$(id).onclick=()=>{s.text=String(Math.max(0,Math.min(9999,Number(s.text)+n))).padStart(s.text.length,'0');$('text').value=s.text;refresh()}
$('reverse').onclick=()=>{[s.start,s.end]=[s.end,s.start];refresh()}
$('shuffle').onclick=()=>{s.seed++;refresh()}
$('minus').onclick=()=>{zoom=Math.max(25,zoom-25);resize()}
$('plus').onclick=()=>{zoom=Math.min(300,zoom+25);resize()}
$('fit').onclick=()=>{zoom=100;resize()}
new ResizeObserver(resize).observe($('view'))
$('collapse').onclick=()=>{
 const strip=$('strip');strip.hidden=!strip.hidden;$('collapse').setAttribute('aria-expanded',!strip.hidden);$('collapse').textContent=(strip.hidden?'›':'⌄')+'　照片素材'
}
function release(c){c.width=0;c.height=0}
function revokePhoto(p){
 if(p.isDemo)return
 URL.revokeObjectURL(p.thumbUrl);release(p.image)
}
function tray(){
 s.photosVersion++
 $('count').textContent=photos.length
 const strip=$('strip');strip.replaceChildren(strip.firstElementChild)
 photos.forEach((item,i)=>{
  const box=document.createElement('div'),img=new Image(),remove=document.createElement('button')
  img.loading='lazy';img.decoding='async';img.src=item.thumbUrl;img.alt=`素材 ${i+1}`
  remove.textContent='×';remove.setAttribute('aria-label',`移除素材 ${i+1}`)
  remove.onclick=()=>discard([item],photos.filter(p=>p!==item),item.id)
  box.append(img,remove);strip.append(box)
 });refresh()
}
// Serialize mutations with imports and exports to keep their source list stable.
async function discard(items,next,id){
 if(busy)return notify('正在处理，请稍候')
 busy=true
 try{
  if(id)await db.deletePhoto(id)
  if(!id)await db.clearPhotos()
 }catch(error){notify(`本地记录未清除：${error.message}`)}
 items.forEach(revokePhoto);photos=next;busy=false;tray()
}
$('clear').onclick=()=>discard(photos,[])
async function ensureDemoThumbs(){
 if(demos.every(p=>p.thumbUrl))return
 await Promise.all(demos.filter(p=>!p.thumbUrl).map(async p=>{p.thumbUrl=await thumbnail(p.image)}))
}
$('restore').onclick=async()=>{
 if(busy)return notify('正在处理，请稍候')
 busy=true
 try{await ensureDemoThumbs()}catch(error){notify(error.message);return}finally{busy=false}
 return discard(photos,[...demos])
}
async function decode(file){
 if(window.createImageBitmap)return createImageBitmap(file)
 const img=new Image();img.src=URL.createObjectURL(file)
 try{await img.decode();return img}finally{URL.revokeObjectURL(img.src)}
}
function scaleTo(img,limit){
 const c=document.createElement('canvas'),scale=Math.min(1,limit/Math.max(img.width,img.height))
 c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale))
 const ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,c.width,c.height)
 return c
}
async function scaled(blob,limit){
 const img=await decode(blob)
 try{return scaleTo(img,limit)}finally{img.close?.()}
}
function encode(c,quality,type='image/jpeg'){
 return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('图片编码失败')),type,quality))
}
async function thumbnail(image){
 const c=scaleTo(image,120)
 try{return URL.createObjectURL(await encode(c,.7))}finally{release(c)}
}
async function prepare(file){
 const c=await scaled(file,960)
 try{
  const blob=await encode(c,.92),image=scaleTo(c,200),thumbUrl=await thumbnail(image)
  lastTime=Math.max(Date.now(),lastTime+1)
  const id=crypto.getRandomValues(new Uint32Array(4)).join('-')
  return {id,file,blob,image,thumbUrl,isDemo:false,createdAt:lastTime,width:c.width,height:c.height}
 }finally{release(c)}
}
const yieldUI=()=>new Promise(resolve=>setTimeout(resolve,0))
function progress(msg){
 $('status').textContent=msg
 if(window.innerWidth<=900)notify(msg)
}
async function store({id,blob,width,height,createdAt}){
 try{await db.putPhoto({id,blob,width,height,createdAt});return true}
 catch(error){console.warn('无法保存照片',error);return false}
}
async function add(files){
 if(busy)return notify('正在处理，请稍候')
 busy=true;const items=[];let failed=0,saved=true
 for(const [i,file] of files.entries()){
  progress(`正在导入 ${i+1}/${files.length}…`)
  try{
   const item=await prepare(file);items.push(item)
   if(!await store(item))saved=false
  }catch(error){failed++;console.warn(file.name,error)}
  if(i%2===1)await yieldUI()
 }
 if(items.length)photos=photos[0]?.isDemo?items:photos.concat(items)
 busy=false;tray()
 const report=`已导入 ${items.length} 张`+(failed?`，${failed} 张无法读取`:'')
 notify(report+(saved?'':'；本地保存失败，刷新后需重新导入'))
}
async function restore(){
 const items=[]
 try{
  const records=await db.loadPhotos()
  for(const [i,record] of records.entries()){
   progress(`正在恢复照片 ${i+1}/${records.length}…`)
   const image=await scaled(record.blob,200)
   items.push({...record,image,thumbUrl:await thumbnail(image),isDemo:false})
   lastTime=record.createdAt
   if(i%2===1)await yieldUI()
  }
  if(items.length)notify(`已恢复 ${items.length} 张照片`)
 }catch(error){notify(`本地照片恢复失败：${error.message}`)}
 if(items.length)photos=items
 if(!items.length)await ensureDemoThumbs()
 busy=false;tray()
}
all('.import').forEach(b=>b.onclick=()=>$('files').click())
$('files').onchange=e=>{add([...e.target.files]);e.target.value=''}
window.ondragover=e=>{e.preventDefault();$('drop').hidden=false}
window.ondragleave=e=>{if(!e.relatedTarget)$('drop').hidden=true}
window.ondrop=e=>{e.preventDefault();$('drop').hidden=true;add([...e.dataTransfer.files])}
function tileLimit(out,cfg){
 if(cfg.mode==='masonry-overlay')return Math.min(1400,Math.max(420,Math.ceil(out.height/6)))
 const grid=E.buildGridMask(cfg.text,cfg)
 return Math.min(1280,Math.max(280,Math.ceil(Math.max(out.width/grid.cols,out.height/grid.rows)*1.25)))
}
async function save(){
 if(busy)return notify('正在处理，请稍候')
 if(!photos.length)return notify('请先导入照片')
 busy=true;const cfg={...s},out=Object.assign(document.createElement('canvas'),E.getExportDimensions(cfg.ratio,cfg.res))
 const buttons=[...all('.save')],labels=buttons.map(b=>b.innerHTML)
 buttons.forEach(b=>{b.disabled=true;b.textContent='导出中…'})
 const sources=[]
 try{
 if(!out.getContext('2d'))throw Error('当前设备不支持此分辨率，请选择 4K 或在电脑上导出')
 const limit=tileLimit(out,cfg)
 for(const [i,p] of photos.entries()){
  sources.push(p.isDemo?p.image:await scaled(p.file||p.blob,limit))
  if(i%8===7){buttons.forEach(b=>b.textContent=`导出中 ${i+1}/${photos.length}…`);await yieldUI()}
 }
 E.renderCollage(out,sources,{...cfg,noCache:true})
 const blob=await encode(out,cfg.quality/100,cfg.format==='PNG'?'image/png':'image/jpeg')
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`framewall-${cfg.text}-${cfg.ratio.replace(':','x')}.${cfg.format.toLowerCase()}`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }catch(error){
  const hint=['8K','16K'].includes(cfg.res)?'，请尝试 JPG、4K 或在电脑上导出':''
  notify(error.message+hint)
 }finally{
 sources.forEach((c,i)=>{if(!photos[i].isDemo)release(c)})
 release(out);busy=false;buttons.forEach((b,i)=>{b.disabled=false;b.innerHTML=labels[i]})}
}
all('.save').forEach(b=>b.onclick=save)
const themeKey='framewall-theme'
let initialTheme='light'
try{
 if(localStorage.getItem(themeKey)==='dark')initialTheme='dark'
}catch(error){console.warn('无法读取主题偏好',error)}
function applyTheme(theme){
 document.documentElement.dataset.theme=theme
 s.theme=theme
 const label=theme==='dark'?'浅色':'暗色'
 $('theme').textContent=(theme==='dark'?'☀ ':'☾ ')+label
 $('theme').setAttribute('aria-label','切换到'+label+'主题')
 try{localStorage.setItem(themeKey,theme)}catch(error){console.warn('无法保存主题偏好',error)}
 refresh()
}
$('theme').onclick=()=>applyTheme(s.theme==='dark'?'light':'dark')
applyTheme(initialTheme)
restore().catch(error=>{busy=false;notify(error.message)})
})()
