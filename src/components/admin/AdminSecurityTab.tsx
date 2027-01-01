import { Eye, EyeOff, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';

interface AdminSecurityTabProps {
  userEmail: string;
  onToast: (message: string, isError?: boolean) => void;
}

function getPasswordStrength(pwd: string): { label: string; color: string; score: number } {
  if (!pwd) return { label: '', color: 'var(--color-border)', score: 0 };
  let score = 0;
  if (pwd.length >= 8) score++;
  if (pwd.length >= 12) score++;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score++;
  if (/\d/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;

  if (score <= 2) return { label: 'Débil', color: '#B91C1C', score: 1 };
  if (score <= 3) return { label: 'Media', color: '#B45309', score: 2 };
  return { label: 'Fuerte', color: '#1F8A55', score: 3 };
}

export function AdminSecurityTab({ userEmail, onToast }: AdminSecurityTabProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  const strength = getPasswordStrength(newPassword);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!supabase) {
      setError('Supabase no está configurado.');
      return;
    }

    if (!currentPassword) {
      setError('Ingresa tu contraseña actual para confirmar tu identidad.');
      return;
    }

    if (newPassword.length < 8) {
      setError('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }

    if (newPassword === currentPassword) {
      setError('La nueva contraseña debe ser diferente a la actual.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('La confirmación no coincide con la nueva contraseña.');
      return;
    }

    setSaving(true);
    try {
      // Re-authenticate with current password before allowing update
      const { error: verifyErr } = await supabase.auth.signInWithPassword({
        email: userEmail,
        password: currentPassword,
      });

      if (verifyErr) {
        setError('La contraseña actual no es correcta.');
        return;
      }

      const { error: updateErr } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateErr) {
        if (/same password/i.test(updateErr.message)) {
          setError('La nueva contraseña debe ser diferente a la actual.');
        } else if (/weak|pwned|leaked/i.test(updateErr.message)) {
          setError('Esa contraseña es demasiado débil o insegura. Elige una más fuerte.');
        } else {
          setError('No se pudo actualizar la contraseña. Inténtalo de nuevo.');
        }
        return;
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowCurrent(false);
      setShowNew(false);
      setSuccess(true);
      onToast('Contraseña actualizada correctamente.');
    } catch {
      setError('Ocurrió un error al conectar con el servidor de autenticación.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxWidth: 640 }}>
      <div className="admin-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <KeyRound size={19} aria-hidden="true" />
          <h2>Cambiar contraseña del administrador</h2>
        </div>
        <p style={{ fontSize: '0.88rem', color: 'var(--color-text-muted)' }}>
          Sesión actual: <strong>{userEmail}</strong>. Por seguridad, te pedimos confirmar tu
          contraseña actual antes de guardar una nueva.
        </p>

        {error && (
          <div className="admin-alert" role="alert">
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            style={{
              padding: '0.78rem 1rem',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.86rem',
              fontWeight: 600,
              border: '1px solid #A7F3D0',
              background: '#ECFDF5',
              color: '#065F46',
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
            }}
          >
            <ShieldCheck size={17} aria-hidden="true" />
            Tu contraseña ha sido actualizada. Úsala la próxima vez que inicies sesión.
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }} noValidate>
          <div className="field">
            <label htmlFor="sec-current-password">Contraseña actual *</label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                id="sec-current-password"
                type={showCurrent ? 'text' : 'password'}
                required
                autoComplete="current-password"
                placeholder="Ingresa tu contraseña actual"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                style={{ paddingRight: '2.7rem' }}
              />
              <button
                type="button"
                onClick={() => setShowCurrent((v) => !v)}
                aria-label={showCurrent ? 'Ocultar contraseña actual' : 'Ver contraseña actual'}
                style={{
                  position: 'absolute',
                  right: '0.5rem',
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--color-text-muted)',
                  padding: '0.35rem',
                  display: 'inline-flex',
                }}
              >
                {showCurrent ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <div className="field">
            <label htmlFor="sec-new-password">Nueva contraseña *</label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                id="sec-new-password"
                type={showNew ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="Mínimo 8 caracteres"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                style={{ paddingRight: '2.7rem' }}
              />
              <button
                type="button"
                onClick={() => setShowNew((v) => !v)}
                aria-label={showNew ? 'Ocultar nueva contraseña' : 'Ver nueva contraseña'}
                style={{
                  position: 'absolute',
                  right: '0.5rem',
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--color-text-muted)',
                  padding: '0.35rem',
                  display: 'inline-flex',
                }}
              >
                {showNew ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>

            {newPassword && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginTop: '0.25rem' }}>
                <div style={{ display: 'flex', gap: '0.25rem', flex: 1 }}>
                  {[1, 2, 3].map((step) => (
                    <span
                      key={step}
                      style={{
                        height: 5,
                        flex: 1,
                        borderRadius: 99,
                        background:
                          step <= strength.score ? strength.color : 'var(--color-border)',
                        transition: 'background-color 200ms ease',
                      }}
                    />
                  ))}
                </div>
                <span style={{ fontSize: '0.76rem', fontWeight: 700, color: strength.color }}>
                  {strength.label}
                </span>
              </div>
            )}
          </div>

          <div className="field">
            <label htmlFor="sec-confirm-password">Confirmar nueva contraseña *</label>
            <input
              id="sec-confirm-password"
              type={showNew ? 'text' : 'password'}
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="Repite la nueva contraseña"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '0.35rem' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Lock size={16} aria-hidden="true" />
              {saving ? 'Actualizando…' : 'Actualizar contraseña'}
            </button>
          </div>
        </form>
      </div>

      <div className="admin-card">
        <h2>Recomendaciones de seguridad</h2>
        <ul style={{ margin: 0, paddingLeft: '1.15rem', fontSize: '0.86rem', color: 'var(--color-text-muted)', display: 'grid', gap: '0.35rem' }}>
          <li>Usa al menos 10–12 caracteres combinando mayúsculas, minúsculas, números y símbolos.</li>
          <li>No reutilices una contraseña que uses en tu correo o redes sociales.</li>
          <li>Cuando termines de editar en un equipo compartido, pulsa <strong>Cerrar sesión</strong>.</li>
        </ul>
      </div>
    </div>
  );
}
