import { useCallback, useEffect, useRef, useState } from "react";
import {
  FiArrowDownRight,
  FiCheck,
  FiChevronRight,
  FiCpu,
  FiDownload,
  FiMonitor,
  FiRefreshCw,
  FiShield,
  FiShoppingBag,
  FiWifi,
  FiWifiOff,
} from "react-icons/fi";
import { FaWindows } from "react-icons/fa";
import { BsAndroid2, BsArrowRepeat, BsLightningChargeFill } from "react-icons/bs";
import { MdOutlineDashboardCustomize, MdOutlineMemory } from "react-icons/md";
import { HiOutlineTerminal } from "react-icons/hi";
import "../../styles/landingLight.css";
// Same layout, colours and buttons as the Studio landing; launcher-only pieces live in ./LauncherPage.module.css.
import studio from "../studio/StudioLandingPage.module.css";
import styles from "./LauncherPage.module.css";
import { releaseApi } from "@/features/admin/pages/launcher-release/api/api";
import { staticApi } from "@/common/api/static/staticApi";
import {
  getCurrentLauncherRelease,
  isNoActiveLauncherReleaseError,
  NO_DOWNLOAD_MESSAGE,
} from "./launcherReleaseState";

/* ─── Data ───────────────────────────────────────────────────────── */

const FEATURES = [
  {
    icon: BsLightningChargeFill,
    index: "01",
    eyebrow: "1-Click zero setup",
    title: "Install once and every tool is ready to run.",
    description:
      "Built-in Go Runtime and essential dependencies. No manual environment configuration, PATH setup, or additional installations required.",
  },
  {
    icon: BsAndroid2,
    index: "02",
    eyebrow: "Seamless Android integration",
    title: "Connect emulators and physical devices without extra tooling.",
    description:
      "Connect and manage Android emulators and physical devices through built-in ADB support. No complicated device setup.",
  },
  {
    icon: BsArrowRepeat,
    index: "03",
    eyebrow: "Smart runtime updates",
    title: "Stay current with updates you approve.",
    description:
      "Keep the Go Runtime and automation tools up to date with user-approved updates — no manual reinstallation required.",
  },
  {
    icon: MdOutlineDashboardCustomize,
    index: "04",
    eyebrow: "Centralized workflow management",
    title: "Download, configure and run every tool from one place.",
    description:
      "Execute automation tools from one desktop application with real-time execution status and progress tracking. No scattered tools or fragmented workflows.",
  },
];

const STEPS = [
  {
    number: "01",
    title: "Download and launch",
    text: "Download the lightweight A2MaTeX Launcher-Setup.exe installer below, then launch the app on your computer.",
  },
  {
    number: "02",
    title: "Sign in",
    text: "Log in with the A2MaTeX account used to purchase the tool. Every tool you own is synchronized automatically.",
  },
  {
    number: "03",
    title: "Select a tool and run",
    text: "Download the tool and click Run. It unpacks into RAM and starts immediately — just enter its inputs (cookies, links or keywords) and watch it work.",
  },
];

const SIGNALS = [
  "1-click zero setup",
  "Built-in Go runtime",
  "Android device control",
  "Smart runtime updates",
  "Offline mode up to 30 days",
];

const SYS_REQS = [
  { icon: FiMonitor, label: "Operating system", value: "Windows 10 / 11 (64-bit)" },
  { icon: MdOutlineMemory, label: "Minimum RAM", value: "512 MB (Launcher) / 2 GB (Total)" },
  { icon: HiOutlineTerminal, label: "Free disk space", value: "180 MB for the Launcher core" },
  { icon: FiWifi, label: "Internet connection", value: "Only when validating a license" },
];

/* ─── Live mockup data ───────────────────────────────────────────── */
const MOCKUP_STATS = [
  { label: "Memory hook", value: "18.4 MB" },
  { label: "CPU usage", value: "0.4 %" },
  { label: "Enclave", value: "Secure", accent: true },
];

const ACTIVE_TOOLS = [
  { name: "TikTok Auto-Uploader Suite.exe", running: true },
  { name: "Telegram Lead Scraper v3.3.exe", running: false },
];

