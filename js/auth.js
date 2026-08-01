/* ============================================================
   auth.js — login.html only
   ============================================================ */

document.addEventListener("DOMContentLoaded", () => {
  redirectIfLoggedIn();

  const form = document.getElementById("loginForm");
  const errorBox = document.getElementById("authError");
  const submitBtn = document.getElementById("loginBtn");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    errorBox.style.display = "none";

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner"></span> Signing in...';

    auth.signInWithEmailAndPassword(email, password)
      .then(() => {
        window.location.href = "dashboard.html";
      })
      .catch((err) => {
        errorBox.textContent = friendlyAuthError(err.code);
        errorBox.style.display = "block";
        submitBtn.disabled = false;
        submitBtn.textContent = "Sign In";
      });
  });
});

function friendlyAuthError(code) {
  switch (code) {
    case "auth/invalid-email": return "That email address is not valid.";
    case "auth/user-not-found": return "No account found with this email.";
    case "auth/wrong-password": return "Incorrect password.";
    case "auth/invalid-credential": return "Incorrect email or password.";
    case "auth/too-many-requests": return "Too many attempts. Please try again in a few minutes.";
    default: return "Sign in failed. Please try again.";
  }
}
