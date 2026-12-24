/**
 * Every Webflow interaction on the site, ported to plain GSAP.
 *
 * Values come from the published Webflow project (12 IX3 interactions plus the older
 * IX2 "Preloader"). Creation order matters: several timelines touch the same element
 * (.speaker-card, .footer-h3), and the last one created sets its starting state.
 *
 * "Details section animation" exists in Webflow but has no actions, so it is not here.
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(ScrollTrigger, SplitText);

const all = (selector: string, root: ParentNode = document) =>
  gsap.utils.toArray<HTMLElement>(root.querySelectorAll(selector));

const anim = (name: string) => all(`[data-anim="${name}"]`);

const splits = new Map<HTMLElement, Element[]>();

/** Same split Webflow does for a "chars" animation. An element is only ever split once. */
function chars(elements: HTMLElement[]) {
  return elements.flatMap((el) => {
    let letters = splits.get(el);
    if (!letters) {
      letters = new SplitText([el], {
        type: "words, chars",
        wordsClass: "gsap_split_word++",
        charsClass: "gsap_split_letter++",
      }).chars;
      splits.set(el, letters);
    }
    return letters;
  });
}

const timeline = () => gsap.timeline({ paused: true });

/** Plays on every downward entry; never pauses or reverses. */
function playOnEnter(animation: gsap.core.Timeline, trigger: Element, start: string) {
  ScrollTrigger.create({
    trigger,
    start: `clamp(${start})`,
    end: "clamp(bottom top)",
    onEnter: () => void animation.play(),
  });
}

/** Letters fading in while scaling up, used for most text on the site. */
const fadeScale = (from: number) => [{ opacity: 0, scale: from }, { opacity: 1, scale: 1, force3D: true }] as const;

function revealText(
  tl: gsap.core.Timeline,
  elements: HTMLElement[],
  position: number,
  vars: gsap.TweenVars,
  scale = 0.4,
) {
  const [from, to] = fadeScale(scale);
  tl.fromTo(chars(elements), from, { ...to, stagger: { amount: 0.2 }, ...vars }, position);
}

/** IX3 "Scroll interaction 2": the horizontal track. */
function horizontalScroll() {
  all(".scroll_component").forEach((section) => {
    const tl = timeline().fromTo(
      all(".scroll_track-2", section),
      { x: "0px" },
      { x: "-100%", ease: "none", force3D: true },
      0,
    );
    ScrollTrigger.create({
      trigger: section,
      animation: tl,
      scrub: 0,
      start: "clamp(top top)",
      end: "clamp(bottom bottom)",
    });
  });
}

/** IX3 "Card Hover" */
function speakerCardHover() {
  const text = { duration: 0.5, ease: "power1.out", force3D: true };
  const black = "hsla(219.99999999999997, 60.00%, 0.98%, 1.00)";
  const white = "#fff0d5";

  all(".speaker-card").forEach((card) => {
    const tl = timeline().fromTo(
      all(".speaker-image.hover", card),
      { opacity: 0.1, yPercent: 100 },
      { opacity: 1, yPercent: -15, duration: 0.4, ease: "power3.out", force3D: true },
      0,
    );
    (
      [
        [".speaker-card_text-heading", "20px"],
        [".speaker-number", "-20px"],
        [".speaker-card_text-small", "20px"],
      ] as const
    ).forEach(([selector, x]) => {
      const targets = all(selector, card);
      tl.fromTo(targets, { x: "0px" }, { ...text, x }, 0);
      tl.fromTo(targets, { color: black }, { ...text, color: white }, 0);
    });
    tl.fromTo(all(".black-bg-cards", card), { opacity: 0 }, { ...text, opacity: 1 }, 0);

    card.addEventListener("mouseenter", () => tl.restart());
    card.addEventListener("mouseleave", () => tl.reverse());
  });
}

/** IX3 "Page load interaction". Returned so it can start once everything is set up. */
function pageLoad() {
  const tl = timeline();
  const vars = { duration: 0.7, ease: "power1.inOut" };
  const line = (n: number, position: number) => {
    const [from, to] = fadeScale(0);
    tl.fromTo(anim(`hero-line-${n}`), from, { ...to, ...vars }, position);
  };

  revealText(tl, all(".hero-heading_up .small-text"), 1.7, vars);
  revealText(tl, all(".hero-heading_down-text .small-text"), 2.21, vars);
  line(1, 2.13);
  line(2, 2.16);
  line(3, 2.25);
  line(4, 2.28);
  revealText(tl, all(".huge-heading"), 2.02, vars, 0.8);
  return tl;
}

/** IX3 "PRE LOADER - Stagger Images". Returned so it can start once everything is set up. */
function preloaderImages() {
  return timeline()
    .fromTo(
      ".image-parent",
      { width: "0%", height: "0%" },
      { width: "100%", height: "100%", ease: "power1.in", force3D: true, stagger: { each: 0.4 } },
      0,
    )
    .fromTo(
      ".pre-loader_sticky-images-container",
      { opacity: 1 },
      { opacity: 0, duration: 0.4, ease: "none", force3D: true },
      1.7,
    )
    .fromTo(
      chars(all(".preloader-logo")),
      { autoAlpha: 0.2 },
      {
        autoAlpha: 1,
        duration: 0.1,
        repeat: -1,
        yoyo: true,
        ease: "none",
        force3D: true,
        stagger: { each: 0.05, from: "random" },
      },
      0,
    );
}

