"""Single-order demo workspaces. Each browser owns a private bearer key."""
import json
import os
import sqlite3
from datetime import datetime, timezone
from io import BytesIO
from uuid import UUID

from pydantic import ValidationError
from fastapi import FastAPI, HTTPException, Response
from fastapi.staticfiles import StaticFiles
from reportlab.pdfgen import canvas
from reportlab.graphics.barcode import createBarcodeDrawing
from reportlab.graphics import renderSVG
from evidence import extract, example
from fastapi import Request
from starlette.concurrency import run_in_threadpool
from engine import recovery, rescue, stress, seed, solve, Policy, Lot

app = FastAPI(title="LotBridge",version="4.0")
db = os.getenv("LOT_DB","lotbridge2.db")

@app.exception_handler(ValidationError)
async def invalid(request, exc):
    from fastapi.responses import JSONResponse
    error = exc.errors()[0]
    field = ".".join(map(str,error["loc"]))
    return JSONResponse({"detail":f"{field} {error['msg']}"},status_code=422)

def require(condition, message="Action unavailable for this plan"):
    if not condition:
        raise HTTPException(409,message)

def transition(s,action,data):
    if action=="reset":
        return seed()
    require(isinstance(data,dict),"Expected a record")
    k = data.get("key","")
    require(isinstance(k,str))
    result = solve(s)
    lots = s["lots"]
    plan = next(iter(result["plans"]),None)
    p = s["policy"]
    event = action+" "+str(k)
    if action=="advance":
        require(k in s["shipment"])
        current = s["shipment"][k]
        target = data.get("target")
        require(isinstance(target,str) and target in {"Quoted":["Dispatched"],"Dispatched":["Received"],
                            "Received":["Accepted","Rejected"],"Accepted":["Reused"]}.get(current,[]))
        s["shipment"][k] = target
        event = f"Lot {k} · {target}"
    elif action in ("quality","buyer","issue"):
        require(plan and not s["shipment"])
        require(action==["quality","buyer","issue"][len(s["approvals"])])
        if action=="issue":
            s["issued"]=plan
            s["issue_version"]=s["version"]+1
            s["shipment"] = dict.fromkeys(plan["keys"],"Quoted")
            event = "RFQs issued · simulated quotes received"
        else:
            s["approvals"].append(action)
            event = action.title()+" approved "+" + ".join(plan["keys"])
    else:
        require(not s["shipment"],"Order locked. Reset to start another demo.")
        s["approvals"] = []
        if action=="policy":
            s["policy"] = Policy(**data).model_dump()
            event = "Requirements updated"
        elif action=="add":
            require(len(lots)<15,"Demo limit reached")
            value = Lot(**data)
            require(all(l["report"]!=value.report for l in lots.values()),"Report ID already used")
            require(not value.fingerprint or all(l.get("fingerprint")!=value.fingerprint for l in lots.values()),"Document already registered")
            k = chr(65+len(lots))
            lots[k] = dict(value.model_dump(),reviewed=False,online=True,linked=value.linked or k)
            event = "Registered lot "+k
        elif action in ("review","toggle"):
            require(k in lots)
            if action=="review":
                require(not lots[k]["reviewed"] and lots[k]["linked"]==k
                        and lots[k]["unit"]=="mass%" and lots[k]["method"]=="M1")
                lots[k]["reviewed"] = True
                event = "Reviewed report "+lots[k]["report"]
            else:
                require(not lots[k].get("failed"),"Failed lot is quarantined")
                lots[k]["online"] = not lots[k]["online"]
                event = "Lot "+k+(" restored" if lots[k]["online"] else " withdrawn")
        elif action in ("pass","fail","inconclusive","measured"):
            require(any(t["key"]==k for t in result["tests"]))
            previous=lots[k]["upper"]
            if action=="measured":
                value=data.get("value")
                require(type(value) in (int,float) and lots[k]["nominal"]<=value<=previous,"Value outside reviewed range")
                lots[k]["upper"]=value
            s["paid"] += p["fee"]
            s["elapsed"] += p["wait"]
            if action=="pass":
                lots[k]["upper"] = lots[k]["nominal"]
            elif action=="fail":
                lots[k]["failed"] = True
                lots[k]["online"] = False
            s.setdefault("assays",[]).append(dict(key=k,report=lots[k]["report"],outcome=action,
                before=previous,after=lots[k]["upper"],day=s["elapsed"],fee=p["fee"]))
            event = f"Simulated test {k} · {action} · INR {p['fee']}"
            if action=="measured":
                event+=f" · {previous}% to {value}%"
        else:
            raise HTTPException(400,"Unknown action")
    best = solve(s)["plans"]
    s["events"].insert(0,dict(time=datetime.now(timezone.utc).isoformat(),event=event,
                               plan=best[0] if best else None,policy=s["policy"]))
    s["events"] = s["events"][:80]
    return s

