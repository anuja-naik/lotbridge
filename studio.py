"""Database-backed isolated judge sandboxes. No production identities."""
import os, json, secrets, time, urllib.request
from copy import deepcopy
from io import BytesIO
from fastapi import Request, HTTPException, Response
from PIL import Image
from engine import seed, solve, rescue, Policy
from pydantic import BaseModel, ConfigDict
from typing import Literal

roles={'Buyer':{'policy','toggle','select','buyer','issue'},'Seller':{'add'},'Quality':{'review','retest','quality','pass','fail','inconclusive'},'Operations':{'advance'},'Admin':{'reset','select','toggle','restore','policy','add'}}
from datetime import datetime, timezone
from contextlib import closing, contextmanager
import hashlib
import sqlite3

@contextmanager
def session(token, role):
    pg=os.getenv("LOTBRIDGE_POSTGRES_URL")
    if pg:
        import psycopg
        db=psycopg.connect(pg,connect_timeout=5)
    else:
        db=sqlite3.connect(os.getenv("LOT_DB","lotbridge2.db"),timeout=10)
    def execute(sql,*args):
        return db.execute(sql.replace("?","%s") if pg else sql,args)
    with closing(db),db:
        if not pg: execute("BEGIN IMMEDIATE")
        execute("CREATE TABLE IF NOT EXISTS studio_sessions(id TEXT PRIMARY KEY,expires BIGINT,payload TEXT)")
        now=int(time.time())
        key=hashlib.sha256(token.encode()).hexdigest()
        execute("DELETE FROM studio_sessions WHERE expires<=?",now)
        row=execute("SELECT payload FROM studio_sessions WHERE id=?"+(" FOR UPDATE" if pg else ""),key).fetchone()
        if row:
            item=json.loads(row[0])
        elif role:
            if execute("SELECT COUNT(*) FROM studio_sessions").fetchone()[0]>=100:
                raise HTTPException(429,"Demo is busy")
            item=dict(state=fresh(),expires=now+7200)
        else:
            raise HTTPException(401,"Demo expired. Choose a role again.")
        if role:
            if row:execute("DELETE FROM studio_sessions WHERE id=?",key)
            token=secrets.token_urlsafe(32)
            key=hashlib.sha256(token.encode()).hexdigest()
            item['role']=role
        yield token,item
        if role or row[0]!=json.dumps(item):
            execute("INSERT INTO studio_sessions VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET payload=EXCLUDED.payload",key,item['expires'],json.dumps(item))


class Intent(BaseModel):
    model_config=ConfigDict(extra='forbid')
    intent:Literal['policy','withdraw','test','market','history','unknown']
    supplier:str=''
    tonnes:int|None=None
    limit:float|None=None
    budget:int|None=None
    days:int|None=None

def interpret(prompt):
    instruction='Parse English, Hindi, Marathi and Romanized procurement. Only PP delivered to Chakan. Return JSON only. intent policy, withdraw (supplier unavailable), test, market, history or unknown. Optional fields supplier (name), tonnes, limit (impurity percent), budget (INR), days. Never guess missing fields. Other material or destination => unknown. Input: '
    for n in ('PRIMARY','SECONDARY'):
        url=os.getenv(n+'_CHAT_URL')
        if not url: continue
        try:
            payload=dict(model=os.environ[n+'_MODEL'],messages=[dict(role='user',content=instruction+prompt)],temperature=0)
            headers={'Content-Type':'application/json'}
            if os.getenv(n+'_KEY'): headers['Authorization']='Bearer '+os.environ[n+'_KEY']
            req=urllib.request.Request(url,json.dumps(payload).encode(),headers)
            with urllib.request.urlopen(req,timeout=7) as response:
                content=json.loads(response.read(64000))['choices'][0]['message']['content']
            result=Intent.model_validate_json(content)
            if result.intent!='unknown':return result.model_dump(exclude_none=True)|{'source':n}
        except Exception:
            continue
    return {'source':'local'}

def fresh():
    s=seed()
    s['lots']['B']['name']='Aditya Plant'
    s['required']=[]
    return s

