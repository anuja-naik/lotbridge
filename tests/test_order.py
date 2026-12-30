import unittest
from fastapi import HTTPException
from app import transition, pdf
from engine import seed, solve

class OrderTests(unittest.TestCase):
    def setUp(self):
        self.s = seed()

    def test_reference(self):
        r = solve(self.s)
        self.assertEqual(r["plans"][0]["cost"],136000)
        self.assertAlmostEqual(r["plans"][0]["upper"],3.2)
        t = r["tests"][0]
        self.assertEqual([t["yes"]["cost"],t["no"]["cost"]],[119000,138000])
        self.assertAlmostEqual(t["threshold"],100*2/19)
        self.assertAlmostEqual(t["bound"],7)
        self.assertEqual(t["candidate"]["upper"],4.4)
        self.assertEqual(t["candidate"]["nominal"],3.6)

    def test_screen(self):
        r = solve(self.s)
        for k,reason in zip("DFHI",["Expired","Review","Late","Excluded"]):
            self.assertEqual(r["status"][k][0],reason)

    def test_budget(self):
        self.s["policy"]["budget"]=135999
        self.assertFalse(solve(self.s)["plans"])

    def test_deadline(self):
        self.s["policy"]["wait"]=5
        self.assertIsNone(solve(self.s)["tests"][0]["yes"])

    def test_inclusive_limit(self):
        self.s["policy"]["limit"]=4.4
        self.assertEqual(solve(self.s)["plans"][0]["cost"],117000)

    def test_shortage(self):
        self.s["policy"]["tonnes"]=100
        self.assertEqual(solve(self.s)["plans"],[])

    def test_invalidation(self):
        transition(self.s,"quality",{})
        transition(self.s,"toggle",{"key":"A"})
        self.assertFalse(self.s["approvals"])
        with self.assertRaises(HTTPException):
            transition(self.s,"issue",{})

    def test_locked(self):
        for a in ["quality","buyer","issue"]:
            transition(self.s,a,{})
        self.assertTrue(pdf(self.s,"A").body.startswith(b"%PDF"))
        for op,data in [("policy",{}),("advance",{"key":"A","target":"Reused"})]:
            with self.assertRaises(HTTPException):
                transition(self.s,op,data)

    def test_independent_bitmask(self):
        # Independent enumeration on the default eligible inventory.
        for q in range(1,25):
            self.s["policy"].update(tonnes=q,budget=500000)
            values=[]
            for mask in range(1,64):
                group=[self.s["lots"][k] for i,k in enumerate("ABCEGJ") if mask & (1<<i)]
                if sum(l["qty"] for l in group)!=q: continue
                if sum(l["qty"]*l["upper"] for l in group)>4*q: continue
                values.append(sum(l["qty"]*(300+l["price"])+l["haul"] for l in group))
            result=solve(self.s)
            self.assertEqual(sorted(values)[:10],[a["cost"] for a in result["plans"]])

    def test_import_review(self):
        import json
        from pathlib import Path
        record=json.loads(Path("examples/report.json").read_text())
        transition(self.s,"add",record)
        self.assertEqual(solve(self.s)["status"]["K"][0],"Review")
        transition(self.s,"review",{"key":"K"})
        self.assertEqual(solve(self.s)["status"]["K"][0],"Eligible")
        with self.assertRaises(HTTPException):
            transition(self.s,"add",record)

    def test_units(self):
        self.s["lots"]["A"]["unit"]="ppm"
        self.assertEqual(solve(self.s)["status"]["A"][0],"Review")

    def test_fee_once(self):
        transition(self.s,"pass",{"key":"B"})
        transition(self.s,"toggle",{"key":"B"})
        self.assertEqual(solve(self.s)["plans"][0]["cost"],138000)
        self.assertEqual(self.s["paid"],2000)
