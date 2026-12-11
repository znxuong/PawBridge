import React, { useEffect, useRef, useState } from 'react';
import { api } from './api';
import './pet-lookbook.css';

const savedKey = 'pawbridge.saved-pets';
const petPhotos = new Set(['biscuit', 'mochi', 'clover', 'pip', 'peanut', 'pebble']);
const statusLabels = { AVAILABLE: 'Available', RESERVED: 'Reserved', ADOPTED: 'Adopted' };

function imagePath(pet) {
  const name = pet.name.toLowerCase();
  return petPhotos.has(name) ? '/pets/' + name + '.webp' : '/pets/pet-lineup.webp';
}

function readSaved() {
  try {
    const stored = JSON.parse(localStorage.getItem(savedKey));
    return Array.isArray(stored)
      ? stored.map(Number).filter(Number.isFinite)
      : [];
  } catch {
    return [];
  }
}

export function PetLookbook() {
  const [pets, setPets] = useState([]);
  const [speciesList, setSpeciesList] = useState([]);
  const [breedList, setBreedList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [species, setSpecies] = useState('All');
  const [breed, setBreed] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);
  const [saved, setSaved] = useState(readSaved);
  const [selected, setSelected] = useState(null);
  const [submitted, setSubmitted] = useState(null);
  const [submitError, setSubmitError] = useState('');
  const [sending, setSending] = useState(false);
  const drawer = useRef(null);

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
          story: pet.description || 'This pet does not have a story yet.',
        }));

        setPets(normalized);
        setSpeciesList([...new Set(normalized.map(pet => pet.species))].sort());
        setBreedList([...new Set(normalized.map(pet => pet.breed).filter(Boolean))].sort());

        const requested = new URLSearchParams(window.location.search).get('species');
        const names = new Set(normalized.map(pet => pet.species));
        setSpecies(requested && names.has(requested) ? requested : 'All');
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
      localStorage.setItem(savedKey, JSON.stringify(saved));
    } catch {
      // Favorites still work for the current session when storage is unavailable.
    }
  }, [saved]);

  const available = pets.filter(pet =>
    (!breed || pet.breed === breed) && (!savedOnly || saved.includes(pet.id)));
  const shown = available.filter(pet => species === 'All' || pet.species === species);

  function toggleSaved(id) {
    setSaved(current => current.includes(id)
      ? current.filter(item => item !== id)
      : [...current, id]);
  }

  function openPet(pet) {
    setSelected(pet);
    setSubmitted(null);
    setSubmitError('');
    drawer.current.scrollTop = 0;
    drawer.current.showModal();
  }

  function applySearch(form, savedResults) {
    const filters = new FormData(form);
    setSpecies(filters.get('species'));
    setBreed(filters.get('breed'));
    setSavedOnly(savedResults);
  }

  async function submitRequest(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSending(true);
    setSubmitError('');

    try {
      const adopter = await api.createAdopter({
        fullName: data.get('fullName').trim(),
        email: data.get('email').trim(),
        phone: data.get('phone').trim(),
        address: data.get('address').trim() || null,
      });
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
      <div className="lookbook-inner mx-auto relative">
        <div className="lookbook-search-wrap">
          <form className="lookbook-search" aria-label="Find pets" onSubmit={event => { event.preventDefault(); applySearch(event.currentTarget, false); }}>
            <label>
              <span>Pet type</span>
              <select name="species" defaultValue={species} key={'species-' + species}>
                <option value="All">All pets</option>
                {speciesList.map(option => <option key={option}>{option}</option>)}
              </select>
            </label>
            <label>
              <span>Breed</span>
              <select name="breed" defaultValue={breed} key={'breed-' + breed}>
                <option value="">All breeds</option>
                {breedList.map(option => <option key={option}>{option}</option>)}
              </select>
            </label>
            <div className="lookbook-search-actions">
              <button type="button" className="saved-filter" aria-pressed={savedOnly} onClick={event => applySearch(event.currentTarget.form, !savedOnly)}>Saved ({saved.length})</button>
              <button type="submit" className="lookbook-search-submit">Find pets</button>
            </div>
          </form>
        </div>
        <header className="lookbook-heading flex items-end justify-between gap-4">
          <h2 id="lookbook-title">Pets available for adoption</h2>
          <p className="lookbook-meta" role="status">{String(shown.length).padStart(2, '0')} {shown.length === 1 ? 'companion' : 'companions'}</p>
        </header>

        {loading ? <p className="lookbook-empty" role="status">Loading companions…</p> : null}

        {!loading && loadError ? (
          <div className="lookbook-empty" role="alert">
            <p>{loadError}</p>
            <button type="button" className="lookbook-search-submit" onClick={() => setReloadKey(key => key + 1)}>Try again</button>
          </div>
        ) : null}

        {!loading && !loadError && shown.length ? (
          <ul className="lookbook-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map(pet => {
              const isSaved = saved.includes(pet.id);
              return (
                <li key={pet.id} className="lookbook-item relative">
                  <button type="button" className="lookbook-story group block w-full text-left" aria-label={'View ' + pet.name + '’s story'} onClick={() => openPet(pet)}>
                    <span className="lookbook-frame block overflow-hidden">
                      <img className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105" src={imagePath(pet)} alt="" loading="lazy" width="480" height="600" />
                      <span className="frame-caption">View Story →</span>
                    </span>
                    <span className="lookbook-name flex items-baseline justify-between gap-2">
                      {pet.name}<span className="lookbook-meta">No. {pet.id}</span>
                    </span>
                    <span className="lookbook-details flex justify-between gap-2">
                      <span>{pet.species}{pet.breed ? ' · ' + pet.breed : ''}</span>
                      <span>{statusLabels[pet.status] || pet.status}</span>
                    </span>
                  </button>
                  <button type="button" className="save-pet" aria-pressed={isSaved} aria-label={'Save ' + pet.name} onClick={() => toggleSaved(pet.id)}>
                    <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.9a5.1 5.1 0 0 0-7.2 0L12 6.5l-1.6-1.6a5.1 5.1 0 0 0-7.2 7.2l1.6 1.6 7.2 7.2 7.2-7.2 1.6-1.6a5.1 5.1 0 0 0 0-7.2Z" /></svg>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}

        {!loading && !loadError && !pets.length ? (
          <p className="lookbook-empty">No pets are available right now. Please check back later.</p>
        ) : null}

        {!loading && !loadError && pets.length > 0 && !shown.length ? (
          <p className="lookbook-empty">{savedOnly ? 'No saved pets match these filters.' : 'No companions match these filters.'}</p>
        ) : null}
      </div>

      <dialog ref={drawer} aria-labelledby="lookbook-pet-title" className="lookbook-drawer">
        {selected && (
          <>
            <div className="drawer-top flex items-center justify-between">
              <span className="lookbook-meta">No. {selected.id} / {selected.species}</span>
              <form method="dialog"><button type="submit" className="drawer-close" aria-label="Close story">×</button></form>
            </div>
            <img className="drawer-photo" src={imagePath(selected)} alt={selected.name + ' the ' + selected.species.toLowerCase()} width="480" height="360" />
            <h2 id="lookbook-pet-title">{selected.name}</h2>
            <p className="drawer-story">{selected.story}</p>
            <dl className="drawer-facts grid grid-cols-2">
              <div><dt>Species</dt><dd>{selected.species}</dd></div>
              <div><dt>Breed</dt><dd>{selected.breed || 'Not reported'}</dd></div>
              <div><dt>Status</dt><dd>{statusLabels[selected.status] || selected.status}</dd></div>
              <div><dt>Pet ID</dt><dd>#{selected.id}</dd></div>
            </dl>
            <section className="drawer-request" aria-labelledby="adoption-request-title">
              <h3 id="adoption-request-title">Request to Adopt</h3>

              {selected.status !== 'AVAILABLE' ? (
                <p role="status">This pet is no longer accepting new requests.</p>
              ) : submitted ? (
                <p role="status">
                  Request #{submitted.id} sent. Status: {submitted.status}.
                  The shelter will review it and contact you.
                </p>
              ) : (
                <form key={selected.id} onSubmit={submitRequest}>
                  <label>Full Name<input required name="fullName" autoComplete="name" /></label>
                  <label>Email<input required type="email" name="email" autoComplete="email" /></label>
                  <label>Phone<input required name="phone" autoComplete="tel" /></label>
                  <label>Address <span>(optional)</span><input name="address" autoComplete="street-address" /></label>
                  {submitError ? <p className="form-error" role="alert">{submitError}</p> : null}
                  <button type="submit" disabled={sending}>{sending ? 'Sending…' : 'Submit request'}</button>
                </form>
              )}
            </section>
          </>
        )}
      </dialog>
    </section>
  );
}
