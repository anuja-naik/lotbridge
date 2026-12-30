// A recognition session can end on silence. The user's draft spans those sessions.
function installDictation(){
 const input=$('input'), mic=$('mic'), language=$('lang'), quick=$('voiceLang'), hint=$('voiceHint')
 const send=$('sendVoice'), cancel=$('cancelVoice')
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition
 let editedTranscript=false,draft=null,engine=null,restart=0,review=false,rejected=null
 const retry=()=>language.value==='mr-IN'?'मला नीट समजले नाही. कृपया पुन्हा बोला किंवा मजकूर दुरुस्त करा.':'I didn’t catch that. Please speak again or correct the text.'
 const tell=msg=>{hint.textContent=msg;hint.hidden=!msg}
 function sync(index){
   quick.selectedIndex=language.selectedIndex=index
   input.lang=index?language.value:'en-IN'
   $('autoNote').hidden=index!==0
   if(!draft&&!input.value)tell(index?'':'Auto · When you stop, Gemini transcribes the audio. Review before sending.')
 }
 sync(0)
 function update(){
   mic.disabled=!!draft?.processing
   language.disabled=!!draft
   send.disabled=!!draft?.auto
   input.readOnly=!!draft?.auto
   mic.classList.toggle('active',!!draft&&!draft.processing)
   mic.textContent=draft?.processing?'Transcribing…':draft?'■ Stop listening':'◉ Speak'
   cancel.hidden=!draft
   $('attach').disabled=!!draft
   send.textContent=draft&&!draft.auto?'Send & stop ↑':'Send ↑'
 }
 function end(){
   clearTimeout(restart)
   const old=engine,active=draft
   engine=null;draft=null
   clearTimeout(active?.timer)
   clearTimeout(active?.deadline)
   active?.controller?.abort()
   if(active?.recorder?.state==='recording')try{active.recorder.stop()}catch{}
   active?.stream?.getTracks().forEach(t=>t.stop())
   try{old?.abort()}catch{}
   update()
 }
 function discard(){
   if(!draft)return
   const original=draft.original
   end();input.value=original;review=false;tell('')
 }
 function fail(msg){
   end();review=true;tell(msg)
 }
 function begin(){
   if(!draft)return
   const session=draft
   let r
   try{
     r=new SR()
     r.lang=language.value
     r.continuous=true;r.interimResults=true;r.maxAlternatives=3
     engine=r
     let prefix=input.value.trim(),offset=0,last='',weak=false
     r.onresult=e=>{
       if(engine!==r||session!==draft)return
       const results=Array.from(e.results)
       // Keep deliberate edits intact even if the browser revises an interim hypothesis.
       if(last&&input.value!==last){prefix=input.value.trim();offset=session.count;last=prefix;session.pastWeak=false;session.weak=false}
       session.count=results.length
       const words=[]
       weak=false
       for(const item of results.slice(offset)){
         let best=item[0]
         if(language.selectedIndex===3&&!/[\u0900-\u097F]/.test(best.transcript)){
           best=Array.from(item).find(a=>/[\u0900-\u097F]/.test(a.transcript))||best
         }
         words.push(best.transcript.trim())
         if(item.isFinal&&best.confidence>0&&best.confidence<.45)weak=true
       }
       if(!words.length)return
       last=[prefix,...words].filter(Boolean).join(' ')
       if(last.length>1200)return fail('Draft is too long. Shorten it before sending.')
       input.value=last;input.scrollTop=input.scrollHeight
       session.weak=weak||session.pastWeak
       session.heard=last
       tell(session.weak?retry():'Listening · Review the text, then press Send & stop.')
     }
     r.onerror=e=>{
       if(engine!==r)return
       if(e.error==='no-speech')return
       fail(({ 'not-allowed':'Allow microphone access, then tap Speak again.',
         'service-not-allowed':'Speech recognition is blocked by your browser.',
         'audio-capture':'Microphone unavailable. Check the selected input device.',
         'language-not-supported':'This browser does not support that speech language.',
         network:'Voice connection interrupted. Check your connection and tap Speak again.'
       })[e.error]||retry())
     }
     r.onend=()=>{
       if(engine!==r||session!==draft)return
       engine=null;session.count=0;session.pastWeak=session.weak
       restart=setTimeout(begin,250)
     }
     r.start()
   }catch{fail('Could not start voice input. Check microphone permission or type your request.')}
 }
 // Record locally until explicit stop. Never run a procurement command from transcription.
 async function capture(session){
   try{
     const stream=await navigator.mediaDevices.getUserMedia({audio:true})
     if(draft!==session){stream.getTracks().forEach(t=>t.stop());return}
     session.stream=stream
     const recorder=session.recorder=new MediaRecorder(stream)
     const chunks=[]
     recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
     recorder.onerror=()=>{if(draft===session)fail('Recording interrupted. Please try again.')}
     recorder.onstop=async()=>{
       if(session!==draft)return
       if(!session.processing)return fail('Microphone disconnected. Please record again.')
       try{
         const blob=new Blob(chunks,{type:recorder.mimeType})
         const result=await recognizeNote(blob,session.controller.signal)
         if(session!==draft)return
         const text=[session.original.trim(),result.text].filter(Boolean).join(' ')
         if(text.length>1200)return fail('Voice note too long. Please use a shorter request.')
         if(!result.text.trim())return fail(retry())
         end()
         input.value=text
         if(!clearSpeech(result.text,0)){rejected=text.trim();tell(retry());input.focus();return}
         input.lang=result.language.startsWith('mr')?'mr-IN':result.language.startsWith('hi')?'hi-IN':'en-IN'
         const names={mr:'मराठी',hi:'हिन्दी',en:'English','mr-en':'Marathi + English','hi-en':'Hinglish'}
         tell((names[result.language]||'Auto')+' · Check your words before pressing Send.')
       }catch(e){
         if(session===draft)fail(e.userMessage||'Could not transcribe. Select a language or type instead.')
       }
     }
     recorder.start(1000)
     session.timer=setTimeout(()=>{if(draft===session&&!session.processing)tell('Listening · 15 seconds left. Stop to review or discard.')},105000)
     session.deadline=setTimeout(()=>{if(draft===session&&!session.processing)stopDraft()},119000)
     tell('Listening · 2 min maximum · Tap Stop to transcribe with Gemini. Discard cancels without uploading.')
     update()
   }catch(e){
     if(session===draft)fail(e.name==='NotAllowedError'?'Allow microphone access and try again.':'Microphone unavailable. Select a language or type.')
   }
 }
 function stopDraft(){
   if(!draft||draft.processing)return
   if(draft.auto){
     if(!draft.recorder){discard();return}
     clearTimeout(draft.timer);clearTimeout(draft.deadline)
     draft.processing=true;update()
     const current=draft
     current.deadline=setTimeout(()=>{if(draft===current)fail('Transcription timed out. Select a language or type your request.')},65000)
     tell('Microphone off · Detecting language and transcribing…')
     try{draft.recorder.stop()}catch{return fail(retry())}
     draft.stream.getTracks().forEach(t=>t.stop())
     return
   }
   const unclear=(!draft.heard&&!draft.edited)||(draft.weak&&draft.heard===input.value)
   end()
   if(unclear||!clearSpeech(input.value,language.selectedIndex)){
     rejected=input.value.trim();tell(retry());input.focus();input.select()
   }else tell('Microphone off · Review your words and press Send.')
 }
 function start(){
   if(!state||busy||draft)return
   const auto=language.selectedIndex===0
   if(auto&&(!window.MediaRecorder||!window.OfflineAudioContext||!navigator.mediaDevices?.getUserMedia))return tell('Auto unavailable here. Select English, Hindi or Marathi and tap Speak.')
   if(!auto&&!SR)return tell('Voice input unavailable here. Use keyboard dictation or type your request.')
   window.speechSynthesis?.cancel()
   editedTranscript=false;rejected=null
   draft={auto,original:input.value,count:0,weak:false,pastWeak:false,heard:''}
   review=true;update()
   if(auto){
     draft.controller=new AbortController()
     tell('Waiting for microphone access…')
     return capture(draft)
   }
   tell('Listening · '+language.options[language.selectedIndex].textContent+' · Only Send & stop submits your words.')
   begin()
 }
 function switchLanguage(e){
   sync(e.target.selectedIndex)
   if(draft){
     const original=draft.original
     end();start();if(draft)draft.original=original
   }
 }
 quick.onchange=language.onchange=switchLanguage
 $('speakNow').onclick=()=>{
   if(!state||busy)return
   if($('request').value.trim()){input.value=$('request').value;$('request').value=''}
   panel();mic.onclick()
 }
 cancel.onclick=discard
 $('compose').onsubmit=e=>{
   e.preventDefault()
   if(busy||draft?.auto)return
   if((draft||review)&&e.submitter!==send)return
   const value=input.value.trim()
   const unclear=draft&&(!draft.heard&&!draft.edited||draft.weak&&draft.heard===input.value)
   if(draft)end()
   if(review&&(unclear||value===rejected||(!input.value.trim()||!clearSpeech(value,language.selectedIndex)&&!editedTranscript))){
     rejected=value; tell(retry());input.focus();input.select()
     return
   }
   if(!value)return
   review=false;tell('');input.value=''
   guard(()=>command(value))
 }
 input.oninput=()=>{if(review&&!draft)editedTranscript=true;if(draft)draft.edited=true;else if(!input.value){review=false;tell('')}}
 input.onkeydown=e=>{
   if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){
     e.preventDefault()
     if(!draft&&!review)$('compose').requestSubmit(send)
   }
 }
 // A failed transcription is replaced, not concatenated, on retry.
 mic.onclick=()=>{
   if(draft)return stopDraft()
   if(busy)return
   if(review&&input.value.trim()===rejected)input.value=''
   return start()
 }
 window.addEventListener('pagehide',discard)
 return {discard,reset(){discard();input.value='';review=false;tell('')}}
}

