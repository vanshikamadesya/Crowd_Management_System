import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getRequestErrorMessage } from '../api/client';
import loginBgImage from '../assets/LoginBgImage.png';
import { useAuth } from '../auth/authContext';
import { KloudspotLogo, MeshPatternSvg } from '../components/KloudspotLogo';
import { useI18n } from '../i18n/i18nContext';
import { ROUTES } from '../routes/paths';

interface LocationState {
  from?: {
    pathname?: string;
  };
}

export function LoginPage() {
  const { login } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage(t('login.required'));
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: trimmedEmail, password });
      const state = location.state as LocationState | null;
      const targetPath = state?.from?.pathname || ROUTES.overview;
      navigate(targetPath, { replace: true });
    } catch (error) {
      setErrorMessage(
        getRequestErrorMessage(error, t('login.invalid')),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="login-page"
      style={{ backgroundImage: `url(${loginBgImage})` }}
    >
      <div className="login-overlay" aria-hidden="true" />

      <div className="login-container">
        <section className="login-hero">
          <h1>
            {t('login.welcome1')}
            <br />
            {t('login.welcome2')}
          </h1>
        </section>

        <section className="login-card" aria-label={t('login.form')}>
          <div className="login-card-header">
            <MeshPatternSvg className="login-card-header-pattern" />
            <div className="login-card-brand">
              <KloudspotLogo />
            </div>
          </div>

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <div className="outlined-field">
              <label htmlFor="login-email" className="outlined-field-label">
                {t('login.id')} <span>*</span>
              </label>
              <input
                id="login-email"
                name="email"
                type="text"
                autoComplete="username"
                className="outlined-field-input"
                placeholder={t('login.idPlaceholder')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting}
                required
              />
            </div>

            <div className="outlined-field">
              <label htmlFor="login-password" className="outlined-field-label">
                {t('login.password')} <span>*</span>
              </label>
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                className="outlined-field-input has-trailing"
                placeholder={t('login.passwordPlaceholder')}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
                required
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? t('login.hidePassword') : t('login.showPassword')}
                title={showPassword ? t('login.hidePassword') : t('login.showPassword')}
              >
                {showPassword ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>

            {errorMessage && (
              <div className="form-error-banner" role="alert">
                {errorMessage}
              </div>
            )}

            <button
              type="submit"
              className="login-submit-btn"
              disabled={submitting}
            >
              {submitting ? t('login.submitting') : t('login.submit')}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
