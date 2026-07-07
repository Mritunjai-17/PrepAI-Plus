const express=require("express");

const interviewRouter=express.Router();
const interviewController=require("../controllers/interview.controller");
const upload=require("../middlewares/file.middleware");
const authMiddleware=require("../middlewares/auth.middlewares");


/**
 * @route POST /api/interview
 * @description Generate interview report based on resume and job description
 * @access Private (Requires authentication)
 */
interviewRouter.post('/', authMiddleware.authUser, upload.single('resume'), interviewController.generateInterviewReportController);

/**
 * @route POST /api/interview/resume-pdf
 * @description Generate a tailored resume PDF based on job description and candidate profile
 * @access Private (Requires authentication)
 */
interviewRouter.post('/resume-pdf', authMiddleware.authUser, upload.single('resume'), interviewController.generateResumePdfController);

/**
 * @route POST /api/interview/resume-html
 * @description Generate a tailored resume HTML string based on job description and candidate profile
 * @access Private (Requires authentication)
 */
interviewRouter.post('/resume-html', authMiddleware.authUser, upload.single('resume'), interviewController.generateResumeHtmlController);

/**
 * @route GET /api/interview
 * @description Get all interview reports for the authenticated user
 * @access Private
 */
interviewRouter.get('/', authMiddleware.authUser, interviewController.getAllReportsController);

/**
 * @route GET /api/interview/report/:interviewId
 * @description Get a specific interview report by ID
 * @access Private
 */
interviewRouter.get('/report/:interviewId', authMiddleware.authUser, interviewController.getReportByIdController);

/**
 * @route POST /api/interview/mock/start
 * @description Start a new mock interview session
 * @access Private
 */
interviewRouter.post('/mock/start', authMiddleware.authUser, interviewController.startMockInterviewController);

/**
 * @route POST /api/interview/mock/answer
 * @description Submit a candidate answer for mock interview question evaluation
 * @access Private
 */
interviewRouter.post('/mock/answer', authMiddleware.authUser, interviewController.submitMockAnswerController);

/**
 * @route POST /api/interview/mock/complete
 * @description Complete the mock interview session
 * @access Private
 */
interviewRouter.post('/mock/complete', authMiddleware.authUser, interviewController.completeMockInterviewController);

/**
 * @route GET /api/interview/mock/history
 * @description Get all completed mock interviews for the user
 * @access Private
 */
interviewRouter.get('/mock/history', authMiddleware.authUser, interviewController.getMockHistoryController);

/**
 * @route GET /api/interview/mock/:mockId
 * @description Get details of a specific mock interview session
 * @access Private
 */
interviewRouter.get('/mock/:mockId', authMiddleware.authUser, interviewController.getMockByIdController);

module.exports=interviewRouter;
