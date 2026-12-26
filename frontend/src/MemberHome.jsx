import React, { useEffect, useState } from 'react';
import { api } from './api.js';
import { useI18n } from './i18n.jsx';
import { SiteFooter, SiteHeader } from './SiteLayout.jsx';
import { petImagePath, readSavedPets, savedPetsKey, writeSavedPets } from './savedPets.js';
import './member-home.css';

function ActionIcon({ kind, filled = false }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {kind === 'edit' ? (
        <path d="M13.5 6.5 17.5 10.5M4 20l4.5-1 11-11a2.8 2.8 0 0 0-4-4l-11 11L4 20Z" />
      ) : (
        <path d="M20.8 8.7c0 4.2-8.8 9.6-8.8 9.6s-8.8-5.4-8.8-9.6a4.6 4.6 0 0 1 8.8-1.9 4.6 4.6 0 0 1 8.8 1.9Z" />
      )}
    </svg>
  );
}

export function MemberHome({ user, onUpdate, onSignOut, signOutBusy, signOutError }) {
  const { lang, t } = useI18n();
  const tr = (vi, en) => lang === 'vi' ? vi : en;
  const [savedIds, setSavedIds] = useState(readSavedPets);
  const [pets, setPets] = useState([]);
  const [loading, setLoading] = useState(savedIds.length > 0);
  const [loadFailed, setLoadFailed] = useState(false);
  const [storageFailed, setStorageFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState(null);
  const [discover, setDiscover] = useState(null);
  const [discoverFailed, setDiscoverFailed] = useState(false);
  const [discoverRetry, setDiscoverRetry] = useState(0);

  useEffect(() => {
    const sync = event => {
      if (event.key === savedPetsKey || event.key === null) setSavedIds(readSavedPets());
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(savedIds.length > 0);
    setLoadFailed(false);
    Promise.allSettled(savedIds.map(api.getPet)).then(results => {
      if (!active) return;
      setPets(results.flatMap(result => result.status === 'fulfilled' ? [result.value] : []));
      setLoadFailed(results.some(result => result.status === 'rejected' && result.reason?.status !== 404));
      setLoading(false);
    });
    return () => { active = false; };
  }, [savedIds, retry]);

  useEffect(() => {
    let active = true;
    setDiscoverFailed(false);
    api.getPets().then(rows => {
      if (active) setDiscover(rows.slice(0, 3));
    }).catch(() => {
      if (active) setDiscoverFailed(true);
    });
    return () => { active = false; };
  }, [discoverRetry]);

  function togglePet(id) {
    setStorageFailed(false);
    const current = readSavedPets();
    const next = current.includes(id) ? current.filter(savedId => savedId !== id) : [...current, id];
    try {
      writeSavedPets(next);
      setSavedIds(next);
    } catch {
      setStorageFailed(true);
    }
  }

  async function updateProfile(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaving(true);
    setProfileMessage(null);
    try {
      const profile = await api.updateProfile({ fullName: form.get('fullName'), phone: form.get('phone'), address: form.get('address') });
      onUpdate(profile);
      setEditing(false);
      setProfileMessage('saved');
    } catch (error) {
      setProfileMessage(error.status === 400 ? 'invalid' : 'failed');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="member-home">
      <SiteHeader accountPage />
      <main className="member-main">
        <section className="member-welcome">
          <img src="/account-doorstep.jpg" alt="" width="1536" height="1024" />
          <div className="member-welcome-copy">
            <h1>{user.fullName ? tr(`Chào, ${user.fullName}`, `Hello, ${user.fullName}`) : tr('Tài khoản của bạn', 'Your account')}</h1>
            <div className="member-actions">
              <a className="primary-cta rounded-full" href="/adopt/">{tr('Khám phá thú cưng', 'Find a pet')} <span aria-hidden="true">↗</span></a>
              <a className="outline-cta" href="/#rescue">{tr('Báo cứu hộ', 'Report a rescue')}</a>
            </div>
          </div>
        </section>
        <div className="member-grid">
          <section className="member-saved member-card" aria-labelledby="member-saved-heading">
            <header>
              <h2 id="member-saved-heading">{tr('Thú cưng đã lưu', 'Saved pets')}</h2>
              {savedIds.length > 0 && <a className="text-action" href="/adopt/?saved=1">{tr('Mở danh sách', 'Open saved list')}</a>}
            </header>
            {savedIds.length > 0 && <p className="member-muted">{tr('Được lưu trên trình duyệt này.', 'Saved on this browser.')}</p>}
            {loading && <p role="status">{tr('Đang tải…', 'Loading…')}</p>}
            {loadFailed && <p role="alert">{tr('Một số hồ sơ chưa tải được.', 'Some profiles could not be loaded.')} <button type="button" className="text-action" onClick={() => setRetry(value => value + 1)}>{tr('Thử lại', 'Try again')}</button></p>}
            {storageFailed && <p role="alert">{tr('Không cập nhật được danh sách.', 'Could not update the saved list.')}</p>}
            {!loading && !loadFailed && pets.length === 0 && (
              <div className="member-empty">
                <span aria-hidden="true">♡</span>
                <p>{tr('Bấm vào trái tim trên hồ sơ của bé để lưu và xem lại tại đây.', 'Tap the heart on a pet’s profile to save it here.')}</p>
              </div>
            )}
            <ul className="member-pets">
              {pets.filter(pet => savedIds.includes(pet.id)).map(pet => (
                <li key={pet.id}>
                  <img src={petImagePath(pet)} alt="" loading="lazy" width="72" height="72" />
                  <div>
                    {pet.status === 'AVAILABLE' ? <a className="member-pet-name" href={`/adopt/?pet=${pet.id}`}>{pet.name}</a> : <strong>{pet.name}</strong>}
                    <p>{t.statusLabels[pet.status] || pet.status}</p>
                  </div>
                  <button type="button" className="member-icon-button" aria-label={tr(`Bỏ lưu ${pet.name}`, `Remove ${pet.name} from saved pets`)} title={tr('Bỏ lưu', 'Remove from saved pets')} onClick={() => togglePet(pet.id)}><ActionIcon kind="heart" filled /></button>
                </li>
              ))}
            </ul>
          </section>
          <section className="member-details member-card" aria-labelledby="member-profile-heading">
            <header>
              <h2 id="member-profile-heading">{tr('Hồ sơ liên hệ', 'Contact profile')}</h2>
              {!editing && <button type="button" className="member-icon-button" aria-label={tr('Chỉnh sửa hồ sơ', 'Edit profile')} title={tr('Chỉnh sửa hồ sơ', 'Edit profile')} onClick={() => { setProfileMessage(null); setEditing(true); }}><ActionIcon kind="edit" /></button>}
            </header>
            {profileMessage === 'saved' && <p role="status">{tr('Đã cập nhật hồ sơ.', 'Profile updated.')}</p>}
            {profileMessage === 'invalid' && <p role="alert" className="account-error">{tr('Kiểm tra lại thông tin liên hệ.', 'Check your contact details.')}</p>}
            {profileMessage === 'failed' && <p role="alert" className="account-error">{tr('Chưa lưu được hồ sơ. Vui lòng thử lại.', 'Profile could not be saved. Please try again.')}</p>}
            {editing ? (
              <form className="account-form" onSubmit={updateProfile}>
                <label className="account-field">{tr('Họ và tên', 'Full name')}<input name="fullName" defaultValue={user.fullName || ''} autoComplete="name" required minLength={2} maxLength={120} /></label>
                <label className="account-field">{tr('Số điện thoại', 'Phone number')}<input name="phone" type="tel" defaultValue={user.phone || ''} autoComplete="tel" required maxLength={25} /></label>
                <label className="account-field"><span>{tr('Địa chỉ', 'Address')} <small>{t.fieldOptional}</small></span><input name="address" defaultValue={user.address || ''} autoComplete="street-address" maxLength={250} /></label>
                <div className="member-form-actions">
                  <button type="submit" className="primary-cta rounded-full" disabled={saving}>{saving ? tr('Đang lưu…', 'Saving…') : tr('Lưu thay đổi', 'Save changes')}</button>
                  <button type="button" className="outline-cta" disabled={saving} onClick={() => { setEditing(false); setProfileMessage(null); }}>{tr('Hủy', 'Cancel')}</button>
                </div>
              </form>
            ) : (
              <dl className="member-profile">
                <dt>{tr('Họ và tên', 'Full name')}</dt><dd>{user.fullName || '—'}</dd>
                <dt>Email</dt><dd>{user.email}</dd>
                <dt>{tr('Số điện thoại', 'Phone number')}</dt><dd>{user.phone || '—'}</dd>
                <dt>{t.fieldAddress}</dt><dd>{user.address || '—'}</dd>
              </dl>
            )}
            <div className="member-signout">
              {signOutError && <p className="account-error" role="alert">{signOutError}</p>}
              <button className="outline-cta" type="button" disabled={signOutBusy} onClick={onSignOut}>{tr('Đăng xuất', 'Sign out')}</button>
            </div>
          </section>
          <section className="member-discover" aria-labelledby="member-discover-heading">
            <header>
              <h2 id="member-discover-heading">{tr('Những bé đang tìm nhà', 'Pets looking for a home')}</h2>
              <a className="text-action" href="/adopt/">{tr('Xem tất cả', 'See all pets')} <span aria-hidden="true">↗</span></a>
            </header>
            {discoverFailed ? (
              <p role="alert" className="member-muted">{tr('Chưa tải được danh sách.', 'Could not load pets.')} <button type="button" className="text-action" onClick={() => setDiscoverRetry(value => value + 1)}>{tr('Thử lại', 'Try again')}</button></p>
            ) : discover === null ? (
              <p role="status" className="member-muted">{tr('Đang tải hồ sơ…', 'Loading profiles…')}</p>
            ) : discover.length === 0 ? (
              <p className="member-muted">{tr('Hiện chưa có bé nào mở nhận nuôi.', 'There are no pets available for adoption right now.')}</p>
            ) : (
              <ul className="member-gallery">
                {discover.map(pet => {
                  const saved = savedIds.includes(pet.id);
                  return (
                    <li key={pet.id}>
                      <a className="member-gallery-link" href={`/adopt/?pet=${pet.id}`}>
                        <img src={petImagePath(pet)} alt="" width="320" height="240" loading="lazy" />
                        <span>{pet.name} <span aria-hidden="true">↗</span></span>
                      </a>
                      <button className="member-heart" type="button" aria-label={tr(`Lưu ${pet.name}`, `Save ${pet.name}`)} title={saved ? tr('Bỏ lưu', 'Remove from saved pets') : tr('Lưu', 'Save pet')} aria-pressed={saved} onClick={() => togglePet(pet.id)}><ActionIcon kind="heart" filled={saved} /></button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
