"""Whole and split-lot procurement. Money in INR, quantity in tonnes, quality in percent."""
from typing import Literal
from itertools import combinations
from pydantic import BaseModel, Field, model_validator

class SolverUnavailable(RuntimeError): pass

class Policy(BaseModel):
    mode: Literal["Economic","Resilient","Transport"] = "Economic"
    split: bool = False
    tonnes: int = Field(10, ge=1, le=500)
    limit: float = Field(4, ge=0, le=100)
    budget: int = Field(150000, ge=1, le=100000000)
    days: int = Field(5, ge=1, le=365)
    age: int = Field(90, ge=1, le=365)
    fee: int = Field(2000, ge=0, le=1000000)
    wait: int = Field(1, ge=0, le=30)
    freight: int = Field(100, ge=0, le=300)

class Lot(BaseModel):
    name: str = Field(min_length=2, max_length=38, pattern=r"^[a-zA-Z0-9 .&()-]+$")
    city: str = Field(min_length=2, max_length=28, pattern=r"^[a-zA-Z .-]+$")
    qty: int = Field(ge=1, le=100)
    price: int = Field(ge=1, le=1000000)
    haul: int = Field(ge=0, le=1000000)
    nominal: float = Field(ge=0, le=100)
    upper: float = Field(ge=0, le=100)
    days: int = Field(ge=1, le=90)
    age: int = Field(ge=0, le=999)
    report: str = Field(min_length=1, max_length=20, pattern=r"^[A-Z0-9-]+$")

    lab: str = Field("",max_length=70)
    date: str = Field("",max_length=10)
    fingerprint: str = Field("",pattern=r"^([0-9a-f]{64})?$")
    minimum: int = Field(1,ge=1,le=100)
    km: int = Field(30,ge=1,le=5000)
    method: str = Field("M1",pattern=r"^[A-Z0-9-]{1,12}$")
    unit: str = Field("mass%",pattern=r"^(mass%|ppm)$")
    linked: str = Field("",pattern=r"^[A-O]?$")

    @model_validator(mode="after")
    def bounds(self):
        if self.minimum>self.qty: raise ValueError("Minimum exceeds inventory")
        if self.upper < self.nominal:
            raise ValueError("Upper bound must cover nominal value")
        return self

def seed():
    rows = [
        ("Deccan Polymers","Chakan",6,12000,3000,2,2,2,18),
        ("Pioneer Moulding","Bhosari",4,9000,3000,6,8,2,12),
        ("Mula Plastics","Talegaon",4,14000,2000,5,5,3,25),
        ("Westline Works","Ranjangaon",8,10500,4200,3,3,2,120),
        ("Sahyadri Forms","Pirangut",4,11000,21000,2,2,3,15),
        ("Prism Components","Pimpri",2,8000,2000,2,2,2,23),
        ("Indra Plastics","Hinjawadi",3,13500,3200,3,3,2,16),
        ("Apex Resins","Kurkumbh",4,8500,3500,3,3,7,21),
        ("Summit Industries","Moshi",4,7700,2800,11,11,2,8),
        ("Valley Compounds","Talegaon",6,12900,3000,3,3,3,24)]
    lots = {}
    for i,row in enumerate(rows):
        k = chr(65+i)
        value = Lot(**dict(zip(Lot.model_fields, (*row,"M-"+k))))
        lots[k] = dict(value.model_dump(), reviewed=True, online=True, km=[8,22,32,49,60,27,26,112,17,42][i],
                       linked="D" if k=="F" else k)
    return dict(lots=lots, policy=Policy().model_dump(), paid=0, elapsed=0,
                approvals=[], events=[], shipment={}, version=0)

def screen(k,l,p,elapsed):
    if l.get("failed"): return "Quarantined","Failed assay · replacement evidence required"
    if not l["online"]: return "Offline","Supplier unavailable"
    if l["days"]+elapsed > p.days: return "Late","Arrival after deadline"
    if l["linked"] != k: return "Review","Report belongs to lot "+l["linked"]
    if l["method"]!="M1" or l["unit"]!="mass%":
        return "Review","Method M1 and mass % required"
    if l["age"]+elapsed > p.age: return "Expired","Refresh report before purchase"
    if not l["reviewed"]: return "Review","Quality sign-off required"
    if l["upper"] > 10: return "Excluded","Exceeds individual 10% cap"
    return "Eligible","Reviewed · use upper bound"

