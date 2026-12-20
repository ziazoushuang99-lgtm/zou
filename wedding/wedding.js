'use strict'
const $=s=>document.querySelector(s)
const $$=s=>Array.from(document.querySelectorAll(s))
const service='https://vows-january-7k3m.yellowmyrtle1.chatgpt.site/'
let guestKey
function createVisitorKey(){
 const bytes=crypto.getRandomValues(new Uint8Array(24))
 return Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('')
}
const network=/^https?:$/.test(location.protocol)
const store={
 get(key,otherwise=null){try{return JSON.parse(localStorage.getItem('zw123:'+key))??otherwise}catch{return otherwise}},
 set(key,v){try{localStorage.setItem('zw123:'+key,JSON.stringify(v));return true}catch{return false}}
}
function visitor(){
 const saved=store.get('guestKey')
 if(/^[a-f0-9]{48}$/.test(saved))return saved
 if(!guestKey)guestKey=createVisitorKey()
 store.set('guestKey',guestKey)
 return guestKey
}
const toast=(text)=>{
 const el=$('.toast')
 el.textContent=text;el.hidden=false
 clearTimeout(toast.timer)
 toast.timer=setTimeout(()=>el.hidden=true,2600)
}
async function api(name,data){
 const options={credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:undefined}
 if(data){
  const blob=data instanceof Blob
  options.method='POST'
  options.headers={'X-Wedding':'123','X-Wedding-Visitor':visitor(),'Content-Type':blob?'application/octet-stream':'application/json'}
  options.body=blob?data:JSON.stringify(data)
 }
 const abort=new AbortController()
 options.signal=abort.signal
 const timeout=setTimeout(()=>abort.abort(),data instanceof Blob?90000:6500)
 try{
  let response,result
  try{response=await fetch(service+'api/'+name,options);result=await response.json()}
  catch{
   const msg = data && (name==='rsvp'||name==='wishes')
     ? '未能确认是否送达，请点下方的复制按钮，再通过微信发给新人。'
     : name==='wishes'?'暂时无法加载留言，你也可以复制祝福后微信发给新人。'
     : name==='guest'?'暂时无法连接相册，可以直接把照片或视频微信发给新人。'
     : '暂时无法连接，请稍后重试。'
   throw Error(msg)
  }
  if(!response.ok)throw Error(result.message||'暂时无法保存，请重试。')
  if(name==='guest'||name==='official'){
   return result.filter(row=>row.file.startsWith('media/'+name+'/')).map(row=>({...row,file:service+row.file}))
  }
  return result
 }finally{clearTimeout(timeout)}
}
async function copy(text,message='已复制'){
 try{await navigator.clipboard.writeText(text);toast(message)}
 catch{
  const target=document.createElement('textarea')
  target.readOnly=true
  target.value=text
  target.setAttribute('aria-label','长按复制后，微信发给新人')
  target.className='manualCopy'
  const inDialog=document.querySelector('dialog[open]')
  const host=inDialog||document.activeElement?.closest('form')||document.querySelector('.noteForm')||document.body
  host.querySelector('.manualCopy')?.remove()
  host.append(target)
  target.focus();target.select();target.setSelectionRange(0,text.length)
  let copied=false
  try{copied=document.execCommand('copy')}catch{}
  if(copied){target.remove();toast(message)}
  else{target.scrollIntoView({block:'center'});toast('请长按选中的文字复制');target.onblur=()=>target.remove()}
 }
}
$$('[data-copy]').forEach(el=>el.onclick=()=>copy(el.dataset.copy))
const zoom=$('#zoom')
function preview(src){zoom.querySelector('img').src=src;zoom.showModal()}
zoom.onclick=()=>zoom.close()
$$('[data-zoom]').forEach(img=>{
 img.onclick=()=>preview(img.src)
 img.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();img.click()}}
})
if($('#seat')){
 $('#seat').onclick=()=>$('#seatInfo').showModal()
 $('.close').onclick=()=>$('#seatInfo').close()
}
if($('.sound')){
 const control=$('.sound')
 const audio=new Audio('music.mp3')
 audio.volume=.4;audio.loop=true
 const reflect=playing=>{
  control.setAttribute('aria-pressed',String(playing))
  control.setAttribute('aria-label',playing?'暂停音乐':'播放音乐')
 }
 const start=async(clicked)=>{
   try{await audio.play()}catch{reflect(false);if(clicked)toast('暂时无法播放音乐')}
 }
 audio.onplaying=()=>reflect(true)
 audio.onpause=()=>reflect(false)
 control.onclick=()=>{
   if(audio.paused){store.set('music',true);start(true)}
   else{store.set('music',false);audio.pause()}
 }
 const playIfAllowed=()=>{if(store.get('music',!!$('.invitation')))start(false)}
 window.addEventListener('pagehide',()=>audio.pause())
 window.addEventListener('pageshow',playIfAllowed)
 document.addEventListener('WeixinJSBridgeReady',playIfAllowed,{once:true})
}
if($('.tabs')){
 const tabs=$$('[data-tab]')
 function select(){
  const current=Math.max(0,tabs.findIndex(el=>'#'+el.dataset.tab===location.hash))
  tabs.forEach((el,i)=>{
   el.classList.toggle('active',i===current)
   el.setAttribute('aria-pressed',String(i===current))
   $('#list'+i).hidden=i!==current
  })
 }
 tabs.forEach(el=>el.onclick=()=>{
   history.replaceState(null,'','#'+el.dataset.tab)
   select();window.scrollTo(0,0)
 })
 select()
}
function element(tag,value,style){
 const item=document.createElement(tag)
 if(value!==undefined)item.textContent=value
 if(style)item.className=style
 return item
}
if($('#postWish')){
 const form=$('#postWish'),author=$('#wishAuthor'),message=$('#wishText'),notice=$('.feedback')
 const wall=$('#wishes'),more=$('#more'),refresh=$('#refresh')
 const offlineRows=()=>store.get('offline-posts',[])
 let limit=10,version=0,last=null
 if(!network)$('#wishScope').textContent='离线试写 · 留言仅保存在当前浏览器。启动体验服务后可共享。'
 const count=()=>$('#counter').textContent=message.value.length+' / 300'
 author.value=store.get('signature','')
 message.oninput=count
 $('#copyWish').onclick=()=>{
   if(!form.reportValidity())return
   if(!author.value.trim()||!message.value.trim())return toast('请写下署名和祝福。')
   copy(message.value.trim()+'\n——'+author.value.trim(),'已复制，请在微信里发给新人。')
 }
 function render(rows){
  const keys=store.get('withdraw',{})
  last=rows
  wall.replaceChildren()
  more.hidden=rows.length<=limit
  $('#number').textContent=rows.length?'· '+rows.length:''
  if(!rows.length){
    const blank=element('div','第一条祝福，留给你。','blank')
    blank.prepend(element('span','♡'))
    wall.append(blank)
  }
  for(const row of rows.slice(0,limit)){
    const card=element('article',undefined,'wishCard')
    const meta=element('div',undefined,'wishMeta')
    const date=new Date(row.created)
    const stamp=element('time',date.toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}))
    stamp.dateTime=date.toISOString()
    meta.append(element('b',row.name),stamp)
    if(keys[row.id]||!network){
     const undo=element('button','撤回')
     undo.onclick=()=>{
      const dlg=$('#confirm')
      dlg.returnValue=''
      dlg.onclose=async()=>{
       if(dlg.returnValue!=='ok')return
       try{
        if(network)await api('withdraw',{id:row.id,key:keys[row.id]})
        else if(!store.set('offline-posts',offlineRows().filter(x=>x.id!==row.id)))throw Error('本机未能撤回')
        const owned=store.get('withdraw',{})
        delete owned[row.id];store.set('withdraw',owned)
        toast('留言已撤回');await load()
       }catch(error){toast(error.message)}
      }
      dlg.showModal()
     }
     meta.append(undo)
    }
    card.append(meta,element('p',row.text))
    wall.append(card)
  }
 }
 async function load(manual=false){
   const seq=++version
   if(manual)refresh.textContent='刷新中…'
   try{
     const rows=network?await api('wishes'):offlineRows()
     if(seq!==version)return
     if(!last||rows.length!==last.length||rows[0]?.id!==last[0]?.id||manual)render(rows)
     refresh.textContent='刷新 ↻'
     if(manual)toast('已更新留言')
   }catch(error){
     if(seq!==version)return
     refresh.textContent='重试 ↻'
     if(!last)wall.replaceChildren(element('p',error.message,'blank'))
     else if(manual)toast(error.message)
   }
 }
 form.onsubmit=async event=>{
  event.preventDefault()
  const name=author.value.trim(),text=message.value.trim()
  if(!name||!text){notice.textContent='请写下署名和祝福。';(!name?author:message).focus();return}
  const btn=form.querySelector('button')
  if(btn.disabled)return
  btn.disabled=author.disabled=message.disabled=true
  notice.textContent=''
  try{
    if(network){
      const r=await api('wishes',{name,text})
      store.set('withdraw',{...store.get('withdraw',{}),[r.id]:r.key})
    }else{
      const created=Date.now()
      if(!store.set('offline-posts',[{name,text,created,id:String(created)},...offlineRows()]))throw Error('本机未能保存，请用体验链接打开。')
    }
    store.set('signature',name)
    message.value='';count()
    toast(network?'谢谢你，祝福已送达！':'已保存在当前浏览器')
    await load()
    wall.querySelector('.wishCard')?.scrollIntoView({block:'nearest',behavior:'smooth'})
  }catch(error){notice.textContent=error.message}
  finally{btn.disabled=author.disabled=message.disabled=false}
 }
 more.onclick=()=>{limit+=10;render(last)}
 refresh.onclick=()=>load(true)
 load()
 window.addEventListener('pageshow',e=>{if(e.persisted)load()})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()})
 setInterval(()=>{if(last&&!document.hidden)load()},12000)
}
if($('#respond')){
 const form=$('#respond'),guest=$('#replyName'),party=$('#party'),note=$('#personal'),send=form.querySelector('button[type=submit]'),result=form.querySelector('.feedback')
 const status=()=>form.querySelector(':checked')?.value
 function values(){
  return {name:guest.value.trim(),status:status(),count:Number(party.value),note:note.value.trim()}
 }
 function update(){
  const yes=status()==='yes'
  $('#countRow').hidden=party.disabled=!yes
  if(network&&store.get('reply-key'))send.lastChild.textContent='更新回执'
 }
 $('#copyReply').onclick=()=>{
  if(!form.reportValidity())return
  const d=values()
  if(!d.name)return toast('请填写姓名。')
  copy(['1 月 23 日婚礼回执 · '+d.name,d.status==='yes'?'会出席，共 '+d.count+' 人':'遗憾缺席',d.note].filter(Boolean).join('\n'),'已复制，请在微信里发给新人。')
 }
 function restore(){
  const draft=store.get('reply',{})
  guest.value=draft.name||'';note.value=draft.note||'';party.value=draft.count||1
  form.querySelectorAll('[name=attend]').forEach(r=>r.checked=r.value===draft.status)
  update()
 }
 if(!network){
  $('#rsvpScope').textContent='离线体验 · 复制回执后，请在微信里发给新人。'
  send.lastChild.textContent='复制回执'
 }
 restore()
 window.addEventListener('pageshow',e=>{if(e.persisted)restore()})
 form.oninput=()=>{update();store.set('reply',values());result.textContent=''}
 form.onsubmit=async e=>{
  e.preventDefault()
  const d=values()
  if(!d.name){result.textContent='请填写姓名。';guest.focus();return}
  if(send.disabled)return
  if(!network)return copy(['1.23 婚礼 · '+d.name,d.status==='yes'?'会出席，共 '+d.count+' 人':'遗憾缺席',d.note].filter(Boolean).join('\n'))
  send.disabled=true
  try{
    const r=await api('rsvp',{...d,key:store.get('reply-key')})
    store.set('reply-key',r.key);store.set('reply',d);update()
    result.textContent=d.status==='yes'?'已收到回执，1 月 23 日见！':'已收到回执，谢谢你告诉我们。'
  }catch(error){result.textContent=error.message}
  finally{send.disabled=false}
 }
}

