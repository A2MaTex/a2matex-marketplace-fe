import { useEffect, useRef } from "react";
import { FiDownload, FiLayers, FiPlay, FiShoppingBag } from "react-icons/fi";
import demoVideo from "@/assets/demo.mp4";
import { Button } from "@/common/components/ui";
import styles from "./HeroSection.module.css";

const VIDEO_PLAYBACK_RATE = 1.18;

const STEPS = [
  {
    icon: FiLayers,
    title: "Build in Studio",
    text: "Design and test workflows visually on a real LDPlayer device.",
  },
  {
    icon: FiShoppingBag,
    title: "Publish on Marketplace",
    text: "Reviewed, versioned releases that customers can trust.",
  },
  {
    icon: FiPlay,
    title: "Run with Launcher",
    text: "Install on Windows and run on several emulators in parallel.",
  },
];

/** Home intro: value proposition, search slot, product video and the 3-step flow. */
const HeroSection = ({ children }) => {
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;

    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPlayback = () => {
      video.playbackRate = VIDEO_PLAYBACK_RATE;
      if (motionPreference.matches) {
        video.pause();
      } else {
        video.play().catch(() => undefined);
      }
    };

    syncPlayback();
    motionPreference.addEventListener?.("change", syncPlayback);
    return () => motionPreference.removeEventListener?.("change", syncPlayback);
  }, []);

  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.inner}>
        <div className={styles.copy}>
          <p className={styles.kicker}>Android automation marketplace</p>
          <h1 id="hero-title" className={styles.title}>
            Ready-made automation for your Android emulators
          </h1>
          <p className={styles.lead}>
            Find workflows built and tested by publishers, then install and run
            them on LDPlayer with the A2MaTeX Launcher.
          </p>
          {children}
          <div className={styles.actions}>
            <Button to="/launcher" variant="secondary" leftIcon={<FiDownload />}>
              Get the Launcher
            </Button>
            <Button to="/studio" variant="ghost" leftIcon={<FiLayers />}>
              Build with Studio
            </Button>
          </div>
        </div>

        <figure className={styles.media}>
          <video
            ref={videoRef}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            disablePictureInPicture
            aria-label="Demo of a workflow running on Android emulators"
          >
            <source src={demoVideo} type="video/mp4" />
          </video>
        </figure>
      </div>

      <ol className={styles.steps} aria-label="How A2MaTeX works">
        {STEPS.map(({ icon: Icon, title, text }, index) => (
          <li key={title} className={styles.step}>
            <span className={styles.stepIcon} aria-hidden="true">
              <Icon />
            </span>
            <span>
              <span className={styles.stepTitle}>
                {index + 1}. {title}
              </span>
              <span className={styles.stepText}>{text}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
};

export default HeroSection;