@app.post("/api/order/{action}")
def request_order(action:str,body:dict,request:Request,response:Response):
    response.headers["Cache-Control"]="private, no-store"
    try:
        workspace=UUID(request.headers.get("X-Workspace",""))
    except ValueError:
        raise HTTPException(422,"Workspace required")
    import hashlib
    secret=request.headers.get('X-Classic','')
    try:
        if UUID(secret).version!=4:raise ValueError()
    except ValueError:raise HTTPException(401,'Reopen the classic sandbox')
    private_id=UUID(bytes=hashlib.sha256(workspace.bytes+UUID(secret).bytes).digest()[:16])
    return handle(private_id,action,body)

def handle(workspace:UUID,action:str,body:dict):
    require(isinstance(body.get("data",{}),dict),"Expected form data")
    postgres=os.getenv("LOTBRIDGE_POSTGRES_URL")
    if postgres:
        import psycopg
        connection=psycopg.connect(postgres,connect_timeout=5)
    else:
        connection=sqlite3.connect(db,timeout=10)
    from contextlib import closing
    with closing(connection) as conn, conn:
        conn.execute("CREATE TABLE IF NOT EXISTS spaces(id TEXT PRIMARY KEY, state TEXT)")
        if action not in ("read","preview","scenario","rfq"):
            if postgres:
                conn.execute("SELECT pg_advisory_xact_lock(%s)",(workspace.int % (2**63),))
            else:
                conn.execute("BEGIN IMMEDIATE")
        row = conn.execute("SELECT state FROM spaces WHERE id="+("%s" if postgres else "?"),(workspace.hex,)).fetchone()
        state = json.loads(row[0]) if row else seed()
        if action=="scenario":
            return recovery(state,body.get("data",{}))
        if action=="rfq":
            return pdf(state,body.get("data",{}).get("key"))
        if action=="preview":
            require(not state.get("issued"),"Issued order is locked")
            state["policy"] = Policy(**body.get("data",{})).model_dump()
        elif action!="read":
            version = state["version"]
            require(body.get("version")==version,"Workspace changed. Reload the page.")
            state = transition(state,action,body.get("data",{}))
            state["version"] = version+1
            conn.execute("INSERT INTO spaces VALUES(%s,%s) ON CONFLICT(id) DO UPDATE SET state=EXCLUDED.state" if postgres else "INSERT OR REPLACE INTO spaces VALUES(?,?)",(workspace.hex,json.dumps(state)))
    result=solve(state)
    plan=state.get("issued") or next(iter(result["plans"]),None)
    if state.get("issued"): result["plans"][0]=plan
    return dict(**state,**result,rescue=rescue(state,plan),stress=stress(state,result))

from engine import SolverUnavailable
from fastapi.responses import JSONResponse

@app.exception_handler(SolverUnavailable)
@app.exception_handler(sqlite3.OperationalError)
async def retry_service(request,exc):
    return JSONResponse({"detail":"Service busy. Refresh the current order before retrying."},status_code=503,headers={"Retry-After":"3"})

