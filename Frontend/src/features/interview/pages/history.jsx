import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { getAllInterviewReports, getMockHistory } from '../services/interview.api';
import '../style/history.scss';

const HistoryDashboard = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [reports, setReports] = useState([]);
    const [mockHistory, setMockHistory] = useState([]);
    const [errorMessage, setErrorMessage] = useState("");

    // Quick stats
    const [stats, setStats] = useState({
        avgMatchScore: 0,
        totalInterviews: 0,
        avgMockScore: 0,
        completedMocks: 0
    });

    useEffect(() => {
        const fetchHistory = async () => {
            try {
                // Fetch reports and mock history in parallel
                const [reportsRes, mocksRes] = await Promise.all([
                    getAllInterviewReports(),
                    getMockHistory()
                ]);

                const fetchedReports = reportsRes.reports || [];
                const fetchedMocks = mocksRes.mockHistory || [];

                setReports(fetchedReports);
                setMockHistory(fetchedMocks);

                // Calculate stats
                const totalReports = fetchedReports.length;
                const avgMatch = totalReports > 0
                    ? Math.round(fetchedReports.reduce((sum, r) => sum + (r.matchScore || 0), 0) / totalReports)
                    : 0;

                const completedMocksCount = fetchedMocks.length;
                const avgMock = completedMocksCount > 0
                    ? Math.round(fetchedMocks.reduce((sum, m) => sum + (m.overallScore || 0), 0) / completedMocksCount)
                    : 0;

                setStats({
                    avgMatchScore: avgMatch,
                    totalInterviews: totalReports,
                    avgMockScore: avgMock,
                    completedMocks: completedMocksCount
                });
            } catch (err) {
                console.error("Failed to load history data:", err);
                setErrorMessage("Failed to load your interview history. Please check if your server is running.");
            } finally {
                setLoading(false);
            }
        };

        fetchHistory();
    }, []);

    const formatDate = (dateStr) => {
        if (!dateStr) return "";
        const d = new Date(dateStr);
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };

    if (loading) {
        return (
            <main className="history-loading">
                <div className="loader-container">
                    <div className="loader-spinner" />
                    <h2>Fetching your reports log...</h2>
                </div>
            </main>
        );
    }

    return (
        <div className="history-page">
            <header className="history-header">
                <div className="header-left">
                    <button className="back-to-app-btn" onClick={() => navigate('/app')}>
                        ← Back to Generator
                    </button>
                    <h1>Your PrepAI Dashboard</h1>
                    <p>Track your interview preparations, mock metrics, and resume match statistics.</p>
                </div>
                <div className="header-right">
                    <button className="new-prep-btn" onClick={() => navigate('/app')}>
                        + Start New Prep
                    </button>
                </div>
            </header>

            {errorMessage && <div className="history-error-alert">{errorMessage}</div>}

            {/* Quick Stats Grid */}
            <section className="stats-grid">
                <div className="stat-card">
                    <span className="stat-label">Interviews Generated</span>
                    <strong className="stat-value">{stats.totalInterviews}</strong>
                    <p className="stat-desc">Target roles planned</p>
                </div>
                <div className="stat-card">
                    <span className="stat-label">Average Match Score</span>
                    <strong className="stat-value highlight-match">{stats.avgMatchScore}%</strong>
                    <p className="stat-desc">Average ATS compatibility</p>
                </div>
                <div className="stat-card">
                    <span className="stat-label">Simulations Completed</span>
                    <strong className="stat-value">{stats.completedMocks}</strong>
                    <p className="stat-desc">Mock interviews taken</p>
                </div>
                <div className="stat-card">
                    <span className="stat-label">Average Mock Performance</span>
                    <strong className="stat-value highlight-mock">{stats.avgMockScore}%</strong>
                    <p className="stat-desc">AI performance grading</p>
                </div>
            </section>

            {/* Two-Column Logs */}
            <div className="logs-layout">
                {/* Reports column */}
                <section className="log-column">
                    <h2>Generated Interview Reports</h2>
                    <div className="cards-list">
                        {reports.length === 0 ? (
                            <div className="empty-state">
                                <span className="empty-icon">📝</span>
                                <p>No interview reports generated yet.</p>
                                <button className="start-btn-inline" onClick={() => navigate('/app')}>
                                    Analyze a Job Description
                                </button>
                            </div>
                        ) : (
                            reports.map((report) => (
                                <article key={report._id} className="dashboard-item-card">
                                    <div className="card-top">
                                        <div className="card-title-sec">
                                            <h3>{report.title || "Job Position"}</h3>
                                            <span className="date-lbl">{formatDate(report.createdAt)}</span>
                                        </div>
                                        <div className="score-badge">
                                            <span>ATS Match</span>
                                            <strong>{report.matchScore}%</strong>
                                        </div>
                                    </div>
                                    <p className="card-summary">
                                        Contains {report.technicalQuestions?.length || 0} tech questions, {report.behavioralQuestions?.length || 0} behavioral questions, and a structured day-by-day roadmap.
                                    </p>
                                    <div className="card-actions">
                                        <button className="view-report-btn" onClick={() => navigate(`/interview/${report._id}`)}>
                                            View Full Report
                                        </button>
                                        <button className="start-mock-btn" onClick={() => navigate(`/mock-interview/${report._id}`)}>
                                            Start Mock
                                        </button>
                                    </div>
                                </article>
                            ))
                        )}
                    </div>
                </section>

                {/* Mock simulations column */}
                <section className="log-column">
                    <h2>Mock Interview Simulator Logs</h2>
                    <div className="cards-list">
                        {mockHistory.length === 0 ? (
                            <div className="empty-state">
                                <span className="empty-icon">🤖</span>
                                <p>No mock simulations taken yet.</p>
                                <p className="sub">Generate a report, click "Start Mock" to practice answering questions.</p>
                            </div>
                        ) : (
                            mockHistory.map((mock) => (
                                <article key={mock._id} className="dashboard-item-card mock-log-card">
                                    <div className="card-top">
                                        <div className="card-title-sec">
                                            <h3>Mock: {mock.report?.title || "Job Position"}</h3>
                                            <span className="date-lbl">{formatDate(mock.createdAt)}</span>
                                        </div>
                                        <div className="score-badge mock-score">
                                            <span>AI Grade</span>
                                            <strong>{mock.overallScore}%</strong>
                                        </div>
                                    </div>
                                    <p className="card-summary">
                                        Answered {mock.responses?.length || 0} questions. Average answer score of {((mock.overallScore || 0) / 10).toFixed(1)}/10.
                                    </p>
                                    <div className="card-actions">
                                        <button className="view-scorecard-btn" onClick={() => navigate(`/mock-interview/${mock.report?._id}`)}>
                                            Re-Run Mock
                                        </button>
                                        <button className="view-results-btn" onClick={() => {
                                            // Directly set state and load results in MockInterview by navigating
                                            navigate(`/mock-interview/${mock.report?._id}`);
                                        }}>
                                            View Scorecard
                                        </button>
                                    </div>
                                </article>
                            ))
                        )}
                    </div>
                </section>
            </div>
        </div>
    );
};

export default HistoryDashboard;