function clearSpeech(raw,index){
 const x=raw.trim().toLowerCase().replace(/[०-९]/g,c=>c.charCodeAt(0)-2406)
 if(!x||x.length>1200)return false
 if(index===3&&!/[\u0900-\u097F]/.test(x)&&! /^\d+$/.test(x))return false
 if(/^(?:\d+|[a-o]|undo|cancel|help|test|rfq|map|market|inventory|budget|cost|history|मदत|चाचणी|नकाशा)[.!?]*$/.test(x))return true
 if(/(?:\d+|दहा|दस|एक|दोन|तीन|चार|पाच|सहा|सात|आठ|नऊ|बारा|पंधरा|वीस|दहा|daha|ten|twelve)\s*(?:टन|किलो|टक्के|रुपये|लाख|ton|kg|t\b|%|percent|days?|दिवस|दिन)/.test(x))return true
 if(/माल|पुरवठ|खरेदी|पुरवठादार|अहवाल|बजेट|किंमत|खर्च|गुणवत्ता|चाचणी|लॉट|उपलब्ध|पाठव|नकाशा|मागणी|तुलना|साठा|कंपनी|प्लांट|भाव|प्लास्टिक|डिलिव्हरी|सप्लायर|योजना|ऑर्डर|रिपोर्ट|चालान|भेज|सामान|कीमत|खरीद|मात्रा/.test(x))return true
 if(typeof state!=='undefined'&&state?.lots&&Object.values(state.lots).some(l=>x.includes(l.name.toLowerCase().split(' ')[0])))return true
 return /\b(?:lots?|pp|plastic|polypropylene|supply|suppliers?|materials?|inventory|orders?|purchase|buy|sell|shipments?|deliver\w*|impurit\w*|quality|freight|costs?|prices?|stock|tonnes?|plans?|reports?|certificate|evidence|budget|quotes?|rfqs?|recycl\w*|circularity|procurement|test\w*|dispatched|received|accepted|reused|rejected|delay\w*|available|unavailable|routes?|maps?|history|audit|rescue|surplus|marketplace|approv\w*|stress|compare|split|transport|maal|kimat|kharcha|bhej|pathav\w*)\b/.test(x)
}

