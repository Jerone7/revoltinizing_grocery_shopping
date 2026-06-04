import { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../services/firebaseClient";

// Firebase email/password doesn't need a callback page, but we keep
// this route alive in case other auth providers are added later.
// It waits for auth state then redirects to the intended destination.
const AuthCallback = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const redirectTo = location.state?.from?.pathname || "/profile";

    useEffect(() => {
        if (!auth) {
            navigate("/login", { replace: true });
            return undefined;
        }

        const unsubscribe = onAuthStateChanged(auth, (user) => {
            if (user) {
                navigate(redirectTo, { replace: true });
            } else {
                navigate("/login", { replace: true });
            }
            unsubscribe();
        });
        return () => unsubscribe();
    }, [navigate, redirectTo]);

    return (
        <div className="d-flex justify-content-center align-items-center" style={{ minHeight: "60vh" }}>
            <div className="spinner-border text-success" role="status">
                <span className="visually-hidden">Logging in...</span>
            </div>
        </div>
    );
};

export default AuthCallback;
