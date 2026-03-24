import React, { useState, useRef } from "react";
import axios from "axios";
import "./App.css";

const riceInfo = {
  bacterial_leaf_blight: "Caused by Xanthomonas oryzae. Yellow-white lesions from leaf tips. Spreads in humid conditions.",
  brown_spot: "Caused by Cochliobolus miyabeanus. Oval brown spots with yellow halos. Linked to nutrient deficiency.",
  healthy: "No disease detected. Your rice leaf looks perfectly healthy!",
  leaf_blast: "Caused by Magnaporthe oryzae. Diamond-shaped grey lesions. One of the most destructive rice diseases.",
  leaf_scald: "Caused by Monographella albescens. Tan lesions with dark zigzag borders along leaf edges.",
  narrow_brown_spot: "Caused by Cercospora janseana. Narrow brown streaks on leaves. Manageable with fungicide.",
  neck_blast: "Caused by Magnaporthe oryzae. Attacks panicle neck causing grain sterility.",
  rice_hispa: "Caused by Dicladispa armigera beetle. White streaks as larvae mine leaf tissue.",
  sheath_blight: "Caused by Rhizoctonia solani. Oval lesions on sheath spreading upward.",
  tungro: "Caused by two viruses via green leafhopper. Plants turn yellow-orange and stay stunted.",
};

const wheatInfo = {
  Aphid: "Small sap-sucking insects causing yellowing and stunted growth. Spread quickly in dry conditions.",
  "Black Rust": "Caused by Puccinia graminis. Dark reddish-brown pustules on stems and leaves. Highly destructive.",
  Blast: "Caused by Magnaporthe oryzae triticum. Affects heads causing grain sterility. Favored by humid weather.",
  "Brown Rust": "Caused by Puccinia triticina. Orange-brown pustules on upper leaf surface. Very common worldwide.",
  "Common Root Rot": "Caused by Bipolaris sorokiniana. Browning of roots and crown. Leads to premature death.",
  "Fusarium Head Blight": "Caused by Fusarium spp. Bleached spikelets with pink mold. Produces mycotoxins in grain.",
  Healthy: "No disease detected. Your wheat plant looks perfectly healthy!",
  "Leaf Blight": "Caused by Alternaria triticina. Brown irregular lesions on leaves. Reduces photosynthesis.",
  Mildew: "Caused by Blumeria graminis. White powdery coating on leaves. Thrives in cool humid weather.",
  Mite: "Spider mites cause silvery stippling on leaves. Severe infestations lead to leaf death.",
  Septoria: "Caused by Zymoseptoria tritici. Brown blotches with black dots. Major yield loss disease.",
  Smut: "Caused by Tilletia spp. Replaces grain with black spore masses. Seed-borne disease.",
  "Stem fly": "Larvae bore into stems causing dead hearts and whiteheads. Common in early season.",
  "Tan spot": "Caused by Pyrenophora tritici-repentis. Tan lesions with yellow halo. Stubble-borne disease.",
  "Yellow Rust": "Caused by Puccinia striiformis. Yellow stripe of pustules on leaves. Spreads in cool weather.",
};

const cropConfig = {
  rice: { label: "Rice", emoji: "🌾", color: "#c8a96e", classes: 10 },
  wheat: { label: "Wheat", emoji: "🌿", color: "#7ec88a", classes: 15 },
};

