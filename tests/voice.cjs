const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const elements={},sent=[],sessions=[]
const $=id=>elements[id]??={value:'',classList:{toggle(){}},focus(){},select(){}}
$('lang').options=['Auto','English','Hindi','मराठी','Hinglish','Mixed'].map(textContent=>({textContent}))
Object.defineProperty($('lang'),'value',{get(){return ['auto','en-IN','hi-IN','mr-IN','hi-IN','mr-IN'][this.selectedIndex]}})
let restart=null
const context={$,state:{lots:{}},busy:false,localStorage:{},panel(){},guard:f=>f(),command:x=>sent.push(x),
 setTimeout:f=>restart=f,clearTimeout:()=>restart=null,window:{addEventListener(){},SpeechRecognition:class{
 start(){sessions.push(this)}
 abort(){this.onend()}
 }}}
vm.runInNewContext(fs.readFileSync('web/voice.js','utf8')+';installDictation()',context)
const speak=()=>$('mic').onclick()
const phrase=(transcript,confidence=.95,isFinal=true)=>Object.assign([{transcript,confidence}],{isFinal})
const listen=(...results)=>sessions.at(-1).onresult({results})
const submit=()=>$('compose').onsubmit({preventDefault(){},submitter:$('sendVoice')})
assert.equal($('lang').selectedIndex,0)
$('voiceLang').onchange({target:{selectedIndex:3}})
$('speakNow').onclick()
assert.equal(sessions[0].lang,'mr-IN')
assert.equal(sessions[0].continuous,true)
listen(phrase('मला',.5,false))
listen(phrase('मला दहा'))
sessions[0].onerror({error:'no-speech'})
sessions[0].onend()
restart()
listen(phrase('टन'),phrase('माल पाहिजे'))
assert.equal($('input').value,'मला दहा टन माल पाहिजे')
$('input').onkeydown({key:'Enter',preventDefault(){}})
assert.equal(sent.length,0)
submit()
assert.deepEqual(sent,['मला दहा टन माल पाहिजे'])
assert.equal(restart,null)
listen(phrase('late result'))
assert.equal($('input').value,'')
for(const text of ['Malad turn Mala pahije','Maula da','झाड निळे ढग']){
 speak();listen(phrase(text));submit()
 assert.match($('voiceHint').textContent,/समजले नाही/)
}
assert.equal(sent.length,1)
speak();listen(phrase('मला दहा टन माल पाहिजे',.16));submit();submit()
assert.equal(sent.length,1)
speak();listen(phrase('मला दोन टन'));$('input').value='मला दहा टन'
listen(phrase('मला दोन टन'),phrase('माल पाहिजे'))
submit()
assert.equal(sent.at(-1),'मला दहा टन माल पाहिजे')
assert.equal(sent.length,2)
$('voiceLang').onchange({target:{selectedIndex:1}})
speak();listen(phrase('Malad turn Mala pahije'));submit()
assert.equal(sent.length,2)
speak();listen(phrase('Show my order'));$('cancelVoice').onclick()
assert.equal(sent.length,2)
assert.equal($('input').value,'')
speak();sessions.at(-1).onerror({error:'not-allowed'})
assert.equal(restart,null)
assert.equal($('mic').disabled,false)
speak();listen(phrase('Show my order'))
assert.equal($('mic').disabled,false)
speak()
assert.equal(restart,null)
assert.equal(sent.length,2)
assert.equal($('input').value,'Show my order')
submit()
assert.equal(sent.length,3)
;(async()=>{
 $('voiceLang').onchange({target:{selectedIndex:0}})
 let stopped=0,uploads=0
 const stream={getTracks:()=>[{stop(){stopped++}}]}
 context.navigator={mediaDevices:{getUserMedia:async()=>stream}}
 context.AbortController=AbortController
 context.Blob=Blob
 context.window.OfflineAudioContext=class{}
 context.window.MediaRecorder=context.MediaRecorder=class{
   start(){this.state='recording'}
   stop(){this.state='inactive';queueMicrotask(()=>this.onstop())}
 }
 context.recognizeNote=async()=>{uploads++;return {language:'mr',text:'मला दहा टन माल पाहिजे'}}
 await speak()
 assert.equal($('mic').disabled,false)
 assert.equal($('sendVoice').disabled,true)
 assert.equal(uploads,0)
 speak()
 assert.ok(stopped>0)
 await new Promise(setImmediate)
 assert.equal(sent.length,3)
 assert.equal(uploads,1)
 assert.equal($('input').value,'मला दहा टन माल पाहिजे')
 submit()
 assert.equal(sent.length,4)
 await speak();$('cancelVoice').onclick();await new Promise(setImmediate)
 assert.equal(uploads,1)
 let finish
 context.recognizeNote=()=>new Promise(resolve=>{finish=resolve})
 $('input').value='draft'
 await speak();speak();await new Promise(setImmediate)
 $('cancelVoice').onclick()
 finish({language:'en',text:'10 tonnes'})
 await new Promise(setImmediate)
 assert.equal($('input').value,'draft')
 assert.equal($('mic').disabled,false)
 context.recognizeNote=async()=>{throw {userMessage:'Quota reached'}}
 await speak();speak();await new Promise(setImmediate)
 assert.equal($('voiceHint').textContent,'Quota reached')
 assert.equal($('input').value,'draft')
 assert.equal(sent.length,4)
 const bytes=context.voiceWav(new Float32Array(16000))
 assert.equal(bytes.byteLength,32044)
 assert.equal(new DataView(bytes).getUint32(24,true),16000)
 console.log('Manual stop, auto detection draft and discard checks passed')
})()
