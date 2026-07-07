const mongoose = require('mongoose');

const mockQuestionResponseSchema = new mongoose.Schema({
    questionType: {
        type: String,
        enum: [ 'technical', 'behavioral' ],
        required: true
    },
    question: {
        type: String,
        required: true
    },
    intention: {
        type: String,
        required: true
    },
    modelAnswer: {
        type: String,
        required: true
    },
    userAnswer: {
        type: String,
        required: true
    },
    score: {
        type: Number,
        min: 1,
        max: 10,
        required: true
    },
    feedback: {
        type: String,
        required: true
    },
    improvedAnswer: {
        type: String,
        required: true
    }
}, {
    _id: false
});

const mockInterviewSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "users",
        required: true
    },
    report: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "InterviewReport",
        required: true
    },
    status: {
        type: String,
        enum: [ 'in_progress', 'completed' ],
        default: 'in_progress'
    },
    responses: [ mockQuestionResponseSchema ],
    overallScore: {
        type: Number,
        min: 0,
        max: 100,
        default: 0
    },
    overallFeedback: {
        type: String
    }
}, {
    timestamps: true
});

const MockInterviewModel = mongoose.model("MockInterview", mockInterviewSchema);

module.exports = MockInterviewModel;
