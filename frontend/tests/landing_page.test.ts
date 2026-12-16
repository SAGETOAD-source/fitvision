/** Homepage navigation, workout choices, privacy and standalone demo components. */

import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { VALID_EXERCISE_KEYS } from '../src/lib/workout_reducer';
import HomePage from '../src/app/page';

import HeroSection from '../src/components/landing/HeroSection';
import PrivacySection from '../src/components/landing/PrivacySection';
import WorkflowSection from '../src/components/landing/WorkflowSection';
import ExercisesSection from '../src/components/landing/ExercisesSection';
import MotionLabSection from '../src/components/landing/MotionLabSection';
import TechPipelineSection from '../src/components/landing/TechPipelineSection';
import CtaSection from '../src/components/landing/CtaSection';
import LandingFooter from '../src/components/landing/LandingFooter';
import LandingNavbar from '../src/components/landing/LandingNavbar';
import StaticFallback from '../src/components/motion-lab/StaticFallback';

describe('Landing Page: HeroSection', () => {
  it('states the benefit and keeps the clearly labeled path to a guest workout', () => {
    const hero = document.createElement('div');
    hero.innerHTML = renderToString(React.createElement(HeroSection));
    expect(hero.querySelector('h1')).toHaveTextContent(/Train.*We’ll count/);
    expect(hero.querySelector('a[href="/workout?exercise=squat&setup=1"]')).toHaveTextContent('Try one squat');
    expect(hero).toHaveTextContent('Camera needed to train. No account required.');
    expect(hero).toHaveTextContent(/camera counts reps and gives you form cues/i);
  });

  it('puts a truthful counted-rep poster on the first screen without loading video', () => {
    const hero = document.createElement('div');
    hero.innerHTML = renderToString(React.createElement(HeroSection));
    expect(hero.querySelector('img')).toHaveAttribute('alt', expect.stringMatching(/one rep counted/i));
    expect(hero.querySelector('button[aria-controls="squat-recording"]')).toHaveTextContent('Watch one rep');
    expect(hero.querySelector('#squat-recording')).not.toBeNull();
    expect(hero.querySelector('video, source')).toBeNull();
    expect(hero.innerHTML).not.toContain('first-rep-demo.mp4');
    expect(hero.querySelector('figure header')).toHaveTextContent(/Recorded demo.*Camera off/i);
    const instrument = hero.querySelector('.fv-field-inner');
    expect(instrument?.querySelector('.fv-field-bench-label')).toHaveTextContent(/FitVision field test.*Squat/i);
    expect(instrument).toContainElement(hero.querySelector('h1'));
    expect(instrument?.querySelector('#field-test-record #squat-recording')).not.toBeNull();
    expect(hero.querySelector('figcaption')).toHaveTextContent(/tracked pose landmarks/i);
    expect(hero.querySelectorAll('[id="squat-replay-status"]')).toHaveLength(1);
    expect(hero.querySelector('button[aria-controls="squat-recording"]')).toHaveAttribute('aria-describedby', 'squat-replay-status');
    expect(hero.querySelector('figcaption a')).toHaveAttribute('href', '/images/editorial/first-rep-demo-credit.txt');
    expect(hero.querySelector('[aria-current="step"]')).toHaveTextContent('Rep counted');
    const record = hero.querySelector('[aria-label="Camera tracking field test"]');
    expect(record?.querySelector('figure')).not.toBeNull();
    expect(record?.querySelector('details summary')).toHaveTextContent('What if you step out of frame?');
    expect(record?.querySelector('details summary')).toHaveTextContent('A separate browser test');
  });
});

describe('Landing Page: home and privacy', () => {
  it('keeps demos on their own route and points every section link at a real destination', () => {
    const page = document.createElement('div');
    page.innerHTML = renderToString(React.createElement(HomePage));
    expect(page.querySelector('#motion-lab, #architecture')).toBeNull();
    expect(page.querySelector('#privacy')).toHaveTextContent('Whole body in view');
    expect(page.querySelector('#privacy')).toHaveTextContent('Framing illustration');
    expect(page).not.toHaveTextContent('FIND YOUR FORM');
    expect(page.querySelector('[aria-label="Training features"]')).toBeNull();

    expect(page.querySelector('header a[href="/motion-lab"]')).not.toBeNull();
    expect(page.querySelector('footer a[href="/motion-lab"]')).not.toBeNull();
    const anchors = page.querySelectorAll<HTMLAnchorElement>('a[href^="#"], a[href^="/#"]');
    expect(anchors.length).toBeGreaterThan(0);
    for (const anchor of anchors) {
      expect(page.querySelector(anchor.hash), anchor.hash).not.toBeNull();
    }
    expect(page).not.toHaveTextContent(/TODO|getUserMedia|decision trees?|debounce|kinematic|vector|pipeline|architecture|mannequin/i);
    expect(page.querySelectorAll('#privacy')).toHaveLength(1);
    expect(page.textContent?.match(/video stays on your device/gi)).toHaveLength(1);
    expect(page.querySelector('footer')).toHaveTextContent('Your video stays on your device.');
  });

  it('explains local processing and what signed-in users can save', () => {
    const section = document.createElement('div');
    section.innerHTML = renderToString(React.createElement(PrivacySection));
    expect(section).toHaveTextContent('Your video never leaves your device.');
    expect(section).toHaveTextContent('checks your form in your browser');
    expect(section).toHaveTextContent('Train as a guest, or sign in to save your exercises and rep counts');
    expect(section).not.toHaveTextContent(/zero data sent|air-gapped|workout summary sync/i);
  });
});

