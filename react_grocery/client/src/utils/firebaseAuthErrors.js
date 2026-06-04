export const getFirebaseAuthErrorMessage = (code) => {
    switch (code) {
        case "auth/invalid-email":
            return "Please enter a valid email address.";
        case "auth/missing-email":
            return "Email address is required.";
        case "auth/user-not-found":
            return "No account found with this email address. Please register first.";
        case "auth/wrong-password":
            return "Incorrect password. Please try again.";
        case "auth/invalid-credential":
            return "Incorrect email or password.";
        case "auth/email-already-in-use":
            return "An account already exists with this email.";
        case "auth/weak-password":
            return "Password must be at least 6 characters.";
        case "auth/too-many-requests":
            return "Too many attempts. Please wait and try again.";
        case "auth/operation-not-allowed":
            return "This operation is not enabled in Firebase Console.";
        default:
            return "Something went wrong. Please try again.";
    }
};
