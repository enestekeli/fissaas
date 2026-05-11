import { FormEvent, useState } from "react";
import { loginAccountant } from "../api";

interface AccountantLoginPanelProps {
  onLogin: () => void;
}

export function AccountantLoginPanel({ onLogin }: AccountantLoginPanelProps) {
  const [email, setEmail] = useState("demo@fiss.test");
  const [password, setPassword] = useState("Demo12345");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const result = await loginAccountant(email, password);
      localStorage.setItem("accountant_token", result.token);
      onLogin();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Giris basarisiz.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="login-panel">
      <h1>Musavir Girisi</h1>
      <form className="form" onSubmit={submit}>
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>
        <label>
          Sifre
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>
        {error ? <div className="error-message">{error}</div> : null}
        <button className="primary-button" type="submit" disabled={loading}>
          {loading ? "Giris yapiliyor" : "Giris Yap"}
        </button>
      </form>
    </section>
  );
}
