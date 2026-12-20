(()=>{
 const modal=$('#lesson'),paper=$('#paper'),foot=$('#learnFoot'),card=$('#wordCard'),listen=$('#listenLearn')
 const words={
  tilt:['lean to one side','A tray can tilt if one person lifts too high.','What might fall if the garden tilts?'],
  trembled:['shook a little','The paper tree trembled when Malik laughed.','What else might tremble in a breeze?'],
  thoughtful:['carefully considered','Nia gave a thoughtful reason for putting the bench in the shade.','What makes the paths thoughtful?'],
  drooped:['bent or hung down','A thirsty plant drooped over its pot.','What did the flower hide?'],
  cuff:['the end of a sleeve near your wrist','Malik saw blue paint on his cuff.','Why does that mark matter?'],
  relief:['the feeling when a worry gets smaller','I felt relief when I found my missing book.','Why didn’t Malik’s relief last?'],
  falsehood:['something that is not true','Saying a dry shirt is wet would be a falsehood.','What truth could Malik tell?'],
  blot:['press gently to soak up liquid','Blot the spill with a dry towel.','Why shouldn’t they rub the paint?']
 }
 const activities=[
 [6,'Main idea','What is page 6 mostly about?','The main idea tells what most of the passage is about. Look for an answer that fits the beginning and the end.',
 ['A paper tree nearly falls over.','Malik and Nia work together to design a model garden for their neighborhood.','The class wants to build an animal shelter.'],1,
 ['The tree shakes for just a moment. What did the friends spend four afternoons doing?','','Another group chose the shelter. Look for the project Malik and Nia chose.'],
 'The friends carry the garden together, and then we learn how each helped build it. The main idea connects both parts.'],
 [6,'Supporting detail','Which detail best proves they worked as a team?','A supporting detail is a specific part of the text that helps prove the main idea.',
 ['Nia planned the paths, and Malik planned how to collect rainwater.','It was Friday, presentation day.','Another group planned an animal shelter.'],0,
 ['', 'Friday tells us when. Find a sentence that shows what each friend did.','That tells us about another group. Look for both friends’ contributions.'],
 'Both friends contributed a different idea. That is evidence of teamwork.'],
 [8,'Supporting detail','Which detail shows that listening helped the friends?','Look for the moment when their disagreement turned into a solution.',
 ['Jordan put pencils beside the folders.','Nia went to get the poster.','Malik moved the tree so the bench could have flowers and shade.'],2,
 ['The pencils belong to a different moment. Look again at the bench.','The bench problem was solved before Nia left.',''],
 'Malik kept the flowers and made room for Nia’s idea about shade.'],
 [10,'Cause and effect','What made the paint spill?','A cause is what makes something happen. Look for the action just before the cup tipped.',
 ['Nia brought back the poster.','Malik’s sleeve brushed the open cup.','Malik found paint on his cuff.'],1,
 ['Nia was still in the hallway. What touched the cup?','','The mark on his cuff came after the spill. What happened first?'],
 'His sleeve tipped the cup. The spill was an accident, even though reaching for the flower was a choice.'],
 [12,'Making an inference','Why does Malik hide his cuff?','An inference combines a story clue with what you know. Think about the blue mark and Malik’s answer.',
 ['He wants the class to see the paint.','His wrist is cold.','He worries the paint will show that he knows what happened.'],2,
 ['If he wanted everyone to see the mark, would he tuck it away?','The story gives no clue about the temperature. Look at what he just told Mr. Ellis.',''],
 'The blue mark connects Malik to the spill. Hiding it suggests he is worried about being found out.'],
 [13,'Bible Connection','Which sentence puts Ephesians 4:25 into practice?','The verse asks us to speak truth to one another. What could Malik say to give Mr. Ellis the full picture?',
 ['“I said I didn’t know, but my sleeve tipped the cup.”','“There’s paint on the table.”','“Maybe someone else did it.”'],0,
 ['','That is true, but Mr. Ellis can already see the paint. What information is missing?','That could make someone else look responsible. What does Malik know for sure?'],
 'Malik can correct his first answer and tell what happened. That lets Mr. Ellis help without guessing.'],
 [14,'What would you do?','Imagine you’re Malik. What do you say to Nia?','Think about how your choice would affect Nia and your friendship.',
 ['“I’ll fix it. Let’s forget about it.”','“My sleeve tipped the cup. I’m sorry. Can we fix it together?”','“You should have stayed here.”'],1,
 ['Offering to fix the path helps, but hiding what happened leaves Nia guessing. What would help rebuild trust?','','Blaming Nia could hurt her and still leave the spill unexplained. What part can you take responsibility for?'],
 'You told the truth, apologized and offered to help. Now try saying it in your own words.'],
 [14,'Chapter main idea','What is the main idea of the whole chapter?','Choose an idea that explains the accident and what happens after it.',
 ['Malik’s accident becomes a bigger problem when he hides the truth.','Paper towels can soak up spilled paint.','A garden bench needs a shady spot.'],0,
 ['','The towels help with the spill. Do they solve Malik’s worry about his answer?','The bench matters early on. What problem is still on Malik’s mind at the end?'],
 'Mr. Ellis helps quietly instead of shouting. That gives Malik a reason to think telling the truth might help, too. The spill can be cleaned up, but Malik still needs to correct his story.']
 ]
 for(const [pg,data] of Object.entries(window.bookQuestions))if(Array.isArray(data))activities.push([Number(pg),...data])
 const sections=[5,15,25,37,47,57]
 const group=pg=>sections.filter(n=>n<=pg).length
 const sectionTitle=g=>g===6?'Review':'Chapter '+g
 const members=g=>activities.map((a,i)=>i).filter(i=>!g||group(activities[i][0])===g)
 const complete=g=>members(g).every(i=>progress.done.includes(i))
 const steps=[6,8,10,12,13,14].flatMap(page=>[{page},...activities.flatMap((a,i)=>a[0]===page?[{page,i}]:[])])
 const storeKey='readlearn.honesty.alicia.preview.v1'
 const fresh=()=>({step:0,done:[],missed:[],seen:[]})
 let progress=fresh(),fromCover=false,review=false,spoken='',speaking=false,voiceID=0,storeOK=true
 try{const old=JSON.parse(localStorage.getItem(storeKey));if(old&&Number.isInteger(old.step)&&old.step>=0&&old.step<=steps.length&&['seen','done','missed'].every(k=>Array.isArray(old[k])))progress=old}catch{}
 function saveLesson(){
  try{localStorage.setItem(storeKey,JSON.stringify(progress))}catch{storeOK=false}
  $('#menuLearn').textContent='My progress · '+progress.done.length+'/'+activities.length
 }
 const questionAudio=new Audio()
 questionAudio.preload='none'
 let returnToStory=false,quizSrc='',feedbackShown=false
 function labelQuestionAudio(playing=false){
  listen.textContent=playing?'Stop':feedbackShown?'Replay question':'Listen'
  const label=playing?'Stop question narration':feedbackShown?'Replay question with Alicia':'Listen to Alicia read the question'
  listen.title=label
  listen.setAttribute('aria-label',label)
 }
 function readQuestion(){
  stopReading()
  if(!quizSrc)return
  const id=voiceID
  const failed=()=>{
   if(id!==voiceID)return
   stopReading()
   const msg=$('#speechMsg')
   if(msg)msg.textContent='Tap '+listen.textContent+' to try again.'
  }
  questionAudio.onerror=failed
  questionAudio.onended=()=>{if(id===voiceID)stopReading()}
  questionAudio.src=quizSrc
  questionAudio.playbackRate=prefs.rate
  labelQuestionAudio(true)
  questionAudio.play().catch(failed)
 }
 function stopReading(){
  questionAudio.pause()
  questionAudio.onerror=questionAudio.onended=null
  voiceID++;if(speaking)window.speechSynthesis?.cancel()
  speaking=false;labelQuestionAudio()
 }
 function speak(text){
  stopReading()
  if(state==="playing")talk.onclick()
  if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return
  const id=voiceID,lines=text.split(/\n+/).filter(Boolean)
  speaking=true;listen.textContent='Stop'
  function next(){
   if(id!==voiceID)return
   if(!lines.length)return stopReading()
   const u=new SpeechSynthesisUtterance(lines.shift());u.lang='en-US';u.rate=.9
   u.onend=next;u.onerror=()=>{if(id===voiceID){stopReading();$('#speechMsg').textContent='Audio is unavailable on this device.'}}
   speechSynthesis.speak(u)
  }
  next()
 }
 listen.onclick=()=>questionAudio.paused?readQuestion():stopReading()
 labelQuestionAudio()
 function button(parent,label,cls,fn){
  const item=el('button');item.textContent=label;item.className=cls;item.onclick=fn;parent.append(item);return item
 }
 function word(w){
  stopReading()
  if(!progress.seen.includes(w)){progress.seen.push(w);saveLesson()}
  const [meaning,example,prompt]=words[w]
  card.innerHTML='<small>WORD HELP</small><h2 id="wordTitle">'+w+'</h2><p>'+meaning+'</p><blockquote>'+example+'</blockquote><p>'+prompt+'</p>'
  if(window.speechSynthesis&&window.SpeechSynthesisUtterance)button(card,'Hear with device voice','hear',()=>speak(w))
  button(card,'Back to reading','primary',()=>card.close())
  card.showModal()
 }
 card.addEventListener('close',stopReading)
 function ask(i){
  const [pg,skill,title,tip,options,right,hints,why]=activities[i]
  const box=el('div');box.className='quizLearn';paper.append(box)
  box.innerHTML='<small>'+skill+' · '+(members(group(pg)).indexOf(i)+1)+' of '+members(group(pg)).length+'</small><h2>'+title+'</h2><p class="teach">'+tip+'</p><div class="picks"></div><div class="note" role="status"></div>'
  const choices=box.querySelector('.picks'),note=box.querySelector('.note')
  spoken=skill+'\n'+title+'\n'+tip+'\n'+options.join('\n')
  function answer(j){
   stopReading()
   const ok=j===right
   if(!ok&&!progress.done.includes(i)&&!progress.missed.includes(i))progress.missed.push(i)
   if(ok&&!progress.done.includes(i))progress.done.push(i)
   saveLesson()
   for(const [k,b] of [...choices.children].entries()){
    b.disabled=ok;b.classList.toggle('correct',ok&&j===k);b.classList.toggle('retry',!ok&&j===k)
   }
   note.className='note '+(ok?'yes':'hint')
   note.textContent=ok?'That’s it! '+why:hints[j]+' Try again.'
   spoken=note.textContent;feedbackShown=true;labelQuestionAudio()
   if(ok){
    foot.classList.remove('solo');const next=button(foot,queue.length?'Next question':complete(group(pg))?'See my report':'Done','primary',advance)
    next.focus({preventScroll:true})
   }
   if(note.getBoundingClientRect().bottom>paper.getBoundingClientRect().bottom)paper.scrollTop+=note.getBoundingClientRect().bottom-paper.getBoundingClientRect().bottom+15
  }
  options.forEach((o,j)=>button(choices,o,'choice',()=>answer(j)))
  
  if(pg>14)return
  const vocab=el('div');vocab.className='vocab';box.append(vocab)
  vocab.append('Word help ')
  for(const w of ({6:['tilt','trembled'],8:['thoughtful'],10:['drooped','cuff'],12:['cuff','relief'],13:['falsehood'],14:['blot','relief']})[pg])button(vocab,w,'again',()=>word(w))
 }
 function report(){
  const g=group(active),ids=members(g)
  const solved=ids.filter(i=>progress.done.includes(i))
  const first=solved.filter(i=>!progress.missed.includes(i))
  const summary=el('div');summary.className='quizLearn reportLearn'
  summary.innerHTML='<div class="rosette" aria-hidden="true">★</div><small>'+ (g?sectionTitle(g):'Book 1')+'</small><h2>'+(complete(g)?'You did it!':'My progress')+'</h2><div class="scores"><div><strong>'+solved.length+'/'+ids.length+'</strong>solved</div><div><strong>'+first.length+'/'+ids.length+'</strong>first try</div></div>'
  paper.append(summary)
  const line=text=>{const p=el('p');p.textContent=text;summary.append(p)}
  if(!g)for(let c=1;c<=6;c++)line(sectionTitle(c)+' · '+members(c).filter(i=>progress.done.includes(i)).length+' of '+members(c).length)
  else line(['','What two details show that Malik is worried after the spill?','How did Malik’s answer affect Jordan?','Why did Nia need time after the apology?','Which action showed that Malik meant what he said?','What small choice helped rebuild trust?','What would you do after telling the truth?'][g])
  const helped=ids.filter(i=>progress.missed.includes(i))
  if(helped.length)line('Practiced with hints — '+[...new Set(helped.map(i=>activities[i][1]))].join(', ')+'.')
  line('Only multiple-choice questions count toward your score.')
  spoken=summary.innerText
  button(foot,'Done','primary',finish)
 }
 let enabled=true,queue=[],resume=null,index,manual=false
 const toggle=$('#guided')
 function setGuided(on){
  enabled=on
  toggle.setAttribute('aria-checked',String(on))
  toggle.innerHTML='<span>Guided<span class="longName"> Reading</span></span> '+(on?'On':'Off')
  try{localStorage.setItem(storeKey+'.enabled',String(on))}catch{}
 }
 try{enabled=localStorage.getItem(storeKey+'.enabled')!=='false'}catch{}
 setGuided(enabled)
 toggle.onclick=()=>{
  setGuided(!enabled)
  last='';sync()
  controls(true)
 }
 function remaining(lo,hi){
  return activities.map((a,i)=>i).filter(i=>activities[i][0]>=lo&&activities[i][0]<=hi&&!progress.done.includes(i))
 }
 function draw(){
  foot.classList.remove('solo');feedbackShown=false;stopReading();paper.replaceChildren();foot.replaceChildren()
  $('#trail').style.setProperty('--done',100*progress.done.length/activities.length+'%')
  index=queue.shift()
  $('.lessonbar span').textContent=index===undefined&&!visual[active]?'My progress':'Page '+active
  if(index===undefined&&visual[active])picturePrompt()
  else if(index===undefined)report()
  else ask(index)
  modal.classList.remove('folded')
  layout(true)
  const msg=el('div');msg.id='speechMsg';msg.setAttribute('role','status');paper.append(msg)
  if(!storeOK)msg.textContent='Progress is only available while this tab stays open.'
  paper.scrollTop=0;requestAnimationFrame(hint)
  quizSrc=index!==undefined?'quiz/q'+index+'.mp3':visual[active]?'quiz/p'+active+'.mp3':''
  listen.hidden=!quizSrc
  if(returnToStory&&quizSrc)readQuestion()
 }

 let last='',active=null, trigger=null
 // On narrow screens the question sheet obscures the reader. Keep the
 // keyboard and accessibility tree within it, but leave the wide sidebar nonmodal.
 function refreshAccessibility(){
  const isModal=!modal.hidden&&mobile
  for(const element of [main,$('header'),$('footer'),$('#views'),$('#reveal')])element.inert=isModal
  if(isModal){modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true')}
  else {modal.removeAttribute('role');modal.removeAttribute('aria-modal')}
 }
 function restoreLearnFocus(pg){
  const link=links.querySelector('[data-page="'+pg+'"]')
  const target=link|| (trigger?.isConnected?trigger:null)||$('#contents')
  if(target?.getClientRects().length)target.focus({preventScroll:true})
  trigger=null
 }
 function display(active){
  modal.hidden=!active
  modal.toggleAttribute('open',active)
  $('#stage').classList.toggle('learning',active)
  if(active)modal.classList.remove('folded')
  layout(true);refreshAccessibility()
 }

 const links=$('#questionLinks')
 const visual={
  5:'Both friends hold the model carefully to keep it level. That suggests they care about their work and trust each other to carry it safely.',
  7:'Paths give people a way to walk through the garden without stepping on flowers. A bench gives them a place to rest.',
  9:'Malik reaches for the flower. His sleeve catches the open cup, and the paint spills.',
  11:'Malik might feel nervous about the spill. Mr. Ellis’s open hand might mean he is waiting patiently for an answer.'
 }
 for(const [pg,data] of Object.entries(window.bookQuestions))if(typeof data==='string')visual[pg]=data
 const hasQuestion=pg=>Boolean(visual[pg])||activities.some(a=>a[0]===pg)
 function picturePrompt(){
  const text=active===63?'Finish the sentences on this page. What could you say and do after a mistake?':pages[active-1].elements.find(e=>['visual-question','question'].includes(e.role)).text
  const box=el('div');box.className='quizLearn'
  box.innerHTML='<small>Look closely</small><h2></h2><p class="teach">Say your answer out loud. Which clue in the picture helped you?</p>'
  if(active>=57){
   box.querySelector('small').textContent='Your turn'
   box.querySelector('.teach').textContent=active===63?'Think of an example. You can keep your answer private.':'Say it in your own words. Then compare your answer with one example.'
  }
  box.querySelector('h2').textContent=text;paper.append(box);spoken=box.innerText
  button(foot,'Show an example','primary',()=>{
   stopReading();const note=el('div');note.className='note yes';note.setAttribute('role','status');note.textContent=spoken=visual[active];box.append(note);feedbackShown=true;labelQuestionAudio()
   foot.replaceChildren();button(foot,'Done','primary',exit).focus({preventScroll:true});paper.scrollTop=paper.scrollHeight
  })
 }
 function sync(){
  if(!ready)return
  const end=start+(pair?2:1),key=[enabled,start,end].join('/')
  if(key===last)return
  last=key
  if(!modal.hidden&&(!enabled||(active!==null&&(active<=start||active>end)))){
   const pg=active,focused=modal.contains(document.activeElement);stopReading();active=null;modal.hidden=true;modal.removeAttribute('open');$('#stage').classList.remove('learning');refreshAccessibility();if(focused)requestAnimationFrame(()=>restoreLearnFocus(pg))
  }
  links.replaceChildren()
  if(enabled&&(hasQuestion(start+1)||hasQuestion(end))){
   for(let pg=start+1;pg<=end;pg++){
    if(!hasQuestion(pg)){links.append(el("span"));continue}
    const link=button(links,'Answer questions','answerLink',()=>openPage(pg))
    link.dataset.page=pg;link.setAttribute('aria-label','Answer questions on page '+pg)
    link.setAttribute('aria-controls','lesson')
   }
  }
  layout(true)
 }
 function openPage(pg){
  if(turn)return
  if(modal.hidden){trigger=document.activeElement;returnToStory=state==='playing'}
  if(state==='playing'){player.pause();checkpoint();state='paused';voiceUI()}
  hideGuide();active=pg
  queue=remaining(pg,pg)
  if(!queue.length&&!visual[pg]){
   queue=activities.map((a,i)=>i).filter(i=>activities[i][0]===pg)
  }
  display(true);draw();paper.focus({preventScroll:true})
 }
 function advance(){
  if(queue.length||complete(group(active))){draw();paper.focus({preventScroll:true})}
  else exit()
 }
 function exit(restore=true){
  const resumeNow=restore!==false&&returnToStory&&state==='paused'&&fileMode
  returnToStory=false;quizSrc=''
  const pg=active;stopReading();active=null;display(false)
  if(resumeNow)playFile(current,true)
  restoreLearnFocus(pg)
 }
 const more=el('div')
 more.id='moreChoices';more.textContent='Scroll for more ↓';more.hidden=true
 foot.before(more)
 function hint(){
  more.hidden=modal.hidden||paper.scrollHeight-paper.clientHeight-paper.scrollTop<= (more.hidden?4:more.offsetHeight+4)
 }
 paper.addEventListener('scroll',hint)
 if(window.ResizeObserver){
  const watch=new ResizeObserver(()=>requestAnimationFrame(hint))
  watch.observe(paper)
 }

 function finish(){exit()}
 window.study={sync,hush:stopReading,
  isOpen:()=>!modal.hidden,refreshAccessibility,
  stopAll(){returnToStory=false;stopReading()},
  leaveForTurn(){if(modal.hidden)return false;const on=returnToStory;exit(false);return on},
  resumeStory(){exit(false);talk.onclick()},
activePage:()=>modal.hidden||active===null?null:active-1}
 $('#menuLearn').onclick=()=>{
  $('#menu').close();stopVoice();trigger=$('#contents')
  active=null;queue=[];display(true);draw();paper.focus({preventScroll:true})
 }
 $('#leaveLearn').onclick=exit
 document.addEventListener('keydown',e=>{
  if(modal.hidden||$('dialog[open]'))return
  if(e.key==='Escape'){e.preventDefault();exit();return}
  if(e.key!=='Tab'||!mobile)return
  const a=[...modal.querySelectorAll('button:not([disabled]),a[href],input,select,[tabindex="0"]')].filter(x=>x.getClientRects().length)
  const i=a.indexOf(document.activeElement)
  if(a.length&&(i<0||i===(e.shiftKey?0:a.length-1))){e.preventDefault();a[e.shiftKey?a.length-1:0].focus()}
 })
 saveLesson()
 sync()
})()
