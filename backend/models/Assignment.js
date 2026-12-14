
const mongoose = require("mongoose");

const assignmentSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            required: true,
            trim: true
        },

        studentName: {
            type: String,
            required: true,
            trim: true
        },

        submissionUrl: {
            type: String,
            trim: true,
            default: ""
        },

        evaluator: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        maxScore: {
            type: Number,
            default: 100,
            min: 1
        },

        status: {
            type: String,
            enum: ["ASSIGNED", "EVALUATED"],
            default: "ASSIGNED"
        },

        dueDate: {
            type: Date,
            default: null
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Assignment", assignmentSchema);
