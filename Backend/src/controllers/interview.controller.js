const pdfParse = require("pdf-parse");
const { generateInterviewReport, evaluateMockAnswer, generateResumeHtml, generateResumePdf }=require("../services/ai.service");
const interviewReportmodel=require("../models/interviewReport.model");
const MockInterviewModel = require("../models/mockInterview.model");

async function generateInterviewReportController(req, res) {
    try {
        const { jobDescription, selfDescription = "", resume: resumeFromBody = "" } = req.body;

        let resumeContent = "";

        // If a file is uploaded, parse it and normalize to plain text only.
        if (req.file?.buffer) {
            const parsedResume = await (new pdfParse.PDFParse(Uint8Array.from(req.file.buffer))).getText();
            if (typeof parsedResume === "string") {
                resumeContent = parsedResume;
            } else if (parsedResume && typeof parsedResume.text === "string") {
                resumeContent = parsedResume.text;
            }
        }

        // Helpful for Postman/manual testing where resume can be provided directly in JSON body.
        if (!resumeContent && typeof resumeFromBody === "string") {
            resumeContent = resumeFromBody;
        }

        if (!jobDescription || typeof jobDescription !== "string") {
            return res.status(400).json({ message: "jobDescription is required" });
        }

        if (!resumeContent && !selfDescription) {
            return res.status(400).json({ message: "Either resume file/text or selfDescription is required" });
        }

        const interviewReportByAi = await generateInterviewReport({
            resume: resumeContent,
            jobDescription,
            selfDescription,
        });

        const interviewReport = await interviewReportmodel.create({
            user: req.user.id,
            resume: resumeContent,
            jobDescription,
            selfDescription,
            ...interviewReportByAi,
        });

        res.status(200).json({
            message: "Interview report generated successfully",
            interviewReport,
        });
    } catch (error) {
        console.error("Error generating report:", error);
        res.status(500).json({ message: "Error generating interview report", error: error.message });
    }
}

async function generateResumePdfController(req, res) {
    try {
        const { jobDescription, selfDescription = "", resume: resumeFromBody = "" } = req.body;

        let resumeContent = "";

        if (req.file?.buffer) {
            const parsedResume = await (new pdfParse.PDFParse(Uint8Array.from(req.file.buffer))).getText();
            if (typeof parsedResume === "string") {
                resumeContent = parsedResume;
            } else if (parsedResume && typeof parsedResume.text === "string") {
                resumeContent = parsedResume.text;
            }
        }

        if (!resumeContent && typeof resumeFromBody === "string") {
            resumeContent = resumeFromBody;
        }

        if (!jobDescription || typeof jobDescription !== "string") {
            return res.status(400).json({ message: "jobDescription is required" });
        }

        if (!resumeContent && !selfDescription) {
            return res.status(400).json({ message: "Either resume file/text or selfDescription is required" });
        }

        console.log("Generating tailored resume PDF...");
        const pdfBuffer = await generateResumePdf({
            resume: resumeContent,
            jobDescription,
            selfDescription,
        });

        if (!pdfBuffer || pdfBuffer.length === 0) {
            return res.status(500).json({ message: "Error: PDF buffer is empty" });
        }

        res.set({
            'Content-Type': 'application/pdf',
            'Content-Disposition': 'attachment; filename="tailored-resume.pdf"',
            'Content-Length': pdfBuffer.length
        });

        res.send(pdfBuffer);
    } catch (error) {
        console.error("Error generating resume PDF:", error);
        res.status(500).json({ 
            message: "Error generating resume PDF", 
            error: error.message 
        });
    }
}

async function generateResumeHtmlController(req, res) {
    try {
        const { jobDescription, selfDescription = "", resume: resumeFromBody = "" } = req.body;

        let resumeContent = "";

        if (req.file?.buffer) {
            const parsedResume = await (new pdfParse.PDFParse(Uint8Array.from(req.file.buffer))).getText();
            if (typeof parsedResume === "string") {
                resumeContent = parsedResume;
            } else if (parsedResume && typeof parsedResume.text === "string") {
                resumeContent = parsedResume.text;
            }
        }

        if (!resumeContent && typeof resumeFromBody === "string") {
            resumeContent = resumeFromBody;
        }

        if (!jobDescription || typeof jobDescription !== "string") {
            return res.status(400).json({ message: "jobDescription is required" });
        }

        if (!resumeContent && !selfDescription) {
            return res.status(400).json({ message: "Either resume file/text or selfDescription is required" });
        }

        console.log("Generating tailored resume HTML...");
        const result = await generateResumeHtml({
            resume: resumeContent,
            jobDescription,
            selfDescription,
        });

        res.status(200).json({
            message: "Resume HTML generated successfully",
            html: result.html
        });
    } catch (error) {
        console.error("Error generating resume HTML:", error);
        res.status(500).json({ 
            message: "Error generating resume HTML", 
            error: error.message 
        });
    }
}

// Get all reports for the logged in user
async function getAllReportsController(req, res) {
    try {
        const reports = await interviewReportmodel.find({ user: req.user.id }).sort({ createdAt: -1 });
        res.status(200).json({
            message: "Reports fetched successfully",
            reports
        });
    } catch (error) {
        console.error("Error fetching reports:", error);
        res.status(500).json({ message: "Error fetching reports", error: error.message });
    }
}

