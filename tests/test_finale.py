import io,os,tempfile,unittest,uuid,sqlite3
from unittest.mock import patch
from fastapi.testclient import TestClient
from reportlab.pdfgen.canvas import Canvas
import app,evidence,engine

class Finale(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        db=tmp.name+'/test.db'
        self.enterContext(patch.dict(os.environ,{'LOT_DB':db}))
        os.environ.pop('LOTBRIDGE_POSTGRES_URL',None)
        self.enterContext(patch.object(app,'db',db))
        self.c=TestClient(app.app)
        self.h={}
        self.login('Seller')
    def login(self,r):
        self.h={'X-Demo':self.act('login',role=r).json()['token']}
    def act(self,a,**kw):
        return self.c.post('/api/studio/'+a,json=kw,headers=self.h)
    def test_readiness(self):
        self.assertEqual(self.c.get('/ready').status_code,200)
        with sqlite3.connect(app.db) as db:db.execute('UPDATE studio_sessions SET expires=0')
        self.assertEqual(self.act('read').status_code,401)
    def test_upload(self):
        for route in ['/extract','/api/studio-image']:
            self.assertEqual(self.c.post(route,content=b'x').status_code,401)
            self.assertEqual(self.c.post(route,headers=self.h,content=bytes(4000001)).status_code,413)
        for _ in range(8):self.assertEqual(self.c.post('/extract',headers=self.h,content=b'x').status_code,422)
        self.assertEqual(self.c.post('/extract',headers=self.h,content=b'x').status_code,429)
    def test_replacement(self):
        data=dict(name='Demo',city='Chakan',price=5000,qty=10,days=1,haul=100,age=2,report='QC-1',nominal=2,upper=3)
        self.assertEqual(self.act('add',data=data,version=0).status_code,200)
        self.login('Quality')
        self.assertEqual(self.act('retest',data={'key':'K'},version=1).status_code,200)
        v=self.c.post('/extract',headers=self.h,content=evidence.example()).json()['values']
        s=self.act('replace',data={'key':'K','fingerprint':v['fingerprint']},version=2).json()
        self.assertEqual(len(s['lots']),11)
        lot=s['lots']['K']
        self.assertEqual((lot['qty'],lot['report'],lot['reviewed'],lot['previous_reports'][0]['report']),(10,'QC-421',False,'QC-1'))
        self.assertEqual(self.act('review',data={'key':'K'},version=3).status_code,200)
    def test_pages(self):
        def scan(a,b):
            out=io.BytesIO();pdf=Canvas(out)
            for txt in (a,b):
                pdf.drawString(35,700,txt+' '*5);pdf.showPage()
            pdf.save()
            return self.c.post('/extract',headers=self.h,content=out.getvalue())
        self.assertEqual(scan('Cover sheet without any fields','Report ID: QC-42').json()['values']['report'],'QC-42')
        self.assertEqual(scan('Report ID: QC-4','Report ID: QC-5').status_code,422)
        self.assertEqual(scan('Cover only','No data').status_code,422)
    def test_legacy(self):
        h={'X-Workspace':str(uuid.uuid4())}
        def call(a):return self.c.post('/api/order/'+a,json={'version':0},headers=h)
        self.assertEqual(call('quality').status_code,401)
        h['X-Classic']=str(uuid.uuid4())
        self.assertEqual(call('quality').status_code,200)
        h['X-Classic']=str(uuid.uuid4())
        self.assertEqual(call('read').json()['approvals'],[])
    def test_provider_limit(self):
        for text in ['','x'*1201,None]:
            self.assertEqual(self.act('interpret',text=text).status_code,422)
        with patch.dict(os.environ,{'PRIMARY_CHAT_URL':'','SECONDARY_CHAT_URL':''}):
            for _ in range(24):self.assertEqual(self.act('interpret',text='plan').status_code,200)
            self.assertEqual(self.act('interpret',text='plan').status_code,429)
    def test_timeout(self):
        with patch('studio.solve',side_effect=engine.SolverUnavailable):
            self.assertEqual(self.act('read').status_code,503)
        self.assertEqual(self.act('read').json()['version'],0)
