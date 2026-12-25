import unittest
import tempfile
from uuid import uuid4
from unittest.mock import patch
from fastapi import HTTPException
import app
from engine import seed, solve, rescue, optimal
from evidence import extract, example, pdfium

class Regression(unittest.TestCase):
    def test_quarantine(self):
        s=seed()
        app.transition(s,'fail',{'key':'B'})
        with self.assertRaises(HTTPException):
            app.transition(s,'toggle',{'key':'B'})
        self.assertEqual(solve(s)['status']['B'][0],'Quarantined')

    def test_issued(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(app,'db',folder+'/sandbox.db'):
            key=uuid4()
            for i,a in enumerate(('quality','buyer','issue')):
                app.handle(key,a,{'version':i})
            def ref():
                doc=pdfium.PdfDocument(app.handle(key,'rfq',{'data':{'key':'A'}}).body)
                return doc[0].get_textpage().get_text_range()
            before=ref()
            app.handle(key,'advance',{'version':3,'data':{'key':'A','target':'Dispatched'}})
            self.assertEqual(before,ref())
            for a,data in [('preview',{'tonnes':100}),('rfq',{'key':[]})]:
                with self.assertRaises(HTTPException) as error:
                    app.handle(key,a,{'data':data})
                self.assertEqual(error.exception.status_code,409)

    def test_whole_rescue(self):
        s=seed()
        matches=rescue(s,optimal(s))
        self.assertTrue(matches)
        for m in matches:
            self.assertEqual(m['qty'],s['lots'][m['key']]['qty'])

    def test_fingerprint(self):
        self.assertEqual(len(extract(example())['values']['fingerprint']),64)

    def test_scenario(self):
        s=seed()
        r=app.recovery(s,dict(tonnes=10,unavailable=['A','C']))
        self.assertEqual(r['plan']['cost'],148400)
        self.assertIn('73 t',app.recovery(s,dict(tonnes=100))['advice'])
        self.assertEqual(s,seed())

    def test_uncertain(self):
        s=seed()
        app.transition(s,'inconclusive',{'key':'B'})
        self.assertEqual(s['lots']['B']['upper'],8)
        self.assertEqual(optimal(s)['cost'],138000)

    def test_reviewed_result(self):
        s=seed()
        app.transition(s,'measured',dict(key='B',value=7))
        self.assertEqual(optimal(s)['cost'],119000)
        self.assertEqual(s['assays'][0]['before'],8)
        self.assertEqual(optimal(s)['upper'],4)
        with self.assertRaises(HTTPException):
            app.transition(s,'measured',dict(key='B',value=9))

    def test_workspace_isolation(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(app,'db',folder+'/demo.db'):
            a,b=uuid4(),uuid4()
            app.handle(a,'pass',dict(version=0,data=dict(key='B')))
            self.assertEqual(app.handle(a,'read',{})['paid'],2000)
            self.assertEqual(app.handle(b,'read',{})['paid'],0)