// Normalize Chrome WebM and Safari MP4 to mono PCM, below the deployment request limit.
async function recognizeNote(blob,signal){
 const buffer=await blob.arrayBuffer()
 const decoder=new OfflineAudioContext(1,1,16000)
 const pcm=await decoder.decodeAudioData(buffer).catch(()=>{throw {userMessage:'Could not decode the recording. Choose a speech language for browser dictation.'}})
 const samples=pcm.getChannelData(0)
 if(samples.length<3200)throw {userMessage:'I didn’t catch that. Please speak again.'}
 const parts=[]
 const count=Math.ceil(samples.length/1920000),size=Math.ceil(samples.length/count)
 for(let i=0;i<samples.length;i+=size){
   const signalTimeout=AbortSignal.timeout?.(35000)
   const upload=()=>fetch('/api/voice-note',{method:'POST',headers:{'Content-Type':'audio/wav','X-Demo':token},
     signal:signalTimeout&&AbortSignal.any?AbortSignal.any([signal,signalTimeout]):signal,body:voiceWav(samples.subarray(i,i+size))})
   let response
   try{response=await upload()}catch(err){
     if(signal.aborted||signalTimeout?.aborted)throw err
     response=await upload()
   }
   const data=await response.json().catch(()=>({detail:'Voice service returned HTTP '+response.status+'. Try again or select a language.'}))
   if(response.status===401)throw {userMessage:'Demo expired. Reopen your role to start a new session.'}
   if(response.ok&&!data.text)throw {userMessage:'No transcript received. Please try again.'}
   if(!response.ok)throw {userMessage:(data.detail||'Voice failed.')+' Select a language for dictation or type instead.'}
   parts.push(data)
 }
 return {text:parts.map(p=>p.text).join(' '),language:parts[0].language}
}
function voiceWav(samples){
 const bytes=new ArrayBuffer(44+samples.length*2),v=new DataView(bytes)
 const put=(i,s)=>{for(let j=0;j<s.length;j++)v.setUint8(i+j,s.charCodeAt(j))}
 const u32=(i,n)=>v.setUint32(i,n,true),u16=(i,n)=>v.setUint16(i,n,true)
 put(0,'RIFF');u32(4,bytes.byteLength-8);put(8,'WAVEfmt ');u32(16,16);u16(20,1);u16(22,1)
 u32(24,16000);u32(28,32000);u16(32,2);u16(34,16);put(36,'data');u32(40,samples.length*2)
 samples.forEach((x,i)=>v.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,x))*32767),true))
 return bytes
}
