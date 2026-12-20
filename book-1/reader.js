const $=s=>document.querySelector(s), el=t=>document.createElement(t), book=$('#book'),main=$('main'),talk=$('#talk'),jump=$('#jump'),mark=$('#mark'),still=$('#still');
function icon(path){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>'}
$('#contents').insertAdjacentHTML('afterbegin',icon('M8 5h13M8 12h13M8 19h13M3 5h.2M3 12h.2M3 19h.2'))
mark.innerHTML=icon('M5 4Q5 2 7 2H17Q19 2 19 4V22L12 17 5 22Z')
function sky(){}
let b,pages,n,pos=0,start=0,pair,read,prefs={},key,turn,token=0,state='idle',notice,ready=false;
const motion=matchMedia('(prefers-reduced-motion:reduce)'),valid=i=>Number.isInteger(i)&&i>=0&&i<n;
let mobile=false,leaf=0,leafCount=1,leafPage=-1,backLeaf=false
function isPhone(){return Math.min(innerWidth,innerHeight)<600&&innerWidth<1050}
// Use actual vertical line positions. A WebKit column may overflow below
// the viewport without increasing scrollWidth, even with more text left.
let stops=[], spans=new Map(), observedFlow,reflowFrame=0
const reflow=typeof ResizeObserver==='function'?new ResizeObserver(()=>{
 // Pagination writes sizes on the observed flow. Defer those writes until
 // after ResizeObserver's delivery cycle to avoid recursive resize warnings.
 if(reflowFrame)return
 reflowFrame=requestAnimationFrame(()=>{
  reflowFrame=0
  if(!mobile||!read||turn||!observedFlow?.isConnected)return
  paginate();highlight()
 })
}):null
function measureScreens(f){
 const height=f.clientHeight-3
 stops=[0];spans=new Map()
 const base=f.getBoundingClientRect().top-f.scrollTop
 for(const child of f.children){
  const box=child.getBoundingClientRect(),top=box.top-base,bottom=box.bottom-base
  let parts=[]
  const next=child.nextElementSibling
  let needed=bottom
  if(next?.tagName==='P' && (child.matches('.label,.heading') ||
    (pos===2&&child.matches('p.text')&&child.textContent.length<20))){
   const through=next.getBoundingClientRect().bottom-base
   if(through-top<=height)needed=through
  }
  if(needed>stops[stops.length-1]+height && top>stops[stops.length-1]+1)stops.push(Math.floor(top))
  parts.push({screen:stops.length-1,at:0})
  if(box.height>height&&child.tagName==='P'){
   const range=document.createRange();range.selectNodeContents(child)
   const lines=Array.from(range.getClientRects()).filter(r=>r.height>0)
   for(let j=1;j<lines.length;j++){
    if(lines[j].bottom-base<=stops[stops.length-1]+height)continue
    stops.push(Math.floor((lines[j-1].bottom+lines[j].top)/2-base))
    parts.push({screen:stops.length-1,at:j/lines.length})
   }
  }
  spans.set(child,parts)
 }
 leafCount=stops.length
}
function paginate(target){
 if(!mobile||!read||!ready)return
 const f=book.querySelector('.flow')
 if(!f||!f.clientWidth||f.clientHeight<40)return
 f.style.setProperty("--artLimit",Math.max(64,f.clientHeight-16)+"px")
 if(observedFlow!==f){
  reflow?.disconnect();observedFlow=f;reflow?.observe(f)
  for(const child of f.children)reflow?.observe(child)
 }
 measureScreens(f)
 if(leafPage!==pos){
  leaf=backLeaf?leafCount-1:prefs.screen?.page===pos?prefs.screen.leaf:0
  backLeaf=false;leafPage=pos
 }
 leaf=Math.min(leafCount-1,Math.max(0,target??leaf))
 f.scrollTop=stops[leaf]
 const cutoff=stops[leaf+1]??Infinity
 f.style.clipPath='inset(0 0 '+Math.max(0,f.clientHeight+f.scrollTop-cutoff)+'px 0)'
 // Clipped phone parts retain their text for assistive technology, but
 // their invisible illustration buttons must not enter the Tab sequence.
 const bounds=f.getBoundingClientRect(), bottom=Math.min(bounds.bottom,bounds.top+cutoff-f.scrollTop)
 for(const a of f.querySelectorAll('.zoomArt')){
  const r=a.getBoundingClientRect(), visible=r.top>=bounds.top-1&&r.bottom<=bottom+1
  if(!visible&&a===document.activeElement)book.querySelector('article')?.focus({preventScroll:true})
  a.tabIndex=visible?0:-1;a.inert=!visible
 }
 prefs.screen={page:pos,leaf}
 $('#count').textContent='Page '+(pos+1)+' of '+n
 $('#subcount').textContent=leafCount>1?'Part '+(leaf+1)+' of '+leafCount:''
 announcePage();$('#prev').textContent=pos||leaf?'Back':'Cover'
 $('#next').textContent=pos===n-1&&leaf===leafCount-1?'Close':'Next'
 save()
}
function followLine(node,i){
 const f=node.closest('.flow')
 if(!f||!mobile)return false
 const parts=spans.get(node)
 if(!parts)return false
 const cues=times[current],end=cues[i+1]??player.duration
 const fraction=(player.currentTime-cues[i])/(end-cues[i])
 let dest=parts[0].screen
 for(const part of parts)if(part.at<=fraction)dest=part.screen
 if(dest!==leaf){const snapshot=captureFold(Math.sign(dest-leaf));paginate(dest);animateFold(snapshot)}else if(Math.abs(f.scrollTop-stops[dest])>1)paginate(dest)
 return true
}
function save(){try{localStorage.setItem(key,JSON.stringify({...prefs,pos,manualLayout}))}catch{}}
function say(t){clearTimeout(notice);$('#status').textContent=t;notice=setTimeout(()=>$('#status').textContent='',3800)}
function voiceUI(){talk.innerHTML=state==='idle'?icon('M3 14v-2a9 9 0 0 1 18 0v2M3 13h4v8H5q-2 0-2-2zM21 13h-4v8h2q2 0 2-2z')+'Read to Me':state==='playing'?'Ⅱ Pause':'Resume';$('#stop').hidden=state==='idle'}
let seekPending=false,times=[],player=new Audio(),fileMode=false,current=0
player.preload='none'
const narrationVersion='headings1',headingOffsets=[0.0,0.0,0.0,0.0,0.0,5.302857,2.742857,4.754286,2.742857,4.702041,2.742857,4.832653,2.742857,4.362449,0.0,4.649796,2.847347,5.433469,2.847347,4.780408,2.847347,5.668571,2.847347,4.597551,0.0,5.564082,3.343673,5.668571,3.343673,5.32898,3.343673,5.041633,3.343673,6.321633,3.343673,5.067755,0.0,5.407347,3.082449,5.12,3.082449,4.963265,3.082449,5.355102,3.082449,5.616327,0.0,6.373878,3.63102,6.452245,3.63102,5.485714,3.63102,5.799184,3.63102,5.668571,0.0,0.0,0.0,0.0,0.0,0.0,0.0,0.0]
const trackVersion=i=>i===1?'authorintro1':i===0?'titlecredit1':narrationVersion
const audioURL=i=>pages[i].id+'.mp3?v='+trackVersion(i)

function clearHighlight(){
 book.querySelectorAll('.reading').forEach(v=>v.classList.remove('reading'))
 book.querySelectorAll('.print-reading').forEach(v=>v.remove())
}
function highlight(){
 if(seekPending||player.seeking||!fileMode||state!=='playing')return
 const i=lastCue(times[current]),article=book.querySelector('article[data-i="'+current+'"]')
 if(!article||i<0)return
 if(!read&&!article.classList.contains('read')){
  const e=pages[current].elements.filter(v=>v.type==='text')[i]
  if(!e)return
  const existing=article.querySelector('.print-reading')
  if(existing?.dataset.cue===String(i))return
  clearHighlight()
  const overlay=el('div');overlay.className='print-reading';overlay.dataset.cue=i
  overlay.setAttribute('aria-hidden','true')
  const inset=2
  Object.assign(overlay.style,{left:Math.max(0,e.x-inset)/648*100+'%',top:Math.max(0,e.y-inset)/720*100+'%',width:Math.min(648-e.x+inset,e.w+2*inset)/648*100+'%',height:Math.min(720-e.y+inset,e.h+2*inset)/720*100+'%'})
  article.append(overlay)
  return
 }
 let node=article.querySelectorAll('p')[i]
 if(!node)return
 if(node.classList.contains('reading')){if(mobile)followLine(node,i);return}
 clearHighlight();node.classList.add('reading')
 if(followLine(node,i))return;let a=node.getBoundingClientRect(),c=book.getBoundingClientRect()
 if(!picture.open&&(a.bottom>c.bottom||a.top<c.top))node.scrollIntoView({block:'center'})
}
function announcePage(){
 const status=$('#pageAnnouncement'), message=[$('#count').textContent,$('#subcount').textContent].filter(Boolean).join(', ')
 if(status.textContent!==message)status.textContent=message
}
function checkpoint(){
 if(!fileMode||!ready||seekPending||player.seeking||player.ended||player.currentSrc!==new URL(audioURL(current),document.baseURI).href||!Number.isFinite(player.currentTime)||player.currentTime<=0)return
 prefs.audio={page:current,seconds:player.currentTime,voice:prefs.voice,version:trackVersion(current)}
 save()
}
function savedTime(i){
 const a=prefs.audio
 return a&&a.page===i&&a.voice===prefs.voice&&a.version===trackVersion(i)&&Number.isFinite(a.seconds)&&a.seconds>0?a.seconds:0
}
player.ontimeupdate=()=>{if(fileMode&&state==='playing'){highlight();checkpoint()}}
// Keep controls in sync with interruptions and headset commands.
player.onpause=()=>{
 if(fileMode&&state==='playing'&&player.paused&&!player.ended&&!player.error){
  checkpoint();state='paused';voiceUI()
 }
}
player.onplaying=()=>{
 if(!fileMode){player.pause();return}
 if(state==='paused'&&!player.paused){
  window.study?.hush();state='playing';voiceUI();highlight()
 }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)checkpoint()})