export default function App() {
  const [crop, setCrop] = useState("rice");
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef();

  const accent = cropConfig[crop].color;

  const handleFile = (file) => {
    if (!file) return;
    setImage(file);
    setPreview(URL.createObjectURL(file));
    setResult(null);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const handlePredict = async () => {
    if (!image) return;
    setLoading(true);
    setResult(null);
    const formData = new FormData();

    try {
      let data;
      if (crop === "wheat") {
        formData.append("image", image);
        const res = await axios.post("http://127.0.0.1:8001/predict", formData);
        const d = res.data;
        const conf = Math.round(d.confidence * 100 * 100) / 100;
        const cls = d.predicted_class;
        const status = cls === "Healthy" ? "healthy" : conf < 75 ? "warning" : "disease";
        data = {
          prediction: cls,
          confidence: conf,
          top3: (d.top_predictions || []).map(p => ({
            name: p.class,
            confidence: Math.round(p.confidence * 100 * 100) / 100
          })),
          status: status
        };
      } else {
        formData.append("file", image);
        const res = await axios.post("http://127.0.0.1:8000/predict", formData);
        data = res.data;
      }
      setResult(data);
    } catch {
      setResult({ prediction: "Server Error", confidence: 0, top3: [], status: "invalid" });
    }
    setLoading(false);
  };

  const getInfo = () => {
    if (!result) return "";
    const infoMap = crop === "rice" ? riceInfo : wheatInfo;
    return infoMap[result.prediction] || "";
  };

  const statusColor = {
    healthy: "#7ec88a",
    disease: "#e07060",
    warning: "#d4a04a",
    invalid: "#cc6060",
  };

  const resultColor = result ? (statusColor[result.status] || accent) : accent;

  return (
    <div className="app">
      <div className="bg-grid" />

      <header className="header">
        <div className="header-icon">🌱</div>
        <h1 className="title">Crop Disease <span style={{ color: accent }}>AI</span></h1>
        <p className="subtitle">Select crop type, upload an image, get instant AI diagnosis</p>
      </header>

      <div className="crop-toggle">
        {Object.entries(cropConfig).map(([key, cfg]) => (
          <button
            key={key}
            className={`crop-btn ${crop === key ? "active" : ""}`}
            style={crop === key ? { borderColor: cfg.color, color: cfg.color, background: `${cfg.color}15` } : {}}
            onClick={() => { setCrop(key); setResult(null); setImage(null); setPreview(null); }}
          >
            <span>{cfg.emoji}</span>
            <span>{cfg.label}</span>
            <span className="crop-badge">{cfg.classes} classes</span>
          </button>
        ))}
      </div>

      <main className="main">
        <div
          className={`upload-box ${dragOver ? "drag-active" : ""} ${preview ? "has-preview" : ""}`}
          style={dragOver ? { borderColor: accent } : {}}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => !preview && fileRef.current.click()}
        >
          <input type="file" accept="image/*" ref={fileRef}
            style={{ display: "none" }}
            onChange={(e) => handleFile(e.target.files[0])}
          />
          {preview ? (
            <div className="preview-wrap">
              <img src={preview} alt="Preview" className="preview-img" />
              <button className="change-btn"
                onClick={(e) => { e.stopPropagation(); fileRef.current.click(); }}>
                ↺ Change Image
              </button>
            </div>
          ) : (
            <div className="upload-placeholder">
              <div className="upload-icon-wrap" style={{ borderColor: `${accent}40` }}>
                <span className="upload-icon">{cropConfig[crop].emoji}</span>
              </div>
              <p className="upload-title">Drop your {cropConfig[crop].label.toLowerCase()} image here</p>
              <p className="upload-hint">or click to browse · JPG, PNG supported</p>
            </div>
          )}
        </div>

        <button
          className={`analyze-btn ${loading ? "loading" : ""}`}
          style={image && !loading ? { background: accent, color: "#0c0b09" } : {}}
          onClick={handlePredict}
          disabled={!image || loading}
        >
          {loading ? (
            <span className="btn-inner"><span className="spinner" /> Analyzing...</span>
          ) : (
            <span className="btn-inner"><span>🔬</span> Analyze {cropConfig[crop].label}</span>
          )}
        </button>

        {result && (
          <div className="result-card" style={{ borderTopColor: resultColor }}>
            <div className="result-top">
              <div className="result-label">DIAGNOSIS RESULT · {cropConfig[crop].label.toUpperCase()}</div>
              <div className="result-badge" style={{
                background: `${resultColor}18`,
                color: resultColor,
                border: `1px solid ${resultColor}30`
              }}>
                {result.status === "healthy" && "✓ Healthy"}
                {result.status === "disease" && "⚕ Disease Detected"}
                {result.status === "warning" && "⚡ Low Confidence"}
                {result.status === "invalid" && "✕ Invalid Image"}
              </div>
            </div>

            <div className="result-name" style={{ color: resultColor }}>
              {result.prediction}
            </div>

            {result.confidence > 0 && (
              <div className="confidence-wrap">
                <div className="conf-row">
                  <span className="conf-label">Confidence</span>
                  <span className="conf-val">{result.confidence}%</span>
                </div>
                <div className="conf-track">
                  <div className="conf-fill" style={{
                    width: `${result.confidence}%`,
                    background: resultColor
                  }} />
                </div>
              </div>
            )}

            {getInfo() && <p className="result-info">{getInfo()}</p>}

            {result.status === "invalid" && !getInfo() && (
              <p className="result-info">This does not appear to be a valid crop leaf. Please upload a clear photo.</p>
            )}
            {result.status === "warning" && (
              <p className="result-info">Model confidence is low. Try a clearer, well-lit image for better results.</p>
            )}

            {result.top3 && result.top3.length > 0 && result.status !== "invalid" && (
              <div className="top3-wrap">
                <div className="top3-label">TOP PREDICTIONS</div>
                {result.top3.map((item, i) => (
                  <div key={i} className="top3-item">
                    <span className="top3-rank">#{i + 1}</span>
                    <span className="top3-name">{item.name}</span>
                    <div className="top3-bar-bg">
                      <div className="top3-bar-fill" style={{
                        width: `${item.confidence}%`,
                        background: i === 0 ? resultColor : "#3a3830"
                      }} />
                    </div>
                    <span className="top3-pct">{item.confidence}%</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}