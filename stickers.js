/* Printable A4 composition. No server upload: the illustrations and user's paint stay local. */
const stickerPaper=$('#sticker-paper');
const stickerItems=new Map();
let stickerLayout=[], stickerActive=null, stickerDrag=null, stickerRender=0, stickerPdfBusy=false, stickerNextId=1, stickerLayoutEdited=false;
for(let ti=0;ti<topics.length;ti++)for(let i=0;i<topics[ti].words.length;i++){
  const key=topics[ti].id+':'+i;
  stickerItems.set(key,{key,index:ti*5+i,word:topics[ti].words[i][1],ti,i});
}
function stickerStatus(message){$('#sticker-status').textContent=message;}
function stickerCount(){
  const count=stickerLayout.length,copies=new Map();
  for(const item of stickerLayout)copies.set(item.key,(copies.get(item.key)??0)+1);
  $('#sticker-count').textContent=count+' tranh';
  $('#sticker-pdf').disabled=stickerPdfBusy||count===0;
  $('#sticker-reset').disabled=count===0;
  for(const el of $('#sticker-selection').querySelectorAll('button.sticker-pick')){
    const n=copies.get(el.dataset.key)??0,unlocked=saved.learned.includes(el.dataset.key);
    el.classList.toggle('has-copies',n>0);
    el.disabled=!unlocked;
    const badge=el.querySelector('.copy-count');
    if(badge){badge.hidden=n===0;badge.textContent='×'+n;}
    if(unlocked)el.setAttribute('aria-label','Thêm tranh '+stickerItems.get(el.dataset.key).word);
    if(unlocked)el.setAttribute('aria-description',n+' bản trên giấy');
  }
}
function stickerIdleStatus(){
  if(!stickerPdfBusy)stickerStatus(stickerLayout.length?'':'Thêm tranh để tải PDF.');
}
function stickerHalfBounds(item){
  const labels=$('#sticker-labels').checked;
  const radians=item.angle*Math.PI/180,w=item.size,h=item.size*(labels?1.05:.926);
  return {dx:(Math.abs(Math.cos(radians))*w+Math.abs(Math.sin(radians))*h)/2,
          dy:(Math.abs(Math.sin(radians))*w+Math.abs(Math.cos(radians))*h)/2*210/297};
}
function nextStickerPlacement(key){
  const id='sticker-'+stickerNextId++,labels=$('#sticker-labels').checked;
  const existing=stickerLayout.map(item=>({...item,...stickerHalfBounds(item)}));
  const ratio=(labels?1.05:.926)*210/297;
  // Fit fresh copies into free space, leaving previously arranged copies untouched.
  for(const size of [40,34,28,22,18,14]){
    const cols=Math.max(1,Math.floor(94/(size+1))),rows=Math.max(1,Math.floor(94/(size*ratio+1)));
    const half=stickerHalfBounds({size,angle:0});
    for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
      const x=3+(col+.5)*94/cols,y=3+(row+.5)*94/rows;
      if(existing.every(old=>Math.abs(x-old.x)>=half.dx+old.dx+.5||Math.abs(y-old.y)>=half.dy+old.dy+.5))
        return {id,key,x,y,size,angle:0};
    }
  }
  // A crowded page still accepts more copies; the child can resize or auto-arrange them.
  return {id,key,x:50,y:50,size:20,angle:0};
}
function addSticker(key){
  if(!saved.learned.includes(key)||!stickerItems.has(key))return;
  const item=nextStickerPlacement(key);
  stickerLayout.push(item);stickerActive=item.id;stickerDrag=null;
  // Untouched sheets can fit more equal-sized copies automatically. Never reflow a layout the child has edited.
  if(!stickerLayoutEdited&&stickerLayout.length>6)stickerLayout=defaultStickerLayout();
  stickerCount();renderStickerPaper();
}
function removeSticker(id){
  if(!stickerLayout.some(item=>item.id===id))return;
  stickerLayout=stickerLayout.filter(item=>item.id!==id);
  if(stickerLayout.length===0)stickerLayoutEdited=false;
  if(stickerActive===id)stickerActive=stickerLayout.at(-1)?.id??null;
  stickerDrag=null;stickerCount();renderStickerPaper();
}
function buildStickerLibrary(){
  const list=$('#sticker-selection');list.replaceChildren();
  for(let ti=0;ti<topics.length;ti++){
    const group=document.createElement('div');group.className='sticker-topic';
    const title=document.createElement('h4');title.textContent=topicNames[ti];group.append(title);
    const tiles=document.createElement('div');tiles.className='sticker-tiles';
    for(let i=0;i<topics[ti].words.length;i++){
      const key=topics[ti].id+':'+i,item=stickerItems.get(key),unlocked=saved.learned.includes(key);
      const b=document.createElement('button');b.type='button';b.className='sticker-pick';b.dataset.key=key;
      b.disabled=!unlocked;
      b.setAttribute('aria-label',item.word+(unlocked?'':' · Chưa mở khóa'));
      const thumb=document.createElement('div');thumb.className='color-thumb';
      thumb.innerHTML=wordArtCell(item.index)+(unlocked?'<span class="copy-count" hidden aria-hidden="true"></span><span class="pick-mark" aria-hidden="true">+</span>':'<span class="color-lock" aria-hidden="true">🔒</span>');
      const label=document.createElement('span');label.className='sticker-pick-label';label.textContent=item.word.replace(/nh/g,'n\u200Ch');
      b.append(thumb,label);b.onclick=()=>addSticker(key);tiles.append(b);
    }
    group.append(tiles);list.append(group);
  }
  stickerCount();
}
function showStickerEditor(){
  screen($('#stickers'));$('#sticker-back').textContent='Tô màu';
  stickerLayout=stickerLayout.filter(item=>saved.learned.includes(item.key));
  if(!stickerLayout.some(item=>item.id===stickerActive))stickerActive=stickerLayout.at(-1)?.id??null;
  buildStickerLibrary();renderStickerPaper();
  window.scrollTo({top:0,behavior:'instant'});
}
function defaultStickerLayout(){
  const count=stickerLayout.length;if(!count)return [];
  const ratio=($('#sticker-labels').checked?1.05:.926)*210/297;
  const cols=Math.max(1,Math.ceil(Math.sqrt(count*ratio))),rows=Math.ceil(count/cols);
  const size=Math.min(40,92/cols,92/(rows*ratio))*.94;
  return stickerLayout.map((item,i)=>{
    const row=Math.floor(i/cols),col=i%cols,inRow=Math.min(cols,count-row*cols);
    return {...item,x:50+(col-(inRow-1)/2)*94/cols,y:3+(row+.5)*94/rows,size,angle:0};
  });
}
function setPieceStyle(el,item){
  el.style.left=item.x+'%';el.style.top=item.y+'%';el.style.width=item.size+'%';el.style.setProperty('--rotation',item.angle+'deg');
}
function stickerClamp(item){
  // Physical page ratio matters so a rotated sticker stays within printable margins.
  const {dx,dy}=stickerHalfBounds(item);
  item.x=Math.max(dx+3,Math.min(97-dx,item.x));
  item.y=Math.max(dy+3,Math.min(97-dy,item.y));
}
function selectSticker(id){
  stickerActive=id;const item=stickerLayout.find(p=>p.id===id);
  for(const node of stickerPaper.children)node.classList.toggle('active',node.dataset.instance===id);
  $('#sticker-size').disabled=!item;$('#sticker-left').disabled=!item;$('#sticker-right').disabled=!item;$('#sticker-front').disabled=!item;$('#sticker-remove').disabled=!item;
  if(item){const slider=$('#sticker-size');slider.min=String(Math.min(4,item.size));slider.value=item.size;}
}
// Reuse one raster per artwork/paint state, even when the page has many copies.
const stickerThumbCache=new Map();
function renderStickerThumb(key,painted=$('#sticker-painted').checked){
  const source=painted?colorArt[key]??null:null;
  const cached=stickerThumbCache.get(key);
  if(cached&&cached.source===source)return cached.promise;
  const promise=(async()=>{
    const item=stickerItems.get(key),canvas=document.createElement('canvas');
    canvas.width=900;canvas.height=834;const ctx=canvas.getContext('2d');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
    if(source){
      try{const img=new Image();img.src=source;await img.decode();ctx.drawImage(img,0,0,canvas.width,canvas.height);}catch{}
    }
    ctx.globalCompositeOperation='multiply';
    await drawWordOutline(ctx,item.index,canvas.width,canvas.height);
    ctx.globalCompositeOperation='source-over';return canvas;
  })();
  stickerThumbCache.set(key,{source,promise});
  promise.catch(()=>{if(stickerThumbCache.get(key)?.promise===promise)stickerThumbCache.delete(key);});
  return promise;
}
async function renderStickerPaper(){
  const version=++stickerRender,layout=[...stickerLayout];
  if(layout.length===0){
    stickerPaper.replaceChildren();
    const empty=document.createElement('p');empty.className='sticker-empty';empty.textContent='Chạm một tranh để bắt đầu!';stickerPaper.append(empty);selectSticker(null);stickerCount();stickerIdleStatus();return;
  }
  try{
    const canvases=await Promise.all(layout.map(item=>renderStickerThumb(item.key)));
    if(version!==stickerRender)return;
    stickerPaper.replaceChildren();stickerDrag=null;
    layout.forEach((item,i)=>{
      const meta=stickerItems.get(item.key),piece=document.createElement('button');
      piece.className='sticker-piece';piece.type='button';piece.dataset.key=item.key;piece.dataset.instance=item.id;piece.setAttribute('aria-label','Di chuyển '+meta.word);
      const preview=document.createElement('img');preview.alt='';preview.draggable=false;
      preview.src=canvases[i].stickerPreview??(canvases[i].stickerPreview=canvases[i].toDataURL('image/png'));piece.append(preview);
      if($('#sticker-labels').checked){const caption=document.createElement('span');caption.className='sticker-caption';caption.textContent=meta.word;piece.append(caption);}
      stickerClamp(item);setPieceStyle(piece,item);
      piece.onpointerdown=e=>{
        if(e.button!==0||stickerDrag)return;e.preventDefault();selectSticker(item.id);piece.setPointerCapture(e.pointerId);
        stickerDrag={id:e.pointerId,item,piece,startX:e.clientX,startY:e.clientY,x:item.x,y:item.y};
      };
      piece.onpointermove=e=>{
        const d=stickerDrag;if(!d||d.id!==e.pointerId)return;
        const rect=stickerPaper.getBoundingClientRect();
        if(Math.hypot(e.clientX-d.startX,e.clientY-d.startY)>1)stickerLayoutEdited=true;
        item.x=d.x+(e.clientX-d.startX)/rect.width*100;item.y=d.y+(e.clientY-d.startY)/rect.height*100;stickerClamp(item);setPieceStyle(piece,item);
      };
      piece.onpointerup=piece.onpointercancel=piece.onlostpointercapture=e=>{if(stickerDrag?.id===e.pointerId)stickerDrag=null;};
      piece.onfocus=()=>selectSticker(item.id);
      piece.onkeydown=e=>{
        if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();removeSticker(item.id);return;}
        const directions={ArrowLeft:[-2,0],ArrowRight:[2,0],ArrowUp:[0,-2],ArrowDown:[0,2]};
        if(!directions[e.key])return;e.preventDefault();stickerLayoutEdited=true;const [dx,dy]=directions[e.key];item.x+=dx;item.y+=dy;stickerClamp(item);setPieceStyle(piece,item);
      };
      stickerPaper.append(piece);
    });
    selectSticker(stickerLayout.some(item=>item.id===stickerActive)?stickerActive:stickerLayout.at(-1)?.id??null);
    stickerCount();stickerIdleStatus();
  }catch{stickerStatus('Không thể mở tranh. Bé thử lại nhé.');}
}
function updateSelectedSticker(fn){
  const selected=stickerLayout.find(item=>item.id===stickerActive);if(!selected)return;
  stickerLayoutEdited=true;fn(selected);stickerClamp(selected);
  const el=[...stickerPaper.children].find(node=>node.dataset.instance===selected.id);if(el)setPieceStyle(el,selected);
}
$('#sticker-open').onclick=showStickerEditor;
$('#sticker-back').onclick=showColor;
$('#sticker-remove').onclick=()=>{if(stickerActive)removeSticker(stickerActive);};
$('#sticker-size').oninput=e=>updateSelectedSticker(item=>item.size=Number(e.target.value));
$('#sticker-left').onclick=()=>updateSelectedSticker(item=>item.angle-=15);
$('#sticker-right').onclick=()=>updateSelectedSticker(item=>item.angle+=15);
$('#sticker-front').onclick=()=>{const i=stickerLayout.findIndex(item=>item.id===stickerActive);if(i<0)return;stickerLayoutEdited=true;stickerLayout.push(...stickerLayout.splice(i,1));const el=[...stickerPaper.children].find(node=>node.dataset.instance===stickerActive);if(el)stickerPaper.append(el);};
$('#sticker-reset').onclick=()=>{stickerLayoutEdited=false;stickerLayout=defaultStickerLayout();renderStickerPaper();};
$('#sticker-painted').onchange=$('#sticker-labels').onchange=renderStickerPaper;
// Write a one-page standards-compliant PDF with a high-resolution JPEG image stream.
// A4 is exactly 210 x 297 mm; all drawing is done locally on a white page.
function makeStickerPdf(jpeg,width,height){
  const encoder=new TextEncoder(), parts=[], offsets=[0];let length=0;
  function add(bytes){if(typeof bytes==='string')bytes=encoder.encode(bytes);parts.push(bytes);length+=bytes.length;}
  function object(id,content){offsets[id]=length;add(id+' 0 obj\n');add(content);add('\nendobj\n');}
  add('%PDF-1.4\n');
  object(1,'<< /Type /Catalog /Pages 2 0 R >>');
  object(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  object(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.2756 841.8898] /Resources << /XObject << /Im0 5 0 R >> >> /Contents 4 0 R >>');
  const content='q\n595.2756 0 0 841.8898 0 0 cm\n/Im0 Do\nQ\n';
  object(4,'<< /Length '+encoder.encode(content).length+' >>\nstream\n'+content+'endstream');
  offsets[5]=length;add('5 0 obj\n<< /Type /XObject /Subtype /Image /Width '+width+' /Height '+height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>\nstream\n');add(jpeg);add('\nendstream\nendobj\n');
  const xref=length;add('xref\n0 6\n0000000000 65535 f \n');
  for(let i=1;i<6;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
  add('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
  return new Blob(parts,{type:'application/pdf'});
}
async function downloadStickerPdf(){
  if(stickerPdfBusy||stickerLayout.length===0)return;
  stickerPdfBusy=true;stickerCount();stickerStatus('Đang tạo PDF…');
  try{
    const output=document.createElement('canvas');output.width=2480;output.height=3508;
    const c=output.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,output.width,output.height);
    const labels=$('#sticker-labels').checked,painted=$('#sticker-painted').checked;
    const layout=stickerLayout.map(item=>({...item}));
    if(labels)await document.fonts.load('32px HP001');
    for(const item of layout){
      const img=await renderStickerThumb(item.key,painted),w=output.width*item.size/100,h=w*img.height/img.width,captionHeight=labels?w*.12:0;
      c.save();c.translate(item.x/100*output.width,item.y/100*output.height);c.rotate(item.angle*Math.PI/180);
      c.globalCompositeOperation='multiply';c.drawImage(img,-w/2,-(h+captionHeight)/2,w,h);
      if(labels){c.globalCompositeOperation='source-over';c.textAlign='center';c.textBaseline='middle';c.font=w*.11+'px HP001, sans-serif';c.fillStyle='#3b395e';c.fillText(stickerItems.get(item.key).word,0,h/2,w*.96);}
      c.restore();
    }
    const jpg=await new Promise(resolve=>output.toBlob(resolve,'image/jpeg',.96));
    if(!jpg)throw Error('Không thể tạo ảnh PDF');
    const pdf=makeStickerPdf(new Uint8Array(await jpg.arrayBuffer()),output.width,output.height);
    const url=URL.createObjectURL(pdf),a=document.createElement('a');
    a.href=url;a.download='sticker-cua-be-A4.pdf';document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);stickerStatus('Đã tạo PDF A4. In ở tỉ lệ 100% nhé!');
  }catch{stickerStatus('Chưa tạo được PDF. Bé thử lại nhé.');}
  finally{stickerPdfBusy=false;stickerCount();}
}
$('#sticker-pdf').onclick=downloadStickerPdf;