// Shared paper-fold visualization. The readable page commits immediately;
 // Safari receives play() in the original tap, not in an animation callback.
 let foldVisual=null
 function clearFold(){
  if(!foldVisual)return
  cancelAnimationFrame(foldVisual.frame);foldVisual.layer.remove();foldVisual=null
 }
 function snapshotPage(source){
  const clone=source.cloneNode(true)
  const live=[source,...source.querySelectorAll('*')],copy=[clone,...clone.querySelectorAll('*')]
  const scroll=[]
  for(let i=0;i<copy.length;i++){
   const a=copy[i],b=live[i];a.removeAttribute('id');a.removeAttribute('data-i');a.removeAttribute('tabindex')
   if(b.scrollTop||b.scrollLeft)scroll.push([a,b.scrollTop,b.scrollLeft])
  }
  clone.setAttribute('aria-hidden','true')
  return {clone,scroll}
 }
 function restoreScroll(snapshot){
  for(const [a,y,x] of snapshot.scroll){a.scrollTop=y;a.scrollLeft=x}
 }
 function captureFold(dir){
  clearFold()
  if(still.checked||motion.matches||!book.firstElementChild)return null
  const r=book.getBoundingClientRect(),old=[...book.children]
  if(r.width<1||r.height<1)return null
  return {dir,pair,rect:r,size:book.style.getPropertyValue('--size'),old:old.map(snapshotPage)}
 }
 function animateFold(snapshot){
  if(!snapshot||still.checked||motion.matches)return
  clearFold()
  const {dir,pair:spread,rect:r,size,old}=snapshot,layer=el('div')
  layer.id='foldLayer';layer.className=spread?'pair':''
  layer.setAttribute('aria-hidden','true');layer.inert=true
  Object.assign(layer.style,{position:'fixed',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',pointerEvents:'none',zIndex:'8',color:getComputedStyle(book).color})
  layer.style.setProperty('--size',size)
  const front=old[spread&&dir>0?1:0].clone
  const w=r.width/(spread?2:1),h=r.height,x0=spread&&dir>0?w:0
  if(spread){
   const other=old[dir>0?0:1]
   layer.append(other.clone)
  }
  layer.append(front)
  const target=spread?book.children[dir>0?0:1]:null
  const reverse=target?snapshotPage(target):{clone:el('article'),scroll:[]}
  const back=reverse.clone,shade=el('div')
  if(!target)back.style.background='#f3e7d0'
  back.style.cssText+=';left:'+x0+'px;right:auto;transform-origin:0 0;z-index:4;visibility:hidden;'
  shade.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:5'
  back.append(shade);layer.append(back);document.body.append(layer)
  old.forEach(restoreScroll);restoreScroll(reverse)
  const state={layer,frame:0};foldVisual=state
  const startTime=performance.now(),duration=620
  function step(now){
   if(foldVisual!==state)return
   const t=Math.min(1,Math.max(0,(now-startTime)/duration))
   if(t===1){clearFold();return}
   const f=t*t*(3-2*t),s=Math.sin(Math.PI*f),k=.17*s*w/h,c=w*(1-f)+k*h*.46
   const x=dir>0?c:w-c,y=dir>0?c-k*h:w-c+k*h,edge=dir>0?0:w
   front.style.clipPath='polygon('+edge+'px 0,'+x+'px 0,'+y+'px 100%,'+edge+'px 100%)'
   let m=k*dir,d=1+m*m,A=(1-m*m)/d,B=2*m/d
   back.style.clipPath='polygon('+edge+'px 0,'+(w-x)+'px 0,'+(w-y)+'px 100%,'+edge+'px 100%)'
   back.style.transform='matrix('+[A,B,-B,A,2*x/d-A*w,2*m*x/d-B*w]+')'
   back.style.visibility='visible';front.style.filter='brightness('+(1-.09*s)+')'
   const angle=90+Math.atan(m)*180/Math.PI,fold=dir>0?100*(w-x)/w:100*x/w
   shade.style.background='linear-gradient('+angle+'deg, transparent '+(fold-19)+'%, #63380d38 '+(fold-9)+'%, #fff9 '+(fold-4)+'%, #49230140 '+fold+'%, transparent '+(fold+2)+'%)'
   shade.style.opacity=s;back.style.filter='drop-shadow('+(-dir*14*s)+'px 3px '+(10*s)+'px #23160f55)'
   state.frame=requestAnimationFrame(step)
  }
  step(startTime)
 }
 function follow(i){
  const from=start,to=pair?i-i%2:i,snapshot=to!==from?captureFold(Math.sign(to-from)):null
  pos=i;start=to
  if(start!==from)book.replaceChildren(...sheets(start))
  update()
  animateFold(snapshot)
 }
 function advanceAudio(i){
 prefs.audio=null
 stopVoice()
 if(i+1>=n){finishBook();return}

 follow(i+1)
 playFile(i+1)
}
let playbackWatch=0,wantedOffset=0
const bufferingText='Waiting for narration…'
function buffering(show){
 const status=$('#status')
 if(show){if(!status.textContent)status.textContent=bufferingText}
 else if(status.textContent===bufferingText)status.textContent=''
}
// Some WebKit media pipelines can report playing without advancing the
// clock. Retry once from the same spot, then require an explicit retry.
function watchPlayback(id,i,offset,recovered,fail){
 clearInterval(playbackWatch)
 let lastTime=player.currentTime,lastProgress=performance.now()
 const watch=setInterval(()=>{
  if(id!==token||!fileMode){clearInterval(watch);if(playbackWatch===watch)playbackWatch=0;return}
  const now=performance.now(),seconds=player.currentTime
  if(document.hidden||state!=='playing'||player.paused||player.ended||window.study?.isOpen()){
   lastTime=seconds;lastProgress=now;buffering(false);return
  }
  if(seconds!==lastTime&&!seekPending&&!player.seeking){
   lastTime=seconds;lastProgress=now;buffering(false);return
  }
  if(now-lastProgress>=1500)buffering(true)
  const deadline=player.readyState>=2&&!seekPending&&!player.seeking?2500:12000
  if(now-lastProgress<deadline)return
  if(recovered){fail();return}
  const resumeAt=seekPending||!Number.isFinite(seconds)?offset:seconds
  playFile(i,false,{offset:Math.max(0,resumeAt),reload:true,recovered:true})
 },500)
 playbackWatch=watch
}
function playFile(i,resume=false,recovery=null){
 let id=++token;fileMode=true;current=i;state='playing';buffering(false)
 if(pos!==i)follow(i)
 voiceUI()
 const fail=()=>{
  if(id!==token)return
  if(seekPending&&wantedOffset>0)prefs.audio={page:i,seconds:wantedOffset,voice:prefs.voice,version:trackVersion(i)}
  stopVoice();save();say('Playback stopped. Tap Read to Me to retry Alicia’s recording.')
 }
 player.onerror=fail
 let offset=player.currentTime
 if(!resume||seekPending){
  offset=recovery?recovery.offset:resume?wantedOffset:savedTime(i)
  if(!resume&&!recovery&&!offset&&mobile&&read&&leaf&&times[i]&&book.querySelector(".flow")){
   const paragraphs=[...book.querySelectorAll('.flow p')]
   const cue=paragraphs.findIndex(p=>spans.get(p)?.some(part=>part.screen===leaf))
   if(cue>=0){
    offset=(times[i][cue]||0)+.015
    const at=spans.get(paragraphs[cue]).find(part=>part.screen===leaf).at
    if(at&&times[i][cue+1]>offset)offset+=at*(times[i][cue+1]-offset)
   }
  }
  const url=audioURL(i),src=new URL(url,document.baseURI).href
  const applyOffset=()=>{
   if(id!==token||!fileMode||current!==i||player.currentSrc!==src||player.readyState<1)return
   const target=offset<player.duration?offset:0
   if(Number.isFinite(player.duration)&&Math.abs(player.currentTime-target)>.001)player.currentTime=target
   seekPending=false
  }
  seekPending=true;wantedOffset=offset
  player.onloadedmetadata=applyOffset
  // A change of screen within the same printed page must not tear down
  // its decoder and reload the same MP3. Seek within the loaded track.
  if(!recovery?.reload&&player.currentSrc===src&&player.readyState>=1&&!player.error){
   applyOffset()
  }else if(!resume||player.src!==src||player.error){
   player.src=url
  }
  if(read&&!mobile)book.firstChild.scrollTop=0
 }
 player.playbackRate=prefs.rate
 player.onended=()=>{
  if(id!==token||!fileMode||current!==i||!player.ended)return
  advanceAudio(i)
 }
 watchPlayback(id,i,offset,Boolean(recovery?.recovered),fail)
 player.play().catch(error=>{
  if(error.name==='AbortError'&&player.paused&&state==='paused')return
  fail()
 })
}
const buddies=[['🐢','Turtle',0.8],['🐶','Puppy',1],['🐇','Rabbit',1.2]],rates=buddies.map(b=>b[2]),pace=$('#pace'),panel=$('#paceMenu'),demo=new Audio(),listen=$('#listen')
demo.preload='none';demo.src='page-06.mp3?v='+narrationVersion
function changeRate(rate){
 prefs.rate=rate
 for(const a of [player,demo]){
  a.preservesPitch=true
  a.defaultPlaybackRate=rate
  a.playbackRate=rate
 }
 const [emoji,name]=buddies.find(b=>b[2]===rate);pace.textContent=emoji;pace.title='Reading buddy · '+name
 pace.setAttribute('aria-label','Change reading buddy, '+name+' selected')
 for(const btn of $('#modes').children)btn.setAttribute('aria-pressed',Number(btn.value)===rate)
}
for(const [emoji,name,rate] of buddies){
 let btn=el('button');btn.value=rate;btn.innerHTML='<span aria-hidden=true>'+emoji+'</span>'+name
 btn.onclick=()=>{changeRate(rate);save();if(!previewing)panel.close()}
 $('#modes').append(btn)
}
let previewing=false
function openPace(){panel.showModal();$('#modes [aria-pressed=true]').focus()}
pace.onclick=openPace
listen.onclick=()=>{
 if(!demo.paused){demo.pause();return}
 window.study?.hush()
 if(state!=='idle')stopVoice()
 previewing=true
 demo.play().catch(()=>{$('#sampleTime').textContent='Audio unavailable. Try again.'})
}
demo.onplay=()=>{if(panel.open)listen.textContent='Pause Alicia’s sample'}
demo.onpause=()=>{if(panel.open)listen.textContent=demo.ended?'Replay Alicia’s sample':'Resume Alicia’s sample'}
demo.onended=()=>{listen.textContent='Replay Alicia’s sample'}
function resetDemo(){
 previewing=false;demo.pause();if(demo.currentTime)demo.currentTime=0
 listen.textContent='Play Alicia’s sample';$('#sampleTime').textContent='Tap a buddy to change the pace.'
}
panel.onclose=()=>{if(!panel.open)resetDemo()}
new MutationObserver(()=>{if(!panel.open)resetDemo()}).observe(panel,{attributes:true,attributeFilter:['open']})

function stopVoice(){buffering(false);clearInterval(playbackWatch);playbackWatch=0;checkpoint();seekPending=false;token++;player.pause();fileMode=false;state='idle';voiceUI();clearHighlight()}
talk.onclick=()=>{
 if(window.study?.isOpen()){window.study.resumeStory();return}
 window.study?.hush()
 if(!ready||turn)return;clearTimeout(notice);$('#status').textContent='';if(state==='playing'&&fileMode){player.pause();checkpoint();state='paused';voiceUI();return}
 if(fileMode&&state==='paused')return playFile(current,true)
 return playFile(pos)
}
$('#stop').onclick=()=>{window.study?.stopAll();stopVoice();prefs.audio=null;save();voiceUI()}
window.addEventListener('pagehide',()=>{clearFold();stopVoice();resetDemo();window.study?.hush()})
const picture=$('#picture'),viewport=$('#viewport'),modeButtons=[...picture.querySelectorAll('[data-magnify]')]
let selectedRecord
const lens=new Optics.Frame(viewport,v=>{
 modeButtons.forEach(bt=>bt.setAttribute('aria-pressed',String(bt.dataset.magnify===v.mode)))
 const text=$('#detailsText'),pct=Math.round(v.scale*Optics.density()*100)
 let status={display:'Preview',verified:'Verified lossless PNG',loading:'Loading full resolution…',failed:'Full resolution unavailable · preview only'}[v.state]
 text.textContent=status+' · '+v.W+' × '+v.H+' · '+pct+'%'+(pct>100?' interpolated':'')+(v.mode!=='fit'?' · Drag or use arrows':'')
 if(v.state==='failed'){let b=el('button');b.textContent='Retry';b.onclick=()=>lens.upgrade(selectedRecord.zoom);text.append(b)}
})
let tap
viewport.addEventListener('pointerdown',e=>{tap=e.isPrimary&&e.button===0?[e.clientX,e.clientY]:null})
viewport.addEventListener('pointercancel',()=>tap=null)
viewport.addEventListener('pointermove',e=>{if(tap&&Math.hypot(tap[0]-e.clientX,tap[1]-e.clientY)>6)tap=null})
viewport.addEventListener('pointerup',e=>{
 if(!tap||!lens.im)return
 tap=null
 const r=lens.im.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
 if(x<0||y<0||x>1||y>1)return
 if(lens.mode==='fit')lens.select(lens.scale*Optics.density()>=.99?'2':'1',x,y)
 else lens.select('fit',.5,.5)
})
modeButtons.forEach(bt=>bt.onclick=()=>lens.select(bt.dataset.magnify))
$('#closeArt').onclick=()=>picture.close()
picture.onclose=()=>{if(!picture.open){lens.clear();selectedRecord=null}}
function inspectArt(e,img){
 if(state==='playing')talk.onclick()
 if(turn||picture.open)return
 const im=new Image();im.alt=e.alt;im.src=img.currentSrc||img.src
 selectedRecord=quality.items[e.src]
 const [w,h]=selectedRecord?.native||[img.naturalWidth,img.naturalHeight]
 if(!w||!h)return say('The illustration is still loading. Try again shortly.')
 const entry=img.getBoundingClientRect().width
 picture.showModal();lens.set(im,w,h)
 if(lens.scale*w+.5<entry)lens.select(String(entry*Optics.density()/w))
 if(selectedRecord)lens.upgrade(selectedRecord.zoom)
 viewport.focus({preventScroll:true})
}
function slotWidth(e){
 const slot=book.querySelector('.read');if(read&&slot){let style=getComputedStyle(slot);return Math.max(1,slot.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight))}
 const w=book.getBoundingClientRect().width
 return read?Math.max(1,w-2*(innerHeight<=520?32:Math.min(38,Math.max(17,innerWidth*.05)))):w/(pair?2:1)*e.w/648
}
function artSource(e,img){
 const rec=quality.items[e.src]
 if(!rec)throw Error('Missing reference')
 Optics.preview(img,rec,slotWidth(e))
}
function refreshWidths(){
 for(const i of book.querySelectorAll('img[srcset]'))if(i.clientWidth)i.sizes=Math.ceil(i.getBoundingClientRect().width)+'px'
}
new ResizeObserver(refreshWidths).observe(book)
function illustration(e){
 let btn=el('div'),zoom=el('button'),img=el('img')
 btn.className='art';zoom.className='zoomArt';zoom.title='Enlarge illustration';zoom.setAttribute('aria-label','Enlarge illustration. '+e.alt)
 if(read&&e.src==='art/author-portrait.webp'){btn.style.maxWidth='220px';btn.style.marginInline='auto'}
 if(mobile&&read){img.width=1000;img.height=Math.round(1000*e.h/e.w)}artSource(e,img);img.alt=e.alt;img.draggable=false;btn.append(img,zoom)
 if(!read){
  btn.classList.add('fixed')
  Object.assign(btn.style,{left:e.x/648*100+'%',top:e.y/720*100+'%',width:e.w/648*100+'%',height:e.h/720*100+'%'})
  
 }
 zoom.onclick=()=>inspectArt(e,img)
 return btn
}
function printSource(p){return p.id+'.svg'+(p.number===1?'?v=e3f35709b360a7f5':p.number===2?'?v=0cbc5dc0558f7d6b':'')}
function page(i,side=''){
 let a=el('article'),p=pages[i];a.className=side;a.dataset.i=i;if(!p)return a;
 a.setAttribute('aria-label','Page '+p.number);let content=el('div');
 function textElement(e, hidden=false){
  const v=el('p');v.textContent=e.text;v.className=e.role
  if(e.role==='heading'){v.setAttribute('role','heading');v.setAttribute('aria-level','2')}
  if(hidden)v.classList.add('hidden')
  return v
 }
 if(!read){
  const img=el('img');img.draggable=false;img.alt='';img.src=printSource(p);img.className='print'
  img.onerror=()=>{img.remove();content.className='';a.classList.add('read');a.tabIndex=0
   for(const item of content.children){item.classList.remove('hidden','fixed');item.removeAttribute('style')}
  }
  a.append(img);content.className='print-text-flow'
 }else{a.classList.add('read');a.tabIndex=0}
 for(const e of p.elements)content.append(e.type==='image'?illustration(e):textElement(e,!read))
 if(mobile&&read)content.className='flow';a.append(content);return a
}
function sheets(i){return pair?[page(i,'left'),page(i+1,'right')]:[page(i)]}
function update(){
 window.study?.sync()
 hideGuide()
 refreshWidths()
 $('#prev').disabled=false;$('#prev').textContent=start===0?'Cover':'Back';const last=start+(pair?2:1)>=n;$('#next').disabled=false;$('#next').textContent=last?'Close':'Next';if(last)warmBack()
 $('#count').textContent=(pair?'Pages ':'Page ')+(start+1)+(pair&&start+1<n?'–'+(start+2):'')+' of '+n;
 $('#subcount').textContent=''
 paginate();announcePage()
 jump.value=pos+1;jump.setAttribute('aria-valuetext','Page '+(pos+1)+' of '+n);mark.setAttribute('aria-pressed',prefs.marks.includes(pos));$('#menuMark').setAttribute('aria-pressed',prefs.marks.includes(pos));$('#pdf').href='https://bazeocrisy.github.io/Honesty-Flipbook/book-1/pdf.html?v=2c45ab2ac1536910#page='+(pos+1);save()
 for(let i=start-(pair?2:1);i<=start+(pair?3:1);i++)if(valid(i)&&(i<start||i>start+(pair?1:0))){
  if(navigator.connection?.saveData)continue;if(!read)new Image().src=printSource(pages[i])
  for(const e of pages[i].elements)if(e.type==='image'){const p=new Image();p.fetchPriority='low';artSource(e,p)}
 }
}
function show(i){
 clearFold();stopVoice();turn?.();if(pos!==i)prefs.audio=null;pos=i;start=pair?i-i%2:i;book.replaceChildren(...sheets(start));update()
}
let manualLayout=null
function setLayout(mode){
 if(!ready)return
 cancelGesture()
 manualLayout=mode
 prefs.view='print'
 layout()
 save()
 if(mode===null)controls(false)
}
$('#single').onclick=()=>setLayout('one')
$('#spread').onclick=()=>setLayout('two')
$('#fit').onclick=()=>setLayout(null)
function layout(resizing=false){
 sky();if(!ready)return;if(!resizing)clearFold();turn?.();
 const prevMobile=mobile;mobile=isPhone()
 body.classList.toggle('phone',mobile)
 if(mobile)body.classList.remove('quiet')
 $('#settings [data-view=read]').textContent=mobile?'Phone reader':'Big text'
 $('#size').parentElement.previousElementSibling.textContent=mobile?'Text size':'Big text size (allows scrolling)'
 let w=main.clientWidth,h=main.clientHeight-($("#questionLinks").childElementCount?48:0),wide=innerWidth>innerHeight&&innerWidth>=720&&(innerHeight>=480||matchMedia("(pointer:fine)").matches);
 const lastRead=read,lastPair=pair;read=prefs.view==='read'||(mobile&&manualLayout!=='print');pair=!mobile&&!read&&(manualLayout===null?wide:manualLayout==='two')
 if(lastPair&&!pair&&state==="idle")pos=window.study?.activePage()??pos
 $('#single').setAttribute('aria-pressed',!read&&!pair)
 $('#spread').setAttribute('aria-pressed',pair)

 const ratio=pair?1.8:.9
 const width=read?Math.min(820,w-8):Math.min(w-8,(h-14)*ratio)
 main.style.setProperty('--linkWidth',width+'px');book.className=pair?'pair':''
 book.style.width=width+'px';book.style.height=(read?h-12:width/ratio)+'px';book.style.setProperty('--size',prefs.size+'px');
 $('#larger').hidden=read||pair||h-width/.9<128;$('#size').textContent=prefs.size+' px';$('#less').disabled=prefs.size<=16;$('#more').disabled=prefs.size>=40;
 document.querySelectorAll('[data-view]').forEach(v=>v.setAttribute('aria-pressed',prefs.view===v.dataset.view));if(!resizing||mobile!==prevMobile||read!==lastRead||pair!==lastPair){
 if(fileMode&&state!=='idle'){
  start=pair?pos-pos%2:pos;book.replaceChildren(...sheets(start));update();highlight()
 }else show(pos)
 }refreshWidths();paginate();highlight();window.study?.refreshAccessibility()
}
// Reflect the sheet about a moving diagonal crease. Clip both surfaces in their own coordinates.
function move(dir,drag=false,bypass=false){
 if(!ready||turn||picture.open)return;
  if(drag)clearFold();
 if(drag&&(state==='playing'||window.study?.isOpen()))return
 const continuing=window.study?.leaveForTurn()||state==='playing'
 if(mobile&&read){
  if(drag)return
  if(leaf+dir>=0&&leaf+dir<leafCount){
   const snapshot=captureFold(dir)
   if(!continuing)stopVoice();prefs.audio=null;paginate(leaf+dir);if(continuing)playFile(pos)
   animateFold(snapshot)
   return
  }
  backLeaf=dir<0&&start>0
 }
 let to=start+dir*(pair?2:1);if(!valid(to)){if(!drag){if(dir<0)coverView();else finishBook()}return}stopVoice()
 if(continuing){
  // Keep play inside the tap gesture for Safari. Animate the new sheet independently.
  prefs.audio=null;follow(to);playFile(to);return
 }
 if(!drag){prefs.audio=null;follow(to);return}
 if(still.checked||motion.matches)return show(to)
 let next=sheets(to),old=[...book.children],front=old[pair&&dir>0?1:0],back=next[pair&&dir<0?1:0],w=front.offsetWidth,h=front.offsetHeight;
 let shade=el('div'),under=pair?next[dir>0?1:0]:next[0];book.prepend(under);under.setAttribute('aria-hidden',true);under.inert=true;front.inert=true
 if(!pair){back=el('article');back.style.background='#f3e7d0';back.style.boxShadow='0 0 12px #34251b40'}
 back.setAttribute('aria-hidden',true);back.inert=true;book.append(back);back.append(shade);shade.style.cssText='position:absolute;inset:0;pointer-events:none';back.style.cssText+=';left:'+front.offsetLeft+'px;right:auto;transform-origin:0 0;z-index:4;visibility:hidden';
 let time=performance.now(),frame,progress=0,from=0,end=1,duration=680;turn=()=>{cancelAnimationFrame(frame);shade.remove();back.removeAttribute('style');next.forEach(a=>{a.removeAttribute('aria-hidden');a.inert=false});book.replaceChildren(...next);start=pos=to;prefs.audio=null;turn=null;update()}
 turn.cancel=()=>{cancelAnimationFrame(frame);front.style.removeProperty('clip-path');front.style.removeProperty('filter');front.inert=false;book.replaceChildren(...old);turn=null}
 function step(now){
 let t=Math.min(1,Math.max(0,(now-time)/duration)),f=progress=drag?from:from+(end-from)*t*t*(3-2*t),s=Math.sin(Math.PI*f),k=.17*s*w/h,c=w*(1-f)+k*h*.46;
 if(!drag&&t===1){
 if(end)turn();else{front.style.removeProperty('clip-path');front.style.removeProperty('filter');front.inert=false;book.replaceChildren(...old);turn=null}
 return}
 let x=dir>0?c:w-c,y=dir>0?c-k*h:w-c+k*h,edge=dir>0?0:w;
 front.style.clipPath='polygon('+edge+'px 0,'+x+'px 0,'+y+'px 100%,'+edge+'px 100%)'
 let m=k*dir,d=1+m*m,A=(1-m*m)/d,B=2*m/d;
 back.style.clipPath='polygon('+edge+'px 0,'+(w-x)+'px 0,'+(w-y)+'px 100%,'+edge+'px 100%)'
 back.style.transform='matrix('+[A,B,-B,A,2*x/d-A*w,2*m*x/d-B*w]+')';back.style.visibility='visible';
 let angle=90+Math.atan(m)*180/Math.PI;
 front.style.filter='brightness('+(1-.09*s)+')';shade.style.background='linear-gradient('+angle+'deg,transparent, #51280733 45%, #fff9 76%, #65452755)';shade.style.opacity=s;
 const fold=dir>0?100*(w-x)/w:100*x/w
 shade.style.background='linear-gradient('+angle+'deg, transparent '+(fold-19)+'%, #63380d38 '+(fold-9)+'%, #fff9 '+(fold-4)+'%, #49230140 '+fold+'%, transparent '+(fold+2)+'%)'
 if(drag)return;
 back.style.filter='drop-shadow('+(-dir*14*s)+'px 3px '+(10*s)+'px #23160f55)';frame=requestAnimationFrame(step)}
 if(drag)return (amount,release=false)=>{
 if(!turn)return
 from=Math.min(.995,Math.max(.001,amount))
 if(!release)return step(performance.now())
 drag=false;end=from>.19?1:0;duration= Math.max(145,Math.abs(end-from)*580);time=performance.now();frame=requestAnimationFrame(step)
 }
 frame=requestAnimationFrame(step)
}
$('#prev').onclick=()=>move(-1);$('#next').onclick=()=>move(1);jump.onchange=()=>show(+jump.value-1);
document.onkeydown=e=>{if($('dialog[open]')||window.study?.isOpen()||e.target.matches('input,select,textarea,[contenteditable=true]')||e.altKey||e.metaKey||e.ctrlKey)return;if(e.key==='ArrowLeft')move(-1);if(e.key==='ArrowRight')move(1)}
$('#menuMark').onclick=()=>{mark.click();$('#menu').close();$('#contents').focus({preventScroll:true})}
mark.onclick=()=>{if(!ready)return;turn?.();let has=prefs.marks.includes(pos);prefs.marks=has?prefs.marks.filter(i=>i!==pos):[...prefs.marks,pos].sort((a,b)=>a-b);update();say(has?'Bookmark removed':'Saved page '+(pos+1))}
$('#contents').onclick=()=>{if(!ready)return;turn?.();let l=$('#list');l.replaceChildren();function add(i,t){let a=el('button'),num=el('b');num.textContent=i+1;a.textContent=t;a.append(num);a.onclick=()=>{$('#menu').close();show(i)};l.append(a)}
 let cv=el('button');cv.textContent='Front cover';cv.onclick=()=>{$('#menu').close();coverView()};l.append(cv);add(0,'Title page');add(2,'Meet the people');for(let c of b.chapters)add(c.start_page-1,c.id+'. '+c.title);let end=pages.findIndex((p,i)=>i>b.chapters[b.chapters.length-1].start_page&&!p.chapter);if(end>0)add(end,'Reflection and discussion')
 if(prefs.marks.length){let h=el('h3');h.textContent='My bookmarks';l.append(h);prefs.marks.forEach(i=>add(i,pages[i].title))}$('#menu').showModal()}
$('#options').onclick=()=>{if(ready){turn?.();$('#settings').showModal()}}
document.querySelectorAll('dialog .icon').forEach(v=>v.onclick=()=>v.closest('dialog').close())
$('#larger').onclick=()=>{prefs.view='read';layout();save();say('Use Aa to switch back to Flipbook.')}
document.querySelectorAll('[data-view]').forEach(v=>v.onclick=()=>{manualLayout=isPhone()?v.dataset.view:null;prefs.view=v.dataset.view;layout();save()})
for(let d of [-1,1])$(d>0?'#more':'#less').onclick=()=>{prefs.view='read';prefs.size+=d*2;layout()}
still.onchange=()=>{prefs.still=still.checked;save()};let landscape=innerWidth>innerHeight
window.onresize=()=>{
 const next=innerWidth>innerHeight
 if(next!==landscape){manualLayout=null;landscape=next}
 clearFold();cancelGesture();layout(true)
};voiceUI();sky()
let quality
async function loadData(path,expected){
 for(let attempt=0;attempt<2;attempt++){
  try{
   let res=await fetch(path,{cache:attempt?'reload':'default'})
   if(!res.ok) throw Error('Download unavailable')
   const data=await res.arrayBuffer()
   if(await Optics.hash(data)!==expected)throw Error('Unexpected edition')
   return JSON.parse(new TextDecoder().decode(data))
  }catch(error){if(attempt)throw error}
 }
}
Promise.all([loadData('book.json?v=640f7004324df1d1','640f7004324df1d13b566084b5c30447942aac45adb008d16c4422799e0aa8ef'),loadData('proof.json?v=5d3b0c0605eee1b4','5d3b0c0605eee1b404a371da604b797223e9b6855b16854e7ed6a97fe81eb952'),loadData('times.json?v=0e57ff21da83ec64','0e57ff21da83ec64f5719b5cc25f437ccc62413b1b119be64902cb061244a9fa').catch(()=>{throw Error('Narration timing could not load.')})]).then(([data,manifest,cues])=>{
 if(!Array.isArray(cues)||cues.length!==data.pages.length||!cues.every((page,i)=>Array.isArray(page)&&page.length===data.pages[i].elements.filter(e=>e.type==='text').length&&page[0]===0&&page.every((v,j)=>Number.isFinite(v)&&(j===0||v>page[j-1]))))throw Error('Narration timing could not load.')
 times=cues
 if(manifest.book!==data.edition_id||!data.pages.every(p=>p.elements.every(e=>e.type!=='image'||manifest.items[e.src]?.pages.includes(p.number))))throw Error('Unmatched book')
 quality=manifest;
 b=data;pages=b.pages;n=pages.length;key='storytime.alicia.preview.v1.'+b.edition_id;document.title=b.title;let p={};try{p=JSON.parse(localStorage.getItem(key))||{}}catch{}
 // Earlier Alicia checkpoints refer to the body-only track; retain the same
 // spoken position when headings have been inserted in front of that track.
 if([0,1].includes(p.audio?.page)&&p.audio.version!==trackVersion(p.audio.page))p.audio=null;
 if(p.audio&&!p.audio.version&&p.audio.voice==='alicia'&&valid(p.audio.page)&&Number.isFinite(p.audio.seconds)&&p.audio.seconds>0){
  p.audio={...p.audio,seconds:p.audio.seconds+headingOffsets[p.audio.page],version:narrationVersion}
 }else if(p.audio?.version!==trackVersion(p.audio?.page))p.audio=null
 manualLayout=['one','two','print','read'].includes(p.manualLayout)?p.manualLayout:null
 prefs={screen:p.screen,voice:'alicia',audio:p.audio||null,completed:!!p.completed,view:p.view==='read'?'read':'print',size:Number.isInteger(p.size)&&p.size>=16&&p.size<=40?p.size:20,marks:Array.isArray(p.marks)?p.marks.filter(valid):[],still:!!p.still}
 changeRate(rates.includes(p.rate)?p.rate:1);pace.disabled=false;still.checked=prefs.still||motion.matches;still.disabled=motion.matches;let q=Number(new URLSearchParams(location.search).get('page'))-1;pos=valid(q)?q:valid(p.pos)?p.pos:0;jump.max=n;ready=true;talk.disabled=false;layout();if(!valid(q)&&!location.hash)coverView();if(location.hash==='#alicia')say('Tap Read to Me to hear Alicia.')
}).catch(err=>{
 console.error(err);$('#status').textContent=err.message==='Narration timing could not load.'?'Narration timing could not load. ':'The book could not load. '
 const retry=el('button');retry.textContent='Try again';retry.onclick=()=>location.reload();$('#status').append(retry)
})

const expand=$('#expand'),body=document.body
let timer,curl,blockClick=0
function schedule(){
 if(mobile)return
 clearTimeout(timer)
 timer=setTimeout(()=>{
 if(turn||curl||$('dialog[open]')||$('header :focus,footer :focus,#views :focus')||state==='playing')return schedule()
 controls(false)
 },4800)
}
function controls(visible){
 if(mobile)visible=true
 hideGuide()
 clearTimeout(timer)
 if(body.classList.contains('quiet')===visible){
 body.classList.toggle('quiet',!visible)
 if(ready)layout(true)
 }
 if(visible)schedule()
}
function labelFull(){
 const active=!!(document.fullscreenElement||document.webkitFullscreenElement)
 expand.title=active?'Exit full screen':'Full screen'
 expand.setAttribute('aria-label',expand.title)
 expand.innerHTML=icon(active?'M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6':'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6')
}
labelFull()
expand.onclick=async()=>{
 try{
 const root=document.documentElement
 if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
 else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root)
 }
 catch{controls(false);say('Using the full window. Tap the page for controls.')}
}
for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,()=>{labelFull();controls(!(document.fullscreenElement||document.webkitFullscreenElement))})
$('#reveal').onclick=()=>{controls(true);talk.focus({preventScroll:true})}
document.addEventListener('keydown',e=>{
 if($('dialog[open]'))return
 if(e.key==='Tab'&&body.classList.contains('quiet')){e.preventDefault();controls(true);talk.focus({preventScroll:true});return}
 if(e.key==='Tab'||e.key==='Escape')controls(true)
 if(!body.classList.contains('quiet'))schedule()
})
document.addEventListener('pointerdown',()=>{if(!body.classList.contains('quiet'))schedule()})


