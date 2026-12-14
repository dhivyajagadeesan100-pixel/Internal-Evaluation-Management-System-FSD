
const mongoose = require("mongoose");
const Assignment = require("../models/Assignment");
const Evaluation = require("../models/Evaluation");

// EVALUATOR: Submit a final evaluation
exports.submitEvaluation = async (req, res) => {
    const { assignmentId, score, remarks } = req.body;

    if (!assignmentId || score === undefined || !remarks?.trim()) {
        return res.status(400).json({
            message: "Assignment ID, score and remarks are required"
        });
    }

    if (!mongoose.Types.ObjectId.isValid(assignmentId)) {
        return res.status(400).json({
            message: "Invalid assignment ID"
        });
    }

    const numericScore = Number(score);

    if (!Number.isFinite(numericScore) || numericScore < 0) {
        return res.status(400).json({
            message: "Score must be a valid non-negative number"
        });
    }

    const session = await mongoose.startSession();
    let evaluationId;

    try {
        // Transaction keeps evaluation and assignment status consistent
        await session.withTransaction(async () => {

            const assignment = await Assignment.findOne({
                _id: assignmentId,
                evaluator: req.user._id,
                status: "ASSIGNED"
            }).session(session);

            if (!assignment) {
                const existingAssignment = await Assignment.findOne({
                    _id: assignmentId,
                    evaluator: req.user._id
                }).session(session);

                if (!existingAssignment) {
                    const error = new Error(
                        "Assignment not found or not assigned to you"
                    );
                    error.status = 404;
                    throw error;
                }

                const error = new Error(
                    "This assignment has already been evaluated"
                );
                error.status = 409;
                throw error;
            }

            if (numericScore > assignment.maxScore) {
                const error = new Error(
                    `Score cannot exceed ${assignment.maxScore}`
                );
                error.status = 400;
                throw error;
            }

            const [createdEvaluation] = await Evaluation.create(
                [{
                    assignment: assignment._id,
                    evaluator: req.user._id,
                    score: numericScore,
                    remarks: remarks.trim()
                }],
                { session }
            );

            evaluationId = createdEvaluation._id;

            const updateResult = await Assignment.updateOne(
                {
                    _id: assignment._id,
                    evaluator: req.user._id,
                    status: "ASSIGNED"
                },
                {
                    $set: { status: "EVALUATED" }
                },
                { session }
            );

            if (updateResult.modifiedCount !== 1) {
                const error = new Error(
                    "Assignment could not be finalized"
                );
                error.status = 409;
                throw error;
            }
        });

        const evaluation = await Evaluation.findById(evaluationId)
            .populate("evaluator", "name email")
            .populate("assignment", "title studentName maxScore");

        return res.status(201).json({
            message: "Evaluation submitted successfully. Scores are final.",
            evaluation
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "Evaluation already submitted. It cannot be changed."
            });
        }

        return res.status(error.status || 500).json({
            message: error.status
                ? error.message
                : "Evaluation submission failed",
            error: error.status ? undefined : error.message
        });

    } finally {
        await session.endSession();
    }
};

// ADMIN: View all submitted evaluations
exports.getAllEvaluations = async (req, res) => {
    try {
        const evaluations = await Evaluation.find()
            .populate("evaluator", "name email")
            .populate("assignment", "title studentName maxScore")
            .sort({ submittedAt: -1 });

        res.status(200).json({
            count: evaluations.length,
            evaluations
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to retrieve evaluations",
            error: error.message
        });
    }
};

// EVALUATOR: View own submitted evaluations
exports.getMyEvaluations = async (req, res) => {
    try {
        const evaluations = await Evaluation.find({
            evaluator: req.user._id
        })
            .populate("assignment", "title studentName maxScore")
            .sort({ submittedAt: -1 });

        res.status(200).json({
            count: evaluations.length,
            evaluations
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to retrieve your evaluations",
            error: error.message
        });
    }
};
