import { teamMembers } from "./homeContent";
import SiteHeader from "./components/SiteHeader";
import HeroSection from "./components/HeroSection";
import HighlightsSection from "./components/HighlightsSection";
import TreatmentsSection from "./components/TreatmentsSection";
import ProcessSection from "./components/ProcessSection";
import AboutSection from "./components/AboutSection";
import WhyChooseSection from "./components/WhyChooseSection";
import TeamSection from "./components/TeamSection";
import ContactSection from "./components/ContactSection";
import SiteFooter from "./components/SiteFooter";
import MobileActionBar from "./components/MobileActionBar";
import "./home.css";

function HomePage() {
  return (
    <div className="home-page min-h-screen bg-white pb-[4.5rem] text-[#111111] md:pb-0">
      <SiteHeader />
      <main>
        <HeroSection />
        <HighlightsSection />
        <TreatmentsSection />
        <ProcessSection />
        <AboutSection />
        <WhyChooseSection />
        <TeamSection members={teamMembers} />
        <ContactSection />
      </main>
      <SiteFooter />
      <MobileActionBar />
    </div>
  );
}

export default HomePage;
