import os, json, unittest
from unittest.mock import patch, MagicMock
from studio import interpret

class AssistantTest(unittest.TestCase):
    @patch.dict(os.environ, {'PRIMARY_CHAT_URL':'https://example.invalid/api','PRIMARY_MODEL':'one',
                             'SECONDARY_CHAT_URL':'https://example.invalid/api','SECONDARY_MODEL':'two'})
    @patch('urllib.request.urlopen')
    def test_validated_fallback(self, post):
        def response(obj):
            r=MagicMock()
            r.__enter__.return_value.read.return_value=json.dumps({'choices':[{'message':{'content':json.dumps(obj)}}]}).encode()
            return r
        post.side_effect=[response({'intent':'reset'}),response({'intent':'answer','answer':'Check the upper bound.'})]
        result=interpret('Why uncertainty?',{'role':'Quality'})
        self.assertEqual(result['source'],'SECONDARY')
        self.assertEqual(result['answer'],'Check the upper bound.')
        post.side_effect=[response({'intent':'advance','target':'Invented'}),response({'intent':'unknown'})]
        self.assertEqual(interpret('update'),{'source':'local'})
