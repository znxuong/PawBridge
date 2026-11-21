import React, { useRef, useState } from 'react';

const speciesLinks = [
  ['Dog', 'Dogs', 'biscuit'],
  ['Cat', 'Cats', 'mochi'],
  ['Rabbit', 'Rabbits', 'clover'],
  ['Bird', 'Birds', 'pip'],
  ['Hamster', 'Hamsters', 'peanut'],
  ['Tortoise', 'Tortoises', 'pebble'],
];

const rescueStages = [
  ['A concern is reported', 'A member of the public sends the animal’s location and a description of its condition.'],
  ['The shelter checks the report', 'Staff review the information and update the case as they arrange care.'],
  ['The pet becomes ready for adoption', 'When the shelter confirms the animal is ready, they publish a profile in the adoption directory.'],
];

const guides = [
  ['Set up a quiet first day', 'Prepare fresh water, a safe resting area and familiar food. Give your pet time to explore and let them approach you when ready.'],
  ['Choose a pet that fits your routine', 'Think about daily care, space, noise, costs and access to a vet who sees that species. Ask the shelter about any special needs.'],
  ['Prepare a safe enclosure', 'For birds, reptiles and small pets, ask the shelter about enclosure size, temperature, lighting and enrichment before bringing your pet home.'],
];

const questions = [
  ['Can I adopt pets other than dogs and cats?', 'Yes. Browse the categories to see rabbits, birds, small mammals and reptiles in the demo catalog.'],
  ['What happens after I apply?', 'The shelter reviews the application, asks any follow-up questions and arranges a meeting before confirming adoption.'],
  ['How do I report a pet that needs help?', 'Use Report a rescue to share the animal’s location and condition. The form on this page simulates the reporting flow.'],
];

export function AdoptionContent() {
  const [submitted, setSubmitted] = useState(false);
  const dialog = useRef(null);

  function openRescue() {
    setSubmitted(false);
    dialog.current.showModal();
  }

  return (
    <>
      <section className="content-wrap section-space home-species" aria-labelledby="home-species-title">
        <div className="home-section-heading">
          <h2 id="home-species-title">Explore by pet type</h2>
          <a className="text-action" href="/adopt/">See all pets</a>
        </div>
        <ul className="home-species-grid">
          {speciesLinks.map(([species, label, photo]) => (
            <li key={species}>
              <a href={'/adopt/?species=' + species}>
                <img src={'/pets/' + photo + '.webp'} alt="" loading="lazy" />
                <span>{label}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
      <section id="about" className="warm-section">
        <div className="content-wrap section-space">
          <h2>How adoption works</h2>
          <p className="home-intro">PawBridge helps shelters care for rescued pets and connect them with new homes. Explore the adoption directory or report an animal that needs help.</p>
          <ol className="process-grid">
            <li><h3>Find a match</h3><p>Read each profile and consider what the pet needs day to day.</p></li>
            <li><h3>Send an application</h3><p>Tell the shelter about your home and experience caring for pets.</p></li>
            <li><h3>Meet your pet</h3><p>Arrange a visit with the shelter and get ready to bring your pet home.</p></li>
          </ol>
          <a className="primary-cta rounded-full" href="/adopt/">Browse adoptable pets</a>
        </div>
      </section>
      <section id="rescue" className="content-wrap section-space home-rescue">
        <div className="home-rescue-journey">
          <div>
            <h2>From rescue to a new home</h2>
            <p className="home-intro">Here’s what happens after someone reports an animal that needs help.</p>
          </div>
          <ol>
            {rescueStages.map(([title, description]) => (
              <li key={title}><h3>{title}</h3><p>{description}</p></li>
            ))}
          </ol>
        </div>
        <div className="rescue-band">
          <div><h2>Found a pet that needs help?</h2><p>Share where you saw the animal and describe its condition.</p></div>
          <button className="outline-cta" type="button" onClick={openRescue}>Report a rescue</button>
        </div>
      </section>
      <section className="content-wrap section-space home-application" aria-labelledby="home-application-title">
        <div>
          <h2 id="home-application-title">Before you apply</h2>
          <p className="home-intro">A few details about your home and routine help the shelter understand what kind of match will work.</p>
        </div>
        <ul>
          <li><strong>Your household</strong><span>Who lives with you, including any pets already at home.</span></li>
          <li><strong>Your space</strong><span>Where the animal will rest, play or live in its enclosure.</span></li>
          <li><strong>Your daily routine</strong><span>Who’ll handle feeding, exercise and care when you’re away.</span></li>
        </ul>
      </section>
      <section id="guides" className="content-wrap section-space">
        <h2>Getting ready to adopt</h2>
        <div className="guide-grid">
          {guides.map(([title, text]) => (
            <article key={title}><h3>{title}</h3><p>{text}</p></article>
          ))}
        </div>
      </section>
      <section id="faqs" className="warm-section">
        <div className="content-wrap section-space">
          <h2>Frequently asked questions</h2>
          <div className="faq-list">
            {questions.map(([question, answer]) => (
              <details key={question}><summary>{question}</summary><p>{answer}</p></details>
            ))}
          </div>
        </div>
      </section>
      <dialog ref={dialog} aria-labelledby="rescue-panel-title" className="info-dialog">
        <div className="flex items-center justify-between gap-4">
          <h2 id="rescue-panel-title">Report a rescue</h2>
          <form method="dialog"><button type="submit" className="close-dialog" aria-label="Close dialog">×</button></form>
        </div>
        {submitted ? <p role="status">Demo submitted. The information was entered for this preview only.</p> : (
          <form className="request-form" onSubmit={event => { event.preventDefault(); setSubmitted(true); }}>
            <label>Animal type<input required name="animalType" placeholder="For example, a rabbit" /></label>
            <label>Location<input required name="location" /></label>
            <label>Condition<textarea required name="condition" rows="3" /></label>
            <button className="primary-cta rounded-full" type="submit">Submit demo report</button>
          </form>
        )}
      </dialog>
    </>
  );
}
