import React, { useEffect, useRef, useState } from 'react';
import './pet-lookbook.css';

const pets = [
  { id: '01', name: 'Biscuit', species: 'Dog', age: '2 years', city: 'Ho Chi Minh City', temperament: 'Playful, easygoing', story: 'Biscuit likes a good walk followed by a quiet afternoon. Give him time to sniff his way around a new neighborhood and he’ll happily settle beside you when you get home.' },
  { id: '02', name: 'Mochi', species: 'Cat', age: '1 year', city: 'Ho Chi Minh City', temperament: 'Curious, gentle', story: 'Mochi has a soft spot for sunny windows and the quiet company of a person nearby. She likes to come over in her own time, often just as you sit down with a book.' },
  { id: '03', name: 'Clover', species: 'Rabbit', age: '2 years', city: 'Da Nang', temperament: 'Cautious, inquisitive', story: 'Clover likes to investigate things at ground level. A cardboard tunnel and a safe stretch of floor to hop across will keep this little explorer busy.' },
  { id: '04', name: 'Pip', species: 'Bird', age: '2 years', city: 'Ha Noi', temperament: 'Alert, active', story: 'Pip spends the morning moving from perch to perch. A home with room for supervised flight and people who enjoy a bit of chatter would suit this little budgie.' },
  { id: '05', name: 'Peanut', species: 'Hamster', age: '8 months', city: 'Ha Noi', temperament: 'Quiet, independent', story: 'Peanut gets to work around dusk, digging deep into fresh bedding and checking every corner for a hidden snack. During the day, a quiet place to sleep is all she asks for.' },
  { id: '06', name: 'Pebble', species: 'Tortoise', age: '4 years', city: 'Da Nang', temperament: 'Calm, deliberate', story: 'Pebble likes to make the rounds of a familiar enclosure. An adopter who can set up the right habitat and keep a steady care routine will be a good match.' },
];

const cities = [...new Set(pets.map(pet => pet.city))];
const speciesList = [...new Set(pets.map(pet => pet.species))];
const savedKey = 'pawbridge.saved-pets';
const imagePath = pet => '/pets/' + pet.name.toLowerCase() + '.webp';

function readSaved() {
  try {
    const stored = JSON.parse(localStorage.getItem(savedKey));
    return Array.isArray(stored) ? pets.filter(pet => stored.includes(pet.id)).map(pet => pet.id) : [];
  } catch {
    return [];
  }
}

function getInitialSpecies() {
  const requested = new URLSearchParams(window.location.search).get('species');
  return speciesList.includes(requested) ? requested : 'All';
}

export function PetLookbook() {
  const [species, setSpecies] = useState(getInitialSpecies);
  const [city, setCity] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);
  const [saved, setSaved] = useState(readSaved);
  const [selected, setSelected] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const drawer = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(savedKey, JSON.stringify(saved));
    } catch {
      // Favorites still work for the current session when storage is unavailable.
    }
  }, [saved]);

  const available = pets.filter(pet => (!city || pet.city === city) && (!savedOnly || saved.includes(pet.id)));
  const shown = available.filter(pet => species === 'All' || pet.species === species);

  function toggleSaved(id) {
    setSaved(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
  }

  function openPet(pet) {
    setSelected(pet);
    setSubmitted(false);
    drawer.current.scrollTop = 0;
    drawer.current.showModal();
  }

  function applySearch(form, savedResults) {
    const filters = new FormData(form);
    setSpecies(filters.get('species'));
    setCity(filters.get('city'));
    setSavedOnly(savedResults);
  }

  return (
    <section id="pets" className="lookbook" aria-labelledby="lookbook-title">
      <div className="lookbook-inner mx-auto relative">
        <div className="lookbook-search-wrap">
          <form className="lookbook-search" aria-label="Find pets" onSubmit={event => { event.preventDefault(); applySearch(event.currentTarget, false); }}>
            <label>
              <span>Pet type</span>
              <select name="species" defaultValue={species}>
                <option value="All">All pets</option>
                {speciesList.map(option => <option key={option}>{option}</option>)}
              </select>
            </label>
            <label>
              <span>Location</span>
              <select name="city">
                <option value="">All cities</option>
                {cities.map(option => <option key={option}>{option}</option>)}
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
        {shown.length ? (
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
                    <span className="lookbook-details flex justify-between gap-2"><span>{pet.species} · {pet.age}</span><span>{pet.city}</span></span>
                  </button>
                  <button type="button" className="save-pet" aria-pressed={isSaved} aria-label={'Save ' + pet.name} onClick={() => toggleSaved(pet.id)}>
                    <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.9a5.1 5.1 0 0 0-7.2 0L12 6.5l-1.6-1.6a5.1 5.1 0 0 0-7.2 7.2l1.6 1.6 7.2 7.2 7.2-7.2 1.6-1.6a5.1 5.1 0 0 0 0-7.2Z" /></svg>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : <p className="lookbook-empty">{savedOnly ? 'No saved pets match these filters.' : 'No companions match these filters.'}</p>}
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
              <div><dt>Age</dt><dd>{selected.age}</dd></div>
              <div><dt>Location</dt><dd>{selected.city}</dd></div>
              <div><dt>Temperament</dt><dd>{selected.temperament}</dd></div>
              <div><dt>Vaccinated</dt><dd>Not reported</dd></div>
            </dl>
            <section className="drawer-request" aria-labelledby="adoption-request-title">
              <h3 id="adoption-request-title">Request to Adopt</h3>
              {submitted ? <p role="status">Demo request completed. No information was sent.</p> : (
                <form key={selected.id} onSubmit={event => { event.preventDefault(); setSubmitted(true); }}>
                  <label>Full Name<input required name="name" autoComplete="name" /></label>
                  <label>Phone or Email<input required name="contact" /></label>
                  <label>Short Note <span>(optional)</span><textarea name="note" rows="2" /></label>
                  <button type="submit">Submit request</button>
                </form>
              )}
            </section>
          </>
        )}
      </dialog>
    </section>
  );
}
