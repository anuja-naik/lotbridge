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

    def test_retest_and_session_isolation(self):
        c=TestClient(app)
        def call(role,token=''):
            return c.post('/api/studio/login',json={'role':role},headers={'X-Demo':token}).json()['token']
        seller=call('Seller')
        lot=dict(name='Lab demo',city='Chakan',price=4500,qty=10,days=1,haul=100,age=2,report='QC-3',nominal=2,upper=3)
        assert c.post('/api/studio/add',headers={'X-Demo':seller},json=dict(data=lot,version=0)).is_success
        quality=call('Quality',seller)
        def request(action,token,v):
            return c.post('/api/studio/'+action,headers={'X-Demo':token},json=dict(data={'key':'K'},version=v))
        assert request('read',seller,1).status_code==401
        assert request('retest',quality,1).json()['lots']['K']['retest']
        assert request('review',quality,2).status_code==409
        assert 'K' not in request('read',call('Buyer'),0).json()['lots']

    def test_selected_lots(self):
        c=TestClient(app)
        s=c.post('/api/studio/login',json={'role':'Admin'}).json()
        def act(action,data,preview=False,status=200):
            r=c.post('/api/studio/'+action,headers={'X-Demo':s['token']},json=dict(version=s['version'],preview=preview,data=data))
            self.assertEqual(r.status_code,status,r.text[:120])
            if not preview and status==200:s.update(r.json())
            return r.json()
        for role in ['Quality','Buyer','Seller','Operations','Admin']:
            s.update(c.post('/api/studio/login',headers={'X-Demo':s['token']},json={'role':role}).json())
            self.assertEqual(s['role'],role)
        self.assertFalse(act('select',{'keys':['D']},True)['plans'])
        act('select',{'keys':['B']},status=409)
        act('select',{'keys':['unknown']},status=422)
        self.assertEqual(act('read',{})['plans'][0]['keys'],['A','C'])
        self.assertTrue(all('J' in p['keys'] for p in act('select',{'keys':['J']})['plans']))
        self.assertIn('J',s['plans'][0]['keys'])
        act('toggle',{'key':'J'})
        self.assertFalse(s['required'])
        act('restore',{'key':'J'})
        self.assertTrue(s['lots']['J']['online'])
        act('policy',dict(s['policy'],split=True))
        self.assertIn('G',act('select',{'keys':['G']})['plans'][0]['keys'])
        act('reset',{})
        self.assertFalse(s.get('required'))
        self.assertEqual(s['plans'][0]['cost'],136000)