// One pointer stream owns the turn. A second pointer hands control to pinch zoom.
const fingers=new Set()
let lastTap=null
function cancelGesture(){
 if(!curl&&fingers.size<2)return
 if(curl?.update&&turn)turn.cancel()
 curl=null
 blockClick=performance.now()+350
}
function zoomed(){return window.visualViewport?.scale>1.02}
function suppress(e){e.preventDefault();e.stopPropagation()}
// The cue and the click share one set of boundaries, including the side gutters.
function zoneAt(x){
 const r=book.getBoundingClientRect(),edge=Math.min(180,r.width*.24)
 return x<r.left+edge?-1:x>r.right-edge?1:0
}
const guide=el('div')
guide.id='pageGuide'
guide.setAttribute('aria-hidden','true')
guide.innerHTML=['M15 5l-7 7 7 7','M3 7h18M3 17h18M8 4v6m8 4v6','M9 5l7 7-7 7'].map(d=>'<span><i>'+icon(d)+'</i><b></b></span>').join('')
main.append(guide)
let cueTimer,teaching=false
function hideGuide(){
 clearTimeout(cueTimer);teaching=false
 guide.removeAttribute('data-zone')
 main.removeAttribute('data-cue')
}
function showGuide(zone){
 if(mobile||!ready||turn||curl||zoomed()||$('dialog[open]'))return hideGuide()
 const r=book.getBoundingClientRect(),m=main.getBoundingClientRect()
 const edge=Math.min(180,r.width*.24)
 guide.style.left=(r.left-m.left)+'px';guide.style.width=r.width+'px'
 guide.style.setProperty('--edge',edge+'px')
 guide.style.top=(r.top-m.top+r.height/2)+'px'
 const labels=[start===0?'Cover':'Back',body.classList.contains('quiet')?'Show controls':'Hide controls',start+(pair?2:1)>=n?'Close':'Next']
 guide.querySelectorAll('b').forEach((b,i)=>b.textContent=labels[i])
 guide.dataset.zone=zone;main.dataset.cue=zone
 clearTimeout(cueTimer)
 cueTimer=setTimeout(hideGuide,zone==='all'?4000:1350)
}
function teach(){if(mobile)return;teaching=true;showGuide('all')}
$('#guideAgain').onclick=()=>{$('#settings').close();controls(true);teach()}
main.addEventListener('pointermove',e=>{
 if(e.pointerType==='touch'||e.buttons||e.target.closest('button,input,a')||window.getSelection().toString())return hideGuide()
 teaching=false;showGuide(zoneAt(e.clientX))
})
main.addEventListener('pointerleave',()=>{if(!teaching)hideGuide()})
document.addEventListener('pointerdown',hideGuide,true)
document.addEventListener('keydown',hideGuide,true)
window.addEventListener('resize',hideGuide)
window.addEventListener('blur',hideGuide)
main.addEventListener('click',e=>{
 if(e.target.closest('#questionLinks')||(!e.detail&&e.clientX===0))return
 const now=performance.now()
 if(now<blockClick||turn||e.detail>1||
   (lastTap&&now-lastTap.time<350&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<35)){
  suppress(e);return
 }
 lastTap={x:e.clientX,y:e.clientY,time:now}
 if(e.target.closest('button,a,input')||!ready||zoomed()||window.getSelection().toString())return
 const dir=zoneAt(e.clientX)
 if(dir)move(dir)
 else controls(body.classList.contains('quiet'))
},true)
main.addEventListener('dblclick',suppress)
document.addEventListener('pointerdown',e=>{
 fingers.add(e.pointerId)
 if(fingers.size>1){cancelGesture();return}
 if(!book.contains(e.target)||!e.isPrimary||e.button||turn||!ready||zoomed()||e.target.closest('button,a,input'))return
 const r=book.getBoundingClientRect(),x=e.clientX-r.left,edge=Math.min(96,r.width*.16)
 curl={x:e.clientX,y:e.clientY,id:e.pointerId,w:r.width/(pair?2:1),edge:x<edge?-1:x>r.width-edge?1:0}
})
document.addEventListener('pointermove',e=>{
 if(!curl||curl.id!==e.pointerId)return
 const dx=curl.x-e.clientX,dy=Math.abs(curl.y-e.clientY)
 if(!curl.dir){
  if(Math.max(Math.abs(dx),dy)<10)return
  if(dy*1.4>Math.abs(dx)){cancelGesture();return}
  curl.dir=Math.sign(dx)
  book.setPointerCapture(e.pointerId)
  if(curl.edge===curl.dir&&!motion.matches&&!still.checked&&valid(start+curl.dir*(pair?2:1)))
   curl.update=move(curl.dir,true)
 }
 curl.amount=dx*curl.dir/curl.w
 if(curl.update)curl.update(curl.amount)
})
function release(e){
 fingers.delete(e.pointerId)
 if(!curl||curl.id!==e.pointerId)return
 if(e.type==='pointercancel'||zoomed()){cancelGesture();return}
 const g=curl;curl=null
 if(!g.dir)return
 blockClick=performance.now()+380
 const dist=(g.x-e.clientX)*g.dir
 if(g.update)g.update(dist/g.w,true)
 else if(dist>=48&&dist>Math.abs(g.y-e.clientY)*1.4)move(g.dir)
}
document.addEventListener('pointerup',release)
document.addEventListener('pointercancel',release)
window.addEventListener('blur',()=>{fingers.clear();cancelGesture()})
schedule()

