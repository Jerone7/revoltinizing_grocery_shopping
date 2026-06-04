import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth, isFirebaseConfigured } from "../services/firebaseClient";
import { getFirebaseAuthErrorMessage } from "../utils/firebaseAuthErrors";
import "./ForgotPassword.css";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REDIRECT_DELAY_SECONDS = 5;

const ForgotPassword = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const initialEmail = useMemo(
        () => location.state?.email?.trim() || "",
        [location.state]
    );

    const [email, setEmail] = useState(initialEmail);
    const [error, setError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const [redirectCountdown, setRedirectCountdown] = useState(0);

    useEffect(() => {
        if (!successMessage || redirectCountdown <= 0) {
            return undefined;
        }

        const timeoutId = window.setTimeout(() => {
            if (redirectCountdown === 1) {
                navigate("/login", {
                    replace: true,
                    state: {
                        email: email.trim(),
                        resetEmailSent: true,
                    },
                });
                return;
            }

            setRedirectCountdown((currentValue) => currentValue - 1);
        }, 1000);

        return () => {
            window.clearTimeout(timeoutId);
        };
    }, [successMessage, redirectCountdown, email, navigate]);

    const handleSubmit = async (event) => {
        event.preventDefault();

        const trimmedEmail = email.trim();

        setError("");
        setSuccessMessage("");

        if (!auth) {
            setError("Password reset is not available right now. Configure Firebase in client/.env.");
            return;
        }

        if (!trimmedEmail) {
            setError("Please enter your email address.");
            return;
        }

        if (!emailPattern.test(trimmedEmail)) {
            setError("Please enter a valid email address.");
            return;
        }

        setLoading(true);

        try {
            await sendPasswordResetEmail(auth, trimmedEmail);
            setSuccessMessage("Password reset email sent. Please check your inbox.");
            setRedirectCountdown(REDIRECT_DELAY_SECONDS);
        } catch (err) {
            setError(getFirebaseAuthErrorMessage(err.code));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="forgot-password-page">
            <div className="forgot-password-card">
                <button
                    type="button"
                    className="forgot-password-back"
                    onClick={() => navigate("/login")}
                    aria-label="Back to login"
                >
                    Back
                </button>

                <div className="forgot-password-header">
                    <p className="forgot-password-eyebrow">Account recovery</p>
                    <h1>Forgot your password?</h1>
                    <p>
                        Enter the email address associated with your account and
                        we&apos;ll send you a reset link.
                    </p>
                </div>

                {!isFirebaseConfigured && (
                    <div className="forgot-password-message forgot-password-message--error" role="alert">
                        Password reset is disabled until the Firebase `VITE_FIREBASE_*` values are added to `client/.env`.
                    </div>
                )}

                <form onSubmit={handleSubmit} className="forgot-password-form" noValidate>
                    <label htmlFor="reset-email">Email address</label>
                    <input
                        id="reset-email"
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        placeholder="name@example.com"
                        disabled={loading}
                        autoComplete="email"
                    />

                    {error ? (
                        <div className="forgot-password-message forgot-password-message--error" role="alert">
                            {error}
                        </div>
                    ) : null}

                    {successMessage ? (
                        <div className="forgot-password-message forgot-password-message--success" role="status">
                            <div>{successMessage}</div>
                            <div className="forgot-password-success-meta">
                                Returning to sign in in {redirectCountdown} second{redirectCountdown === 1 ? "" : "s"}.
                            </div>
                        </div>
                    ) : null}

                    <button
                        type="submit"
                        className="forgot-password-submit"
                        disabled={loading || !email.trim() || !isFirebaseConfigured}
                    >
                        {loading ? "Sending..." : "Reset Password"}
                    </button>
                </form>

                {successMessage ? (
                    <button
                        type="button"
                        className="forgot-password-secondary"
                        onClick={() =>
                            navigate("/login", {
                                replace: true,
                                state: {
                                    email: email.trim(),
                                    resetEmailSent: true,
                                },
                            })
                        }
                    >
                        Back to sign in now
                    </button>
                ) : null}

                <p className="forgot-password-footer">
                    Remembered your password? <Link to="/login">Back to sign in</Link>
                </p>
            </div>
        </div>
    );
};

export default ForgotPassword;
