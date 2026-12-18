
const Assignment = require("../models/Assignment");
const User = require("../models/User");
const mongoose = require("mongoose");

// ADMIN: Create and assign an evaluation
exports.createAssignment = async (req, res) => {
    try {
        const {
            title,
            description,
            studentName,
            submissionUrl,
            evaluator,
            dueDate,
            maxScore
        } = req.body;

        if (!title || !description || !studentName || !evaluator) {
            return res.status(400).json({
                message: "Title, description, student name and evaluator are required"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(evaluator)) {
            return res.status(400).json({
                message: "Invalid evaluator ID"
            });
        }

        const assignedEvaluator = await User.findById(evaluator);

        if (!assignedEvaluator || assignedEvaluator.role !== "EVALUATOR") {
            return res.status(400).json({
                message: "Selected evaluator does not exist"
            });
        }

        if (
            maxScore !== undefined &&
            (!Number.isFinite(Number(maxScore)) || Number(maxScore) <= 0)
        ) {
            return res.status(400).json({
                message: "Maximum score must be greater than zero"
            });
        }

        let parsedDueDate = null;

        if (dueDate) {
            parsedDueDate = new Date(dueDate);

            if (Number.isNaN(parsedDueDate.getTime())) {
                return res.status(400).json({
                    message: "Invalid due date"
                });
            }
        }

        const assignment = await Assignment.create({
            title,
            description,
            studentName,
            submissionUrl: submissionUrl || "",
            evaluator,
            createdBy: req.user._id,
            maxScore: maxScore === undefined ? 100 : Number(maxScore),
            dueDate: parsedDueDate
        });

        const result = await Assignment.findById(assignment._id)
            .populate("evaluator", "name email")
            .populate("createdBy", "name email");

        res.status(201).json({
            message: "Assignment created successfully",
            assignment: result
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to create assignment",
            error: error.message
        });
    }
};

// ADMIN: View all assignments
exports.getAllAssignments = async (req, res) => {
    try {
        const assignments = await Assignment.find()
            .populate("evaluator", "name email")
            .populate("createdBy", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json({
            count: assignments.length,
            assignments
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to retrieve assignments",
            error: error.message
        });
    }
};

// EVALUATOR: View assigned assignments
exports.getMyAssignments = async (req, res) => {
    try {
        const assignments = await Assignment.find({
            evaluator: req.user._id
        })
            .populate("createdBy", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json({
            count: assignments.length,
            assignments
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to retrieve assigned work",
            error: error.message
        });
    }
};

// ADMIN or assigned EVALUATOR: View one assignment
exports.getAssignmentById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid assignment ID"
            });
        }

        const assignment = await Assignment.findById(id)
            .populate("evaluator", "name email")
            .populate("createdBy", "name email");

        if (!assignment) {
            return res.status(404).json({
                message: "Assignment not found"
            });
        }

        if (
            req.user.role === "EVALUATOR" &&
            assignment.evaluator._id.toString() !== req.user._id.toString()
        ) {
            return res.status(403).json({
                message: "You are not assigned to this evaluation"
            });
        }

        res.status(200).json({ assignment });

    } catch (error) {
        res.status(500).json({
            message: "Failed to retrieve assignment",
            error: error.message
        });
    }
};

// ADMIN: Update an assignment before evaluation
exports.updateAssignment = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                message: "Invalid assignment ID"
            });
        }

        const assignment = await Assignment.findById(id);

        if (!assignment) {
            return res.status(404).json({
                message: "Assignment not found"
            });
        }

        if (assignment.status === "EVALUATED") {
            return res.status(403).json({
                message: "Evaluated assignments cannot be modified"
            });
        }

        const allowedFields = [
            "title",
            "description",
            "studentName",
            "submissionUrl",
            "dueDate",
            "maxScore"
        ];

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                assignment[field] = req.body[field];
            }
        }

        if (req.body.evaluator !== undefined) {
            if (!mongoose.Types.ObjectId.isValid(req.body.evaluator)) {
                return res.status(400).json({
                    message: "Invalid evaluator ID"
                });
            }

            const newEvaluator = await User.findById(req.body.evaluator);

            if (!newEvaluator || newEvaluator.role !== "EVALUATOR") {
                return res.status(400).json({
                    message: "Selected evaluator does not exist"
                });
            }

            assignment.evaluator = req.body.evaluator;
        }

        if (
            req.body.maxScore !== undefined &&
            (!Number.isFinite(Number(req.body.maxScore)) ||
                Number(req.body.maxScore) <= 0)
        ) {
            return res.status(400).json({
                message: "Maximum score must be greater than zero"
            });
        }

        await assignment.save();

        res.status(200).json({
            message: "Assignment updated successfully",
            assignment
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to update assignment",
            error: error.message
        });
    }
};
// ADMIN: Get all evaluators
exports.getEvaluators = async (req, res) => {
    try {
        const evaluators = await User.find({
            role: "EVALUATOR"
        }).select("name email").sort({ name: 1 });

        res.status(200).json({
            count: evaluators.length,
            evaluators
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to retrieve evaluators",
            error: error.message
        });
    }
};

