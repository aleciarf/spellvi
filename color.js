const colorStorage='word-fort-color-art-v1';
let colorArt={};try{colorArt=JSON.parse(localStorage.getItem(colorStorage)||'{}')||{};}catch{}
const sheetCache=new Map();
function loadSheet(src){if(!sheetCache.has(src)){const img=new Image();const ready=new Promise((resolve,reject)=>{img.onload=()=>resolve(img);img.onerror=reject;img.src=src;});sheetCache.set(src,ready);}return sheetCache.get(src);}
async function drawWordOutline(ctx,index,w,h){const a=wordArtSpec(index),img=await loadSheet(a.src),cw=img.naturalWidth/5,ch=img.naturalHeight/a.rows;ctx.drawImage(img,a.x*cw,a.y*ch,cw,ch,0,0,w,h);}
const canvas=$('#color-canvas'),paint=document.createElement('canvas'),outline=document.createElement('canvas');
paint.width=outline.width=canvas.width;paint.height=outline.height=canvas.height;
const ctx=canvas.getContext('2d'),pctx=paint.getContext('2d',{willReadFrequently:true}),octx=outline.getContext('2d',{willReadFrequently:true});
const W=canvas.width,H=canvas.height;
let colorKey=null,colorWord='',colorTool='fill',colorChoice='#f5ce72',colorUndo=[],colorReady=false,stroke=null,barrier=null,editorEpoch=0;
const shades=[['Vàng','#f5ce72'],['Cam','#eea070'],['Đỏ','#e87d81'],['Hồng','#efadd0'],['Tím','#a896d5'],['Xanh dương','#8bb6ea'],['Xanh ngọc','#78c8c6'],['Xanh lá','#a5c888'],['Nâu','#b48d73'],['Xám','#9d9bb3']];
function syncColorControls(){
  document.querySelectorAll('#color-tools button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tool===colorTool));
  document.querySelectorAll('.color-swatch').forEach(b=>b.setAttribute('aria-pressed',b.dataset.shade===colorChoice));
  $('#color-undo').disabled=!colorUndo.length;
  $('#brush-size').disabled=colorTool==='fill';
}
for(const [name,shade] of shades){
  const b=document.createElement('button');b.className='color-swatch';b.setAttribute('aria-label',name);b.title=name;b.dataset.shade=shade;b.style.setProperty('--swatch',shade);b.onclick=()=>{colorChoice=shade;if(colorTool==='erase')colorTool='brush';syncColorControls();};$('#color-palette').append(b);
}
document.querySelectorAll('#color-tools button').forEach(b=>b.onclick=()=>{colorTool=b.dataset.tool;syncColorControls();});
function renderPaint(){
  ctx.globalCompositeOperation='source-over';ctx.fillStyle='white';ctx.fillRect(0,0,W,H);ctx.drawImage(paint,0,0);
  ctx.globalCompositeOperation='multiply';ctx.drawImage(outline,0,0);ctx.globalCompositeOperation='source-over';
}
function savePaint(){
  if(!colorKey||!colorReady)return;
  colorArt[colorKey]=paint.toDataURL('image/png');
  try{localStorage.setItem(colorStorage,JSON.stringify(colorArt));$('#color-status').textContent='Đã lưu tranh của bé ✓';}
  catch{$('#color-status').textContent='Không thể lưu trên thiết bị này.';}
}
function showColor(){
  editorEpoch++;colorReady=false;stroke=null;screen($('#color'));$('#color-gallery').hidden=false;$('#color-editor').hidden=true;$('#color-back').textContent='Trang chủ';
  const count=topics.reduce((n,t)=>n+t.words.filter((w,i)=>saved.learned.includes(t.id+':'+i)).length,0);
  $('#color-count').textContent=count+'/'+totalWords+' tranh';
  $('#color-intro').innerHTML=count?'Chọn tranh bé đã học để tô nhé!':'<p>Học từ để mở khóa tranh tô màu!</p><button id="color-practice" class="primary">Luyện tập</button>';
  $('#color-practice')?.addEventListener('click',showPracticeTopics);
  const list=$('#color-list');list.replaceChildren();
  topics.forEach((t,ti)=>{
    const group=document.createElement('div');group.className='color-topic';
    const h=document.createElement('h3');h.textContent=topicNames[ti];
    const tiles=document.createElement('div');tiles.className='color-tiles';
    t.words.forEach((w,i)=>{
      const key=t.id+':'+i,open=saved.learned.includes(key);
      const b=document.createElement('button');b.className='color-card';b.disabled=!open;b.setAttribute('aria-label',w[1]+(open?' · Tô màu':' · Chưa mở khóa'));
      const thumb=document.createElement('div');thumb.className='color-thumb';
      if(colorArt[key]){const image=new Image();image.src=colorArt[key];image.alt='';thumb.append(image);}
      thumb.insertAdjacentHTML('beforeend',wordArtCell(ti*5+i));
      if(!open)thumb.insertAdjacentHTML('beforeend','<span class="color-lock" aria-hidden="true">🔒</span>');
      const label=document.createElement('span');label.className='color-label';setGlyph(label,w[1]);b.append(thumb,label);
      b.onclick=()=>openColor(ti,i);tiles.append(b);
    });
    group.append(h,tiles);list.append(group);
  });
}
function makeBarrier(){
  const d=octx.getImageData(0,0,W,H).data, ink=new Uint8Array(W*H);
  for(let i=0;i<ink.length;i++){const k=i*4,lo=Math.min(d[k],d[k+1],d[k+2]),hi=Math.max(d[k],d[k+1],d[k+2]);if(lo<226&&(hi-lo>11||lo<211))ink[i]=1;}
  // Close small crayon gaps so a tap fills the enclosed region.
  barrier=new Uint8Array(ink.length);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(!ink[i])continue;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const nx=x+dx,ny=y+dy;if(nx>=0&&nx<W&&ny>=0&&ny<H)barrier[ny*W+nx]=1;}}
}
async function openColor(ti,i){
  const t=topics[ti],key=t.id+':'+i;if(!saved.learned.includes(key))return;
  const epoch=++editorEpoch;colorReady=false;colorKey=key;colorWord=t.words[i][1];colorUndo=[];stroke=null;
  $('#color-gallery').hidden=true;$('#color-editor').hidden=false;$('#color-back').textContent='Tranh của bé';
  setGlyph($('#color-word'),colorWord);canvas.setAttribute('aria-label','Tô màu '+colorWord);$('#color-status').textContent='Đang mở tranh…';syncColorControls();
  try{
    await loadSheet(wordArtSpec(ti*5+i).src);if(epoch!==editorEpoch||activeView!=='color')return;
    octx.clearRect(0,0,W,H);pctx.clearRect(0,0,W,H);
    await drawWordOutline(octx,ti*5+i,W,H);if(epoch!==editorEpoch||activeView!=='color')return;makeBarrier();
    if(colorArt[key]){
      const image=new Image();image.src=colorArt[key];
      try{await image.decode();if(epoch!==editorEpoch||activeView!=='color')return;pctx.drawImage(image,0,0,W,H);}catch{}
    }
    if(epoch!==editorEpoch||activeView!=='color')return;
    colorReady=true;renderPaint();$('#color-status').textContent='Chạm vào vùng kín hoặc dùng bút màu.';
  }catch{$('#color-status').textContent='Không thể mở tranh. Bé thử lại nhé.';}
}
function rememberPaint(){if(colorUndo.length>=12)colorUndo.shift();colorUndo.push(pctx.getImageData(0,0,W,H));syncColorControls();}
function point(e){const r=canvas.getBoundingClientRect();return {x:Math.max(0,Math.min(W-1,(e.clientX-r.left)/r.width*W)),y:Math.max(0,Math.min(H-1,(e.clientY-r.top)/r.height*H))};}
function fillArea(x,y){
  const seed=Math.floor(y)*W+Math.floor(x);if(barrier[seed])return;
  const visited=new Uint8Array(W*H),queue=new Int32Array(W*H);let head=0,tail=1,outside=false;queue[0]=seed;visited[seed]=1;
  function visit(i){if(!visited[i]&&!barrier[i]){visited[i]=1;queue[tail++]=i;}}
  while(head<tail){const i=queue[head++],x=i%W,y=Math.floor(i/W);if(x===0||x===W-1||y===0||y===H-1)outside=true;if(x>0)visit(i-1);if(x<W-1)visit(i+1);if(y>0)visit(i-W);if(y<H-1)visit(i+W);}
  if(outside){$('#color-status').textContent='Vùng này chưa khép kín. Bé dùng bút màu nhé!';return;}
  rememberPaint();
  const data=pctx.getImageData(0,0,W,H),rgb=[1,3,5].map(n=>parseInt(colorChoice.slice(n,n+2),16));
  for(let j=0;j<tail;j++){const i=queue[j]*4;data.data[i]=rgb[0];data.data[i+1]=rgb[1];data.data[i+2]=rgb[2];data.data[i+3]=255;}
  pctx.putImageData(data,0,0);renderPaint();savePaint();
}
function drawLine(from,to){
  pctx.globalCompositeOperation=colorTool==='erase'?'destination-out':'source-over';pctx.strokeStyle=colorChoice;pctx.fillStyle=colorChoice;pctx.lineWidth=Number($('#brush-size').value);pctx.lineCap='round';pctx.lineJoin='round';
  pctx.beginPath();pctx.moveTo(from.x,from.y);pctx.lineTo(to.x,to.y);pctx.stroke();
  if(from.x===to.x&&from.y===to.y){pctx.beginPath();pctx.arc(to.x,to.y,pctx.lineWidth/2,0,Math.PI*2);pctx.fill();}
  pctx.globalCompositeOperation='source-over';renderPaint();
}
canvas.onpointerdown=e=>{if(!colorReady||e.button!==0||stroke)return;e.preventDefault();const p=point(e);if(colorTool==='fill'){fillArea(p.x,p.y);return;}rememberPaint();canvas.setPointerCapture(e.pointerId);stroke={id:e.pointerId,last:p};drawLine(p,p);};
canvas.onpointermove=e=>{if(stroke?.id!==e.pointerId)return;const p=point(e);drawLine(stroke.last,p);stroke.last=p;};
function endStroke(e){if(stroke?.id===e.pointerId){stroke=null;savePaint();}}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=endStroke;
$('#color-undo').onclick=()=>{if(colorReady&&colorUndo.length){pctx.putImageData(colorUndo.pop(),0,0);renderPaint();savePaint();syncColorControls();}};
$('#color-clear').onclick=()=>{if(colorReady){rememberPaint();pctx.clearRect(0,0,W,H);renderPaint();savePaint();}};
$('#color-hear').onclick=()=>readVietnamese(colorWord);
$('#color-done').onclick=()=>{savePaint();showColor();};
$('#color-back').onclick=()=>{if(!$('#color-editor').hidden){savePaint();showColor();}else showMenu();};
$('#nav-color').onclick=showColor;
