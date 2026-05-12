const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/verifyToken");
const { admin, db } = require("../firebaseAdmin");

// Apply verifyToken middleware to all routes in this router
router.use(verifyToken);

// GET /api/reports - Get reports based on user role
router.get("/", async (req, res) => {
  try {
    const userRole = req.user.role;
    let reportsQuery;

    if (userRole === "lecturer") {
      // Lecturers see only their reports
      reportsQuery = db
        .collection("reports")
        .where("lecturerUID", "==", req.user.uid);
    } else if (userRole === "prl" || userRole === "pl") {
      // PRL and PL see all reports
      reportsQuery = db.collection("reports");
    } else {
      // Other roles (students) get empty array or handle as needed
      return res.status(403).json({ error: "Access denied" });
    }

    const snapshot = await reportsQuery.get();
    const reports = [];

    snapshot.forEach((doc) => {
      reports.push({
        id: doc.id,
        ...doc.data(),
      });
    });

    res.json(reports);
  } catch (error) {
    console.error("Error fetching reports:", error);
    res.status(500).json({ error: "Failed to fetch reports" });
  }
});

// POST /api/reports - Create a new report
router.post("/", async (req, res) => {
  try {
    const reportData = {
      ...req.body,
      createdBy: req.user.uid,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    const docRef = await db.collection("reports").add(reportData);

    res.status(201).json({
      id: docRef.id,
      message: "Report created successfully",
    });
  } catch (error) {
    console.error("Error creating report:", error);
    res.status(500).json({ error: "Failed to create report" });
  }
});

module.exports = router;
