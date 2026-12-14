
const express = require("express");

const router = express.Router();

const {
    createAssignment,
    getAllAssignments,
    getMyAssignments,
    getAssignmentById,
    updateAssignment
} = require("../controllers/assignmentController");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

// ADMIN routes
router.post(
    "/",
    protect,
    authorize("ADMIN"),
    createAssignment
);

router.get(
    "/",
    protect,
    authorize("ADMIN"),
    getAllAssignments
);

router.put(
    "/:id",
    protect,
    authorize("ADMIN"),
    updateAssignment
);

// EVALUATOR route
router.get(
    "/my",
    protect,
    authorize("EVALUATOR"),
    getMyAssignments
);

// View an individual assignment
router.get(
    "/:id",
    protect,
    getAssignmentById
);

module.exports = router;
