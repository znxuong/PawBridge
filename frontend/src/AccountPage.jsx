import React, { useEffect, useState } from 'react';
import { api } from './api.js';
import { useI18n } from './i18n.jsx';
import { MemberHome } from './MemberHome.jsx';
import './account.css';

export function AccountPage({ adminOnly = false, children }) {
  const { lang, setLang } = useI18n();
  const tr = (vi, en) => lang === 'vi' ? vi : en;
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  function changeMode(nextMode) {
    setRegistering(nextMode);
    setShowPassword(false);
    setError(null);
  }

  useEffect(() => {
    let active = true;
    api.session().then(account => {
      if (active) setUser(account);
    }).catch(failure => {
      if (active && failure.status !== 401) setError(failure);
    }).finally(() => {
      if (active) setChecking(false);
    });
    return () => { active = false; };
  }, []);

  async function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const credentials = { email: form.get('email'), password: form.get('password') };
    const registration = registering ? {
      ...credentials,
      fullName: form.get('fullName').trim(),
      phone: form.get('phone').trim(),
    } : null;
    if (registration && form.get('passwordConfirmation') !== credentials.password) {
      const confirmation = event.currentTarget.elements.namedItem('passwordConfirmation');
      confirmation.setCustomValidity(tr('Hai mật khẩu chưa khớp.', 'Passwords do not match.'));
      confirmation.reportValidity();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      setUser(await (registration ? api.register(registration) : api.login(credentials)));
    } catch (failure) {
      setError(failure);
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setError(null);
    try {
      await api.logout();
      setUser(null);
    } catch (failure) {
      setError(failure);
    } finally {
      setBusy(false);
    }
  }

  const errorText = error && ({
    400: registering
      ? tr('Kiểm tra lại họ tên, số điện thoại, email và mật khẩu.', 'Check your name, phone number, email, and password.')
      : tr('Kiểm tra lại email và mật khẩu.', 'Check your email and password.'),
    401: tr('Email hoặc mật khẩu không đúng.', 'Incorrect email or password.'),
    409: tr('Email này đã được đăng ký.', 'This email is already registered.'),
  }[error.status] || tr('Không thể kết nối tài khoản. Vui lòng thử lại.', 'Account request failed. Please try again.'));

  if (adminOnly && user?.role === 'ADMIN') {
    return <>{errorText && <p className="account-error" role="alert">{errorText}</p>}{children(signOut)}</>;
  }
  if (!adminOnly && user?.role === 'MEMBER') {
    return <MemberHome user={user} onUpdate={setUser} onSignOut={signOut} signOutBusy={busy} signOutError={errorText} />;
  }

  return (
    <div className="account-shell">
      <header className="account-header">
        <a className="account-brand" href="/">
          <span className="account-brand-mark" aria-hidden="true">↗</span>
          PawBridge
        </a>
        <div className="account-header-actions">
          <a className="account-home" href="/">{tr('Về trang chủ', 'Back to home')}</a>
          <div className="lang-switch" role="group" aria-label={tr('Ngôn ngữ', 'Language')}>
            {['vi', 'en'].map(language => (
              <button key={language} type="button" className={lang === language ? 'is-active' : ''} aria-pressed={lang === language} onClick={() => setLang(language)}>{language.toUpperCase()}</button>
            ))}
          </div>
        </div>
      </header>
      <main className={registering && !user ? 'account-layout account-layout--register' : 'account-layout'}>
        <figure className="account-photo">
          <img src="/account-doorstep.jpg" alt={tr('Chó cứu hộ ngồi trước hiên nhà', 'A rescue dog sitting at a front door')} />
          <figcaption>
            <p>{tr('Một mái nhà cho mỗi bé.', 'A home for every paw.')}</p>
            <a href="/adopt/">{tr('Gặp các bé đang tìm nhà', 'Meet pets looking for a home')} <span aria-hidden="true">↗</span></a>
          </figcaption>
        </figure>
        <section className="account-panel" aria-label={tr('Tài khoản PawBridge', 'PawBridge account')}>
        {checking ? <p role="status">{tr('Đang kiểm tra phiên đăng nhập…', 'Checking session…')}</p> : (
          <>
            {!user && !adminOnly && (
              <div className="account-modes" role="group" aria-label={tr('Thao tác tài khoản', 'Account actions')}>
                <button type="button" disabled={busy} aria-pressed={!registering} onClick={() => changeMode(false)}>{tr('Đăng nhập', 'Sign in')}</button>
                <button type="button" disabled={busy} aria-pressed={registering} onClick={() => changeMode(true)}>{tr('Đăng ký', 'Register')}</button>
              </div>
            )}
            <h1>{user ? tr('Tài khoản của bạn', 'Your account') : adminOnly ? tr('Đăng nhập quản trị', 'Admin sign-in') : registering ? tr('Tạo tài khoản', 'Create account') : tr('Chào mừng trở lại', 'Welcome back')}</h1>
            {errorText && <p className="account-error" role="alert">{errorText}</p>}
            {user ? (
              <>
                {user.fullName && <p><strong>{user.fullName}</strong></p>}
                <p>{user.email}</p>
                {user.phone && <p>{user.phone}</p>}
                {adminOnly && <p role="alert">{tr('Trang này yêu cầu quyền quản trị.', 'This page requires administrator access.')}</p>}
                <div className="account-session-actions">
                  {user.role === 'ADMIN' && <a className="text-action" href="/admin/">{tr('Mở trang quản trị', 'Open admin dashboard')}</a>}
                  <button className="outline-cta" type="button" disabled={busy} onClick={signOut}>{tr('Đăng xuất', 'Sign out')}</button>
                </div>
              </>
            ) : (
              <>
                <form className="account-form" onSubmit={submit} aria-busy={busy}>
                  {registering && (
                    <div className="account-field">
                      <label htmlFor="account-name">{tr('Họ và tên', 'Full name')}</label>
                      <input id="account-name" name="fullName" autoComplete="name" required minLength={2} maxLength={120} />
                    </div>
                  )}
                  {registering && (
                    <div className="account-field">
                      <label htmlFor="account-phone">{tr('Số điện thoại', 'Phone number')}</label>
                      <input id="account-phone" name="phone" type="tel" autoComplete="tel" required maxLength={25} aria-describedby="account-phone-hint" />
                      <small id="account-phone-hint">{tr('Nhập từ 8 đến 15 chữ số, gồm mã quốc gia nếu có.', 'Enter 8 to 15 digits, including the country code if applicable.')}</small>
                    </div>
                  )}
                  <div className="account-field account-field--wide">
                    <label htmlFor="account-email">Email</label>
                    <input id="account-email" name="email" type="email" maxLength={254} autoComplete="username" required />
                  </div>
                  <div className="account-field">
                    <label htmlFor="account-password">{tr('Mật khẩu', 'Password')}</label>
                    <div className="account-password">
                      <input id="account-password" key={String(registering)} name="password" type={showPassword ? 'text' : 'password'} required minLength={registering ? 10 : undefined} maxLength={72} autoComplete={registering ? 'new-password' : 'current-password'} aria-describedby={registering ? 'account-password-hint' : undefined}
                        onInput={event => event.currentTarget.form.elements.namedItem('passwordConfirmation')?.setCustomValidity('')} />
                      <button type="button" aria-controls="account-password" onClick={() => setShowPassword(!showPassword)}>{showPassword ? tr('Ẩn', 'Hide') : tr('Hiện', 'Show')}<span className="sr-only"> {tr('mật khẩu', 'password')}</span></button>
                    </div>
                    {registering && <small id="account-password-hint">{tr('Dùng ít nhất 10 ký tự.', 'Use at least 10 characters.')}</small>}
                  </div>
                  {registering && (
                    <div className="account-field">
                      <label htmlFor="account-confirm-password">{tr('Xác nhận mật khẩu', 'Confirm password')}</label>
                      <input id="account-confirm-password" name="passwordConfirmation" type={showPassword ? 'text' : 'password'} autoComplete="new-password" required maxLength={72}
                        onInput={event => event.currentTarget.setCustomValidity('')} />
                    </div>
                  )}
                  <button className="account-submit" disabled={busy}>{busy ? tr('Đang xử lý…', 'Please wait…') : registering ? tr('Tạo tài khoản', 'Create account') : tr('Đăng nhập', 'Sign in')}</button>
                </form>
                {adminOnly && (
                  <a className="text-action" href="/account/">{tr('Mở trang tài khoản', 'Open account page')}</a>
                )}
              </>
            )}
          </>
        )}
        </section>
      </main>
    </div>
  );
}
