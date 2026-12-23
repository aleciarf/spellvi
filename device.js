/* Local progress + artwork backup. No account, server, or external transmission. */
const backupFormat='be-hoc-tieng-viet';
const backupVersion=1;
const validTopicIds=new Set(topics.map(t=>t.id));
const validWordIds=new Set(topics.flatMap(t=>t.words.map((_,i)=>t.id+':'+i)));
let pendingBackup=null;
function transferStatus(message,error=false){
  const el=$('#device-transfer-status');el.textContent=message;el.dataset.error=String(error);
}
function storageStatus(message,error=false){
  const el=$('#device-storage-status');el.textContent=message;el.dataset.error=String(error);
}
function deviceCounts(){
  $('#device-topics').textContent=saved.completed.length+'/'+topics.length;
  $('#device-learned').textContent=validWordIds.size?new Set(saved.learned.filter(key=>validWordIds.has(key))).size+'/'+validWordIds.size:'0';
  $('#device-art').textContent=Object.keys(colorArt).filter(key=>validWordIds.has(key)).length+'/'+validWordIds.size;
}
function persistDevice(){
  try{
    localStorage.setItem(storageKey,JSON.stringify(saved));
    localStorage.setItem(colorStorage,JSON.stringify(colorArt));
    storageStatus('Đã lưu tiến độ và tranh trên thiết bị này ✓');
    return true;
  }catch{
    storageStatus('Bộ nhớ trình duyệt không khả dụng hoặc đã đầy. Hãy tải bản sao để giữ dữ liệu.',true);
    return false;
  }
}
function showDevice(){
  screen($('#device'));
  pendingBackup=null;$('#device-confirm').hidden=true;$('#device-file').value='';
  transferStatus('');deviceCounts();persistDevice();
}
function exportDevice(){
  const backup={format:backupFormat,version:backupVersion,exportedAt:new Date().toISOString(),progress:saved,artwork:colorArt};
  const blob=new Blob([JSON.stringify(backup)],{type:'application/json'});
  const url=URL.createObjectURL(blob);
  const date=new Date(),stamp=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
  const a=document.createElement('a');a.href=url;a.download='be-hoc-tieng-viet-'+stamp+'.json';document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),3000);
  transferStatus('Đã tạo bản sao. Hãy giữ tệp JSON trên thiết bị.');
}
function plainObject(v){return !!v&&typeof v==='object'&&!Array.isArray(v);}
function normalizeBackup(raw){
  if(!plainObject(raw)||raw.format!==backupFormat||raw.version!==backupVersion||!plainObject(raw.progress)||!plainObject(raw.artwork))throw Error('Tệp không phải bản sao của Bé học tiếng Việt.');
  const p=raw.progress;
  if(!Array.isArray(p.completed)||!Array.isArray(p.learned)||!plainObject(p.next))throw Error('Bản sao không chứa tiến độ hợp lệ.');
  if(p.completed.some(k=>!validTopicIds.has(k))||p.learned.some(k=>!validWordIds.has(k)))throw Error('Bản sao có chủ đề hoặc từ không hợp lệ.');
  const progress={mode:modes.includes(p.mode)?p.mode:'Practice',completed:[...new Set(p.completed)],next:{},reward:null,outfit:{},learned:[...new Set(p.learned)]};
  for(const [id,i] of Object.entries(p.next)){
    const t=topics.find(t=>t.id===id);
    if(!t||!Number.isInteger(i)||i<0||i>=t.words.length)throw Error('Bản sao có vị trí bài học không hợp lệ.');
    if(!progress.completed.includes(id))progress.next[id]=i;
  }
  if(Number.isInteger(p.reward)&&p.reward>=0&&p.reward<=50000)progress.reward=p.reward;
  if(Number.isSafeInteger(p.voyageNumber)&&p.voyageNumber>=0)progress.voyageNumber=p.voyageNumber;
  for(const t of topics){
    const known=progress.completed.includes(t.id)?t.words.length:(progress.next[t.id]||0);
    for(let i=0;i<known;i++){const key=t.id+':'+i;if(!progress.learned.includes(key))progress.learned.push(key);}
  }
  const artwork={};
  for(const [key,value] of Object.entries(raw.artwork)){
    if(!validWordIds.has(key)||typeof value!=='string'||!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(value)||value.length>1500000)throw Error('Bản sao có tranh không hợp lệ.');
    const header=atob(value.slice('data:image/png;base64,'.length,'data:image/png;base64,'.length+32));
    if(header.slice(0,8)!=='\x89PNG\r\n\x1a\n'||header.slice(12,16)!=='IHDR')throw Error('Ảnh trong bản sao không hợp lệ.');
    const dimension=o=>((header.charCodeAt(o)*16777216)+(header.charCodeAt(o+1)<<16)+(header.charCodeAt(o+2)<<8)+header.charCodeAt(o+3));
    if(dimension(16)!==W||dimension(20)!==H)throw Error('Kích thước tranh không hợp lệ.');
    artwork[key]=value;
    if(!progress.learned.includes(key))progress.learned.push(key);
  }
  return {progress,artwork};
}
$('#device-open').onclick=showDevice;
$('#device-back').onclick=showMenu;
$('#device-save').onclick=()=>{persistDevice();deviceCounts();};
$('#device-export').onclick=exportDevice;
$('#device-import').onclick=()=>{$('#device-file').value='';$('#device-file').click();};
$('#device-file').onchange=async e=>{
  pendingBackup=null;$('#device-confirm').hidden=true;transferStatus('');
  const file=e.target.files?.[0];if(!file)return;
  if(file.size>15*1024*1024){transferStatus('Tệp quá lớn. Vui lòng chọn một bản sao hợp lệ.',true);return;}
  try{
    const candidate=normalizeBackup(JSON.parse(await file.text()));
    if(activeView!=='device')return;
    pendingBackup=candidate;
    $('#device-preview').textContent='Bản sao có '+candidate.progress.learned.length+' từ đã học, '+Object.keys(candidate.artwork).length+' tranh. Khôi phục sẽ thay thế dữ liệu hiện tại.';
    $('#device-confirm').hidden=false;
  }catch(e){transferStatus(e instanceof SyntaxError?'Không đọc được tệp JSON.':e.message||'Không thể đọc bản sao.',true);}
};
$('#device-cancel').onclick=()=>{pendingBackup=null;$('#device-confirm').hidden=true;$('#device-file').value='';transferStatus('Đã hủy khôi phục.');};
$('#device-restore').onclick=()=>{
  if(!pendingBackup)return;
  const candidate=pendingBackup;
  let oldProgress=null,oldArt=null,readable=false;
  try{
    oldProgress=localStorage.getItem(storageKey);oldArt=localStorage.getItem(colorStorage);readable=true;
    localStorage.setItem(storageKey,JSON.stringify(candidate.progress));
    localStorage.setItem(colorStorage,JSON.stringify(candidate.artwork));
  }catch{
    if(readable){
      try{if(oldProgress===null)localStorage.removeItem(storageKey);else localStorage.setItem(storageKey,oldProgress);
      if(oldArt===null)localStorage.removeItem(colorStorage);else localStorage.setItem(colorStorage,oldArt);}catch{}
    }
    transferStatus('Không thể lưu bản sao. Dữ liệu đang mở chưa thay đổi; hãy giữ tệp sao lưu.',true);return;
  }
  saved=candidate.progress;colorArt=candidate.artwork;colorReady=false;editorEpoch++;colorKey=null;stroke=null;pendingBackup=null;
  $('#device-confirm').hidden=true;$('#device-file').value='';
  deviceCounts();refreshProgress();storageStatus('Đã lưu tiến độ và tranh trên thiết bị này ✓');
  transferStatus('Đã khôi phục dữ liệu thành công ✓');
};
