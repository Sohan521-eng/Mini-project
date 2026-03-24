import io
import numpy as np
from fastapi import FastAPI, File, UploadFile
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from tensorflow import keras
from PIL import Image

app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

print("Loading Wheat model...")
wheat_model = keras.models.load_model(
    r"C:\Users\SOHAN\Downloads\Project dataset\wheat_b3_final.keras"
)
print("Wheat model loaded ✅")

wheat_classes = [
    "Aphid","Black Rust","Blast","Brown Rust","Common Root Rot",
    "Fusarium Head Blight","Healthy","Leaf Blight","Mildew",
    "Mite","Septoria","Smut","Stem fly","Tan spot","Yellow Rust"
]
IMG_SIZE = (224, 224)

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/predict")
async def predict(image: UploadFile = File(...)):
    contents = await image.read()
    try:
        img = Image.open(io.BytesIO(contents)).convert("RGB")
        img = img.resize(IMG_SIZE)
        img_np = np.array(img)
        img_array = np.expand_dims(img_np, axis=0).astype(np.float32)
        pred = wheat_model.predict(img_array)
        confidence = float(np.max(pred))
        predicted_class = wheat_classes[np.argmax(pred)]
        top3_idx = np.argsort(pred[0])[::-1][:3]
        top3 = [{"class": wheat_classes[i], "confidence": round(float(pred[0][i]), 4)} for i in top3_idx]
        if confidence < 0.60:
            return JSONResponse(content={"success":True,"predicted_class":"Invalid Image","confidence":0,"top_predictions":[]})
        return JSONResponse(content={"success":True,"predicted_class":predicted_class,"confidence":round(confidence,4),"top_predictions":top3})
    except Exception as e:
        return JSONResponse(status_code=500, content={"error": str(e)})