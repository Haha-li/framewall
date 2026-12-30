(()=>{
'use strict'
const E=window.WallEngine,$=id=>document.getElementById(id),all=q=>document.querySelectorAll(q)
const s={text:'2026',mode:'grid-mask',layout:'auto',ratio:'9:16',res:'2K',format:'JPG',grain:24,textOpacity:100,textSize:76,density:2,gap:0,quality:94,start:E.PRESETS[0][1],end:E.PRESETS[0][2],seed:14}
const canvas=document.querySelector('canvas'),demos=E.createDemoPhotos().map(image=>({image}))
let photos=[...demos],zoom=100,frame,timer,busy=false
function notify(msg){clearTimeout(timer);$('toast').textContent=msg;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,3200)}
function resize(){
 const view=$('view'),scale=Math.min(view.clientWidth/canvas.width,view.clientHeight/canvas.height)*zoom/100
 canvas.style.width=canvas.width*scale+'px';canvas.style.height=canvas.height*scale+'px';$('zoom').textContent=zoom+'%'
}
function photoStatus({slots,unique}){
 if(!photos.length)return '请导入照片'
 if(!photos[0].file)return '示例素材 · 导入你的照片自动替换'
 const prefix=`本地 ${photos.length} 张 · `
 if(photos.length<slots)return prefix+`循环填满 ${slots} 格`
 if(photos.length>slots)return prefix+`已展示 ${unique} 张`
 return prefix+'刚好铺满'
}
function render(){
 const {width,height}=E.getExportDimensions(s.ratio,s.res)
 $('dimensions').textContent=`${width} × ${height} px`
 const factor=1200/Math.max(width,height)
 canvas.width=Math.round(width*factor);canvas.height=Math.round(height*factor)
 try{
  const stats=E.renderCollage(canvas,photos.map(p=>p.image),s)
  $('dimensions').textContent+=` · 占 ${stats.slots} 张`
  $('status').textContent=photoStatus(stats)
 }catch(error){$('status').textContent=error.message;notify(error.message)}
 resize()
}
function refresh(){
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
function tray(){
 $('count').textContent=photos.length

 const strip=$('strip');strip.replaceChildren(strip.firstElementChild)
 photos.forEach(({image},i)=>{
 const box=document.createElement('div'),img=new Image(),remove=document.createElement('button')
 img.src=image.toDataURL('image/jpeg',.7);img.alt=`素材 ${i+1}`;remove.textContent='×';remove.setAttribute('aria-label',`移除素材 ${i+1}`)
 remove.onclick=()=>{if(!busy){photos.splice(i,1);tray()}}
 box.append(img,remove);strip.append(box)
 });refresh()
}
$('clear').onclick=()=>{if(!busy){photos=[];tray()}}
$('restore').onclick=()=>{if(!busy){photos=[...demos];tray()}}
async function decode(file){
 if(window.createImageBitmap)return createImageBitmap(file)
 const img=new Image();img.src=URL.createObjectURL(file)
 try{await img.decode();return img}finally{URL.revokeObjectURL(img.src)}
}
async function scaled(file,limit){
 const img=await decode(file),image=document.createElement('canvas'),scale=Math.min(1,limit/Math.max(img.width,img.height))
 image.width=Math.max(1,Math.round(img.width*scale));image.height=Math.max(1,Math.round(img.height*scale))
 image.getContext('2d').drawImage(img,0,0,image.width,image.height);img.close?.();return image
}
async function add(files){
 if(busy)return notify('正在处理，请稍候')
 busy=true;const items=[];let failed=0
 for(const file of files){
 try{items.push({file,image:await scaled(file,320)})}catch(error){failed++;console.warn(file.name,error)}
 }
 if(items.length)photos=photos[0]?.file?photos.concat(items):items
 busy=false;tray();notify(`已导入 ${items.length} 张`+(failed?`，${failed} 张无法读取`:''))
}
all('.import').forEach(b=>b.onclick=()=>$('files').click())
$('files').onchange=e=>{add([...e.target.files]);e.target.value=''}
window.ondragover=e=>{e.preventDefault();$('drop').hidden=false}
window.ondragleave=e=>{if(!e.relatedTarget)$('drop').hidden=true}
window.ondrop=e=>{e.preventDefault();$('drop').hidden=true;add([...e.dataTransfer.files])}
async function save(){
 if(busy)return notify('正在处理，请稍候')
 if(!photos.length)return notify('请先导入照片')
 busy=true;const cfg={...s},out=Object.assign(document.createElement('canvas'),E.getExportDimensions(cfg.ratio,cfg.res))
 const buttons=[...all('.save')],labels=buttons.map(b=>b.innerHTML)
 buttons.forEach(b=>{b.disabled=true;b.textContent='导出中…'})
 try{
 const sources=[]
 for(const p of photos)sources.push(p.file?await scaled(p.file,Math.ceil(Math.max(out.width,out.height)/5)):p.image)
 E.renderCollage(out,sources,cfg)
 const blob=await new Promise(resolve=>out.toBlob(resolve,cfg.format==='PNG'?'image/png':'image/jpeg',cfg.quality/100))
 if(!blob)throw Error('图片编码失败')
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`framewall-${cfg.text}-${cfg.ratio.replace(':','x')}.${cfg.format.toLowerCase()}`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }catch(error){notify(error.message)}finally{busy=false;buttons.forEach((b,i)=>{b.disabled=false;b.innerHTML=labels[i]})}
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
tray()
})()
