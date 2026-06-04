import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
} from "firebase/auth";
import { auth, isFirebaseConfigured } from "../services/firebaseClient";
import { getFirebaseAuthErrorMessage } from "../utils/firebaseAuthErrors";
import "./Login.css";

const Login = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [tab, setTab] = useState("signin");
    const [email, setEmail] = useState(() => location.state?.email?.trim() || "");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPass, setShowPass] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const redirectTo = location.state?.from?.pathname || "/profile";
    const showResetSuccess = Boolean(location.state?.resetEmailSent);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");

        if (!auth) {
            setError("Login is not available right now. Configure Firebase in client/.env.");
            return;
        }

        if (tab === "register" && password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        setLoading(true);

        try {
            if (tab === "signin") {
                await signInWithEmailAndPassword(auth, email.trim(), password);
            } else {
                await createUserWithEmailAndPassword(auth, email.trim(), password);
            }

            navigate(redirectTo, { replace: true });
        } catch (err) {
            setError(getFirebaseAuthErrorMessage(err.code));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-overlay d-flex justify-content-center align-items-center min-vh-100">
            <div
                className="card shadow-lg border-0 rounded-4 p-4"
                style={{ maxWidth: "440px", width: "100%" }}
            >
                <button
                    type="button"
                    className="btn btn-light position-absolute top-0 start-0 m-3 rounded-circle"
                    onClick={() => navigate("/")}
                    style={{
                        width: "40px",
                        height: "40px",
                        padding: 0,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                    }}
                    aria-label="Back to home"
                >
                    Back
                </button>

                <div className="card-body text-center mt-4">
                    <div className="mb-4">
                        <div style={{ fontSize: "2.5rem", marginBottom: "8px" }}>Store</div>
                        <h2 className="fs-3 fw-bold mb-1">NM Store</h2>
                        <p className="text-muted small">Your one-stop grocery destination</p>
                    </div>

                    <div className="d-flex mb-4 rounded-3 overflow-hidden border">
                        <button
                            type="button"
                            className={`btn flex-fill rounded-0 fw-semibold ${tab === "signin" ? "btn-success text-white" : "btn-light text-muted"}`}
                            onClick={() => {
                                setTab("signin");
                                setError("");
                            }}
                        >
                            Sign In
                        </button>
                        <button
                            type="button"
                            className={`btn flex-fill rounded-0 fw-semibold ${tab === "register" ? "btn-success text-white" : "btn-light text-muted"}`}
                            onClick={() => {
                                setTab("register");
                                setError("");
                            }}
                        >
                            Register
                        </button>
                    </div>

                    {error && (
                        <div className="alert alert-danger py-2 mb-3 small rounded-3" role="alert">
                            {error}
                        </div>
                    )}

                    {showResetSuccess && (
                        <div className="alert alert-success py-2 mb-3 small rounded-3" role="status">
                            Reset email sent. Check your inbox, then sign in after updating your password.
                        </div>
                    )}

                    {!isFirebaseConfigured && (
                        <div className="alert alert-warning py-2 mb-3 small rounded-3" role="alert">
                            Login is disabled until the Firebase `VITE_FIREBASE_*` values are added to `client/.env`.
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="login-form">
                        <div className="form-floating mb-3">
                            <input
                                type="email"
                                className="form-control rounded-3"
                                id="emailInput"
                                name="email"
                                placeholder="name@example.com"
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                required
                                disabled={loading}
                                autoComplete="email"
                            />
                            <label htmlFor="emailInput">Email address</label>
                        </div>

                        <div className="form-floating mb-3 position-relative">
                            <input
                                type={showPass ? "text" : "password"}
                                className="form-control rounded-3"
                                id="passwordInput"
                                name="password"
                                placeholder="Password"
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                required
                                disabled={loading}
                                autoComplete={tab === "signin" ? "current-password" : "new-password"}
                                style={{ paddingRight: "72px" }}
                            />
                            <label htmlFor="passwordInput">Password</label>
                            <button
                                type="button"
                                className="btn btn-link position-absolute top-50 end-0 translate-middle-y pe-3 login-password-toggle"
                                tabIndex={-1}
                                onClick={() => setShowPass((value) => !value)}
                            >
                                {showPass ? "Hide" : "Show"}
                            </button>
                        </div>

                        {tab === "signin" && (
                            <div className="text-end mb-3">
                                <Link
                                    to="/forgot-password"
                                    state={{ email: email.trim() }}
                                    className="login-forgot-link"
                                >
                                    Forgot Password?
                                </Link>
                            </div>
                        )}

                        {tab === "register" && (
                            <div className="form-floating mb-3">
                                <input
                                    type={showPass ? "text" : "password"}
                                    className="form-control rounded-3"
                                    id="confirmPasswordInput"
                                    name="confirmPassword"
                                    placeholder="Confirm Password"
                                    value={confirmPassword}
                                    onChange={(event) => setConfirmPassword(event.target.value)}
                                    required
                                    disabled={loading}
                                    autoComplete="new-password"
                                />
                                <label htmlFor="confirmPasswordInput">Confirm Password</label>
                            </div>
                        )}

                        <button
                            type="submit"
                            className="btn btn-success w-100 py-3 rounded-3 fw-bold"
                            disabled={!email.trim() || !password || loading || !isFirebaseConfigured}
                        >
                            {loading ? (
                                <>
                                    <span
                                        className="spinner-border spinner-border-sm me-2"
                                        role="status"
                                        aria-hidden="true"
                                    />
                                    {tab === "signin" ? "Signing in..." : "Creating account..."}
                                </>
                            ) : (
                                tab === "signin" ? "Sign In" : "Create Account"
                            )}
                        </button>
                    </form>

                    <p className="mt-3 text-muted" style={{ fontSize: "0.72rem" }}>
                        By continuing, you agree to our{" "}
                        <a href="#" className="text-decoration-none text-success fw-semibold">
                            Terms of service
                        </a>
                        {" & "}
                        <a href="#" className="text-decoration-none text-success fw-semibold">
                            Privacy policy
                        </a>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Login;
