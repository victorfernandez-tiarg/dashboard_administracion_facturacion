import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogIn, Eye, EyeOff, AlertCircle, User, Lock } from "lucide-react";
import { Button } from "../components/ui";

interface LoginProps { onLogin: (u: string, p: string) => Promise<void> }

const inputCls =
  "w-full h-10 rounded-lg border bg-white pl-9 pr-3 text-sm text-ink placeholder:text-subtle " +
  "focus:outline-none focus:ring-2 transition";

export default function Login({ onLogin }: LoginProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError("Completá usuario y contraseña.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await onLogin(username, password);
      navigate("/");
    } catch (err: any) {
      setError(err.response?.data?.error || "Usuario o contraseña incorrectos");
    } finally {
      setLoading(false);
    }
  };

  const fieldState = error
    ? "border-danger-line focus:border-danger focus:ring-danger/20"
    : "border-border focus:border-brand-300 focus:ring-brand/30";

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-surface px-4 py-10 bg-[radial-gradient(ellipse_at_top,_#e0e7ff_0%,_transparent_60%)]">
      <div className="w-full max-w-sm animate-fade-in">
        <div className="flex flex-col items-center mb-6">
          <img src="/logo_tiarg.png" alt="TIARG" className="h-12 w-auto object-contain mb-4" />
          <h1 className="text-2xl font-bold text-ink tracking-tight">Finnegans BI</h1>
          <p className="text-muted text-sm mt-1">Ingresá con tus credenciales</p>
        </div>

        <div className="bg-white border border-border rounded-2xl shadow-pop p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-danger-line bg-danger-soft px-3 py-2.5 text-sm text-danger-ink animate-pop-in"
              >
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="login-user" className="block text-sm font-medium text-ink mb-1.5">Usuario</label>
              <div className="relative">
                <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-subtle pointer-events-none" />
                <input
                  id="login-user"
                  className={`${inputCls} ${fieldState}`}
                  value={username}
                  onChange={(e) => { setUsername(e.target.value); if (error) setError(null); }}
                  placeholder="nombre de usuario"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  aria-invalid={!!error}
                  autoFocus
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-pwd" className="block text-sm font-medium text-ink mb-1.5">Contraseña</label>
              <div className="relative">
                <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-subtle pointer-events-none" />
                <input
                  id="login-pwd"
                  type={showPwd ? "text" : "password"}
                  className={`${inputCls} pr-10 ${fieldState}`}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); if (error) setError(null); }}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  aria-invalid={!!error}
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  aria-label={showPwd ? "Ocultar contraseña" : "Mostrar contraseña"}
                  title={showPwd ? "Ocultar contraseña" : "Mostrar contraseña"}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-subtle hover:text-ink"
                >
                  {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={loading}
              leftIcon={<LogIn size={16} />}
              className="w-full justify-center h-10"
            >
              {loading ? "Ingresando..." : "Ingresar"}
            </Button>
          </form>
        </div>

        <p className="text-center text-2xs text-subtle mt-6">Tablero interno · datos exportados de Finnegans ERP</p>
      </div>
    </div>
  );
}
