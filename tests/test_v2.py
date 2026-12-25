import unittest
import shutil
from io import BytesIO
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader
from evidence import example,extract,pdfium
from engine import optimal,seed,solve,stress,rescue
from app import transition,pdf

class DecisionTools(unittest.TestCase):
    def test_modes(self):
        s=seed()
        s["policy"]["split"]=True
        r=solve(s)
        a,b,c=r["modes"].values()
        self.assertLess(a["cost"],b["cost"])
        self.assertLess(b["share"],a["share"])
        self.assertLess(c["tkm"],a["tkm"])
        for p in [a,b,c]:
            self.assertEqual(sum(p["q"].values()),10)
            self.assertLessEqual(p["upper"],4)
            self.assertLessEqual(p["cost"],150000)
            self.assertEqual(p["cost"],p["material"]+p["freight"]+p["handling"])

    def test_minimum(self):
        s=seed()
        s["policy"].update(tonnes=1,split=True)
        for l in s["lots"].values():l["minimum"]=2
        self.assertIsNone(optimal(s))
        s["lots"]["A"]["minimum"]=1
        self.assertEqual(optimal(s)["q"],{"A":1})

    def test_split_rfq(self):
        s=seed()
        s["policy"]["split"]=True
        for key in ("quality","buyer","issue"): transition(s,key,{})
        self.assertEqual(s["issued"]["q"]["B"],3)
        doc=pdfium.PdfDocument(pdf(s,"B").body)
        self.assertIn("3 tonnes",doc[0].get_textpage().get_text_range())

    def test_rescue_conservation(self):
        for split in (False,True):
            s=seed()
            s["policy"]["split"]=split
            p=optimal(s)
            matches=rescue(s,p)
            self.assertTrue(matches)
            for k,l in s["lots"].items():
                qty=sum(m["qty"] for m in matches if m["key"]==k)
                self.assertLessEqual(qty+p["q"].get(k,0),l["qty"])
            for m in matches:
                self.assertLessEqual(s["lots"][m["key"]]["upper"],m["limit"])
                self.assertNotIn(m["key"],["F","D","I"])

    def test_shocks(self):
        s=seed()
        cases=stress(s,solve(s))
        self.assertEqual(s,seed())
        self.assertEqual(len(cases),7)
        self.assertTrue(any(not c["plan"] for c in cases))

    def test_pdf(self):
        v=extract(example())["values"]
        self.assertEqual(v["linked"],"K")
        self.assertEqual(v["report"],"QC-421")
        self.assertEqual(v["age"],0)

    @unittest.skipUnless(shutil.which("tesseract"),"Optional Tesseract executable")
    def test_scan(self):
        doc=pdfium.PdfDocument(example())
        image=doc[0].render(scale=2).to_pil()
        out=BytesIO()
        c=canvas.Canvas(out,pagesize=(510,640))
        c.drawImage(ImageReader(image),0,0,width=510,height=640)
        c.save()
        data=extract(out.getvalue())
        self.assertEqual(data["source"],"Tesseract OCR")
        self.assertEqual(data["values"]["linked"],"K")