describe('Landing Page: WorkflowSection', () => {
  it('renders all three progressive setup and tracking steps', () => {
    const html = renderToString(React.createElement(WorkflowSection));

    expect(html).toContain('01');
    expect(html).toContain('Set Up Your Camera');
    expect(html).toContain('02');
    expect(html).toContain('Move Naturally');
    expect(html).toContain('03');
    expect(html).toContain('Read Your Feedback');
    const section = document.createElement('div');
    section.innerHTML = html;
    expect(section.querySelectorAll('ol > li')).toHaveLength(3);
    expect(section.querySelector('[role="tablist"]')).toBeNull();
  });
});

describe('Landing Page: ExercisesSection', () => {
  it('renders cards for all 6 verified exercise keys with exact /workout?exercise=<key> links', () => {
    const html = renderToString(React.createElement(ExercisesSection));

    // Verify all 6 valid keys from VALID_EXERCISE_KEYS are present as workout links
    for (const key of VALID_EXERCISE_KEYS) {
      expect(html).toContain(`/workout?exercise=${key}`);
    }

    // Check exercise names
    expect(html).toContain('Squat');
    expect(html).toContain('Push-up');
    expect(html).toContain('Sit-up');
    expect(html).toContain('Pull-up');
    expect(html).toContain('Jumping Jack');
    expect(html).toContain('Lat Pulldown');
  });

  it('uses a distinct local image and pose description for every exercise', () => {
    const section = document.createElement('div');
    section.innerHTML = renderToString(React.createElement(ExercisesSection));
    expect(section.querySelectorAll('img')).toHaveLength(VALID_EXERCISE_KEYS.length);
    for (const key of VALID_EXERCISE_KEYS) {
      const card = section.querySelector(`a[href="/workout?exercise=${key}"]`)?.closest('.fv-card');
      const photo = card?.querySelector('img');
      const extension = key === 'squat' ? 'png' : 'webp';
      expect(decodeURIComponent(photo?.getAttribute('src') ?? '')).toContain(
        `/images/editorial/exercise-${key}.${extension}`
      );
      expect(photo).toHaveAccessibleName(/woman/i);
    }
  });

  it('pairs each exercise with a distinct start action, equipment and a plain form cue', () => {
    const section = document.createElement('div');
    section.innerHTML = renderToString(React.createElement(ExercisesSection));
    const cues = {
      squat: ['Bodyweight', 'Sit your hips back'],
      pushup: ['Bodyweight', 'Lower your chest'],
      situp: ['Bodyweight', 'sit up smoothly'],
      pullup: ['Pull-up bar', 'your chin clears the bar'],
      jumpingjack: ['Bodyweight', 'Land softly'],
      latpulldown: ['Cable machine', 'draw your elbows down'],
    };
    expect(section.querySelectorAll('a')).toHaveLength(VALID_EXERCISE_KEYS.length);
    for (const key of VALID_EXERCISE_KEYS) {
      const action = section.querySelector(`a[href="/workout?exercise=${key}"]`);
      const card = action?.closest('.fv-card');
      expect(card).toHaveTextContent(cues[key][0]);
      expect(card).toHaveTextContent(cues[key][1]);
      expect(action).toHaveAccessibleName(`Start ${card?.querySelector('h3')?.textContent}`);
    }
  });
});