const LOG_LINES = [
  { time: "14:22:01", msg: "MKID handshake: OK (SHA-256 verified)" },
  { time: "14:22:04", msg: "Decrypting TikTok_Runner.exe into RAM enclave…" },
  { time: "14:22:05", msg: "Process #3692 spawned safely. No system drivers injected." },
];

const fetchCurrentReleaseState = async () => {
  try {
    const response = await releaseApi.getCurrentRelease();
    const release = getCurrentLauncherRelease(response);
    return release
      ? { status: "ready", release }
      : { status: "error", release: null };
  } catch (error) {
    if (isNoActiveLauncherReleaseError(error)) {
      return { status: "unavailable", release: null };
    }
    console.error("Unable to load the current launcher release.", error);
    return { status: "error", release: null };
  }
};

const DownloadAction = ({ availability, downloadFailed, downloading, onDownload, onRetry, version }) => {
  if (availability === "ready") {
    return (
      <button
        type="button"
        className={`${studio.primaryAction} ${studio.releaseActionButton}`}
        disabled={downloading}
        onClick={onDownload}
      >
        <FaWindows aria-hidden="true" />
        {downloading
          ? "Preparing download…"
          : downloadFailed
            ? "Retry download"
            : `Download v${version}`}
        {!downloading ? <FiDownload aria-hidden="true" /> : null}
      </button>
    );
  }
  if (availability === "loading") {
    return (
      <span className={`${studio.releaseAction} ${studio.releasePending}`} aria-disabled="true" role="status">
        <FaWindows aria-hidden="true" /> Checking release…
      </span>
    );
  }
  if (availability === "error") {
    return (
      <button
        type="button"
        className={`${studio.releaseAction} ${studio.releasePending} ${studio.releaseActionButton}`}
        onClick={onRetry}
      >
        <FiRefreshCw aria-hidden="true" /> Retry release check
      </button>
    );
  }
  return (
    <span className={`${studio.releaseAction} ${studio.releasePending}`} aria-disabled="true" role="status">
      <FaWindows aria-hidden="true" /> {NO_DOWNLOAD_MESSAGE}
    </span>
  );
};

/* ─── Component ─────────────────────────────────────────────────── */

