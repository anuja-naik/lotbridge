import json, os, wave, unittest
from io import BytesIO
from unittest.mock import patch,MagicMock
from fastapi.testclient import TestClient
from app import app

class SpeechTest(unittest.TestCase):
    @patch.dict(os.environ,{'SECONDARY_KEY':'test','SECONDARY_MODEL':'gemini-test'})
    @patch('urllib.request.urlopen')
    def test_transcript_is_only_a_draft(self,post):
        c=TestClient(app)
        state=c.post('/api/studio/login',json={'role':'Buyer'}).json()
        h={'X-Demo':state['token'],'Content-Type':'audio/wav'}
        buf=BytesIO()
        with wave.open(buf,'wb') as w:
            w.setparams((1,2,16000,0,'NONE','NONE'))
            w.writeframes(bytes(32000))
        audio=buf.getvalue()
        url='/api/voice-note'
        self.assertEqual(c.post(url,content=audio).status_code,401)
        self.assertEqual(c.post(url,headers=h,content=b'bad').status_code,422)
        post.assert_not_called()
        def result(clear,wrapper=lambda obj:obj):
            reply=MagicMock()
            text=json.dumps(wrapper(dict(language='mr',text='मला दहा टन माल पाहिजे',clear=clear)))
            reply.__enter__.return_value.read.return_value=json.dumps({'candidates':[{'content':{'parts':[{'text':text}]}}]}).encode()
            return reply
        post.side_effect=[result(True),result(False),result(True,lambda obj:[obj]),result(False,lambda obj:None)]
        self.assertEqual(c.post(url,headers=h,content=audio).json()['language'],'mr')
        self.assertEqual(c.post(url,headers=h,content=audio).status_code,422)
        self.assertEqual(c.post(url,headers=h,content=audio).json()['language'],'mr')
        self.assertEqual(c.post(url,headers=h,content=audio).status_code,422)
        s=c.post('/api/studio/read',headers={'X-Demo':state['token']},json={}).json()
        self.assertEqual(s['version'],state['version'])
