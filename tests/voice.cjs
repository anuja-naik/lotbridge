const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const elements={},sent=[],sessions=[]
const $=id=>elements[id]??={value:'',classList:{toggle(){}},focus(){},select(){}}
$('lang').options=['English','Hindi','मराठी','Hinglish','Mixed'].map(textContent=>({textContent}))
Object.defineProperty($('lang'),'value',{get(){return ['en-IN','hi-IN','mr-IN','hi-IN','mr-IN'][this.selectedIndex]}})
let restart=null
const context={$,state:{lots:{}},busy:false,localStorage:{},panel(){},guard:f=>f(),command:x=>sent.push(x),
 setTimeout:f=>restart=f,clearTimeout:()=>restart=null,window:{SpeechRecognition:class{
 start(){sessions.push(this)}
 abort(){this.onend()}
 }}}
vm.runInNewContext(fs.readFileSync('web/voice.js','utf8')+';installDictation()',context)
const speak=()=>$('mic').onclick()
const phrase=(transcript,confidence=.95,isFinal=true)=>Object.assign([{transcript,confidence}],{isFinal})
const listen=(...results)=>sessions.at(-1).onresult({results})
const submit=()=>$('compose').onsubmit({preventDefault(){},submitter:$('sendVoice')})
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
$('voiceLang').onchange({target:{selectedIndex:0}})
speak();listen(phrase('Malad turn Mala pahije'));submit()
assert.equal(sent.length,2)
speak();listen(phrase('Show my order'));$('cancelVoice').onclick()
assert.equal(sent.length,2)
assert.equal($('input').value,'')
speak();sessions.at(-1).onerror({error:'not-allowed'})
assert.equal(restart,null)
assert.equal($('mic').disabled,false)
console.log('Voice draft checks passed')