def enumerate_whole(s):
    p = Policy(**s["policy"])
    lots = s["lots"]
    def evaluate(elapsed, paid):
        statuses = {k:screen(k,l,p,elapsed) for k,l in lots.items()}
        pool = [k for k in lots if statuses[k][0]=="Eligible"]
        plans, blocked = [], []
        for n in range(1,len(pool)+1):
            for keys in combinations(pool,n):
                if not set(s.get("required",())).issubset(keys): continue
                if sum(lots[k]["qty"] for k in keys)!=p.tonnes: continue
                def blend(field):
                    return sum(lots[k]["qty"]*lots[k][field]
                               for k in keys)/p.tonnes
                material = sum(lots[k]["qty"]*lots[k]["price"] for k in keys)
                haul = sum(round(lots[k]["haul"]*p.freight/100) for k in keys)
                handling = 300*p.tonnes
                cost = material+haul+handling+paid
                upper = blend("upper")
                plan = dict(q={k:lots[k]["qty"] for k in keys},keys=keys,cost=cost,upper=upper,nominal=blend("nominal"),
                            freight=haul,handling=handling,material=material,testing=paid,
                            arrival=elapsed+max(lots[k]["days"] for k in keys))
                (plans if upper<=p.limit+1e-9 and cost<=p.budget else blocked).append(plan)
        return sorted(plans,key=lambda x:x["cost"]), sorted(blocked,key=lambda x:x["cost"]), statuses
    plans, blocked, status = evaluate(s["elapsed"],s["paid"])
    return dict(plans=plans[:10],blocked=blocked[:10])

from copy import deepcopy
from math import ceil
import numpy as np
from scipy.optimize import milp, Bounds, LinearConstraint

MODES = ["Economic","Resilient","Transport"]

def optimal(s, mode=None):
    """Integer tonnes, binary dispatch flags and largest consignment."""
    p = Policy(**s["policy"])
    mode = mode or p.mode
    stock = {k:l for k,l in s["lots"].items() if screen(k,l,p,s["elapsed"])[0]=="Eligible"}
    n = len(stock)
    if not n or not set(s.get("required",())).issubset(stock): return None
    def col(key): return np.array([l[key] for l in stock.values()])
    cap = col("qty")
    minimum = col("minimum") if p.split else cap
    upper = col("upper")
    haul = np.rint(col("haul")*p.freight/100)
    costs = np.r_[col("price")+300,haul,0]
    rows,lo,hi=[],[],[]
    def add(row, lower=-np.inf, higher=np.inf):
        rows.append(row)
        lo.append(lower)
        hi.append(higher)
    add(np.r_[np.ones(n),np.zeros(n+1)],p.tonnes,p.tonnes)
    add(np.r_[upper,np.zeros(n+1)],higher=p.limit*p.tonnes)
    add(costs,higher=p.budget-s["paid"])
    for i,key in enumerate(stock):
        if key in s.get("required",()):
            include=np.zeros(2*n+1)
            include[i]=1
            add(include,lower=1)
        unit=np.zeros(2*n+1)
        unit[i]=1
        unit[n+i]=-cap[i]
        add(unit.copy(),higher=0)
        unit[n+i]=-minimum[i]
        add(unit.copy(),lower=0)
        unit[n+i]=0
        unit[-1]=-1
        add(unit,higher=0)
    # Group multiple lots from the same named supplier for diversification.
    suppliers=[l["name"].strip().casefold() for l in stock.values()]
    for supplier in sorted(set(suppliers)):
        add(np.r_[[int(name==supplier) for name in suppliers],np.zeros(n),-1],higher=0)
    def run(objective):
        result=milp(objective,integrality=1,bounds=Bounds(0,np.r_[cap,np.ones(n),p.tonnes]),
                    constraints=LinearConstraint(np.array(rows),lo,hi),options={"mip_rel_gap":0,"time_limit":4})
        if result.status==2: return None
        if not result.success: raise SolverUnavailable()
        return np.rint(result.x).astype(int)
    if mode!="Economic":
        objective=np.r_[col("km"),np.zeros(n+1)] if mode=="Transport" else np.r_[np.zeros(2*n),1]
        stage=run(objective)
        if stage is None:return None
        add(objective,higher=round(objective@stage))
    x=run(costs)
    if x is None:return None
    q={k:int(v) for k,v in zip(stock,x) if v}
    return dict(keys=list(q),q=q,material=int(col("price")@x[:n]),freight=int(haul@x[n:2*n]),
                handling=p.tonnes*300,testing=s["paid"],cost=int(costs@x)+s["paid"],
                nominal=float(col("nominal")@x[:n]/p.tonnes),
                upper=float(col("upper")@x[:n]/p.tonnes),tkm=int(col("km")@x[:n]),
                share=max(sum(q.get(k,0) for k,name in zip(stock,suppliers) if name==supplier) for supplier in set(suppliers))*100/p.tonnes,arrival=s["elapsed"]+max(stock[k]["days"] for k in q))

