
const mongoose = require("mongoose");

const evaluationSchema = new mongoose.Schema(
    {
        assignment: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Assignment",
            required: true,
            unique: true,
            immutable: true
        },

        evaluator: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            immutable: true
        },

        score: {
            type: Number,
            required: true,
            min: 0,
            immutable: true
        },

        remarks: {
            type: String,
            required: true,
            trim: true,
            immutable: true
        },

        submittedAt: {
            type: Date,
            default: Date.now,
            immutable: true
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Evaluation", evaluationSchema);
