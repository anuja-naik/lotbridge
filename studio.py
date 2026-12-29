"""Ephemeral, isolated single-process judge sandboxes. No production identities."""
import os, json, secrets, time, threading, urllib.request
from copy import deepcopy
from io import BytesIO
from fastapi import Request, HTTPException, Response
from PIL import Image
from engine import seed, solve, rescue, Policy
from pydantic import BaseModel, ConfigDict
from typing import Literal

roles={'Buyer':{'policy','toggle','buyer','issue'},'Seller':{'add'},'Quality':{'review','quality','pass','fail','inconclusive'},'Operations':{'advance'},'Admin':{'reset'}}
sessions={}
lock=threading.RLock()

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
    return s

def install(app,transition,pdf):
    @app.post('/api/studio/{action}')
    def run(action:str,body:dict,request:Request,response:Response):
        response.headers['Cache-Control']='no-store'
        token=request.headers.get('X-Demo','')
        now=time.monotonic()
        with lock:
            for k in list(sessions):
                if sessions[k]['expires']<now: del sessions[k]
            if action=='login':
                role=body.get('role')
                if str(role) not in roles:raise HTTPException(400,'Choose a demo role')
                if token in sessions:
                    item=sessions.pop(token)
                    item['role']=role
                else:
                    if len(sessions)>=100:raise HTTPException(429,'Demo is busy')
                    item=dict(role=role,state=fresh(),expires=now+7200)
                token=secrets.token_urlsafe(32)
                sessions[token]=item
            if token not in sessions:raise HTTPException(401,'Demo expired. Choose a role again.')
            item=sessions[token]
        if action=='interpret':
            return interpret(str(body.get('text',''))[:1200])
        with lock:
            if token not in sessions:raise HTTPException(401,'Session changed')
            role=item['role']
            s=deepcopy(item['state'])
            data=body.get('data',{})
            if action=='rfq':return pdf(s,data.get('key'))
            if action not in ('login','read'):
                if action not in roles[role]:raise HTTPException(403,'Switch to the authorized demo role')
                if body.get('version')!=s['version']:raise HTTPException(409,'Refresh the order first')
                if action=='toggle' and not s['lots'].get(data.get('key'),{}).get('online'):
                    raise HTTPException(409,'Already unavailable')
                if action=='policy':data=Policy(**data).model_dump()
                version=s['version']
                s=fresh() if action=='reset' else transition(s,action,data)
                s['version']=version+1
                if s['events']:s['events'][0]['role']=role
            result=solve(s)
            plan=next(iter(result['plans']),None)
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