def solve(s):
    p=Policy(**s["policy"])
    modes={mode:optimal(s,mode) for mode in MODES}
    base=modes[p.mode]
    stock=s["lots"]
    status={k:screen(k,l,p,s["elapsed"]) for k,l in stock.items()}
    tests=[]
    for k,l in stock.items():
        if status[k][0]!="Eligible" or l["upper"]<=l["nominal"]: continue
        sim=deepcopy(s)
        sim["elapsed"]+=p.wait
        sim["paid"]+=p.fee
        uncertain=optimal(sim)
        sim["lots"][k]["upper"]=l["nominal"]
        yes=optimal(sim)
        sim["lots"][k]["online"]=False
        no=optimal(sim)
        gain=base["cost"]-yes["cost"] if base and yes else None
        threshold=None
        if gain and gain>0 and no and no["cost"]>=base["cost"]:
            threshold=100*(no["cost"]-base["cost"])/(no["cost"]-yes["cost"])
        optimistic=deepcopy(s)
        optimistic["lots"][k]["upper"]=l["nominal"]
        candidate=optimal(optimistic,p.mode)
        bound=None
        if candidate and k in candidate["q"]:
            candidate["upper"]+=(l["upper"]-l["nominal"])*candidate["q"][k]/p.tonnes
            candidate["upper"]=round(candidate["upper"],9)
            if candidate["upper"]>p.limit:
                bound=l["upper"]+(p.limit-candidate["upper"])*p.tonnes/candidate["q"][k]
            else: candidate=None
        else: candidate=None
        tests.append(dict(key=k,uncertain=uncertain,yes=yes,no=no,gain=gain,threshold=threshold,candidate=candidate,bound=bound))
    tests.sort(key=lambda t:t["gain"] if t["gain"] is not None else -1e12,reverse=True)
    plans=[base] if base else []
    blocked=[]
    if not p.split and len(stock)<=12:
        audit=enumerate_whole(s)
        plans+= [a for a in audit["plans"] if a["q"]!=base["q"]][:9] if base else []
        blocked=audit["blocked"]
    return dict(plans=plans,count=len(plans),blocked=blocked,status=status,tests=tests,modes=modes)

def stress(s,r):
    plan=r["plans"][0] if r["plans"] else None
    if not plan:return []
    ordered=sorted(plan["q"],key=plan["q"].get,reverse=True)
    cases=[]
    def record(title,case):
        b=optimal(case)
        cases.append(dict(title=title,plan=b,delta=b["cost"]-plan["cost"] if b else None))
    for n in (1,2):
        if len(ordered)<n:continue
        trial=deepcopy(s)
        for k in ordered[:n]:trial["lots"][k]["online"]=False
        record("Withdraw "+" + ".join(ordered[:n]),trial)
    for key,value,title in [
        ("tonnes",ceil(s["policy"]["tonnes"]*1.2),"Demand +20% · round up"),
        ("limit",max(0,s["policy"]["limit"]-1),"Blend cap −1 point")]:
        if value>500:continue
        trial=deepcopy(s)
        trial["policy"][key]=value
        record(title,trial)
    trial=deepcopy(s)
    for l in trial["lots"].values():l["haul"]=round(l["haul"]*1.3)
    record("Freight +30%",trial)
    trial=deepcopy(s)
    trial["elapsed"]+=2
    record("Two-day delay",trial)
    if r["tests"]:
        t=r["tests"][0]
        b=t["no"]
        cases.append(dict(title="Test "+t["key"]+" fails",plan=b,delta=b["cost"]-plan["cost"] if b else None))
    return cases