@app.get("/ready")
def readiness():
    try:
        if os.getenv("LOTBRIDGE_POSTGRES_URL"):
            import psycopg
            conn=psycopg.connect(os.environ["LOTBRIDGE_POSTGRES_URL"],connect_timeout=3)
        else:
            conn=sqlite3.connect(db,timeout=2)
        try:conn.execute("SELECT count(*) FROM studio_sessions").fetchone()
        finally:conn.close()
    except Exception:
        return JSONResponse({"status":"database unavailable or uninitialized"},status_code=503)
    return {"status":"ready","scope":"studio database"}

@app.get("/health")
def health():
    return {"version":"4.0","status":"ok"}

@app.get("/case")
def guided():
    state=seed()
    start=solve(state)
    test=start["tests"][0]
    return dict(current=start["plans"][0],test=test)

@app.get("/sample.pdf")
def sample():
    return Response(example(),media_type="application/pdf")

@app.post("/extract")
async def read_report(request:Request):
    token=request.headers.get('X-Demo','')
    await run_in_threadpool(quota,token,'uploads',10)
    raw=bytearray()
    async for chunk in request.stream():
        raw.extend(chunk)
        if len(raw)>4_000_000:raise HTTPException(413,"Maximum 4 MB")
    if not raw.startswith(b"%PDF-"):raise HTTPException(422,"Choose a PDF")
    try:
        result=await run_in_threadpool(extract,bytes(raw))
    except Exception:
        raise HTTPException(422,"Cannot read report. Check for conflicting fields or unreadable pages.")
    return await run_in_threadpool(remember,token,result)

@app.get("/code")
def code(url:str):
    require(len(url)<600 and url.startswith(("https://","http://")))
    return Response(renderSVG.drawToString(createBarcodeDrawing("QR",value=url,width=180,height=180)),
                    media_type="image/svg+xml")

def pdf(s,k):
    require(isinstance(k,str) and k in s["shipment"])
    l = s["lots"][k]
    p = s["policy"]
    stream = BytesIO()
    page = canvas.Canvas(stream,pagesize=(595,842))
    page.setFillColorRGB(.025,.18,.17)
    page.rect(0,690,595,152,fill=1,stroke=0)
    page.setFillColorRGB(1,1,1)
    page.setFont("Helvetica-Bold",23)
    page.drawString(44,777,"LotBridge    /    Request for quotation")
    page.setFont("Helvetica",12)
    page.drawString(44,735,f"LB-{k}-{s.get('issue_version','legacy')}    |    NON-BINDING    |    SYNTHETIC DEMO")
    page.setFillColorRGB(.05,.23,.21)
    for i,(label,value) in enumerate([
        ("Supplier",l["name"]+" / "+l["city"]),("Destination","Chakan, Pune"),
        ("Material",f"PP regrind / Lot {k} / {s['issued']['q'][k]} tonnes"),
        ("Material estimate",f"INR {l['price']:,} per tonne"),
        ("Freight estimate",f"INR {round(l['haul']*p['freight']/100):,}"),
        ("Quality",f"Lot cap 10% / blend limit {p['limit']}% by mass"),
        ("Evidence",l["report"]+" / confirm lot, method M1 and upper bound"),
        ("Delivery",f"Within {p['days']-s['elapsed']} days from quote request"),
        ("Response","Within 24 hours / confirm stock and delivered price"),
        ("Internal review","Quality and procurement approved (simulation)")]):
        page.setFont("Helvetica-Bold",11)
        page.drawString(44,630-i*45,label)
        page.setFont("Helvetica",11)
        page.drawString(177,630-i*45,value)
    page.drawString(44,92,"For demonstration only. This document does not authorize purchase or dispatch.")
    page.save()
    return Response(stream.getvalue(),media_type="application/pdf")

from studio import install,quota,remember,session
install(app,transition,pdf)

app.mount("/",StaticFiles(directory="web",html=True))
