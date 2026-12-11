import HubLayout from "@/common/components/layout/HubLayout";
import { PUBLISHER_NAV_SECTIONS } from "./publisherNavigation";

/** Publisher pages manage their own panes, so the content area has a fixed height. */
const PublisherHubLayout = () => (
  <HubLayout title="Publisher Hub" sections={PUBLISHER_NAV_SECTIONS} contentMode="fill" />
);

export default PublisherHubLayout;
