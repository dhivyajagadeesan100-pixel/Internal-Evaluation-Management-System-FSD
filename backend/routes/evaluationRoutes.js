
const express = require("express");
const router = express.Router();

const {
    submitEvaluation,
    getAllEvaluations,
    getMyEvaluations
} = require("../controllers/evaluationController");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

// ADMIN: View all evaluations
router.get(
    "/",
    protect,
    authorize("ADMIN"),
    getAllEvaluations
);

// EVALUATOR: View own evaluations
router.get(
    "/my",
    protect,
    authorize("EVALUATOR"),
    getMyEvaluations
);

// EVALUATOR: Submit final evaluation
router.post(
    "/",
    protect,
    authorize("EVALUATOR"),
    submitEvaluation
);

module.exports = router;