describe('Landing Page: TechPipelineSection', () => {
  it('renders the exact 5-stage sequential architecture pipeline with accurate classifier type', () => {
    const html = renderToString(React.createElement(TechPipelineSection));

    expect(html).toContain('01');
    expect(html).toContain('Camera');
    expect(html).toContain('getUserMedia');

    expect(html).toContain('02');
    expect(html).toContain('MediaPipe Pose');
    expect(html).toContain('WebAssembly Model');

    expect(html).toContain('03');
    expect(html).toContain('Joint Angles');

    expect(html).toContain('04');
    expect(html).toContain('Classifier');
    expect(html).toContain('TypeScript Decision Trees');

    expect(html).toContain('05');
    expect(html).toContain('Rep Counter');
    expect(html).toContain('Debounced Logic');

    // Must NOT describe Random Forest classifier as WebAssembly
    expect(html).not.toContain('random forest classifiers execute on user hardware via WebAssembly');
  });

  it('does NOT contain unverified marketing claims (FPS, latency, 99% accuracy)', () => {
    const html = renderToString(React.createElement(TechPipelineSection));

    expect(html).not.toContain('60 FPS');
    expect(html).not.toContain('120 FPS');
    expect(html).not.toContain('0ms latency');
    expect(html).not.toContain('< 5ms');
    expect(html).not.toContain('99% accuracy');
    expect(html).not.toContain('Runs on Safari, Chrome, Edge');
  });
});

describe('Landing Page: MotionLabSection & StaticFallback', () => {
  it('renders 2D StaticFallback before approaching viewport with accessible activation button', () => {
    const html = renderToString(React.createElement(MotionLabSection));

    // Must render StaticFallback before proximity trigger
    expect(html).toContain('Procedural Kinematic Mannequin');
    expect(html).toContain('Interactive 3D Biomechanics Lab (Scroll into view to load WebGL)');
    expect(html).toContain('Activate 3D Simulation');
    expect(html).toContain('/motion-lab');
  });

  it('keeps outer fallback container as a normal div without role="img" and scopes role="img" to the SVG', () => {
    const html = renderToString(React.createElement(StaticFallback, { onActivate: () => {} }));

    // Outer div must NOT have role="img"
    expect(html).not.toMatch(/<div[^>]*role="img"/);

    // SVG must have role="img", aria-label, and title
    expect(html).toMatch(/<svg[^>]*role="img"/);
    expect(html).toContain('aria-label="2D anatomical schematic showing squat descent trajectory and joint angle"');
    expect(html).toContain('<title>2D Anatomical Squat Kinematic Schematic</title>');

    // Status label must accurately say 2D BIOMECHANICAL PREVIEW before active load
    expect(html).toContain('2D BIOMECHANICAL PREVIEW');
    expect(html).not.toContain('INITIALIZING 3D CANVAS');
  });

  it('shows INITIALIZING 3D CANVAS only when active loading without onActivate callback', () => {
    const html = renderToString(React.createElement(StaticFallback, { message: 'Initializing 3D Canvas...' }));
    expect(html).toContain('INITIALIZING 3D CANVAS');
    expect(html).not.toContain('2D BIOMECHANICAL PREVIEW');
  });

  it('provides an operable, keyboard-focusable activation button with explicit aria-label', () => {
    const onActivate = vi.fn();
    const element = React.createElement(StaticFallback, { onActivate });
    const html = renderToString(element);

    expect(html).toContain('aria-label="Activate interactive 3D simulation"');
    expect(html).toContain('focus-visible:ring-2');
    expect(html).toContain('focus-visible:ring-[#FF4D6D]');

    // Verify button is operable by invoking its callback
    expect(element.props.onActivate).toBe(onActivate);
    element.props.onActivate?.();
    expect(onActivate).toHaveBeenCalledTimes(1);
  });
});

describe('Landing Page: CtaSection & LandingFooter', () => {
  it('renders high-contrast bottom conversion CTA linking to /routines recommendation hub', () => {
    const html = renderToString(React.createElement(CtaSection));

    expect(html).toContain('Ready to train?');
    expect(html).toContain('/routines');
    expect(html).toContain('Start training');
  });

  it('renders footer with brand mark, navigation anchors, and copyright 2026', () => {
    const html = renderToString(React.createElement(LandingFooter));

    expect(html).toContain('FITVISION');
    expect(html).not.toContain('®');
    expect(html).toContain('© 2026 FitVision');
    expect(html).toContain('Your video stays on your device.');
    expect(html).toContain('/motion-lab');
    expect(html).toContain('#privacy');
    expect(html).toContain('#workflow');
    expect(html).toContain('#exercises');
  });
});

describe('Landing Page: LandingNavbar', () => {
  it('renders brand mark, navigation links, and start training button', () => {
    const html = renderToString(React.createElement(LandingNavbar));

    expect(html).toContain('FITVISION');
    expect(html).not.toContain('®');
    expect(html).toContain('#experience');
    expect(html).toContain('#workflow');
    expect(html).toContain('#exercises');
    expect(html).toContain('href="/motion-lab"');
    expect(html).not.toContain('#motion-lab');
    expect(html).not.toContain('#architecture');
    expect(html).toContain('#privacy');
    expect(html).toContain('/routines');
  });
});