const jacket=$('#jacket'),openBook=$('#openBook')
function coverView(){
 if(jacket.open||!ready)return
 clearFold();stopVoice();turn?.();clearTimeout(timer)
 $('#openLabel').textContent='Open Book'
 openBook.setAttribute('aria-label',$('#openLabel').textContent+' · '+b.title)
 jacket.showModal()
}
function enterBook(){
 if(!jacket.open||jacket.classList.contains('opening'))return
 const finish=()=>{
  jacket.close();jacket.classList.remove('opening');controls(true)
  book.tabIndex=-1;book.focus({preventScroll:true})
  if(savedTime(pos))say('Read to Me resumes at '+Math.floor(savedTime(pos)/60)+':'+String(Math.floor(savedTime(pos)%60)).padStart(2,'0'))
  teach()
 }
 if(motion.matches||still.checked)return finish()
 jacket.style.setProperty('--shift',pair?'50%':'0%')
 jacket.classList.add('opening')
 setTimeout(finish,990)
}
jacket.oncancel=e=>{e.preventDefault();enterBook()}
openBook.onclick=$('#openLabel').onclick=enterBook
jacket.onkeydown=e=>{if(e.key==='ArrowRight')enterBook()}

const endDialog=$('#backCover'),lid=$('#reopen'),library=$('#library')
function warmBack(){
 if(!$('#backArt').src)$('#backArt').src='back-984.png'
}
function hinge(){
 const r=book.getBoundingClientRect(),s=lid.getBoundingClientRect()
 lid.style.setProperty('--dx',(r.x+(pair?r.width/2:0)-s.right)+'px')
 lid.style.setProperty('--dy',(r.y+r.height/2-s.y-s.height/2)+'px')
 lid.style.setProperty('--sx',r.width/(pair?2:1)/s.width)
 lid.style.setProperty('--sy',r.height/s.height)
}
function finishBook(){
 if(endDialog.open||!ready)return
 clearFold();stopVoice();clearTimeout(timer);warmBack()
 pos=n-1;prefs.audio=null;prefs.completed=true;update()
 endDialog.className='';endDialog.showModal()
 hinge()
 if(!motion.matches&&!still.checked)endDialog.className='fold'
}
function dismissEnd(){
 endDialog.className='';endDialog.close()
}
function toLast(){
 if(endDialog.classList.contains('unfold'))return
 const done=()=>{dismissEnd();controls(true);book.focus({preventScroll:true})}
 if(motion.matches||still.checked)return done()
 endDialog.className='';hinge();endDialog.className='fold unfold'
 setTimeout(()=>{if(endDialog.classList.contains('unfold'))done()},770)
}
endDialog.oncancel=e=>{e.preventDefault();toLast()}
endDialog.onkeydown=e=>{if(e.key==='ArrowLeft')toLast()}
lid.onclick=toLast
let firstPoint
lid.addEventListener('touchstart',e=>firstPoint=e.touches[0],{passive:true})
lid.addEventListener('touchend',e=>{if(firstPoint&&e.changedTouches[0].clientX-firstPoint.clientX>48)toLast();firstPoint=null})
function restartBook(){dismissEnd();show(0);coverView()}
$('#again').onclick=restartBook
$('#review').onclick=()=>{dismissEnd();show(56);controls(true)}
$('#shelf').onclick=()=>{
 library.showModal()
}
$('#returnBook').onclick=()=>{library.close();restartBook()}

function lastCue(cues){if(cues)for(let i=cues.length-1;i>=0;i--)if(Number.isFinite(cues[i])&&cues[i]<=player.currentTime)return i;return -1}
