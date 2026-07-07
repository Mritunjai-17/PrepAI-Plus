import React, { useState, useEffect } from 'react';
import '../style/interview.scss';
import { useInterview } from '../hooks/useInterview.js';
import { useNavigate, useParams } from 'react-router';
import { generateResumeHtml } from '../services/interview.api.js';

const NAV_ITEMS = [
    { id: 'technical', label: 'Technical Questions', icon: (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></svg>) },
    { id: 'behavioral', label: 'Behavioral Questions', icon: (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>) },
    { id: 'roadmap', label: 'Road Map', icon: (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11" /></svg>) },
    { id: 'resume', label: 'Tailored Resume', icon: (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>) },
]

// ── Sub-components ────────────────────────────────────────────────────────────
const QuestionCard = ({ item, index }) => {
    const [ open, setOpen ] = useState(false)
    return (
        <div className='q-card'>
            <div className='q-card__header' onClick={() => setOpen(o => !o)}>
                <span className='q-card__index'>Q{index + 1}</span>
                <p className='q-card__question'>{item.question}</p>
                <span className={`q-card__chevron ${open ? 'q-card__chevron--open' : ''}`}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg>
                </span>
            </div>
            {open && (
                <div className='q-card__body'>
                    <div className='q-card__section'>
                        <span className='q-card__tag q-card__tag--intention'>Intention</span>
                        <p>{item.intention}</p>
                    </div>
                    <div className='q-card__section'>
                        <span className='q-card__tag q-card__tag--answer'>Model Answer</span>
                        <p>{item.answer}</p>
                    </div>
                </div>
            )}
        </div>
    )
}

const RoadMapDay = ({ day }) => (
    <div className='roadmap-day'>
        <div className='roadmap-day__header'>
            <span className='roadmap-day__badge'>Day {day.day}</span>
            <h3 className='roadmap-day__focus'>{day.focus}</h3>
        </div>
        <ul className='roadmap-day__tasks'>
            {day.tasks.map((task, i) => (
                <li key={i}>
                    <span className='roadmap-day__bullet' />
                    {task}
                </li>
            ))}
        </ul>
    </div>
)

// Helper dictionary for detailed skill gaps
const SKILL_STUDY_GUIDE = {
    "system design": {
        desc: "Designing scalable, fault-tolerant software architectures.",
        concepts: ["Microservices", "Load Balancing", "Caching (Redis)", "Database Partitioning (Sharding)"],
        code: `// Sample Cache-Aside Pattern
async function getUser(id) {
  let user = await redis.get(\`user:\${id}\`);
  if (!user) {
    user = await db.findUser(id);
    await redis.setex(\`user:\${id}\`, 3600, JSON.stringify(user));
  }
  return user;
}`
    },
    "react": {
        desc: "Modern frontend state management, hook optimizations, and rendering cycles.",
        concepts: ["React Server Components", "useMemo & useCallback", "Custom Hooks", "Concurrent Rendering"],
        code: `// Custom Hook for Debounced Search Input
function useDebounce(value, delay) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debounced;
}`
    },
    "node.js": {
        desc: "Event loop execution, non-blocking I/O performance, and cluster scaling.",
        concepts: ["Event Loop phases", "Streams API for file I/O", "Worker Threads", "Memory Profiling"],
        code: `// Fast Stream-based file download
const fs = require('fs');
const http = require('http');

http.createServer((req, res) => {
  const stream = fs.createReadStream('large_file.pdf');
  stream.pipe(res); // Memory efficient
}).listen(8080);`
    }
};

const getStudyGuide = (skillName) => {
    const lower = skillName.toLowerCase();
    for (const key in SKILL_STUDY_GUIDE) {
        if (lower.includes(key)) {
            return SKILL_STUDY_GUIDE[key];
        }
    }
    // Generic fallback
    return {
        desc: `Detailed overview of ${skillName} in production architectures.`,
        concepts: ["Core APIs and syntax", "Testing and validation", "Troubleshooting & logging", "Performance tuning"],
        code: `// Basic Implementation Boilerplate for ${skillName}
function initializeModule() {
  console.log("Setting up standard configurations for ${skillName}...");
  // Implement optimization metrics here
}`
    };
};

// ── Main Component ────────────────────────────────────────────────────────────
const Interview = () => {
    const navigate = useNavigate();
    const [ activeNav, setActiveNav ] = useState('technical')
    const { report, getReportById, loading, getResumePdf, resumeLoading } = useInterview()
    const { interviewId } = useParams()

    // Resume State
    const [resumeHtml, setResumeHtml] = useState("");
    const [resumeHtmlLoading, setResumeHtmlLoading] = useState(false);

    // Skill Gap Sidebar State
    const [selectedSkillGap, setSelectedSkillGap] = useState(null);

    useEffect(() => {
        if (interviewId) {
            getReportById(interviewId)
        }
    }, [ interviewId ])

    // Fetch tailored resume HTML if resume tab is selected
    useEffect(() => {
        if (activeNav === 'resume' && !resumeHtml && report) {
            const fetchResumeHtml = async () => {
                setResumeHtmlLoading(true);
                try {
                    const data = await generateResumeHtml({
                        jobDescription: report.jobDescription,
                        selfDescription: report.selfDescription,
                        resumeText: report.resume || ""
                    });
                    setResumeHtml(data.html);
                } catch (err) {
                    console.error("Failed to load resume HTML:", err);
                    setResumeHtml("<div class='p-4 text-red-500'>Error loading tailored resume preview. Please download instead.</div>");
                } finally {
                    setResumeHtmlLoading(false);
                }
            };
            fetchResumeHtml();
        }
    }, [activeNav, report, resumeHtml]);

    if (loading || !report) {
        return (
            <main style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', backgroundColor: '#0d1117', color: '#e6edf3' }}>
                <div style={{ textAlign: 'center' }}>
                    <div className="loader-spinner" style={{ width: '40px', height: '40px', border: '3px solid rgba(255, 45, 120, 0.1)', borderTopColor: '#ff2d78', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1rem' }} />
                    <h1>Analyzing Interview Report...</h1>
                </div>
            </main>
        )
    }

    const scoreColor =
        report.matchScore >= 80 ? 'score--high' :
            report.matchScore >= 60 ? 'score--mid' : 'score--low'

    const handlePrintResume = () => {
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <html>
                <head>
                    <title>Tailored Resume</title>
                    <style>
                        body { font-family: Arial, sans-serif; padding: 20px; line-height: 1.5; color: #333; }
                        @media print {
                            body { padding: 0; margin: 0; }
                            .no-print { display: none; }
                        }
                    </style>
                </head>
                <body>
                    ${resumeHtml}
                </body>
            </html>
        `);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => {
            printWindow.print();
            printWindow.close();
        }, 500);
    };

    return (
        <div className='interview-page'>
            <div className='interview-layout'>

                {/* ── Left Nav ── */}
                <nav className='interview-nav'>
                    <div className="nav-content">
                        <button onClick={() => navigate('/dashboard')} className="back-dashboard-btn" style={{ background: 'none', border: 'none', color: '#ff2d78', fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', marginBottom: '1.5rem', padding: '0 0.5rem', fontWeight: 600 }}>
                            ← Dashboard
                        </button>
                        
                        <p className='interview-nav__label'>Sections</p>
                        {NAV_ITEMS.map(item => (
                            <button
                                key={item.id}
                                className={`interview-nav__item ${activeNav === item.id ? 'interview-nav__item--active' : ''}`}
                                onClick={() => setActiveNav(item.id)}
                            >
                                <span className='interview-nav__icon'>{item.icon}</span>
                                {item.label}
                            </button>
                        ))}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: 'auto' }}>
                        <button
                            onClick={() => { getResumePdf(report) }}
                            disabled={resumeLoading}
                            className='button primary-button' >
                            <svg height={"0.8rem"} style={{ marginRight: "0.8rem" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M10.6144 17.7956 11.492 15.7854C12.2731 13.9966 13.6789 12.5726 15.4325 11.7942L17.8482 10.7219C18.6162 10.381 18.6162 9.26368 17.8482 8.92277L15.5079 7.88394C13.7092 7.08552 12.2782 5.60881 11.5105 3.75894L10.6215 1.61673C10.2916.821765 9.19319.821767 8.8633 1.61673L7.97427 3.75892C7.20657 5.60881 5.77553 7.08552 3.97685 7.88394L1.63658 8.92277C.868537 9.26368.868536 10.381 1.63658 10.7219L4.0523 11.7942C5.80589 12.5726 7.21171 13.9966 7.99275 15.7854L8.8704 17.7956C9.20776 18.5682 10.277 18.5682 10.6144 17.7956ZM19.4014 22.6899 19.6482 22.1242C20.0882 21.1156 20.8807 20.3125 21.8695 19.8732L22.6299 19.5353C23.0412 19.3526 23.0412 18.7549 22.6299 18.5722L21.9121 18.2532C20.8978 17.8026 20.0911 16.9698 19.6586 15.9269L19.4052 15.3156C19.2285 14.8896 18.6395 14.8896 18.4628 15.3156L18.2094 15.9269C17.777 16.9698 16.9703 17.8026 15.956 18.2532L15.2381 18.5722C14.8269 18.7549 14.8269 19.3526 15.2381 19.5353L15.9985 19.8732C16.9874 20.3125 17.7798 21.1156 18.2198 22.1242L18.4667 22.6899C18.6473 23.104 19.2207 23.104 19.4014 22.6899Z"></path></svg>
                            {resumeLoading ? 'Generating...' : 'Download Resume'}
                        </button>
                        <button
                            onClick={() => navigate(`/mock-interview/${interviewId}`)}
                            className='button primary-button'
                            style={{ backgroundColor: '#bf26ff', borderColor: '#d158ff' }}
                        >
                            🎭 Start Mock Interview
                        </button>
                    </div>
                </nav>

                <div className='interview-divider' />

                {/* ── Center Content ── */}
                <main className='interview-content'>
                    {activeNav === 'technical' && (
                        <section>
                            <div className='content-header'>
                                <h2>Technical Questions</h2>
                                <span className='content-header__count'>{report.technicalQuestions.length} questions</span>
                            </div>
                            <div className='q-list'>
                                {report.technicalQuestions.map((q, i) => (
                                    <QuestionCard key={i} item={q} index={i} />
                                ))}
                            </div>
                        </section>
                    )}

                    {activeNav === 'behavioral' && (
                        <section>
                            <div className='content-header'>
                                <h2>Behavioral Questions</h2>
                                <span className='content-header__count'>{report.behavioralQuestions.length} questions</span>
                            </div>
                            <div className='q-list'>
                                {report.behavioralQuestions.map((q, i) => (
                                    <QuestionCard key={i} item={q} index={i} />
                                ))}
                            </div>
                        </section>
                    )}

                    {activeNav === 'roadmap' && (
                        <section>
                            <div className='content-header'>
                                <h2>Preparation Road Map</h2>
                                <span className='content-header__count'>{report.preparationPlan.length}-day plan</span>
                            </div>
                            <div className='roadmap-list'>
                                {report.preparationPlan.map((day) => (
                                    <RoadMapDay key={day.day} day={day} />
                                ))}
                            </div>
                        </section>
                    )}

                    {activeNav === 'resume' && (
                        <section className="resume-preview-section" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', height: '100%' }}>
                            <div className='content-header' style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <h2>Tailored Resume Draft</h2>
                                    <p style={{ margin: 0, fontSize: '0.8rem', color: '#7d8590' }}>
                                        AI-customized resume tailored to the target job description. Click to edit content directly.
                                    </p>
                                </div>
                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                    <button 
                                        className="button primary-button" 
                                        onClick={handlePrintResume}
                                        disabled={resumeHtmlLoading}
                                        style={{ fontSize: '0.8rem', padding: '0.4rem 1rem' }}
                                    >
                                        🖨️ Print / Save PDF
                                    </button>
                                </div>
                            </div>
                            
                            {resumeHtmlLoading ? (
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1, minHeight: '300px' }}>
                                    <div className="loader-spinner" style={{ width: '30px', height: '30px', border: '3px solid rgba(255, 45, 120, 0.1)', borderTopColor: '#ff2d78', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                                </div>
                            ) : (
                                <div 
                                    className="resume-editor-container"
                                    style={{ 
                                        flex: 1, 
                                        backgroundColor: 'white', 
                                        color: '#333', 
                                        borderRadius: '0.5rem', 
                                        padding: '2rem', 
                                        border: '1px solid #2a3348', 
                                        overflowY: 'auto',
                                        maxHeight: '65vh',
                                        outline: 'none'
                                    }}
                                    contentEditable
                                    suppressContentEditableWarning
                                    onBlur={(e) => setResumeHtml(e.target.innerHTML)}
                                    dangerouslySetInnerHTML={{ __html: resumeHtml }}
                                />
                            )}
                        </section>
                    )}
                </main>

                <div className='interview-divider' />

                {/* ── Right Sidebar ── */}
                <aside className='interview-sidebar'>

                    {/* Match Score */}
                    <div className='match-score'>
                        <p className='match-score__label'>Match Score</p>
                        <div className={`match-score__ring ${scoreColor}`}>
                            <span className='match-score__value'>{report.matchScore}</span>
                            <span className='match-score__pct'>%</span>
                        </div>
                        <p className='match-score__sub'>Strong match for this role</p>
                    </div>

                    <div className='sidebar-divider' />

                    {/* Skill Gaps */}
                    <div className='skill-gaps'>
                        <p className='skill-gaps__label'>Skill Gaps (Click to study)</p>
                        <div className='skill-gaps__list' style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                            {report.skillGaps.map((gap, i) => (
                                <button 
                                    key={i} 
                                    className={`skill-tag skill-tag--${gap.severity}`}
                                    onClick={() => setSelectedSkillGap(gap)}
                                    style={{ 
                                        display: 'block', 
                                        textAlign: 'left', 
                                        fontFamily: 'inherit',
                                        fontSize: '0.85rem',
                                        border: '1px solid transparent',
                                        width: '100%',
                                        padding: '0.4rem 0.75rem',
                                        borderRadius: '0.35rem',
                                        cursor: 'pointer'
                                    }}
                                >
                                    {gap.skill}
                                </button>
                            ))}
                        </div>
                    </div>
                </aside>
            </div>

            {/* ── Skill Study Hub Sidebar Modal ── */}
            {selectedSkillGap && (() => {
                const guide = getStudyGuide(selectedSkillGap.skill);
                return (
                    <div className="study-drawer-overlay" onClick={() => setSelectedSkillGap(null)} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 1000, display: 'flex', justifyContent: 'flex-end' }}>
                        <div className="study-drawer" onClick={(e) => e.stopPropagation()} style={{ width: '450px', height: '100%', backgroundColor: '#161b22', borderLeft: '1px solid #2a3348', padding: '2.5rem 2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', overflowY: 'auto' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #2a3348', paddingBottom: '0.75rem' }}>
                                <span className={`skill-tag skill-tag--${selectedSkillGap.severity}`} style={{ padding: '0.2rem 0.5rem', borderRadius: '0.25rem', fontSize: '0.75rem', fontWeight: 700 }}>
                                    {selectedSkillGap.severity.toUpperCase()} PRIORITY
                                </span>
                                <button onClick={() => setSelectedSkillGap(null)} style={{ background: 'none', border: 'none', color: '#7d8590', fontSize: '1.5rem', cursor: 'pointer' }}>×</button>
                            </div>
                            
                            <h2 style={{ fontSize: '1.6rem', margin: 0 }}>Study Guide: {selectedSkillGap.skill}</h2>
                            <p style={{ margin: 0, color: '#7d8590', lineHeight: 1.5 }}>{guide.desc}</p>
                            
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                <strong style={{ fontSize: '0.85rem', color: '#ff2d78', textTransform: 'uppercase' }}>Key Concepts to Master</strong>
                                <ul style={{ paddingLeft: '1.25rem', margin: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                    {guide.concepts.map((concept, i) => (
                                        <li key={i} style={{ fontSize: '0.9rem', color: '#e6edf3' }}>{concept}</li>
                                    ))}
                                </ul>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.5rem' }}>
                                <strong style={{ fontSize: '0.85rem', color: '#ff2d78', textTransform: 'uppercase' }}>Actionable Code / Pattern Cheat Sheet</strong>
                                <pre style={{ backgroundColor: '#0d1117', border: '1px solid #2a3348', padding: '1rem', borderRadius: '0.5rem', overflowX: 'auto', fontSize: '0.8rem', color: '#58a6ff', margin: 0, fontFamily: 'monospace', lineHeight: 1.4 }}>
                                    <code>{guide.code}</code>
                                </pre>
                            </div>

                            <button 
                                onClick={() => setSelectedSkillGap(null)} 
                                style={{ marginTop: 'auto', backgroundColor: '#ff2d78', color: 'white', border: 'none', padding: '0.75rem', borderRadius: '0.5rem', fontWeight: 600 }}
                            >
                                Mark as Studied
                            </button>
                        </div>
                    </div>
                );
            })()}
        </div>
    )
}

export default Interview;