// Get a specific report by ID
async function getReportByIdController(req, res) {
    try {
        const { interviewId } = req.params;
        const report = await interviewReportmodel.findOne({ _id: interviewId, user: req.user.id });
        if (!report) {
            return res.status(404).json({ message: "Report not found" });
        }
        res.status(200).json({
            message: "Report fetched successfully",
            report
        });
    } catch (error) {
        console.error("Error fetching report:", error);
        res.status(500).json({ message: "Error fetching report", error: error.message });
    }
}

// Start mock interview
async function startMockInterviewController(req, res) {
    try {
        const { reportId } = req.body;
        if (!reportId) {
            return res.status(400).json({ message: "reportId is required" });
        }

        const report = await interviewReportmodel.findOne({ _id: reportId, user: req.user.id });
        if (!report) {
            return res.status(404).json({ message: "Interview report not found" });
        }

        // Create new mock interview
        const mockInterview = await MockInterviewModel.create({
            user: req.user.id,
            report: reportId,
            status: "in_progress",
            responses: []
        });

        res.status(201).json({
            message: "Mock interview session started",
            mockInterview
        });
    } catch (error) {
        console.error("Error starting mock interview:", error);
        res.status(500).json({ message: "Error starting mock interview", error: error.message });
    }
}

// Submit mock answer and get evaluation
async function submitMockAnswerController(req, res) {
    try {
        const { mockId, questionType, question, intention, modelAnswer, userAnswer } = req.body;

        if (!mockId || !question || !userAnswer) {
            return res.status(400).json({ message: "mockId, question, and userAnswer are required" });
        }

        const mockInterview = await MockInterviewModel.findOne({ _id: mockId, user: req.user.id });
        if (!mockInterview) {
            return res.status(404).json({ message: "Mock interview session not found" });
        }

        if (mockInterview.status === "completed") {
            return res.status(400).json({ message: "This mock interview session is already completed" });
        }

        console.log("Evaluating mock answer via AI...");
        const evaluation = await evaluateMockAnswer({
            question,
            intention: intention || "",
            modelAnswer: modelAnswer || "",
            userAnswer
        });

        // Add response to the list
        mockInterview.responses.push({
            questionType: questionType || "technical",
            question,
            intention: intention || "",
            modelAnswer: modelAnswer || "",
            userAnswer,
            score: evaluation.score,
            feedback: evaluation.feedback,
            improvedAnswer: evaluation.improvedAnswer
        });

        await mockInterview.save();

        res.status(200).json({
            message: "Answer evaluated successfully",
            evaluation,
            mockInterview
        });
    } catch (error) {
        console.error("Error submitting mock answer:", error);
        res.status(500).json({ message: "Error evaluating answer", error: error.message });
    }
}

// Complete mock interview
async function completeMockInterviewController(req, res) {
    try {
        const { mockId } = req.body;

        if (!mockId) {
            return res.status(400).json({ message: "mockId is required" });
        }

        const mockInterview = await MockInterviewModel.findOne({ _id: mockId, user: req.user.id });
        if (!mockInterview) {
            return res.status(404).json({ message: "Mock interview session not found" });
        }

        if (mockInterview.responses.length === 0) {
            return res.status(400).json({ message: "Cannot complete mock interview with no answers" });
        }

        // Calculate overall score (average score out of 10 converted to percentage)
        const totalScore = mockInterview.responses.reduce((sum, r) => sum + r.score, 0);
        const averageScoreOutof10 = totalScore / mockInterview.responses.length;
        const overallScorePercentage = Math.round(averageScoreOutof10 * 10);

        mockInterview.status = "completed";
        mockInterview.overallScore = overallScorePercentage;
        mockInterview.overallFeedback = `You completed your mock interview with an average rating of ${averageScoreOutof10.toFixed(1)}/10. Your core strengths lay in answering ${mockInterview.responses.filter(r => r.score >= 8).map(r => `'${r.question.substring(0, 30)}...'`).join(', ') || 'some questions'}. Focus on refining key technical explanations.`;

        await mockInterview.save();

        res.status(200).json({
            message: "Mock interview completed",
            mockInterview
        });
    } catch (error) {
        console.error("Error completing mock interview:", error);
        res.status(500).json({ message: "Error completing mock interview", error: error.message });
    }
}

// Get all completed mock interviews
async function getMockHistoryController(req, res) {
    try {
        const mockHistory = await MockInterviewModel.find({ user: req.user.id, status: "completed" })
            .populate("report", "title matchScore")
            .sort({ createdAt: -1 });

        res.status(200).json({
            message: "Mock interview history fetched successfully",
            mockHistory
        });
    } catch (error) {
        console.error("Error fetching mock history:", error);
        res.status(500).json({ message: "Error fetching mock history", error: error.message });
    }
}

// Get mock interview by ID
async function getMockByIdController(req, res) {
    try {
        const { mockId } = req.params;
        const mockInterview = await MockInterviewModel.findOne({ _id: mockId, user: req.user.id })
            .populate("report", "title matchScore");

        if (!mockInterview) {
            return res.status(404).json({ message: "Mock interview session not found" });
        }

        res.status(200).json({
            message: "Mock interview session fetched successfully",
            mockInterview
        });
    } catch (error) {
        console.error("Error fetching mock interview:", error);
        res.status(500).json({ message: "Error fetching mock interview", error: error.message });
    }
}

module.exports = {
    generateInterviewReportController,
    generateResumePdfController,
    generateResumeHtmlController,
    getAllReportsController,
    getReportByIdController,
    startMockInterviewController,
    submitMockAnswerController,
    completeMockInterviewController,
    getMockHistoryController,
    getMockByIdController
};
