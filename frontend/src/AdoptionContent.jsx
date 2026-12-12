import React, { useEffect, useRef, useState } from 'react';
import { api } from './api';
import { useI18n } from './i18n.jsx';
import { RescueMap } from './RescueMap.jsx';
import { useScrollReveal } from './useScrollReveal.js';
import { validateRescueReport } from './validators.js';

const fallbackSpecies = [
  ['Dog', 'biscuit'],
  ['Cat', 'mochi'],
  ['Rabbit', 'clover'],
  ['Bird', 'pip'],
  ['Hamster', 'peanut'],
  ['Tortoise', 'pebble'],
];

const speciesPhotos = {
  dog: 'biscuit', chó: 'biscuit',
  cat: 'mochi', mèo: 'mochi',
  rabbit: 'clover', thỏ: 'clover',
  bird: 'pip', chim: 'pip',
  hamster: 'peanut', 'chuột hamster': 'peanut',
  tortoise: 'pebble', rùa: 'pebble',
};

function photoFor(name) {
  return speciesPhotos[name.toLowerCase()] || 'pet-lineup';
}

export function AdoptionContent() {
  const { lang, t } = useI18n();
  const isVi = lang === 'vi';
  const [speciesRows, setSpeciesRows] = useState(fallbackSpecies);
  const [submitted, setSubmitted] = useState(null);
  const [submitError, setSubmitError] = useState('');
  const [sending, setSending] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [pickedLoc, setPickedLoc] = useState(null);
  const [locationText, setLocationText] = useState('');
  const dialog = useRef(null);

  useScrollReveal([speciesRows.length]);

  useEffect(() => {
    let cancelled = false;
    api.getSpecies()
      .then(rows => {
        if (cancelled || !rows.length) return;
        setSpeciesRows(rows.map(item => [item.name, photoFor(item.name)]));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  function openRescue() {
    setSubmitted(null);
    setSubmitError('');
    setPickedLoc(null);
    setLocationText('');
    setDialogOpen(true);
    dialog.current.showModal();
  }

  async function submitRescue(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const animalType = data.get('animalType').trim();
    const location = data.get('location').trim();
    const condition = data.get('condition').trim();
    const description = animalType + ': ' + condition;
    const errMsg = validateRescueReport({ description, location }, isVi);
    if (errMsg) {
      setSubmitError(errMsg);
      return;
    }
    setSending(true);
    setSubmitError('');

    try {
      const report = await api.createRescueReport({
        description,
        location,
        initialCondition: condition,
      });
      setSubmitted(report);
    } catch (error) {
      setSubmitError(error.message || 'Could not send the report.');
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <section className="content-wrap section-space home-species" aria-labelledby="home-species-title">
        <div className="home-section-heading" data-reveal>
          <h2 id="home-species-title">{t.exploreTitle}</h2>
          <a className="text-action" href="/adopt/">{t.seeAllPets}</a>
        </div>
        <ul className="home-species-grid" data-reveal-stagger>
          {speciesRows.map(([species, photo]) => (
            <li key={species}>
              <a href={'/adopt/?species=' + encodeURIComponent(species)}>
                <img src={'/pets/' + photo + '.webp'} alt="" loading="lazy" />
                <span>{t.speciesNames[species.toLowerCase()] || species}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section id="about" className="warm-section">
        <div className="content-wrap section-space">
          <div data-reveal>
            <h2>{t.howTitle}</h2>
            <p className="home-intro">{t.howIntro}</p>
          </div>
          <ol className="process-grid" data-reveal-stagger>
            {t.howSteps.map(([title, desc]) => (
              <li key={title}><h3>{title}</h3><p>{desc}</p></li>
            ))}
          </ol>
          <a className="primary-cta rounded-full" href="/adopt/" data-reveal>{t.browseAdoptable}</a>
        </div>
      </section>

      <section id="rescue" className="content-wrap section-space home-rescue">
        <div className="home-rescue-journey">
          <div data-reveal>
            <h2>{t.rescueJourneyTitle}</h2>
            <p className="home-intro">{t.rescueJourneyIntro}</p>
          </div>
          <ol data-reveal-stagger>
            {t.rescueStages.map(([title, description]) => (
              <li key={title}><h3>{title}</h3><p>{description}</p></li>
            ))}
          </ol>
        </div>
        <div className="rescue-band" data-reveal>
          <div><h2>{t.rescueBandTitle}</h2><p>{t.rescueBandSub}</p></div>
          <button className="outline-cta" type="button" onClick={openRescue}>{t.ctaReportRescue}</button>
        </div>
      </section>

      <section className="content-wrap section-space home-application" aria-labelledby="home-application-title">
        <div data-reveal>
          <h2 id="home-application-title">{t.beforeApplyTitle}</h2>
          <p className="home-intro">{t.beforeApplyIntro}</p>
        </div>
        <ul data-reveal-stagger>
          {t.beforeApplyItems.map(([title, desc]) => (
            <li key={title}><strong>{title}</strong><span>{desc}</span></li>
          ))}
        </ul>
      </section>

      <section id="guides" className="content-wrap section-space">
        <h2 data-reveal>{t.guidesTitle}</h2>
        <div className="guide-grid" data-reveal-stagger>
          {t.guides.map(([title, text]) => (
            <article key={title}><h3>{title}</h3><p>{text}</p></article>
          ))}
        </div>
      </section>

      <section id="faqs" className="warm-section">
        <div className="content-wrap section-space">
          <h2 data-reveal>{t.faqTitle}</h2>
          <div className="faq-list" data-reveal-stagger>
            {t.faqs.map(([question, answer]) => (
              <details key={question}><summary>{question}</summary><p>{answer}</p></details>
            ))}
          </div>
        </div>
      </section>

      <dialog ref={dialog} aria-labelledby="rescue-panel-title" className="info-dialog" style={{ width: 'min(540px, calc(100% - 32px))' }} onClose={() => setDialogOpen(false)}>
        <div className="flex items-center justify-between gap-4">
          <h2 id="rescue-panel-title">{t.rescueModalTitle}</h2>
          <form method="dialog"><button type="submit" className="close-dialog" aria-label="Close dialog">×</button></form>
        </div>
        {submitted ? (
          <p role="status">{t.rescueReceived(submitted.id, submitted.status)}</p>
        ) : (
          <form className="request-form" onSubmit={submitRescue}>
            <label>{t.animalTypeLabel}<input required name="animalType" placeholder={t.animalTypePlaceholder} /></label>
            <label>
              {t.locationMapLabel}
              <input
                required
                name="location"
                value={locationText}
                onChange={e => setLocationText(e.target.value)}
                placeholder={t.locationPlaceholder}
              />
            </label>
            {dialogOpen ? (
              <RescueMap
                height="200px"
                selectedCoords={pickedLoc}
                onPickLocation={loc => {
                  setPickedLoc(loc);
                  setLocationText(`TP.HCM (${loc.formatted})`);
                }}
              />
            ) : null}
            <label>{t.conditionLabel}<textarea required name="condition" rows="2" /></label>
            {submitError ? <p className="form-error" role="alert">{submitError}</p> : null}
            <button className="primary-cta rounded-full" type="submit" disabled={sending}>
              {sending ? t.sending : t.submitReport}
            </button>
          </form>
        )}
      </dialog>
    </>
  );
}
