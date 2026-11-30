import { FiGitBranch, FiPlayCircle, FiUploadCloud, FiZap } from "react-icons/fi";
import demoVideo from "@/assets/demo.mp4";
import DownloadPage from "../../components/download/DownloadPage";
import { useDesktopRelease } from "../../components/download/useDesktopRelease";
import { studioReleaseApi } from "./studioReleaseApi";
import { getCurrentStudioRelease, isNoActiveStudioReleaseError } from "./studioReleaseState";

const fetchCurrentStudioRelease = () => studioReleaseApi.getCurrent();
const LINUX_DOWNLOAD_URL = import.meta.env.VITE_STUDIO_LINUX_DOWNLOAD_URL || "";

const FEATURES = [
  {
    icon: FiGitBranch,
    title: "Visual workflow canvas",
    text: "Drag nodes onto the canvas and connect success and error paths. Every node's settings are generated from its definition.",
  },
  {
    icon: FiPlayCircle,
    title: "Test on a real emulator",
    text: "Run one node, run from a node or run the whole graph on a connected LDPlayer and inspect each step.",
  },
  {
    icon: FiZap,
    title: "Safe by design",
    text: "Loops go through a Loop Controller with a maximum iteration count, and one device never runs two branches at once.",
  },
  {
    icon: FiUploadCloud,
    title: "Publish from the cloud",
    text: "Sync your project, then review and submit it from the Publisher Hub on the web for scanning and admin review.",
  },
];

const STEPS = [
  {
    title: "Compose",
    text: "Pick nodes, place them on the canvas and connect the paths your automation can take.",
  },
  {
    title: "Test",
    text: "Run against your LDPlayer device, check each step and fix validation issues before publishing.",
  },
  {
    title: "Publish",
    text: "Sync a versioned draft to the cloud and submit it from the Publisher Hub.",
  },
];

const REQUIREMENTS = [
  { label: "Operating system", value: "Windows 10 / 11 (64-bit)" },
  { label: "Emulator for testing", value: "LDPlayer" },
  { label: "Account", value: "A2MaTeX account with Publisher access" },
  { label: "Internet", value: "Required for cloud sync" },
];

const StudioLandingPage = () => {
  const release = useDesktopRelease({
    fetchCurrent: fetchCurrentStudioRelease,
    parseRelease: getCurrentStudioRelease,
    isNotFoundError: isNoActiveStudioReleaseError,
    label: "Studio",
  });

  return (
    <DownloadPage
      eyebrow="A2MaTeX Studio · for publishers"
      title="Design Android automation as a visual workflow"
      lead="Build, test and publish workflows in one desktop app — without hiding the logic that makes them work."
      media={
        <video
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          disablePictureInPicture
          aria-label="A2MaTeX Studio workflow demonstration"
        >
          <source src={demoVideo} type="video/mp4" />
        </video>
      }
      release={release}
      downloadLabel="Download for Windows"
      unavailableMessage="Studio has no downloadable version yet."
      platformNote={
        LINUX_DOWNLOAD_URL ? (
          <>
            Windows 10 / 11 · 64-bit. Also available for{" "}
            <a href={LINUX_DOWNLOAD_URL}>Linux</a>.
          </>
        ) : (
          "Windows 10 / 11 · 64-bit. Linux build coming soon; macOS is not supported."
        )
      }
      features={FEATURES}
      stepsTitle="From idea to release"
      steps={STEPS}
      requirements={REQUIREMENTS}
      crossLink={{
        text: "Only want to run tools you bought?",
        to: "/launcher",
        label: "Get the Launcher",
      }}
    />
  );
};

export default StudioLandingPage;
