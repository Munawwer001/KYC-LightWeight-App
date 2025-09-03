import React, { useState, useEffect, useRef } from "react";

function App() {
  const [language, setLanguage] = useState(null);
  const [document, setDocument] = useState(null);
  const [documentPreview, setDocumentPreview] = useState(null);
  const [face, setFace] = useState(null);
  const [capturedPreview, setCapturedPreview] = useState(null);
  const [consent, setConsent] = useState(false);
  const [kycId, setKycId] = useState(null);
  const [kycStatus, setKycStatus] = useState(null);
  const [error, setError] = useState(null);
  const videoRef = useRef();
  const canvasRef = useRef();

  // Poll backend for status updates
  useEffect(() => {
    if (!kycId) return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`http://localhost:4000/kyc/status/${kycId}`);
        const data = await res.json();
        setKycStatus(data.status);
      } catch (err) {
        console.error("Polling error:", err);
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [kycId]);

  // Start webcam
  useEffect(() => {
    if (videoRef.current) {
      navigator.mediaDevices
        .getUserMedia({ video: true })
        .then((stream) => {
          videoRef.current.srcObject = stream;
        })
        .catch((err) => console.error("Webcam error:", err));
    }
  }, [videoRef]);

  const captureSelfie = () => {
    const ctx = canvasRef.current.getContext("2d");
    ctx.drawImage(videoRef.current, 0, 0, 320, 240);
    canvasRef.current.toBlob((blob) => {
      const file = new File([blob], "selfie.png", { type: "image/png" });
      setFace(file);
      setCapturedPreview(URL.createObjectURL(blob));
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!consent) {
      setError("⚠️ Please give consent before submitting.");
      return;
    }
    if (!document || !face) {
      setError("⚠️ Please upload document and capture selfie.");
      return;
    }

    const formData = new FormData();
    formData.append("document", document);
    formData.append("face", face);

    try {
      const res = await fetch("http://localhost:4000/kyc/submit", {
        method: "POST",
        body: formData,
      });
      const result = await res.json();
      setKycId(result.kycId);
      setKycStatus(result.status);
    } catch (err) {
      console.error(err);
      setError("❌ Something went wrong while submitting KYC.");
    }
  };

  // Govt-style page wrapper
  const PageWrapper = ({ children }) => (
    <div
      style={{
        fontFamily: "Arial, sans-serif",
        background: "#f5f9ff",
        minHeight: "100vh",
      }}
    >
      <header
        style={{ background: "#002f6c", color: "white", padding: "10px" }}
      >
        <h1 style={{ margin: 0, fontSize: "20px" }}>
          {language === "hi"
            ? "भारत सरकार - केवाईसी पोर्टल"
            : "Government of India - KYC Portal"}
        </h1>
      </header>
      <main
        style={{
          maxWidth: "600px",
          margin: "20px auto",
          padding: "20px",
          background: "white",
          border: "1px solid #ccc",
        }}
      >
        {children}
      </main>
    </div>
  );

  // Language selection
  if (!language) {
    return (
      <PageWrapper>
        <h2>Select Language / भाषा चुनें</h2>
        <button
          onClick={() => setLanguage("en")}
          style={{ marginRight: "10px" }}
        >
          English
        </button>
        <button onClick={() => setLanguage("hi")}>हिंदी</button>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      {/* Change Language */}
      <button
        onClick={() => setLanguage(null)}
        style={{ float: "right", marginBottom: "10px" }}
      >
        🌐 {language === "en" ? "Change Language" : "भाषा बदलें"}
      </button>

      <h2>{language === "en" ? "KYC Verification" : "केवाईसी सत्यापन"}</h2>

      {kycId ? (
        <div>
          <p>
            {language === "en"
              ? `Your KYC status: ${kycStatus}`
              : `आपकी केवाईसी स्थिति: ${kycStatus}`}
          </p>
          {kycStatus === "pending" && (
            <p>
              ⏳{" "}
              {language === "en"
                ? "Waiting for admin approval..."
                : "व्यवस्थापक की मंजूरी की प्रतीक्षा..."}
            </p>
          )}
          {kycStatus === "approved" && (
            <p style={{ color: "green" }}>
              ✅ {language === "en" ? "KYC Successfully Done!" : "केवाईसी सफल!"}
            </p>
          )}
          {kycStatus === "rejected" && (
            <p style={{ color: "red" }}>
              ❌{" "}
              {language === "en"
                ? "KYC Rejected. Please try again."
                : "केवाईसी अस्वीकृत। पुनः प्रयास करें।"}
            </p>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          {/* Upload Document */}
          <div style={{ marginBottom: "15px" }}>
            <label>
              {language === "en" ? "Upload Document:" : "दस्तावेज़ अपलोड करें:"}
            </label>
            <br />
            <input
              type="file"
              accept="image/*,.pdf"
              onChange={(e) => {
                const file = e.target.files[0];
                if (file) {
                  setDocument(file);
                  setDocumentPreview(URL.createObjectURL(file));
                }
              }}
            />
            {document && (
              <div style={{ marginTop: "10px" }}>
                <p>
                  📄 <b>{document.name}</b> ({Math.round(document.size / 1024)}{" "}
                  KB)
                </p>
                {documentPreview && (
                  <img
                    src={documentPreview}
                    alt="Document Preview"
                    width="200"
                    style={{ border: "1px solid #ccc" }}
                  />
                )}
              </div>
            )}
          </div>

          {/* Capture Selfie */}
          <div style={{ marginBottom: "15px" }}>
            <label>
              {language === "en" ? "Capture Selfie:" : "सेल्फी कैप्चर करें:"}
            </label>
            <br />
            {!capturedPreview ? (
              <>
                <video
                  ref={videoRef}
                  width="320"
                  height="240"
                  autoPlay
                  style={{ border: "1px solid #ccc" }}
                ></video>
                <br />
                <button
                  type="button"
                  onClick={captureSelfie}
                  style={{ marginTop: "5px" }}
                >
                  {language === "en" ? "Capture" : "कैप्चर करें"}
                </button>
              </>
            ) : (
              <>
                <img
                  src={capturedPreview}
                  alt="Selfie Preview"
                  width="200"
                  style={{ border: "1px solid #ccc" }}
                />
                <br />
                <button
                  type="button"
                  onClick={() => {
                    setFace(null);
                    setCapturedPreview(null);
                    // Restart webcam
                    navigator.mediaDevices
                      .getUserMedia({ video: true })
                      .then((stream) => {
                        if (videoRef.current) {
                          videoRef.current.srcObject = stream;
                        }
                      })
                      .catch((err) =>
                        console.error("Webcam restart error:", err)
                      );
                  }}
                  style={{ marginTop: "5px" }}
                >
                  {language === "en" ? "Retake" : "पुनः लें"}
                </button>
              </>
            )}
            <canvas
              ref={canvasRef}
              width="320"
              height="240"
              style={{ display: "none" }}
            ></canvas>
          </div>

          {/* Consent */}
          <div style={{ marginBottom: "15px" }}>
            <label>
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
              {language === "en"
                ? " I consent to share my data for KYC verification."
                : " मैं केवाईसी सत्यापन के लिए सहमति देता/देती हूँ।"}
            </label>
          </div>

          {error && <p style={{ color: "red" }}>{error}</p>}
          <button
            type="submit"
            style={{
              background: "#002f6c",
              color: "white",
              padding: "10px 20px",
            }}
          >
            {language === "en" ? "Submit KYC" : "केवाईसी सबमिट करें"}
          </button>
        </form>
      )}
    </PageWrapper>
  );
}

export default App;
