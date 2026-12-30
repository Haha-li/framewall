const test=require('node:test'),assert=require('node:assert/strict'),e=require('./engine')
const opts={ratio:'9:16',layout:'auto',density:2}
test('换行',()=>{
 assert.deepEqual(e.splitTextLines('2026',opts),['20','26'])
 assert.deepEqual(e.splitTextLines('2026',{...opts,ratio:'16:9'}),['2026'])
 assert.deepEqual(e.splitTextLines('ab\ncd',opts),['AB','CD'])
 assert.throws(()=>e.splitTextLines('!',opts))
})
const grid=e.buildGridMask('2026',opts)
test('默认照片格数',()=>assert.equal(grid.mask.flat().filter(v=>!v).length,308))
test('字形',()=>{
 assert.ok(grid.rows>grid.cols)
 assert.deepEqual(grid.mask[grid.top+2].slice(grid.left,grid.left+5),[false,false,false,true,true])
})
test('相邻去重',()=>{
 const g=e.assignTileIndices(grid.mask,10,e.mulberry32(1))
 g.forEach((row,y)=>row.forEach((v,x)=>{if(v!==null){assert.notEqual(v,row[x-1]);assert.notEqual(v,g[y-1]?.[x])}}))
})
test('照片行铺满',()=>{
 const rows=e.computeJustifiedRows([{width:3,height:4},{width:5,height:3}],{width:301,height:500,rowCount:7})
 assert.equal(rows.length,7)
 for(const row of rows){assert.equal(row[0].x,0);assert.equal(row.at(-1).x+row.at(-1).w,301)}
 const last=rows.at(-1)[0];assert.equal(last.y+last.h,500)
})
test('分辨率',()=>{
 for(const [r,w,h] of [['9:16',1440,2560],['16:9',2560,1440]]){
 assert.deepEqual(e.getExportDimensions(r,'2K'),{width:w,height:h})
 assert.deepEqual(e.getExportDimensions(r,'4K'),{width:w*1.5,height:h*1.5})
 }
})
test('超高清尺寸与非法输入',()=>{
 for(const [r,w,h] of [['9:16',4320,7680],['16:9',7680,4320],['3:4',4800,6400],['2:3',5120,7680],['1:1',6000,6000]]){
  assert.deepEqual(e.getExportDimensions(r,'8K'),{width:w,height:h})
  assert.deepEqual(e.getExportDimensions(r,'16K'),{width:w*2,height:h*2})
 }
 assert.throws(()=>e.getExportDimensions('1:1','10K'))
 assert.throws(()=>e.getExportDimensions('unknown','8K'))
})
for(const n of [0,1,4,24,81])test(`按张数铺满 ${n} 张`,()=>{
 const photos=Array.from({length:n},(_,id)=>({id,width:3+id%4,height:4}))
 const rows=e.computeExactJustifiedRows(photos,{width:405,height:720})
 assert.deepEqual(rows.flat().map(b=>b.photo),photos)
 let y=0
 for(const row of rows){
  assert.equal(row[0].y,y)
  assert.equal(row[0].x,0)
  assert.equal(row.at(-1).x+row.at(-1).w,405)
  assert.ok(row.every((b,i)=>b.h>0&&b.w>0&&(!i||b.x===row[i-1].x+row[i-1].w)))
  y+=row[0].h
 }
 assert.equal(y,n?720:0)
})