if($('.gallery')){
 const viewer=$('#viewer'),frame=$('#frame'),thumbs=$('#thumbs'),upload=$('#upload'),tip=$('#uploadTip'),empty=$('#albumEmpty')
 const local=[]
 let group,items=[],index=0,seq=0,x=0
 function show(i){
  if(!items[i])return
  const row=items[i],isVideo=row.kind==='video'
  index=i
  const media=element(isVideo?'video':'img')
  if(isVideo){media.controls=true;media.playsInline=true}
  else{media.alt='合影 '+(i+1);media.onclick=()=>preview(row.file)}
  media.src=row.file;frame.replaceChildren(media)
  $('#enlarge').textContent=isVideo?'全屏播放 ↗':'查看大图 ↗'
  $('#enlarge').onclick=()=>{
    if(!isVideo)return preview(row.file)
    if(media.webkitEnterFullscreen)media.webkitEnterFullscreen()
    else if(media.requestFullscreen)media.requestFullscreen().catch(()=>toast('请用视频内的全屏按钮'))
    else toast('请用视频内的全屏按钮')
  }
  $('#serial').textContent=[i+1,items.length].map(n=>String(n).padStart(2,'0')).join('　/　')
  Array.from(thumbs.children).forEach((b,n)=>b.classList.toggle('active',i===n))
  if(thumbs.children[i])thumbs.scrollLeft=thumbs.children[i].offsetLeft-thumbs.offsetLeft
  $('.swipe').textContent=items.length>1?'左右滑动切换影像':isVideo?'点击播放视频':'点击照片查看大图'
 }
 function change(step){if(items.length)show((index+step+items.length)%items.length)}
 frame.onpointerdown=e=>{x=e.clientX}
 frame.onpointerup=e=>{if(Math.abs(e.clientX-x)>36)change(e.clientX<x?1:-1)}
 document.addEventListener('keydown',e=>{if(!zoom.open&&['ArrowLeft','ArrowRight'].includes(e.key))change(e.key==='ArrowLeft'?-1:1)})
 async function select(next){
   group=next;const current=++seq
   $$('[data-group]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.group===group)))
   items=[];frame.replaceChildren();thumbs.replaceChildren();viewer.hidden=true
   $('.uploadBar').hidden=true
   $('#albumReload').hidden=group==='portraits'
   empty.hidden=false;empty.textContent='正在加载…'
   try{
    const rows=group==='portraits'?window.photoSet.map(file=>({file,kind:'image'})):network?await api(group):group==='guest'?local:[]
    if(current!==seq)return
    items=rows
    $('.uploadBar').hidden=group!=='guest'
    viewer.hidden=!items.length;empty.hidden=!!items.length
    empty.textContent=group==='guest'?'你眼里的婚礼，是什么样子？\n把拍到的照片和视频分享给大家吧。':'婚礼结束后，我们会把 Photo Booth 照片、\n现场照片和婚礼视频放在这里。'
    items.forEach((row,i)=>{
      const b=element('button')
      b.setAttribute('aria-label','第 '+(i+1)+' 项')
      if(row.kind==='video')b.textContent='▷'
      else{const img=element('img');img.loading='lazy';img.alt='';img.src=row.file;b.append(img)}
      b.onclick=()=>show(i);thumbs.append(b)
    })
    show(0)
   }catch(error){if(current===seq)empty.textContent=error.message}
 }
 const help=network?tip.textContent:'离线试用 · 所选影像仅本次打开可见。'
 if(!network)tip.textContent=help
 upload.onchange=async()=>{
   const files=Array.from(upload.files)
   upload.disabled=true
   let done=0
   try{
    for(const file of files){
      if(file.size>25*1024*1024)throw Error('请选择 25 MB 以内的文件。')
      tip.textContent='正在添加 '+(done+1)+' / '+files.length
      if(network)await api('guest',file)
      else local.unshift({file:URL.createObjectURL(file),kind:file.type.startsWith('video')?'video':'image'})
      done++
    }
    tip.textContent=help
    if(done)toast('已添加 '+done+' 项')
   }catch(e){tip.textContent='已添加 '+done+' 项。'+e.message}
   finally{upload.disabled=false;upload.value='';if(done&&group==='guest')await select(group)}
 }
 $$('[data-group]').forEach(btn=>btn.onclick=()=>select(btn.dataset.group))
 $('#albumReload').onclick=()=>select(group)
 select('portraits')
}