/** IX2 "Preloader": fades the whole overlay, then removes it. */
function preloaderOut() {
  gsap.to(".pre-loader", { opacity: 0, delay: 1.7, duration: 0.4, ease: "none" });
  gsap.set(".pre-loader", { display: "none", delay: 2.1 });
}

/** IX3 "What Section" */
function whatSection() {
  const tl = timeline();
  const ease = "power1.out";
  revealText(tl, anim("what-lead"), 0, { ease });
  revealText(tl, anim("what-heading"), 0.25, { ease, duration: 1 });
  revealText(tl, anim("what-text"), 0.8, { ease });
  tl.fromTo(anim("what-circle-1"), { opacity: 0 }, { opacity: 1, ease, force3D: true }, 0);
  tl.fromTo(anim("what-circle-2"), { opacity: 0 }, { opacity: 1, ease, force3D: true }, 0.49);
  all(".what-container").forEach((el) => playOnEnter(tl, el, "top bottom"));
}

/** IX3 "Cards-Horizontal". One timeline shared by all the cards, as in Webflow. */
function horizontalCards() {
  const tl = timeline().fromTo(
    ".scroll_element",
    { opacity: 0, x: "-20%" },
    { opacity: 1, x: "0%", ease: "power1.inOut", force3D: true, stagger: { each: 0.4 } },
    0,
  );
  all(".scroll_element").forEach((el) => playOnEnter(tl, el, "top 80%"));
}

/** IX3 "Speakers Heading" */
function speakersHeading() {
  const tl = timeline();
  revealText(tl, anim("speakers-lead"), 0, { ease: "power1.inOut" });
  revealText(tl, anim("speakers-title"), 0.33, { ease: "power1.inOut", duration: 0.6 });
  all(".speakers-heading").forEach((el) => playOnEnter(tl, el, "top bottom"));
}

/** IX3 "Speakers Cards general" */
function speakerCards() {
  const tl = timeline().fromTo(
    ".speaker-card",
    { opacity: 0, x: "-30%" },
    { opacity: 1, x: "0%", ease: "power1.inOut", force3D: true, stagger: { each: 0.2 } },
    0,
  );
  all(".speakers-container").forEach((el) => playOnEnter(tl, el, "top 80%"));
}

/** IX3 "Footer h3 Hover" (despite the name, it runs on the footer links). */
function footerLinks() {
  all(".footer-link").forEach((link) => {
    const letters = chars(all(".small-text", link));
    const vars = { duration: 0.2, ease: "back.inOut", force3D: true, stagger: { amount: 0.2 } };
    const tl = timeline()
      .fromTo(letters, { opacity: 1, scale: 1 }, { opacity: 0.5, scale: 1.2, ...vars }, 0)
      .fromTo(letters, { opacity: 1, scale: 1.2 }, { opacity: 0.5, scale: 1, immediateRender: false, ...vars }, 0.2);

    link.addEventListener("mouseleave", () => tl.timeScale(1.5).reverse());
    link.addEventListener("mouseenter", () => tl.timeScale(1).restart());
  });
}

/** IX3 "Hover interaction". Plays on enter only: the letters stay dimmed, as in Webflow. */
function footerHeadings() {
  all(".footer-h3-parent").forEach((parent) => {
    const tl = timeline().fromTo(
      chars(all(".footer-h3", parent)),
      { opacity: 1 },
      { opacity: 0.5, ease: "power1.out", force3D: true, stagger: { amount: 0.2 } },
      0,
    );
    parent.addEventListener("mouseenter", () => tl.restart());
  });
}

/** IX3 "Footer Texts animations" */
function footerReveal() {
  all(".footer").forEach((footer) => {
    const tl = timeline();
    revealText(tl, all(".footer-h3", footer), 0.5, { ease: "power1.inOut" });
    tl.fromTo(
      chars(all(".footer-logo")),
      { opacity: 0, x: "-70%" },
      { opacity: 1, x: "0%", ease: "power1.inOut", force3D: true, stagger: { amount: 0.4 } },
      0.8,
    );
    playOnEnter(tl, footer, "top 0%");
  });
}

/** Recalculate trigger positions when the page height changes. */
function refreshOnBodyResize() {
  const refresh = gsap.delayedCall(0.21, () => ScrollTrigger.getAll().forEach((st) => st.refresh())).pause();
  new ResizeObserver(() => refresh.restart(true)).observe(document.body);
}

function init() {
  // Webflow stops placeholder "#" links from jumping to the top.
  document.addEventListener("click", (event) => {
    if ((event.target as Element).closest('a[href="#"]')) event.preventDefault();
  });

  horizontalScroll();
  speakerCardHover();
  const load = pageLoad();
  const preloader = preloaderImages();
  whatSection();
  horizontalCards();
  speakersHeading();
  speakerCards();
  footerLinks();
  footerHeadings();
  footerReveal();

  load.restart();
  preloader.restart();
  preloaderOut();
  refreshOnBodyResize();

  document.documentElement.classList.add("w-mod-ix3");
}

if (document.readyState === "complete") init();
else window.addEventListener("load", init);
