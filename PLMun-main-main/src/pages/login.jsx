import React, { useState } from "react";
import "../styles/login.css";
import { DEMO_ACCOUNTS } from "../utils/permissions";

export default function Login({ onLoginSuccess }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleLoginSubmit = (e) => {
    e.preventDefault();

    const matchedAccount = DEMO_ACCOUNTS.find(
      (acc) =>
        acc.email.toLowerCase() === email.trim().toLowerCase() &&
        acc.password === password
    );

    if (matchedAccount) {
      setError("");
      localStorage.setItem("isLoggedIn", "true");
      localStorage.setItem("plmun_current_user", JSON.stringify(matchedAccount));
      onLoginSuccess(matchedAccount);
    } else {
      setError("Invalid email address or password.");
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <h1>PLMun Finance Portal</h1>
        <p>Sign in using your assigned PLMun email and password</p>

        <form onSubmit={handleLoginSubmit}>
          <label>Email Address</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your PLMun email"
            required
          />

          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            required
          />

          {error && <p className="login-error">{error}</p>}

          <button type="submit">Log In</button>
        </form>
      </div>
    </div>
  );
}