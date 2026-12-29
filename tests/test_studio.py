import unittest
from fastapi.testclient import TestClient
from app import app

class Studio(unittest.TestCase):
    def test_flow(self):
        client=TestClient(app)
        s={}
        def call(action,data=None,role=None,preview=False,status=200):
            r=client.post('/api/studio/'+action,json=dict(data=data or {},version=s.get('version'),role=role,preview=preview),headers={'X-Demo':s.get('token','')})
            self.assertEqual(r.status_code,status,r.content[:80])
            if action=='rfq':
                assert r.content.startswith(b'%PDF')
            elif status==200:
                if not preview:s.update(r.json())
                return r.json()
        def login(role):call('login',role=role)
        login('Buyer')
        call('quality',status=403)
        call('policy',dict(s['policy'],budget=140000,days=4))
        self.assertEqual(s['plans'][0]['cost'],136000)
        login('Quality')
        call('pass',{'key':'B'})
        self.assertEqual(s['plans'][0]['cost'],119000)
        login('Buyer')
        self.assertEqual(call('toggle',{'key':'B'},preview=True)['plans'][0]['cost'],138000)
        assert call('read')['lots']['B']['online']
        call('toggle',{'key':'B'})
        login('Quality')
        call('quality')
        login('Buyer')
        call('buyer')
        call('issue')
        call('rfq',dict(key='A'))
        login('Operations')
        for target in ['Dispatched','Received','Accepted','Reused']:
            call('advance',dict(key='A',target=target))
        login('Admin')
        call('reset')
        login('Seller')
        call('add',dict(name='Demo',city='Chakan',price=5000,qty=10,days=1,haul=100,age=2,report='QC-1',nominal=2,upper=3))
        login('Quality')
        call('review',dict(key='K'))
        assert s['plans'][0]['keys']==['K']
