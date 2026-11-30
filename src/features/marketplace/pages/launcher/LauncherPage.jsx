import { FiCpu, FiDownloadCloud, FiPlayCircle, FiShield } from "react-icons/fi";
import demoVideo from "@/assets/demo.mp4";
import { releaseApi } from "@/features/admin/pages/launcher-release/api/api";
import DownloadPage from "../../components/download/DownloadPage";
import { useDesktopRelease } from "../../components/download/useDesktopRelease";
import {
  getCurrentLauncherRelease,
  isNoActiveLauncherReleaseError,
  NO_DOWNLOAD_MESSAGE,
} from "./launcherReleaseState";

const fetchCurrentLauncherRelease = () => releaseApi.getCurrentRelease();

const FEATURES = [
  {
    icon: FiDownloadCloud,
    title: "Your tools in one place",
    text: "Sign in and every tool you own appears in My Products, ready to download and verify.",
  },
  {
    icon: FiCpu,
    title: "Finds your emulators",
    text: "Detects LDPlayer instances automatically through the bundled ADB. No manual device setup.",
  },
  {
    icon: FiPlayCircle,
    title: "Run on several devices",
    text: "Assign inputs per emulator and run a tool on multiple LDPlayer instances in parallel.",
  },
  {
    icon: FiShield,
    title: "Protected packages",
    text: "Packages are checked with SHA-256 and only decrypted in memory under a valid license.",
  },
];

const STEPS = [
  {
    title: "Download and install",
    text: "Run the Windows installer. The Runtime Agent and ADB are included, so nothing else needs to be installed.",
  },
  {
    title: "Sign in",
    text: "Use the A2MaTeX account you bought tools with. Your products sync automatically.",
  },
  {
    title: "Pick a tool and run it",
    text: "Download the tool, choose your emulators, fill in the inputs and press Run. Follow progress live.",
  },
];

const REQUIREMENTS = [
  { label: "Operating system", value: "Windows 10 / 11 (64-bit)" },
  { label: "Memory", value: "512 MB for the Launcher, 2 GB in total" },
  { label: "Disk space", value: "180 MB for the Launcher core" },
  { label: "Emulator", value: "LDPlayer" },
  { label: "Internet", value: "Required to sign in and start runs" },
];

const LauncherPage = () => {
  const release = useDesktopRelease({
    fetchCurrent: fetchCurrentLauncherRelease,
    parseRelease: getCurrentLauncherRelease,
    isNotFoundError: isNoActiveLauncherReleaseError,
    label: "Launcher",
  });

  return (
    <DownloadPage
      eyebrow="A2MaTeX Launcher · for customers"
      title="Run your automation tools on Windows"
      lead="Download, manage and run the tools you bought on the Marketplace — on one or many LDPlayer emulators. No coding required."
      media={
        <video
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          disablePictureInPicture
          aria-label="Demo of a tool running on Android emulators"
        >
          <source src={demoVideo} type="video/mp4" />
        </video>
      }
      release={release}
      downloadLabel="Download for Windows"
      unavailableMessage={NO_DOWNLOAD_MESSAGE}
      platformNote="Windows 10 / 11 · 64-bit installer (.exe)"
      features={FEATURES}
      stepsTitle="Start in three steps"
      steps={STEPS}
      requirements={REQUIREMENTS}
      crossLink={{
        text: "Want to build and sell your own tools?",
        to: "/studio",
        label: "Get A2MaTeX Studio",
      }}
    />
  );
};

export default LauncherPage;