def rescue(s,plan):
    """Joint allocation to two other processors. Stock is reserved for the primary plan first."""
    buyers=[("Bhosari pallets",8,7,5),("Talegaon crates",5,9,6)]
    remaining={k:l["qty"]-(plan["q"].get(k,0) if plan else 0) for k,l in s["lots"].items()}
    edges=[]
    for k,l in s["lots"].items():
        if not remaining[k]:continue
        for j,(_,limit,days,_) in enumerate(buyers):
            p=Policy(**{**s["policy"],"days":days})
            if screen(k,l,p,s["elapsed"])[0]=="Eligible" and l["upper"]<=limit:
                edges.append((k,j))
    if not edges:return []
    n=len(edges)
    constraints=[]
    for k,qty in remaining.items():
        constraints.append(LinearConstraint([int(a==k) for a,b in edges]+[0]*n,0,qty))
    for j,buyer in enumerate(buyers):
        constraints.append(LinearConstraint([int(b==j) for a,b in edges]+[0]*n,0,buyer[3]))
    for i,(k,j) in enumerate(edges):
        v=np.zeros(2*n)
        v[i]=1
        v[i+n]=-(s["lots"][k]["minimum"] if s["policy"]["split"] else s["lots"][k]["qty"])
        constraints.append(LinearConstraint(v.copy(),0,np.inf))
        v[i+n]=-remaining[k]
        constraints.append(LinearConstraint(v.copy(),-np.inf,0))
    score=[-1000-int(s["lots"][k]["upper"]>s["policy"]["limit"])*10 for k,j in edges]
    res=milp(np.r_[score,np.ones(n)],integrality=1,bounds=Bounds(0,np.r_[[remaining[k] for k,j in edges],np.ones(n)]),constraints=constraints,options={"time_limit":4})
    if not res.success:raise SolverUnavailable()
    return [dict(key=k,buyer=buyers[j][0],limit=buyers[j][1],qty=round(float(v)),
                 reason="Above primary blend cap alone" if s["lots"][k]["upper"]>s["policy"]["limit"] else "Unallocated supply")
            for (k,j),v in zip(edges,res.x) if v>.5]

class Shock(BaseModel):
    unavailable: list[str] = Field(default_factory=list,max_length=15)
    delay: int = Field(0,ge=0,le=30)
    freight: int = Field(100,ge=0,le=300)
    tonnes: int = Field(ge=1,le=500)

def recovery(state, data):
    shock=Shock(**data)
    trial=deepcopy(state)
    trial['policy'].update(tonnes=shock.tonnes,freight=shock.freight)
    trial['elapsed']+=shock.delay
    for key in shock.unavailable:
        if key in trial['lots']:
            trial['lots'][key]['online']=False
    plan=optimal(trial)
    advice=''
    if not plan:
        trial['policy'].update(budget=100000000,mode='Economic')
        alternative=optimal(trial)
        if alternative:
            advice=f"Minimum additional budget INR {alternative['cost']-state['policy']['budget']:,} for {shock.tonnes} t."
        else:
            p=Policy(**trial['policy'])
            capacity=sum(l['qty'] for k,l in trial['lots'].items() if screen(k,l,p,trial['elapsed'])[0]=='Eligible')
            advice=f"Eligible supply {capacity} t. "
            advice+=f"At least {shock.tonnes-capacity} t missing." if capacity<shock.tonnes else "Check lot sizes, minimum orders and blend compatibility."
    return dict(plan=plan,advice=advice)
