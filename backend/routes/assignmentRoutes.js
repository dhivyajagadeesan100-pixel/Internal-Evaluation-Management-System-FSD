
const express = require("express");
const router = express.Router();

const {
    createAssignment,
    getAllAssignments,
    getMyAssignments,
    getAssignmentById,
    updateAssignment,
    getEvaluators
} = require("../controllers/assignmentController");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

// ADMIN: Create assignment
router.post(
    "/",
    protect,
    authorize("ADMIN"),
    createAssignment
);

// ADMIN: View all assignments
router.get(
    "/",
    protect,
    authorize("ADMIN"),
    getAllAssignments
);

// ADMIN: Get all evaluators
// IMPORTANT: This must come before "/:id"
router.get(
    "/evaluators",
    protect,
    authorize("ADMIN"),
    getEvaluators
);

// ADMIN: Update assignment
router.put(
    "/:id",
    protect,
    authorize("ADMIN"),
    updateAssignment
);

// EVALUATOR: View assigned assignments
router.get(
    "/my",
    protect,
    authorize("EVALUATOR"),
    getMyAssignments
);

// View individual assignment
router.get(
    "/:id",
    protect,
    getAssignmentById
);

module.exports = router;
