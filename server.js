require("dotenv").config();

const express    = require("express");
const mongoose   = require("mongoose");
const cors       = require("cors");
const multer     = require("multer");
const path       = require("path");
const bcrypt     = require("bcrypt");
const jwt        = require("jsonwebtoken");
const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");

const Material = require("./models/Material");
const User     = require("./models/User");

const app = express();

// ================= CORS (FIXED FOR NETLIFY) =================
app.use(cors({
  origin: "*",
  methods: ["GET", "POST", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json());

// ================= CLOUDINARY =================
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// ================= FILE UPLOAD =================
const cloudStorage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => {

    let resourceType = "raw";

    if (file.mimetype.startsWith("image/")) {
      resourceType = "image";
    }

    return {
      folder: "study-material-manager",
      resource_type: resourceType,
      flags: "attachment:false"
    };
  }
});

const upload = multer({ storage: cloudStorage });
console.log("🌥 Using Cloudinary storage");

// ================= STATIC FRONTEND (OPTIONAL) =================
app.use(express.static(path.join(__dirname, "frontend")));

// ================= DATABASE =================
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected ✅"))
  .catch(err => console.error("MongoDB Error:", err));

// ================= AUTH =================
const verifyToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];

  if (!authHeader) {
    return res.status(401).json({ message: "Access denied ❌" });
  }

  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7)
    : authHeader;

  try {
    const verified = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { userId: verified.userId.toString() };
    next();
  } catch {
    return res.status(401).json({ message: "Invalid token ❌" });
  }
};

// ================= ROUTES =================

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// GET MATERIALS
app.get("/materials", verifyToken, async (req, res) => {
  try {
    const materials = await Material.find({ userId: req.user.userId });
    res.json(materials);
  } catch {
    res.status(500).json({ message: "Error fetching materials ❌" });
  }
});

// CREATE FOLDER
app.post("/create-folder", verifyToken, async (req, res) => {
  try {
    const { folder } = req.body;

    if (!folder || !folder.trim()) {
      return res.status(400).json({ message: "Folder name required ❌" });
    }

    const exists = await Material.findOne({
      folder: folder.trim(),
      userId: req.user.userId,
      fileUrl: ""
    });

    if (exists) {
      return res.status(409).json({ message: "Folder already exists ⚠️" });
    }

    await new Material({
      title: "folder",
      subject: "folder",
      folder: folder.trim(),
      fileUrl: "",
      userId: req.user.userId
    }).save();

    res.json({ message: "Folder created ✅" });

  } catch {
    res.status(500).json({ message: "Error creating folder ❌" });
  }
});

// UPLOAD FILE
app.post("/upload", verifyToken, upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded ❌" });
    }

    const { title, subject, folder } = req.body;

    if (!title || !subject) {
      return res.status(400).json({ message: "Title and subject required ❌" });
    }

    await new Material({
      title: title.trim(),
      subject: subject.trim(),
      folder: (folder || "General").trim(),
      fileUrl: req.file.path,
      userId: req.user.userId
    }).save();

    res.json({ message: "File uploaded successfully ✅" });

  } catch {
    res.status(500).json({ message: "Upload failed ❌" });
  }
});

// DELETE MATERIAL
app.delete("/materials/:id", verifyToken, async (req, res) => {
  try {
    const material = await Material.findById(req.params.id);

    if (!material) {
      return res.status(404).json({ message: "Not found ❌" });
    }

    if (material.userId.toString() !== req.user.userId) {
      return res.status(403).json({ message: "Unauthorized ❌" });
    }

    if (material.fileUrl.includes("cloudinary.com")) {
      try {
        const parts = material.fileUrl.split("/");
        const file  = parts.pop();
        const folder = parts.pop();
        const pubId = `${folder}/${file.split(".")[0]}`;

        await cloudinary.uploader.destroy(pubId, { resource_type: "raw" });
      } catch {}
    }

    await Material.findByIdAndDelete(req.params.id);

    res.json({ message: "Deleted successfully ✅" });

  } catch {
    res.status(500).json({ message: "Delete failed ❌" });
  }
});

// SIGNUP
app.post("/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "All fields required ❌" });
    }

    const exists = await User.findOne({ email });
    if (exists) {
      return res.status(409).json({ message: "Email exists ⚠️" });
    }

    const hashed = await bcrypt.hash(password, 10);
    await new User({ name, email, password: hashed }).save();

    res.json({ message: "Signup successful ✅" });

  } catch {
    res.status(500).json({ message: "Signup error ❌" });
  }
});

// LOGIN
app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found ❌" });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ message: "Wrong password ❌" });

    const token = jwt.sign(
      { userId: user._id.toString() },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      message: "Login successful ✅",
      token,
      name: user.name,
      email: user.email
    });

  } catch {
    res.status(500).json({ message: "Login error ❌" });
  }
});

// ================= START =================
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT} 🚀`);
});