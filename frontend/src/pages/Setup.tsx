import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { ShieldCheck, Eye, EyeOff, AlertCircle, CheckCircle2, Circle } from "lucide-react";
import api from "../api";
import { Button } from "../components/ui";

const inputCls =
  "w-full h-10 rounded-lg border border-border bg-white px-3 text-sm text-ink placeholder:text-subtle " +
  "focus:outline-none focus:border-brand-300 focus:ring-2 focus:ring-brand/30 transition";

export default function Setup() {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const pwdOk = password.length >= 8;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api.post("/auth/setup", { username, password });
      toast.success("Admin creado. Ya podés ingresar.");
      navigate("/login");
    } catch (err: any) {
      setError(err.response?.data?.error || "Error al crear admin");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-surface px-4 py-10 bg-[radial-gradient(ellipse_at_top,_#e0e7ff_0%,_transparent_60%)]">
      <div className="w-full max-w-sm animate-fade-in">
        <div className="flex flex-col items-center mb-6">
          <img src="/logo_tiarg.png" alt="TIARG" className="h-12 w-auto object-contain mb-4" />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-100 bg-brand-50 px-2.5 py-1 text-2xs font-semibold text-brand-700 mb-2">
            <ShieldCheck size={12} /> Configuración inicial
          </span>
          <h1 className="text-xl font-bold text-ink tracking-tight text-center">Creá el usuario administrador</h1>
          <p className="text-muted text-sm mt-1 text-center">
            Este paso se hace <strong className="text-ink-soft">una sola vez</strong>. Después vas a poder crear el resto de los usuarios desde Administración.
          </p>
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
              <label htmlFor="setup-user" className="block text-sm font-medium text-ink mb-1.5">Nombre de usuario</label>
              <input
                id="setup-user"
                className={inputCls}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                autoFocus
              />
            </div>

            <div>
              <label htmlFor="setup-pwd" className="block text-sm font-medium text-ink mb-1.5">Contraseña</label>
              <div className="relative">
                <input
                  id="setup-pwd"
                  type={showPwd ? "text" : "password"}
                  className={`${inputCls} pr-10`}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="mínimo 8 caracteres"
                  autoComplete="new-password"
                  aria-describedby="setup-pwd-hint"
                  aria-invalid={password.length > 0 && !pwdOk}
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
              <p
                id="setup-pwd-hint"
                className={`mt-1.5 flex items-center gap-1.5 text-xs ${
                  pwdOk ? "text-success-ink" : password.length > 0 ? "text-warning-ink" : "text-muted"
                }`}
              >
                {pwdOk ? <CheckCircle2 size={13} /> : <Circle size={13} />}
                {pwdOk
                  ? "La contraseña cumple el mínimo"
                  : `La contraseña debe tener al menos 8 caracteres${password.length > 0 ? ` (faltan ${8 - password.length})` : ""}`}
              </p>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={loading}
              disabled={!username || !pwdOk}
              leftIcon={<ShieldCheck size={16} />}
              className="w-full justify-center h-10"
            >
              {loading ? "Creando..." : "Crear administrador"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
