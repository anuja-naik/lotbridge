"""Extract the first page of a small structured report. No server file storage."""
import hashlib
import re
import subprocess
import threading
import io
from datetime import date
import pypdfium2 as pdfium
from reportlab.pdfgen import canvas

guard=threading.Lock()
labels={"report":"Report ID","linked":"Lot ID","lab":"Laboratory","material":"Material",
        "date":"Test date","method":"Method","unit":"Unit","nominal":"Nominal","upper":"Upper bound"}

def example():
    stream=io.BytesIO()
    c=canvas.Canvas(stream,pagesize=(510,640))
    c.setFillColorRGB(.03,.23,.21)
    c.rect(0,525,510,115,fill=1,stroke=0)
    c.setFillColorRGB(1,1,1)
    c.setFont("Helvetica-Bold",20)
    c.drawString(34,583,"Material analysis   /   QC-421")
    c.setFont("Helvetica",11)
    c.drawString(34,554,"SIMULATED REPORT     |     PUNE     |     PP REGRIND")
    c.setFillColorRGB(.06,.24,.21)
    c.setFont("Helvetica",14)
    for i,(label,value) in enumerate(zip(labels.values(),
        ["QC-421","K","Riverbend Materials Lab","PP regrind",date.today().isoformat(),"M1","mass%","4.5","5"])):
        c.drawString(34,479-i*43,label+": "+value)
    c.setFont("Helvetica",10)
    c.drawString(34,45,"Synthetic training example. No certification or safety claim.")
    c.save()
    return stream.getvalue()

def extract(data):
    with guard:
        doc=pdfium.PdfDocument(data)
        try:
            page=doc[0]
            text=page.get_textpage().get_text_range()
            source="PDF text"
            if len(text.strip())<30:
                source="Tesseract OCR"
                image=page.render(scale=min(3,2050/max(page.get_size()))).to_pil()
                output=io.BytesIO()
                image.save(output,format="PNG")
                text=subprocess.run(["tesseract","stdin","stdout","--psm","6"],
                    input=output.getvalue(),capture_output=True,timeout=12,check=True).stdout.decode()
        finally:
            doc.close()
    values={"fingerprint":hashlib.sha256(data).hexdigest()}
    for key,label in labels.items():
        m=re.search(r"^\s*"+label+r"[ \t]*[:=][ \t]*([^\r\n]+)",text,re.I|re.M)
        values[key]=m.group(1).strip()[:70] if m else ""
    try:
        values["age"]=(date.today()-date.fromisoformat(values["date"])).days
    except ValueError:
        values["age"]=""
    return dict(values=values,source=source,labels=labels)
