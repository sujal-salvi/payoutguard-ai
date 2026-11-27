// This is file with demos of your component
// Each export is one usecase for your component

import DigitalSerenity from "@/components/ui/digital-serenity-animated-landing-page";
import PayoutGuardLightLanding from "@/components/ui/payoutguard-light-landing-page";

const DemoOne = () => {
  return <DigitalSerenity />;
};

const DemoPayoutGuardLight = () => {
  return <PayoutGuardLightLanding />;
};

export { DemoOne, DemoPayoutGuardLight };

