// A recognition session can end on silence. The user's draft spans those sessions.
function installDictation(){
 const input=$('input'), mic=$('mic'), language=$('lang'), quick=$('voiceLang'), hint=$('voiceHint')
 const send=$('sendVoice'), cancel=$('cancelVoice')
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition
 let draft=null,engine=null,restart=0,review=false,rejected=null
 const retry=()=>language.value==='mr-IN'?'मला नीट समजले नाही. कृपया पुन्हा बोला किंवा मजकूर दुरुस्त करा.':'I didn’t catch that. Please speak again or correct the text.'
 const tell=msg=>{hint.textContent=msg;hint.hidden=!msg}
 function sync(index){
   quick.selectedIndex=language.selectedIndex=index
   try{localStorage.lotSpeech=String(index)}catch{}
   input.lang=language.value
 }
 let saved
 try{saved=Number(localStorage.lotSpeech)}catch{}
 sync(Number.isInteger(saved)&&saved>=0&&saved<language.options.length?saved:2)
 function update(){
   mic.disabled=!!draft
   mic.classList.toggle('active',!!draft)
   mic.textContent=draft?'● Listening':'◉ Speak'
   cancel.hidden=!draft
   $('attach').disabled=!!draft
   send.textContent=draft?'Send & stop ↑':'Send ↑'
 }
 function end(){
   clearTimeout(restart)
   const old=engine
   engine=null;draft=null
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
         if(language.selectedIndex===2&&!/[\u0900-\u097F]/.test(best.transcript)){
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
 function start(){
   if(!state||busy||draft)return
   if(!SR)return tell('Voice input unavailable here. Use keyboard dictation or type your request.')
   window.speechSynthesis?.cancel()
   rejected=null
   draft={original:input.value,count:0,weak:false,pastWeak:false,heard:''}
   review=true;update()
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
   if(busy)return
   if((draft||review)&&e.submitter!==send)return
   const value=input.value.trim()
   const unclear=draft&&(!draft.heard&&!draft.edited||draft.weak&&draft.heard===input.value)
   if(draft)end()
   if(review&&(unclear||value===rejected||!clearSpeech(value,language.selectedIndex))){
     rejected=value; tell(retry());input.focus();input.select()
     return
   }
   if(!value)return
   review=false;tell('');input.value=''
   guard(()=>command(value))
 }
 input.oninput=()=>{if(draft)draft.edited=true;else if(!input.value){review=false;tell('')}}
 input.onkeydown=e=>{
   if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){
     e.preventDefault()
     if(!draft&&!review)$('compose').requestSubmit(send)
   }
 }
 // A failed transcription is replaced, not concatenated, on retry.
 mic.onclick=()=>{if(busy||draft)return;if(review&&SR&&input.value.trim()===rejected)input.value='';start()}
 return {discard,reset(){discard();input.value='';review=false;tell('')}}
}

function clearSpeech(raw,index){
 const x=raw.trim().toLowerCase().replace(/[०-९]/g,c=>c.charCodeAt(0)-2406)
 if(!x||x.length>1200)return false
 if(index===2&&!/[\u0900-\u097F]/.test(x)&&! /^\d+$/.test(x))return false
 if(/^(?:\d+|[a-o]|undo|cancel|help|test|rfq|map|market|inventory|budget|cost|history|मदत|चाचणी|नकाशा)[.!?]*$/.test(x))return true
 if(/(?:\d+|दहा|दस|एक|दोन|तीन|चार|पाच|सहा|सात|आठ|नऊ|बारा|पंधरा|वीस|दहा|daha|ten|twelve)\s*(?:टन|किलो|टक्के|रुपये|लाख|ton|kg|t\b|%|percent|days?|दिवस|दिन)/.test(x))return true
 if(/माल|पुरवठ|खरेदी|पुरवठादार|अहवाल|बजेट|किंमत|खर्च|गुणवत्ता|चाचणी|लॉट|उपलब्ध|पाठव|नकाशा|मागणी|तुलना|साठा|कंपनी|प्लांट|भाव|प्लास्टिक|डिलिव्हरी|सप्लायर|योजना|ऑर्डर|रिपोर्ट|चालान|भेज|सामान|कीमत|खरीद|मात्रा/.test(x))return true
 if(typeof state!=='undefined'&&state?.lots&&Object.values(state.lots).some(l=>x.includes(l.name.toLowerCase().split(' ')[0])))return true
 return /\b(?:lots?|pp|plastic|polypropylene|supply|suppliers?|materials?|inventory|orders?|purchase|buy|sell|shipments?|deliver\w*|impurit\w*|quality|freight|costs?|prices?|stock|tonnes?|plans?|reports?|certificate|evidence|budget|quotes?|rfqs?|recycl\w*|circularity|procurement|test\w*|dispatched|received|accepted|reused|rejected|delay\w*|available|unavailable|routes?|maps?|history|audit|rescue|surplus|marketplace|approv\w*|stress|compare|split|transport|maal|kimat|kharcha|bhej|pathav\w*)\b/.test(x)
}
