"""
Optional local Tier-2 AI background-removal microservice for KalaSetu using rembg (U2-Net / BiRefNet).
Install (recommended Python 3.11/3.12):
    pip install rembg onnxruntime fastapi uvicorn python-multipart pillow
Run:
    uvicorn scripts.rembg_server:app --host 127.0.0.1 --port 8090
Then set in backend/.env:
    BG_REMOVAL_URL=http://127.0.0.1:8090/remove-bg
"""
import io
from fastapi import FastAPI, File, UploadFile
from fastapi.responses import Response
from rembg import remove

app = FastAPI(title="KalaSetu Local rembg Service")


@app.get("/health")
def health():
    return {"ok": True, "engine": "rembg"}


@app.post("/remove-bg")
async def remove_bg(file: UploadFile = File(...)):
    raw = await file.read()
    output_png = remove(raw)
    return Response(content=output_png, media_type="image/png")