const LauncherPage = () => {
  const pageRef = useRef(null);
  const [releaseState, setReleaseState] = useState({ status: "loading", release: null });
  const [downloadState, setDownloadState] = useState("idle");
  const version = releaseState.release?.version;

  const loadCurrentRelease = useCallback(() => {
    setReleaseState({ status: "loading", release: null });
    fetchCurrentReleaseState().then(setReleaseState);
  }, []);

  const downloadCurrentRelease = useCallback(async () => {
    if (releaseState.status !== "ready" || !releaseState.release?.staticId) return;
    setDownloadState("loading");
    try {
      const response = await staticApi.getFileDownloadUrl(releaseState.release.staticId);
      const download = response?.data?.data;
      if (typeof download?.downloadUrl !== "string" || !download.downloadUrl.trim()) {
        throw new Error("The download service returned an invalid response.");
      }
      const url = new URL(download.downloadUrl);
      if (url.protocol !== "https:" && url.protocol !== "http:") {
        throw new Error("The download service returned an unsafe URL.");
      }
      const anchor = document.createElement("a");
      anchor.href = url.toString();
      if (typeof download.fileName === "string" && download.fileName.trim()) {
        anchor.download = download.fileName;
      }
      anchor.rel = "noopener";
      anchor.style.display = "none";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setDownloadState("idle");
    } catch (error) {
      console.error("Unable to prepare the Launcher download.", error);
      setDownloadState("error");
    }
  }, [releaseState]);

  useEffect(() => {
    let active = true;
    fetchCurrentReleaseState().then((nextState) => {
      if (active) setReleaseState(nextState);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const elements = pageRef.current?.querySelectorAll("[data-reveal]") ?? [];
    if (!("IntersectionObserver" in window)) {
      elements.forEach((element) => element.classList.add(studio.revealed));
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add(studio.revealed);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -6%" },
    );
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return (
    <main ref={pageRef} className={studio.page}>
      {/* ── Hero ───────────────────────────────────────────────── */}
      <section className={studio.hero}>
        <div className={studio.auroraOne} aria-hidden="true" />
        <div className={studio.auroraTwo} aria-hidden="true" />
        <div className={`${studio.container} ${studio.heroGrid}`}>
          <div className={studio.heroCopy} data-reveal>
            <p className={studio.kicker}>
              <span aria-hidden="true" />
              A2MaTeX Client Launcher{version ? ` · v${version}` : ""}
            </p>
            <h1>
              Run every tool
              <span>from one launcher.</span>
            </h1>
            <p className={studio.heroLead}>
              Download, manage and execute the automation tools you bought on the
              Marketplace — on your Android devices, from one desktop application.
            </p>
            <div className={studio.heroActions}>
              <a className={studio.primaryAction} href="#download">
                Get Launcher <FiArrowDownRight aria-hidden="true" />
              </a>
              <a className={studio.secondaryAction} href="/">
                <FiShoppingBag aria-hidden="true" /> Browse Marketplace
              </a>
            </div>
            <div className={studio.platformNote}>
              <span>
                <FaWindows aria-hidden="true" /> Windows 10 / 11
              </span>
              <small>64-bit only · No Linux or macOS release</small>
            </div>
          </div>

          <div className={studio.demoStage} data-reveal>
            <div className={studio.videoGlow} aria-hidden="true" />
            <div className={studio.videoShell} aria-label="A2MaTeX Launcher preview" role="img">
              <div className={studio.videoTopbar}>
                <span className={studio.windowDots}>
                  <i />
                  <i />
                  <i />
                </span>
                <span>A2MaTeX Launcher · Connected</span>
                <span className={studio.liveState}>
                  <i /> Live
                </span>
              </div>

              <div className={styles.mockupBody} aria-hidden="true">
                <div className={styles.mockupStats}>
                  {MOCKUP_STATS.map((stat) => (
                    <div key={stat.label} className={styles.mockupStat}>
                      <span>{stat.label}</span>
                      <strong className={stat.accent ? styles.accent : undefined}>{stat.value}</strong>
                    </div>
                  ))}
                </div>

                <div className={styles.mockupSection}>
                  <span className={styles.mockupLabel}>Active tools</span>
                  {ACTIVE_TOOLS.map((tool) => (
                    <div key={tool.name} className={styles.toolRow}>
                      <FiCpu />
                      <span className={styles.toolName}>{tool.name}</span>
                      <span className={tool.running ? styles.toolRunning : styles.toolIdle}>
                        {tool.running ? "Running" : "Start"}
                      </span>
                    </div>
                  ))}
                </div>

                <div className={styles.mockupSection}>
                  <span className={styles.mockupLabel}>
                    Real-time log monitor <em>Buffer OK</em>
                  </span>
                  {LOG_LINES.map((line) => (
                    <div key={line.time} className={styles.logLine}>
                      <span>[{line.time}]</span>
                      <code>{line.msg}</code>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className={`${studio.floatingLabel} ${studio.floatingTop}`}>
              <FiCheck aria-hidden="true" /> License verified
            </div>
            <div className={`${studio.floatingLabel} ${studio.floatingBottom}`}>
              <FiShield aria-hidden="true" /> Running in RAM
            </div>
          </div>
        </div>
      </section>

      <div className={studio.signalRail} aria-label="Launcher capabilities">
        <div className={studio.signalTrack}>
          {[...SIGNALS, ...SIGNALS].map((signal, index) => (
            <span key={`${signal}-${index}`} aria-hidden={index >= SIGNALS.length}>
              <i /> {signal}
            </span>
          ))}
        </div>
      </div>

      {/* ── Core features ──────────────────────────────────────── */}
      <section className={studio.features}>
        <div className={studio.container}>
          <header className={studio.sectionIntro} data-reveal>
            <p>Inner technologies</p>
            <h2>Just run the tool. Skip the setup.</h2>
            <span>
              Only need to run the tools you bought on the Marketplace? No coding
              knowledge, no Python, Node or Visual Studio — open the Launcher, sign
              in and click Run.
            </span>
          </header>

          <div className={studio.featureFlow}>
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <article key={feature.index} className={studio.featureRow} data-reveal>
                  <span className={studio.featureIndex}>{feature.index}</span>
                  <div className={studio.featureIcon}>
                    <Icon aria-hidden="true" />
                  </div>
                  <div className={studio.featureCopy}>
                    <p>{feature.eyebrow}</p>
                    <h3>{feature.title}</h3>
                    <span>{feature.description}</span>
                  </div>
                  <div className={studio.featureDetail}>
                    <FiChevronRight aria-hidden="true" />
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Steps ──────────────────────────────────────────────── */}
      <section className={studio.workflowSection}>
        <div className={`${studio.container} ${studio.workflowGrid}`}>
          <div className={studio.workflowIntro} data-reveal>
            <p>Initial introduction</p>
            <h2>Three quick steps to run any tool.</h2>
            <span>
              Run any automation tool in less than two minutes, without in-depth
              technical knowledge.
            </span>
          </div>
          <div className={studio.steps}>
            {STEPS.map((step, index) => (
              <article
                key={step.number}
                className={studio.step}
                data-reveal
                style={{ "--delay": `${index * 90}ms` }}
              >
                <span>{step.number}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── Download ───────────────────────────────────────────── */}
      <section id="download" className={studio.downloadSection}>
        <div className={studio.downloadAura} aria-hidden="true" />
        <div className={studio.container}>
          <header className={studio.downloadIntro} data-reveal>
            <p>Desktop release</p>
            <h2>Download the Client Launcher.</h2>
            <span>
              A2MaTeX Launcher is available for Windows 10 and 11 (64-bit). Linux
              and macOS are not supported.
            </span>
          </header>

          <div className={studio.releaseList}>
            <article className={studio.releaseRow} data-reveal>
              <div className={studio.releaseIcon}>
                <FaWindows aria-hidden="true" />
              </div>
              <div className={studio.releaseName}>
                <h3>Windows</h3>
                <p>Windows 10 / 11 · 64-bit</p>
              </div>
              <span className={studio.releaseFormat}>.exe installer</span>
              <DownloadAction
                availability={releaseState.status}
                downloadFailed={downloadState === "error"}
                downloading={downloadState === "loading"}
                onDownload={downloadCurrentRelease}
                onRetry={loadCurrentRelease}
                version={version}
              />
            </article>
          </div>

          <div className={studio.requirements} data-reveal>
            <div className={studio.requirementsTitle}>
              <FiMonitor aria-hidden="true" />
              <div>
                <p>System requirements</p>
                <h3>Light enough for any Windows workstation.</h3>
              </div>
            </div>
            <div>
              <dl>
                {SYS_REQS.map((requirement) => {
                  const Icon = requirement.icon;
                  return (
                    <div key={requirement.label}>
                      <dt className={styles.requirementLabel}>
                        <Icon aria-hidden="true" /> {requirement.label}
                      </dt>
                      <dd>{requirement.value}</dd>
                    </div>
                  );
                })}
              </dl>
              <p className={styles.offlineNote}>
                <FiWifiOff aria-hidden="true" /> Offline mode lets previously
                authenticated tools run for up to 30 days without a continuous
                internet connection.
              </p>
            </div>
          </div>

          <div className={studio.closingLine} data-reveal>
            <span>
              <FiShield aria-hidden="true" /> Verified licenses
            </span>
            <span>
              <FiWifiOff aria-hidden="true" /> Offline for 30 days
            </span>
            <a href="/">
              Don&apos;t have a tool yet? Explore the Marketplace <FiChevronRight />
            </a>
            <a href="/studio" className={styles.closingSecondary}>
              Building tools? Get Studio <FiChevronRight />
            </a>
          </div>
        </div>
      </section>
    </main>
  );
};

export default LauncherPage;
