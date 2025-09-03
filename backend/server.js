const express = require("express");
const multer = require("multer");
const cors = require("cors");
const path = require("path");

const app = express();
const port = 4000;

app.use(cors());
app.use(express.json());

// Storage for uploaded files
const upload = multer({ dest: path.join(__dirname, "uploads/") });

// Serve uploaded files (so admin can see them)
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Mock DB (in-memory)
let kycRecords = {}; // { id: { document, face, status } }
let nextId = 1;

// Submit KYC
app.post(
  "/kyc/submit",
  upload.fields([{ name: "document" }, { name: "face" }]),
  (req, res) => {
    const id = String(nextId++);
    kycRecords[id] = {
      document: req.files["document"]
        ? req.files["document"][0].filename
        : null,
      face: req.files["face"] ? req.files["face"][0].filename : null,
      status: "pending",
    };
    console.log("New KYC submitted:", id);
    res.json({ kycId: id, status: "pending" });
  }
);

// Check KYC status
app.get("/kyc/status/:id", (req, res) => {
  const record = kycRecords[req.params.id];
  if (!record) {
    return res.status(404).json({ error: "KYC not found" });
  }
  res.json({ status: record.status });
});

// Admin panel with previews
app.get("/admin", (req, res) => {
  let html = "<h2>KYC Admin Panel</h2><ul>";
  for (const [id, record] of Object.entries(kycRecords)) {
    html += `<li style="margin-bottom:15px;">
      <b>ID:</b> ${id} - Status: ${record.status}<br/>
      <b>Document:</b><br/> ${
        record.document
          ? `<img src="/uploads/${record.document}" width="200"/>`
          : "No document"
      }<br/>
      <b>Selfie:</b><br/> ${
        record.face
          ? `<img src="/uploads/${record.face}" width="200"/>`
          : "No selfie"
      }<br/>
      <form style="display:inline" method="POST" action="/admin/approve/${id}">
        <button type="submit">Approve</button>
      </form>
      <form style="display:inline" method="POST" action="/admin/reject/${id}">
        <button type="submit">Reject</button>
      </form>
    </li>`;
  }
  html += "</ul>";
  res.send(html);
});

// Approve KYC
app.post("/admin/approve/:id", (req, res) => {
  if (kycRecords[req.params.id]) {
    kycRecords[req.params.id].status = "approved";
  }
  res.redirect("/admin");
});

// Reject KYC
app.post("/admin/reject/:id", (req, res) => {
  if (kycRecords[req.params.id]) {
    kycRecords[req.params.id].status = "rejected";
  }
  res.redirect("/admin");
});

app.listen(port, () => {
  console.log(`✅ Backend running at http://localhost:${port}`);
  console.log(`🔑 Admin panel: http://localhost:${port}/admin`);
});
