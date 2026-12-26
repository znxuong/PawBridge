import React, { useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api';
import { useI18n } from './i18n.jsx';
import { useScrollReveal } from './useScrollReveal.js';
import { validateAdopter } from './validators.js';
import { petImagePath as imagePath, readSavedPets, writeSavedPets } from './savedPets.js';
import './pet-lookbook.css';

function Icon({ name, size = 17 }) {
  const p = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  switch (name) {
    case 'search': return <svg {...p}><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>;
    case 'shield': return <svg {...p}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></svg>;
    case 'heart': return <svg {...p}><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" /></svg>;
    case 'check': return <svg {...p}><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>;
    case 'home': return <svg {...p}><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>;
    default: return null;
  }
}

export function PetLookbook() {
  const { lang, t } = useI18n();
  const isVi = lang === 'vi';
  const statusLabels = t.statusLabels;

  const [pets, setPets] = useState([]);
  const [speciesList, setSpeciesList] = useState([]);
  const [breedList, setBreedList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState('');
  const [species, setSpecies] = useState('All');
  const [breed, setBreed] = useState('');
  const [savedOnly, setSavedOnly] = useState(() => new URLSearchParams(window.location.search).get('saved') === '1');
  const [saved, setSaved] = useState(readSavedPets);
  const [selected, setSelected] = useState(null);
  const [submitted, setSubmitted] = useState(null);
  const [submitError, setSubmitError] = useState('');
  const [sending, setSending] = useState(false);
  const [contact, setContact] = useState({});
  const [profileLoaded, setProfileLoaded] = useState(false);
  const profileRequest = useRef(0);
  const drawer = useRef(null);

  useScrollReveal([pets.length]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError('');

    Promise.all([api.getPets(), api.getSpecies(), api.getBreeds()])
      .then(([petRows, speciesRows, breedRows]) => {
        if (cancelled) return;

        const speciesById = new Map(speciesRows.map(item => [item.id, item.name]));
        const breedById = new Map(breedRows.map(item => [item.id, item.name]));
        const normalized = petRows.map(pet => ({
          id: pet.id,
          name: pet.name,
          species: speciesById.get(pet.speciesId) || 'Other',
          breed: breedById.get(pet.breedId) || '',
          status: pet.status,
          imageUrl: pet.imageUrl || null,
          story: pet.description || (isVi ? 'Chưa có mô tả chi tiết cho bé.' : 'This pet does not have a story yet.'),
        }));

        setPets(normalized);
        setSpeciesList([...new Set(normalized.map(pet => pet.species))].sort());
        setBreedList([...new Set(normalized.map(pet => pet.breed).filter(Boolean))].sort());

        const params = new URLSearchParams(window.location.search);
        const requested = params.get('species');
        const names = new Set(normalized.map(pet => pet.species));
        setSpecies(requested && names.has(requested) ? requested : 'All');
        const linkedPet = normalized.find(pet => String(pet.id) === params.get('pet'));
        if (linkedPet && drawer.current && !drawer.current.open) openPet(linkedPet);
      })
      .catch(error => {
        if (!cancelled) setLoadError(error.message || 'Could not load pets.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    try {
      writeSavedPets(saved);
    } catch {}
  }, [saved]);

  const speciesCounts = useMemo(() => {
    const map = new Map();
    pets.forEach(p => map.set(p.species, (map.get(p.species) || 0) + 1));
    return map;
  }, [pets]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pets.filter(pet => {
      if (species !== 'All' && pet.species !== species) return false;
      if (breed && pet.breed !== breed) return false;
      if (savedOnly && !saved.includes(pet.id)) return false;
      if (q) {
        const spLabel = (t.speciesNames[pet.species.toLowerCase()] || pet.species).toLowerCase();
        return (
          pet.name.toLowerCase().includes(q) ||
          pet.breed.toLowerCase().includes(q) ||
          pet.story.toLowerCase().includes(q) ||
          spLabel.includes(q)
        );
      }
      return true;
    });
  }, [pets, species, breed, savedOnly, saved, query, t]);

  function toggleSaved(id) {
    setSaved(current => (current.includes(id) ? current.filter(item => item !== id) : [...current, id]));
  }

  function openPet(pet) {
    const requestId = ++profileRequest.current;
    setSelected(pet);
    setSubmitted(null);
    setSubmitError('');
    setContact({});
    setProfileLoaded(false);
    drawer.current.scrollTop = 0;
    drawer.current.showModal();
    if (pet.status === 'AVAILABLE') {
      api.session().then(({ fullName, email, phone, address }) => {
        if (profileRequest.current !== requestId || !drawer.current?.open) return;
        setContact(current => ({ fullName, email, phone, address, ...current }));
        setProfileLoaded(true);
      }).catch(() => {});
    }
  }

  function editContact(event) {
    const { name, value } = event.currentTarget;
    setContact(current => ({ ...current, [name]: value }));
  }

  async function submitRequest(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const adopterPayload = {
      fullName: data.get('fullName').trim(),
      email: data.get('email').trim(),
      phone: data.get('phone').trim(),
      address: data.get('address').trim() || null,
    };
    const errMsg = validateAdopter(adopterPayload, isVi);
    if (errMsg) {
      setSubmitError(errMsg);
      return;
    }
    setSending(true);
    setSubmitError('');

    try {
      const adopter = await api.createAdopter(adopterPayload);
      const adoption = await api.createAdoptionRequest({
        petId: selected.id,
        adopterId: adopter.id,
      });
      setSubmitted(adoption);
    } catch (error) {
      setSubmitError(error.message || 'Could not send the request.');
    } finally {
      setSending(false);
    }
  }

  return (
    <section id="pets" className="lookbook" aria-labelledby="lookbook-title">
      {/* HERO BAND */}
      <div className="adopt-hero-band">
        <div className="lookbook-inner">
          <div className="adopt-hero-top">
            <div className="anim-fade-up">
              <div className="adopt-trust-pill">
                <Icon name="shield" size={14} />
                <span>{isVi ? 'Hồ sơ xác thực trực tiếp từ Trạm Cứu Hộ' : 'Verified Shelter Profiles · Live Directory'}</span>
              </div>
              <h1 id="lookbook-title">{t.adoptHeading}</h1>
              <p className="adopt-hero-sub">
                {isVi
                  ? 'Lọc theo loài, giống hoặc tìm kiếm trực tiếp. Mỗi bé đều đã được kiểm tra sức khỏe và sẵn sàng tìm mái ấm mới.'
                  : 'Filter by species, breed, or search by name. Every companion is health-checked and ready for a loving home.'}
              </p>
            </div>
            <div className="adopt-hero-count anim-scale-in anim-delay-1" role="status">
              <strong>{String(shown.length).padStart(2, '0')}</strong>
              <span>{isVi ? 'bé đang hiển thị' : shown.length === 1 ? 'companion shown' : 'companions shown'}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="lookbook-inner">
        {/* FLOATING SEARCH BAR */}
        <div className="lookbook-search-wrap anim-scale-in anim-delay-2">
          <form className="lookbook-search" aria-label="Find pets" onSubmit={e => e.preventDefault()}>
            <label>
              <span>{isVi ? 'Tìm kiếm nhanh' : 'Quick Search'}</span>
              <div className="search-input-box">
                <Icon name="search" size={16} />
                <input
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder={isVi ? 'Tên bé, tính cách, giống...' : 'Pet name, breed, personality...'}
                />
              </div>
            </label>
            <label>
              <span>{t.adoptSearchPetType}</span>
              <select value={species} onChange={e => setSpecies(e.target.value)}>
                <option value="All">{t.adoptAllPets}</option>
                {speciesList.map(option => (
                  <option key={option} value={option}>{t.speciesNames[option.toLowerCase()] || option}</option>
                ))}
              </select>
            </label>
            <label>
              <span>{t.adoptSearchBreed}</span>
              <select value={breed} onChange={e => setBreed(e.target.value)}>
                <option value="">{t.adoptAllBreeds}</option>
                {breedList.map(option => <option key={option} value={option}>{option}</option>)}
              </select>
            </label>
            <div className="lookbook-search-actions">
              <button
                type="button"
                className="saved-filter"
                aria-pressed={savedOnly}
                onClick={() => setSavedOnly(v => !v)}
              >
                <Icon name="heart" size={15} />
                <span>{t.adoptSaved(saved.length)}</span>
              </button>
              {(species !== 'All' || breed || query || savedOnly) ? (
                <button
                  type="button"
                  className="lookbook-search-submit"
                  onClick={() => { setSpecies('All'); setBreed(''); setQuery(''); setSavedOnly(false); }}
                >
                  {isVi ? 'Đặt lại' : 'Reset'}
                </button>
              ) : null}
            </div>
          </form>
        </div>

        {/* VISIBLE CATEGORY FILTER PILLS */}
        {!loading && speciesList.length > 0 ? (
          <div className="category-pills" role="group" aria-label={t.adoptSearchPetType}>
            <button
              type="button"
              className={species === 'All' ? 'category-pill is-active' : 'category-pill'}
              onClick={() => setSpecies('All')}
            >
              <span>{t.adoptAllPets}</span>
              <span className="category-pill-count">{pets.length}</span>
            </button>
            {speciesList.map(sp => (
              <button
                key={sp}
                type="button"
                className={species === sp ? 'category-pill is-active' : 'category-pill'}
                onClick={() => setSpecies(sp)}
              >
                <span>{t.speciesNames[sp.toLowerCase()] || sp}</span>
                <span className="category-pill-count">{speciesCounts.get(sp) || 0}</span>
              </button>
            ))}
          </div>
        ) : null}

        {loading ? <p className="lookbook-empty" role="status">{t.adoptLoading}</p> : null}

        {!loading && loadError ? (
          <div className="lookbook-empty" role="alert">
            <p>{loadError}</p>
            <button type="button" className="lookbook-search-submit" style={{ marginTop: 12, padding: '10px 18px', borderRadius: 10 }} onClick={() => setReloadKey(key => key + 1)}>{t.adoptTryAgain}</button>
          </div>
        ) : null}

        {!loading && !loadError && shown.length > 0 ? (
          <ul className="lookbook-grid">
            {shown.map(pet => {
              const isSaved = saved.includes(pet.id);
              return (
                <li key={pet.id} className="lookbook-card">
                  <button
                    type="button"
                    className="save-pet"
                    aria-pressed={isSaved}
                    aria-label={'Save ' + pet.name}
                    onClick={() => toggleSaved(pet.id)}
                  >
                    <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M20.8 4.9a5.1 5.1 0 0 0-7.2 0L12 6.5l-1.6-1.6a5.1 5.1 0 0 0-7.2 7.2l1.6 1.6 7.2 7.2 7.2-7.2 1.6-1.6a5.1 5.1 0 0 0 0-7.2Z" />
                    </svg>
                  </button>

                  <button type="button" className="lookbook-story" onClick={() => openPet(pet)}>
                    <div className="lookbook-frame">
                      <img src={imagePath(pet)} alt={pet.name} loading="lazy" width="480" height="396" />
                      <span className="pet-status-badge">{statusLabels[pet.status] || pet.status}</span>
                    </div>
                    <div className="lookbook-card-body">
                      <div className="lookbook-name-row">
                        <span className="lookbook-name">{pet.name}</span>
                        <span className="lookbook-meta">No. {pet.id}</span>
                      </div>
                      <div className="lookbook-details">
                        {t.speciesNames[pet.species.toLowerCase()] || pet.species}{pet.breed ? ' · ' + pet.breed : ''}
                      </div>
                      <p className="lookbook-excerpt">{pet.story}</p>
                      <div className="lookbook-card-footer">
                        <span>{isVi ? 'Xem hồ sơ & Nhận nuôi' : 'View story & Adopt'}</span>
                        <span>→</span>
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}

        {!loading && !loadError && !pets.length ? (
          <p className="lookbook-empty">{t.adoptEmpty}</p>
        ) : null}

        {!loading && !loadError && pets.length > 0 && !shown.length ? (
          <p className="lookbook-empty">{savedOnly ? t.adoptNoMatchSaved : t.adoptNoMatch}</p>
        ) : null}

        {/* TRUST & SAFETY CUES */}
        <div className="adopt-trust-grid" data-reveal-stagger aria-label="Adoption trust guarantees">
          <div className="adopt-trust-card">
            <div className="adopt-trust-icon"><Icon name="check" size={19} /></div>
            <div>
              <h3>{isVi ? 'Kiểm tra sức khỏe đầy đủ' : 'Health-checked companions'}</h3>
              <p>{isVi ? 'Mỗi bé đều có hồ sơ y tế theo dõi tại trạm trước khi mở nhận nuôi.' : 'Every pet receives veterinary screening and care records before listing.'}</p>
            </div>
          </div>
          <div className="adopt-trust-card">
            <div className="adopt-trust-icon"><Icon name="shield" size={19} /></div>
            <div>
              <h3>{isVi ? 'Quy trình minh bạch' : 'Transparent adoption flow'}</h3>
              <p>{isVi ? 'Đơn đăng ký được đồng bộ trực tiếp với hệ thống xét duyệt và bàn giao.' : 'Applications sync directly with shelter review and handover scheduling.'}</p>
            </div>
          </div>
          <div className="adopt-trust-card">
            <div className="adopt-trust-icon"><Icon name="home" size={19} /></div>
            <div>
              <h3>{isVi ? 'Đồng hành sau nhận nuôi' : 'Post-adoption guidance'}</h3>
              <p>{isVi ? 'Đội ngũ trạm luôn hỗ trợ hướng dẫn dinh dưỡng và môi trường sống cho bé.' : 'Shelter staff stay available with nutrition and habitat tips for your pet.'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* STORY & ADOPTION DRAWER */}
      <dialog ref={drawer} aria-labelledby="lookbook-pet-title" className="lookbook-drawer">
        {selected && (
          <>
            <div className="drawer-top flex items-center justify-between">
              <span className="lookbook-meta">No. {selected.id} / {t.speciesNames[selected.species.toLowerCase()] || selected.species}</span>
              <form method="dialog"><button type="submit" className="drawer-close" aria-label="Close story">×</button></form>
            </div>
            <img className="drawer-photo" src={imagePath(selected)} alt={selected.name} width="480" height="360" />
            <h2 id="lookbook-pet-title">{selected.name}</h2>
            <p className="drawer-story">{selected.story}</p>
            <dl className="drawer-facts">
              <div><dt>{t.drawerSpecies}</dt><dd>{t.speciesNames[selected.species.toLowerCase()] || selected.species}</dd></div>
              <div><dt>{t.drawerBreed}</dt><dd>{selected.breed || t.drawerNotReported}</dd></div>
              <div><dt>{t.drawerStatus}</dt><dd>{statusLabels[selected.status] || selected.status}</dd></div>
              <div><dt>{t.drawerPetId}</dt><dd>#{selected.id}</dd></div>
            </dl>
            <section className="drawer-request" aria-labelledby="adoption-request-title">
              <h3 id="adoption-request-title">{t.drawerRequestTitle}</h3>

              {selected.status !== 'AVAILABLE' ? (
                <p role="status">{t.drawerClosed}</p>
              ) : submitted ? (
                <p role="status">{t.drawerSubmitted(submitted.id, submitted.status)}</p>
              ) : (
                <form key={selected.id} onSubmit={submitRequest}>
                  {profileLoaded && <p className="drawer-profile-note">
                    {isVi ? 'Thông tin được điền từ hồ sơ của bạn. Bạn có thể sửa hoặc bổ sung trước khi gửi.' : 'Details from your profile are prefilled. You can edit or complete them before sending.'}
                  </p>}
                  <label>{t.fieldFullName}<input required name="fullName" autoComplete="name" maxLength={100} value={contact.fullName ?? ''} onChange={editContact} /></label>
                  <label>{t.fieldEmail}<input required type="email" name="email" autoComplete="email" maxLength={254} value={contact.email ?? ''} onChange={editContact} /></label>
                  <label>{t.fieldPhone}<input required type="tel" name="phone" autoComplete="tel" value={contact.phone ?? ''} onChange={editContact} /></label>
                  <label>{t.fieldAddress} <span>{t.fieldOptional}</span><input name="address" autoComplete="street-address" maxLength={250} value={contact.address ?? ''} onChange={editContact} /></label>
                  {submitError ? <p className="form-error" role="alert">{submitError}</p> : null}
                  <button type="submit" disabled={sending}>{sending ? t.sending : t.submitRequest}</button>
                </form>
              )}
            </section>
          </>
        )}
      </dialog>
    </section>
  );
}
