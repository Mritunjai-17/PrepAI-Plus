import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router';
import { getInterviewReportById, startMockInterview, submitMockAnswer, completeMockInterview } from '../services/interview.api';
import '../style/mock-interview.scss';

const MockInterview = () => {
    const { reportId } = useParams();
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [report, setReport] = useState(null);
    const [mockSession, setMockSession] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [currentStep, setCurrentStep] = useState(-1); // -1 is Intro, >= 0 are questions
    const [userAnswer, setUserAnswer] = useState("");
    const [evaluating, setEvaluating] = useState(false);
    const [evaluationResult, setEvaluationResult] = useState(null);
    const [errorMessage, setErrorMessage] = useState("");
    const [mode, setMode] = useState("quick"); // "quick" (5 questions) or "full" (all questions)

    useEffect(() => {
        const loadReport = async () => {
            try {
                const data = await getInterviewReportById(reportId);
                setReport(data.report);
                
                // Combine technical and behavioral questions
                const tech = (data.report.technicalQuestions || []).map(q => ({ ...q, type: 'technical' }));
                const beh = (data.report.behavioralQuestions || []).map(q => ({ ...q, type: 'behavioral' }));
                
                // Mix them up
                const combined = [...tech, ...beh];
                setQuestions(combined);
            } catch (err) {
                console.error("Failed to load report for mock interview:", err);
                setErrorMessage("Failed to load interview report. Please check the URL.");
            } finally {
                setLoading(false);
            }
        };

        if (reportId) {
            loadReport();
        }
    }, [reportId]);

    const handleStartInterview = async () => {
        setLoading(true);
        try {
            const data = await startMockInterview(reportId);
            setMockSession(data.mockInterview);

            // Filter questions based on mode
            let selectedQuestions = [...questions];
            if (mode === "quick") {
                // Take up to 3 technical and 2 behavioral questions
                const tech = questions.filter(q => q.type === 'technical').slice(0, 3);
                const beh = questions.filter(q => q.type === 'behavioral').slice(0, 2);
                selectedQuestions = [...tech, ...beh];
            }
            
            // Fallback in case list is empty
            if (selectedQuestions.length === 0) {
                selectedQuestions = questions.slice(0, 5);
            }

            setQuestions(selectedQuestions);
            setCurrentStep(0);
        } catch (err) {
            console.error("Error starting mock session:", err);
            setErrorMessage("Could not start mock interview session. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const handleSubmitAnswer = async () => {
        if (!userAnswer.trim()) return;

        setEvaluating(true);
        setErrorMessage("");

        const currentQuestion = questions[currentStep];

        try {
            const data = await submitMockAnswer({
                mockId: mockSession._id,
                questionType: currentQuestion.type,
                question: currentQuestion.question,
                intention: currentQuestion.intention,
                modelAnswer: currentQuestion.answer,
                userAnswer: userAnswer
            });

            setEvaluationResult(data.evaluation);
            setMockSession(data.mockInterview);
        } catch (err) {
            console.error("Error evaluating answer:", err);
            setErrorMessage("Failed to evaluate answer. Please try submitting again.");
        } finally {
            setEvaluating(false);
        }
    };

    const handleNextQuestion = () => {
        setUserAnswer("");
        setEvaluationResult(null);
        if (currentStep < questions.length - 1) {
            setCurrentStep(prev => prev + 1);
        } else {
            handleCompleteInterview();
        }
    };

    const handleCompleteInterview = async () => {
        setLoading(true);
        try {
            const data = await completeMockInterview(mockSession._id);
            setMockSession(data.mockInterview);
            setCurrentStep(questions.length); // Completion screen
        } catch (err) {
            console.error("Error completing interview:", err);
            setErrorMessage("Failed to finalize the mock interview. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <main className="mock-interview-loading">
                <div className="loader-container">
                    <div className="loader-spinner" />
                    <h2>Preparing your interview panel...</h2>
                    <p>Tailoring evaluation rubric based on the job description.</p>
                </div>
            </main>
        );
    }

    if (errorMessage && currentStep === -1) {
        return (
            <main className="mock-interview-error">
                <div className="error-panel">
                    <h2>Oops! Something went wrong</h2>
                    <p>{errorMessage}</p>
                    <button className="back-btn" onClick={() => navigate('/app')}>Go back to Dashboard</button>
                </div>
            </main>
        );
    }

    // ── STEP 1: Intro Screen ──────────────────────────────────────────────────
    if (currentStep === -1) {
        return (
            <main className="mock-interview-page">
                <div className="mock-intro-card">
                    <div className="badge-ribbon">NEW MODULE</div>
                    <h1>AI Mock Interview Simulator</h1>
                    <p className="subtitle">
                        Practice makes perfect. Simulate a real-time interview for <strong>{report?.title || "Job Position"}</strong>.
                    </p>

                    <div className="rules-section">
                        <h3>How it works:</h3>
                        <ul>
                            <li>
                                <span className="icon">💬</span>
                                <div>
                                    <strong>Realistic Prompts</strong>
                                    <p>AI will present Technical & Behavioral questions one by one.</p>
                                </div>
                            </li>
                            <li>
                                <span className="icon">✍️</span>
                                <div>
                                    <strong>Type Your Answer</strong>
                                    <p>Write your answer as you would explain it to an interviewer.</p>
                                </div>
                            </li>
                            <li>
                                <span className="icon">📊</span>
                                <div>
                                    <strong>Real-Time AI Grading</strong>
                                    <p>Get instant scoring (1-10), structured feedback, and an optimized model response.</p>
                                </div>
                            </li>
                        </ul>
                    </div>

                    <div className="mode-select">
                        <h3>Select Interview Format:</h3>
                        <div className="mode-options">
                            <label className={`mode-label ${mode === 'quick' ? 'active' : ''}`}>
                                <input 
                                    type="radio" 
                                    name="mode" 
                                    value="quick" 
                                    checked={mode === 'quick'} 
                                    onChange={() => setMode('quick')} 
                                />
                                <div>
                                    <strong>Quick Drill (5 Questions)</strong>
                                    <p>3 Technical + 2 Behavioral. Perfect for a fast refresh.</p>
                                </div>
                            </label>
                            <label className={`mode-label ${mode === 'full' ? 'active' : ''}`}>
                                <input 
                                    type="radio" 
                                    name="mode" 
                                    value="full" 
                                    checked={mode === 'full'} 
                                    onChange={() => setMode('full')} 
                                />
                                <div>
                                    <strong>Full Marathon ({questions.length} Questions)</strong>
                                    <p>Exhaustive simulation covering all generated questions.</p>
                                </div>
                            </label>
                        </div>
                    </div>

                    <div className="action-row">
                        <button className="start-btn" onClick={handleStartInterview}>
                            Start Mock Interview
                        </button>
                        <button className="cancel-btn" onClick={() => navigate(`/interview/${reportId}`)}>
                            Cancel
                        </button>
                    </div>
                </div>
            </main>
        );
    }

    // ── STEP 2: Completed Screen ──────────────────────────────────────────────
    if (currentStep >= questions.length) {
        return (
            <main className="mock-interview-page">
                <div className="mock-result-card">
                    <div className="result-header">
                        <h1>Simulation Complete!</h1>
                        <p className="subtitle">AI Interview Scorecard for {report?.title}</p>
                    </div>

                    <div className="score-summary-row">
                        <div className="score-circle-container">
                            <div className="score-ring-outer">
                                <div className="score-ring-inner">
                                    <span className="score-val">{mockSession?.overallScore}%</span>
                                    <span className="score-lbl">OVERALL</span>
                                </div>
                            </div>
                        </div>

                        <div className="feedback-box">
                            <h3>AI Evaluator Feedback:</h3>
                            <p>{mockSession?.overallFeedback}</p>
                        </div>
                    </div>

                    <div className="detailed-reviews">
                        <h2>Question-by-Question Breakdown</h2>
                        
                        {(mockSession?.responses || []).map((resp, i) => (
                            <div key={i} className="review-card">
                                <div className="review-card-header">
                                    <span className={`q-type-badge ${resp.questionType}`}>
                                        {resp.questionType.toUpperCase()}
                                    </span>
                                    <span className={`score-badge score-${resp.score >= 8 ? 'high' : resp.score >= 5 ? 'mid' : 'low'}`}>
                                        Score: {resp.score}/10
                                    </span>
                                </div>
                                <h3 className="review-question">Q{i + 1}. {resp.question}</h3>
                                
                                <div className="review-section">
                                    <strong>Your Answer:</strong>
                                    <p className="user-ans-text">"{resp.userAnswer}"</p>
                                </div>

                                <div className="review-grid">
                                    <div className="review-section feedback">
                                        <strong>AI Critique:</strong>
                                        <p>{resp.feedback}</p>
                                    </div>
                                    <div className="review-section model-ans">
                                        <strong>Model Answer Recommendation:</strong>
                                        <p>{resp.improvedAnswer}</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="action-row">
                        <button className="finish-btn" onClick={() => navigate('/app')}>
                            Return to Dashboard
                        </button>
                        <button className="view-report-btn" onClick={() => navigate(`/interview/${reportId}`)}>
                            View Original Report
                        </button>
                    </div>
                </div>
            </main>
        );
    }

    // ── STEP 3: Question Active Screen ────────────────────────────────────────
    const activeQuestion = questions[currentStep];

    return (
        <main className="mock-interview-page">
            <div className="mock-question-layout">
                {/* Side Status Panel */}
                <div className="side-progress-panel">
                    <h3>Simulation Status</h3>
                    <div className="progress-details">
                        <div className="detail-item">
                            <span>Job Title</span>
                            <strong>{report?.title}</strong>
                        </div>
                        <div className="detail-item">
                            <span>Format</span>
                            <strong>{mode === 'quick' ? 'Quick Drill' : 'Full Marathon'}</strong>
                        </div>
                        <div className="detail-item">
                            <span>Current Question</span>
                            <strong>{currentStep + 1} of {questions.length}</strong>
                        </div>
                    </div>

                    <div className="steps-indicator">
                        {questions.map((_, idx) => (
                            <div 
                                key={idx} 
                                className={`step-dot ${idx === currentStep ? 'active' : idx < currentStep ? 'completed' : ''}`}
                            >
                                {idx + 1}
                            </div>
                        ))}
                    </div>

                    <button className="exit-btn" onClick={() => {
                        if (confirm("Are you sure you want to exit the mock interview? Progress will not be saved.")) {
                            navigate(`/interview/${reportId}`);
                        }
                    }}>
                        Exit Interview
                    </button>
                </div>

                {/* Primary Q&A Interface */}
                <div className="question-workspace">
                    <div className="workspace-header">
                        <span className={`q-type-label ${activeQuestion?.type}`}>
                            {activeQuestion?.type === 'technical' ? '💻 Technical Focus' : '🤝 Behavioral Focus'}
                        </span>
                        <div className="progress-bar-track">
                            <div 
                                className="progress-bar-fill" 
                                style={{ width: `${((currentStep) / questions.length) * 100}%` }}
                            />
                        </div>
                    </div>

                    <div className="question-box">
                        <div className="avatar-icon">🤖</div>
                        <div className="question-text">
                            <h2>{activeQuestion?.question}</h2>
                            {activeQuestion?.intention && (
                                <p className="intention-hint">Hint: The interviewer wants to assess {activeQuestion.intention.toLowerCase()}</p>
                            )}
                        </div>
                    </div>

                    {errorMessage && <div className="error-alert">{errorMessage}</div>}

                    {/* Input Mode */}
                    {!evaluationResult ? (
                        <div className="answer-workspace">
                            <label htmlFor="answer-input">Type your response:</label>
                            <textarea
                                id="answer-input"
                                placeholder="Explain your answer clearly. Highlight your experience, methods, and solutions. Feel free to structure it in paragraphs."
                                value={userAnswer}
                                onChange={(e) => setUserAnswer(e.target.value)}
                                disabled={evaluating}
                            />
                            
                            <div className="action-row">
                                <button 
                                    className="submit-answer-btn" 
                                    onClick={handleSubmitAnswer}
                                    disabled={evaluating || !userAnswer.trim()}
                                >
                                    {evaluating ? (
                                        <>
                                            <span className="spinner-small" />
                                            Analyzing Answer...
                                        </>
                                    ) : "Submit Answer & Evaluate"}
                                </button>
                            </div>
                        </div>
                    ) : (
                        /* Evaluation Mode */
                        <div className="evaluation-workspace">
                            <div className="eval-result-card">
                                <div className="eval-result-header">
                                    <h3>Evaluation & Feedback</h3>
                                    <span className={`eval-score-badge score-${evaluationResult.score >= 8 ? 'high' : evaluationResult.score >= 5 ? 'mid' : 'low'}`}>
                                        AI Score: {evaluationResult.score}/10
                                    </span>
                                </div>

                                <div className="critique-section">
                                    <strong>AI Feedback:</strong>
                                    <p>{evaluationResult.feedback}</p>
                                </div>

                                <div className="model-recommendation-section">
                                    <strong>Recommended Polished Response:</strong>
                                    <p className="model-ans-text">{evaluationResult.improvedAnswer}</p>
                                </div>
                            </div>

                            <div className="action-row">
                                <button className="next-btn" onClick={handleNextQuestion}>
                                    {currentStep === questions.length - 1 ? "Complete Interview & Get Scorecard" : "Next Question"}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </main>
    );
};

export default MockInterview;
