"""Reproducible single-objective solver benchmark, independent of browser inventory size."""
import json
import platform
from random import Random
from time import perf_counter
import scipy
from engine import seed,optimal

def run():
    out=[]
    for count in (10,100,500,1000):
        r=Random(42)
        s=seed()
        template=s["lots"]["A"]
        s["lots"]={str(i):dict(template,linked=str(i),report="Q-"+str(i),qty=r.randint(2,10),price=r.randint(8000,15000),
                         haul=r.randint(1000,7000),nominal=1,upper=(2 if i%5==0 else r.randint(2,7))) for i in range(count)}
        s["policy"].update(split=True,tonnes=min(500,count),budget=10000000)
        start=perf_counter()
        plan=optimal(s)
        elapsed=perf_counter()-start
        assert plan and sum(plan["q"].values())==s["policy"]["tonnes"] and plan["upper"]<=4.000001
        out.append({"lots":count,"tonnes":s["policy"]["tonnes"],"seconds":round(elapsed,4),
                    "selected":len(plan["q"]),"cost":plan["cost"],"upper":plan["upper"]})
    print(json.dumps(dict(python=platform.python_version(),scipy=scipy.__version__,results=out),indent=2))

if __name__=="__main__":
    run()