def install(app,transition,pdf):
    @app.post('/api/studio/{action}')
    def run(action:str,body:dict,request:Request,response:Response):
        response.headers['Cache-Control']='no-store'
        token=request.headers.get('X-Demo','')
        role=body.get('role') if action=='login' else None
        if action=='login' and (not isinstance(role,str) or role not in roles):
            raise HTTPException(400,'Choose a demo role')
        if action=='interpret':
            with session(token,None):pass
            return interpret(str(body.get('text',''))[:1200])
        with session(token,role) as (token,item):
            role=item['role']
            s=deepcopy(item['state'])
            data=body.get('data',{})
            if not isinstance(data,dict) or not isinstance(data.get('key',''),str):
                raise HTTPException(422,'Check the order details')
            if action=='rfq':return pdf(s,data.get('key'))
            if action not in ('login','read'):
                if action not in roles[role]:raise HTTPException(403,'Switch to the authorized demo role')
                if body.get('version')!=s['version']:raise HTTPException(409,'Refresh the order first')
                if action=='toggle' and not s['lots'].get(data.get('key'),{}).get('online'):
                    raise HTTPException(409,'Already unavailable')
                if action=='restore':
                    if data.get('key') not in s['lots'] or s['lots'][data['key']]['online']:
                        raise HTTPException(409,'Choose an offline supplier')
                    action='toggle'
                if action=='policy':data=Policy(**data).model_dump()
                version=s['version']
                if action=='select':
                    keys=data.get('keys')
                    if s.get('issued'):
                        raise HTTPException(409,'Issued RFQs lock the order')
                    if not isinstance(keys,list) or len(keys)>15 or any(not isinstance(k,str) or k not in s['lots'] for k in keys):
                        raise HTTPException(422,'Choose registered lot IDs')
                    s['required']=sorted(set(keys))
                    s['approvals']=[]
                    label='Required lots '+', '.join(s['required']) if keys else 'Automatic allocation restored'
                    s['events'].insert(0,dict(time=datetime.now(timezone.utc).isoformat(),event=label))
                    s['events']=s['events'][:80]
                elif action=='retest':
                    lot=s['lots'].get(data.get('key'))
                    if not lot or lot['reviewed'] or s.get('issued'):
                        raise HTTPException(409,'Select a pending report before issue')
                    lot['retest']=True
                    s['events'].insert(0,dict(time=datetime.now(timezone.utc).isoformat(),event='Retest requested for '+lot['report']))
                    s['events']=s['events'][:80]
                else:
                    if action=='review' and s['lots'].get(data.get('key'),{}).get('retest'):
                        raise HTTPException(409,'Provide a new listing with replacement evidence')
                    if action in ('toggle','fail') and data.get('key') in s.get('required',[]):
                        s['required'].remove(data['key'])
                    s=fresh() if action=='reset' else transition(s,action,data)
                s['version']=version+1
                if s['events']:s['events'][0]['role']=role
            result=solve(s)
            plan=next(iter(result['plans']),None)
            if action=='select' and s['required'] and not plan and not body.get('preview'):
                raise HTTPException(409,'Selection has no feasible allocation. Preview another set.')
            if action not in ('login','read') and not body.get('preview'):
                item['state']=s
            return dict(token=token,role=role,**s,**result,rescue=rescue(s,plan))

    @app.post('/api/studio-image')
    async def image_report(request:Request):
        from evidence import extract
        from starlette.concurrency import run_in_threadpool
        raw=bytearray()
        async for chunk in request.stream():
            if len(raw)+len(chunk)>4000000:raise HTTPException(413,'Maximum 4 MB')
            raw.extend(chunk)
        def scan():
            with Image.open(BytesIO(raw),formats=['PNG','JPEG','WEBP']) as im:
                if im.width*im.height>16000000:raise ValueError()
                im.thumbnail((2048,2048))
                out=BytesIO()
                im.convert('RGB').save(out,'PDF',resolution=150)
                return extract(out.getvalue())
        try:return await run_in_threadpool(scan)
        except Exception:raise HTTPException(422,'Cannot read this image. Try a clear JPEG or PDF.')
