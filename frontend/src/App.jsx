
import { useCallback, useEffect, useState } from "react";
import "./App.css";

const API = "https://internal-evaluation-management-system-fsd.onrender.com";

async function apiRequest(path, { method = "GET", token, body } = {}) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    ...(body ? { body: JSON.stringify(body) } : {})
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message || data.error || `Request failed: ${response.status}`
    );
  }

  return data;
}

function App() {
  const [token, setToken] = useState(
    () => sessionStorage.getItem("eval_token") || ""
  );

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("eval_user") || "null");
    } catch {
      return null;
    }
  });

  const [mode, setMode] = useState("login");
  const [tab, setTab] = useState("overview");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const [authForm, setAuthForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "EVALUATOR",
    adminSetupKey: ""
  });

  const [assignments, setAssignments] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [evaluators, setEvaluators] = useState([]);

  const [assignmentForm, setAssignmentForm] = useState({
    title: "",
    description: "",
    studentName: "",
    submissionUrl: "",
    evaluator: "",
    maxScore: 100,
    dueDate: ""
  });

  const [selectedAssignment, setSelectedAssignment] = useState(null);

  const [evaluationForm, setEvaluationForm] = useState({
    score: "",
    remarks: ""
  });

  const logout = useCallback(() => {
    sessionStorage.removeItem("eval_token");
    sessionStorage.removeItem("eval_user");

    setToken("");
    setUser(null);
    setAssignments([]);
    setEvaluations([]);
    setEvaluators([]);
    setTab("overview");
    setNotice("");
    setError("");
  }, []);

  // Verify saved login session
  useEffect(() => {
    if (!token) return;

    apiRequest("/api/auth/me", { token })
      .then((data) => {
        setUser(data.user);
        sessionStorage.setItem(
          "eval_user",
          JSON.stringify(data.user)
        );
      })
      .catch(() => logout());
  }, [token, logout]);

  // Load dashboard data according to user role
  const loadDashboard = useCallback(async () => {
    if (!user || !token) return;

    setLoading(true);
    setError("");

    try {
      if (user.role === "ADMIN") {
        const [a, e, v] = await Promise.all([
          apiRequest("/api/assignments", { token }),
          apiRequest("/api/evaluations", { token }),
          apiRequest("/api/assignments/evaluators", { token })
        ]);

        setAssignments(a.assignments || []);
        setEvaluations(e.evaluations || []);
        setEvaluators(v.evaluators || []);
      } else {
        const [a, e] = await Promise.all([
          apiRequest("/api/assignments/my", { token }),
          apiRequest("/api/evaluations/my", { token })
        ]);

        setAssignments(a.assignments || []);
        setEvaluations(e.evaluations || []);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user, token]);

  useEffect(() => {
    if (user && token) {
      loadDashboard();
    }
  }, [user, token, loadDashboard]);

  // Login and registration
  async function handleAuth(event) {
    event.preventDefault();

    setLoading(true);
    setError("");
    setNotice("");

    try {
      const isRegister = mode === "register";

      const body = isRegister
        ? authForm
        : {
            email: authForm.email,
            password: authForm.password
          };

      const data = await apiRequest(
        isRegister
          ? "/api/auth/register"
          : "/api/auth/login",
        {
          method: "POST",
          body
        }
      );

      sessionStorage.setItem("eval_token", data.token);
      sessionStorage.setItem(
        "eval_user",
        JSON.stringify(data.user)
      );

      setUser(data.user);
      setToken(data.token);
      setTab("overview");
      setNotice(
        isRegister
          ? "Registration successful!"
          : "Login successful!"
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // ADMIN: Create an assignment
  async function createAssignment(event) {
    event.preventDefault();

    setLoading(true);
    setError("");
    setNotice("");

    try {
      await apiRequest("/api/assignments", {
        method: "POST",
        token,
        body: {
          ...assignmentForm,
          maxScore: Number(assignmentForm.maxScore),
          dueDate: assignmentForm.dueDate || null
        }
      });

      setNotice("Assignment created successfully!");

      setAssignmentForm({
        title: "",
        description: "",
        studentName: "",
        submissionUrl: "",
        evaluator: "",
        maxScore: 100,
        dueDate: ""
      });

      await loadDashboard();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // EVALUATOR: Submit final evaluation
  async function submitEvaluation(event) {
    event.preventDefault();

    if (!selectedAssignment) return;

    setLoading(true);
    setError("");
    setNotice("");

    try {
      await apiRequest("/api/evaluations", {
        method: "POST",
        token,
        body: {
          assignmentId: selectedAssignment._id,
          score: Number(evaluationForm.score),
          remarks: evaluationForm.remarks
        }
      });

      setNotice(
        "Evaluation submitted successfully. Scores are final!"
      );

      setSelectedAssignment(null);
      setEvaluationForm({
        score: "",
        remarks: ""
      });

      await loadDashboard();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // LOGIN AND REGISTRATION PAGE
  if (!token || !user) {
    return (
      <div className="auth-page">
        <div className="auth-intro">
          <div className="brand">
            <span className="brand-icon">E</span>
            <span>EvalTrack</span>
          </div>

          <div className="intro-copy">
            <span className="eyebrow">
              ACADEMIC EVALUATION PLATFORM
            </span>

            <h1>
              Smarter evaluation.
              Better outcomes.
            </h1>

            <p>
              A centralized platform for managing assignments,
              evaluating student submissions and maintaining
              transparent evaluation records.
            </p>
          </div>

          <p className="intro-footer">
            Internal Evaluation Management System
          </p>
        </div>

        <div className="auth-panel">
          <form className="auth-card" onSubmit={handleAuth}>
            <span className="eyebrow">WELCOME</span>

            <h2>
              {mode === "login"
                ? "Sign in to your account"
                : "Create your account"}
            </h2>

            <p className="muted">
              {mode === "login"
                ? "Enter your details to continue."
                : "Register as an Admin or Evaluator."}
            </p>

            {mode === "register" && (
              <>
                <label>Full name</label>

                <input
                  required
                  value={authForm.name}
                  onChange={(e) =>
                    setAuthForm({
                      ...authForm,
                      name: e.target.value
                    })
                  }
                  placeholder="Enter your full name"
                />

                <label>Account role</label>

                <select
                  value={authForm.role}
                  onChange={(e) =>
                    setAuthForm({
                      ...authForm,
                      role: e.target.value
                    })
                  }
                >
                  <option value="EVALUATOR">Evaluator</option>
                  <option value="ADMIN">Admin</option>
                </select>

                {authForm.role === "ADMIN" && (
                  <>
                    <label>Admin registration key</label>

                    <input
                      type="password"
                      required
                      value={authForm.adminSetupKey}
                      onChange={(e) =>
                        setAuthForm({
                          ...authForm,
                          adminSetupKey: e.target.value
                        })
                      }
                      placeholder="Enter admin setup key"
                    />
                  </>
                )}
              </>
            )}

            <label>Email address</label>

            <input
              type="email"
              required
              value={authForm.email}
              onChange={(e) =>
                setAuthForm({
                  ...authForm,
                  email: e.target.value
                })
              }
              placeholder="name@example.com"
            />

            <label>Password</label>

            <input
              type="password"
              required
              minLength={8}
              value={authForm.password}
              onChange={(e) =>
                setAuthForm({
                  ...authForm,
                  password: e.target.value
                })
              }
              placeholder="Enter your password"
            />

            {error && (
              <div className="alert error">{error}</div>
            )}

            {notice && (
              <div className="alert success">{notice}</div>
            )}

            <button
              className="primary-btn full-btn"
              disabled={loading}
            >
              {loading
                ? "Please wait..."
                : mode === "login"
                  ? "Sign in"
                  : "Create account"}
            </button>

            <p className="switch-auth">
              {mode === "login"
                ? "Don't have an account?"
                : "Already have an account?"}

              <button
                type="button"
                className="text-btn"
                onClick={() => {
                  setMode(
                    mode === "login" ? "register" : "login"
                  );
                  setError("");
                  setNotice("");
                }}
              >
                {mode === "login"
                  ? " Register"
                  : " Sign in"}
              </button>
            </p>
          </form>
        </div>
      </div>
    );
  }

  const isAdmin = user.role === "ADMIN";

  // DASHBOARD
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="brand sidebar-brand">
          <span className="brand-icon">E</span>
          <span>EvalTrack</span>
        </div>

        <p className="side-label">WORKSPACE</p>

        <button
          className={
            tab === "overview"
              ? "nav-item active"
              : "nav-item"
          }
          onClick={() => {
            setTab("overview");
            setSelectedAssignment(null);
          }}
        >
          <span>▦</span> Overview
        </button>

        <button
          className={
            tab === "assignments"
              ? "nav-item active"
              : "nav-item"
          }
          onClick={() => {
            setTab("assignments");
            setSelectedAssignment(null);
          }}
        >
          <span>▤</span> Assignments
        </button>

        <button
          className={
            tab === "evaluations"
              ? "nav-item active"
              : "nav-item"
          }
          onClick={() => {
            setTab("evaluations");
            setSelectedAssignment(null);
          }}
        >
          <span>✓</span> Evaluations
        </button>

        <div className="sidebar-bottom">
          <div className="user-mini">
            <div className="avatar">
              {user.name?.charAt(0).toUpperCase()}
            </div>

            <div>
              <strong>{user.name}</strong>
              <small>{user.role}</small>
            </div>
          </div>

          <button className="logout-btn" onClick={logout}>
            Sign out
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <span className="eyebrow">
              INTERNAL EVALUATION SYSTEM
            </span>

            <h2>
              {tab === "overview"
                ? "Overview"
                : tab === "assignments"
                  ? "Assignments"
                  : "Evaluations"}
            </h2>
          </div>

          <div className="top-user">
            <span className="role-chip">{user.role}</span>

            <div className="avatar">
              {user.name?.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <section className="content">
          {error && (
            <div className="alert error">{error}</div>
          )}

          {notice && (
            <div className="alert success">{notice}</div>
          )}

          {/* OVERVIEW */}
          {tab === "overview" && (
            <>
              <div className="welcome-row">
                <div>
                  <h1>
                    Hello, {user.name.split(" ")[0]}!
                  </h1>

                  <p className="muted">
                    {isAdmin
                      ? "Here is an overview of your evaluation system."
                      : "Here are your assigned student evaluations."}
                  </p>
                </div>

                <button
                  className="outline-btn"
                  onClick={loadDashboard}
                >
                  ↻ Refresh
                </button>
              </div>

              <div className="stats-grid">
                <StatCard
                  title="Total assignments"
                  value={assignments.length}
                  icon="▤"
                />

                <StatCard
                  title="Completed evaluations"
                  value={evaluations.length}
                  icon="✓"
                />

                <StatCard
                  title={
                    isAdmin
                      ? "Registered evaluators"
                      : "Pending assignments"
                  }
                  value={
                    isAdmin
                      ? evaluators.length
                      : assignments.filter(
                          (a) => a.status === "ASSIGNED"
                        ).length
                  }
                  icon="◎"
                />
              </div>

              <div className="section-heading">
                <div>
                  <h3>
                    {isAdmin
                      ? "Recent assignments"
                      : "Your assigned work"}
                  </h3>
                  <p className="muted">
                    Latest records from the database
                  </p>
                </div>

                <button
                  className="text-btn"
                  onClick={() => setTab("assignments")}
                >
                  View all →
                </button>
              </div>

              <AssignmentList
                assignments={assignments.slice(0, 5)}
                isAdmin={isAdmin}
                onEvaluate={setSelectedAssignment}
              />

              {!isAdmin && selectedAssignment && (
                <EvaluationForm
                  assignment={selectedAssignment}
                  form={evaluationForm}
                  setForm={setEvaluationForm}
                  onSubmit={submitEvaluation}
                  onCancel={() => setSelectedAssignment(null)}
                  loading={loading}
                />
              )}
            </>
          )}

          {/* ASSIGNMENTS */}
          {tab === "assignments" && (
            <>
              {isAdmin && (
                <>
                  <div className="section-heading">
                    <div>
                      <h3>Create an assignment</h3>
                      <p className="muted">
                        Assign a student submission to an evaluator.
                      </p>
                    </div>
                  </div>

                  <form
                    className="panel assignment-form"
                    onSubmit={createAssignment}
                  >
                    <div className="form-grid">
                      <div>
                        <label>Assignment title</label>

                        <input
                          required
                          value={assignmentForm.title}
                          onChange={(e) =>
                            setAssignmentForm({
                              ...assignmentForm,
                              title: e.target.value
                            })
                          }
                          placeholder="Enter assignment title"
                        />
                      </div>

                      <div>
                        <label>Student name</label>

                        <input
                          required
                          value={assignmentForm.studentName}
                          onChange={(e) =>
                            setAssignmentForm({
                              ...assignmentForm,
                              studentName: e.target.value
                            })
                          }
                          placeholder="Enter student name"
                        />
                      </div>

                      <div>
                        <label>Evaluator</label>

                        <select
                          required
                          value={assignmentForm.evaluator}
                          onChange={(e) =>
                            setAssignmentForm({
                              ...assignmentForm,
                              evaluator: e.target.value
                            })
                          }
                        >
                          <option value="">Choose evaluator</option>

                          {evaluators.map((e) => (
                            <option
                              key={e._id}
                              value={e._id}
                            >
                              {e.name} ({e.email})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label>Maximum score</label>

                        <input
                          type="number"
                          min="1"
                          required
                          value={assignmentForm.maxScore}
                          onChange={(e) =>
                            setAssignmentForm({
                              ...assignmentForm,
                              maxScore: e.target.value
                            })
                          }
                        />
                      </div>

                      <div>
                        <label>Submission URL</label>

                        <input
                          type="url"
                          value={assignmentForm.submissionUrl}
                          onChange={(e) =>
                            setAssignmentForm({
                              ...assignmentForm,
                              submissionUrl: e.target.value
                            })
                          }
                          placeholder="https://..."
                        />
                      </div>

                      <div>
                        <label>Due date</label>

                        <input
                          type="date"
                          value={assignmentForm.dueDate}
                          onChange={(e) =>
                            setAssignmentForm({
                              ...assignmentForm,
                              dueDate: e.target.value
                            })
                          }
                        />
                      </div>
                    </div>

                    <label>Description</label>

                    <textarea
                      required
                      rows="3"
                      value={assignmentForm.description}
                      onChange={(e) =>
                        setAssignmentForm({
                          ...assignmentForm,
                          description: e.target.value
                        })
                      }
                      placeholder="Describe the evaluation task"
                    />

                    <button
                      className="primary-btn"
                      disabled={loading || evaluators.length === 0}
                    >
                      {loading
                        ? "Creating..."
                        : "Create assignment"}
                    </button>

                    {evaluators.length === 0 && (
                      <p className="muted">
                        Register at least one evaluator before
                        creating assignments.
                      </p>
                    )}
                  </form>
                </>
              )}

              <div className="section-heading">
                <div>
                  <h3>
                    {isAdmin
                      ? "All assignments"
                      : "My assigned work"}
                  </h3>

                  <p className="muted">
                    {assignments.length} records found
                  </p>
                </div>

                <button
                  className="outline-btn"
                  onClick={loadDashboard}
                >
                  Refresh
                </button>
              </div>

              <AssignmentList
                assignments={assignments}
                isAdmin={isAdmin}
                onEvaluate={setSelectedAssignment}
              />

              {!isAdmin && selectedAssignment && (
                <EvaluationForm
                  assignment={selectedAssignment}
                  form={evaluationForm}
                  setForm={setEvaluationForm}
                  onSubmit={submitEvaluation}
                  onCancel={() => setSelectedAssignment(null)}
                  loading={loading}
                />
              )}
            </>
          )}

          {/* EVALUATIONS */}
          {tab === "evaluations" && (
            <>
              <div className="section-heading">
                <div>
                  <h3>
                    {isAdmin
                      ? "All submitted evaluations"
                      : "My submitted evaluations"}
                  </h3>

                  <p className="muted">
                    Submitted scores and remarks
                  </p>
                </div>

                <button
                  className="outline-btn"
                  onClick={loadDashboard}
                >
                  Refresh
                </button>
              </div>

              {evaluations.length === 0 ? (
                <EmptyState message="No evaluations have been submitted yet." />
              ) : (
                <div className="evaluation-list">
                  {evaluations.map((evaluation) => (
                    <article
                      className="panel evaluation-card"
                      key={evaluation._id}
                    >
                      <div className="evaluation-top">
                        <div>
                          <h3>
                            {evaluation.assignment?.title || "Assignment"}
                          </h3>

                          <p className="muted">
                            Student: {evaluation.assignment?.studentName || "—"}
                          </p>
                        </div>

                        <span className="status-pill evaluated">
                          FINAL
                        </span>
                      </div>

                      <div className="score-display">
                        <strong>{evaluation.score}</strong>
                        <span>
                          / {evaluation.assignment?.maxScore ?? "—"}
                        </span>
                      </div>

                      {isAdmin && (
                        <p className="muted">
                          Evaluator: {evaluation.evaluator?.name || "—"}
                        </p>
                      )}

                      <div className="remarks">
                        <strong>Remarks</strong>
                        <p>{evaluation.remarks}</p>
                      </div>

                      <small className="muted">
                        Submitted: {new Date(
                          evaluation.submittedAt
                        ).toLocaleString()}
                      </small>

                      <div className="final-note">
                        ✓ This evaluation is final and cannot be edited.
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </>
          )}

          {loading && (
            <div className="loading-text">
              Loading your records...
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

// Dashboard statistic card
function StatCard({ title, value, icon }) {
  return (
    <div className="panel stat-card">
      <div className="stat-icon">{icon}</div>
      <p className="muted">{title}</p>
      <h2>{value}</h2>
    </div>
  );
}

// Empty state
function EmptyState({ message }) {
  return (
    <div className="panel empty-state">
      {message}
    </div>
  );
}

// Assignment list
function AssignmentList({
  assignments,
  isAdmin,
  onEvaluate
}) {
  if (!assignments.length) {
    return <EmptyState message="No assignments found." />;
  }

  return (
    <div className="assignment-list">
      {assignments.map((assignment) => (
        <article
          className="panel assignment-card"
          key={assignment._id}
        >
          <div className="assignment-info">
            <div className="assignment-top">
              <h3>{assignment.title}</h3>

              <span
                className={
                  assignment.status === "EVALUATED"
                    ? "status-pill evaluated"
                    : "status-pill assigned"
                }
              >
                {assignment.status}
              </span>
            </div>

            <p className="muted">
              Student: {assignment.studentName}
            </p>

            <p>{assignment.description}</p>

            {isAdmin && (
              <p className="muted">
                Evaluator: {assignment.evaluator?.name || "—"}
              </p>
            )}

            <p className="muted">
              Maximum score: {assignment.maxScore}
            </p>

            {assignment.submissionUrl && (
              <a
                href={assignment.submissionUrl}
                target="_blank"
                rel="noreferrer"
              >
                View submission ↗
              </a>
            )}
          </div>

          {!isAdmin && assignment.status === "ASSIGNED" && (
            <button
              className="primary-btn"
              onClick={() => onEvaluate(assignment)}
            >
              Evaluate
            </button>
          )}
        </article>
      ))}
    </div>
  );
}

// Evaluation submission form
function EvaluationForm({
  assignment,
  form,
  setForm,
  onSubmit,
  onCancel,
  loading
}) {
  return (
    <form
      className="panel evaluation-form"
      onSubmit={onSubmit}
    >
      <h3>Submit evaluation</h3>

      <p className="muted">
        {assignment.title} · {assignment.studentName}
      </p>

      <label>Score (maximum {assignment.maxScore})</label>

      <input
        type="number"
        required
        min="0"
        max={assignment.maxScore}
        step="any"
        value={form.score}
        onChange={(e) =>
          setForm({
            ...form,
            score: e.target.value
          })
        }
      />

      <label>Remarks</label>

      <textarea
        required
        rows="4"
        value={form.remarks}
        onChange={(e) =>
          setForm({
            ...form,
            remarks: e.target.value
          })
        }
        placeholder="Enter evaluation remarks"
      />

      <div className="button-row">
        <button
          className="primary-btn"
          disabled={loading}
        >
          {loading
            ? "Submitting..."
            : "Submit final evaluation"}
        </button>

        <button
          type="button"
          className="outline-btn"
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>

      <p className="final-note">
        Once submitted, the score and remarks cannot be changed.
      </p>
    </form>
  );
}

export default App;
