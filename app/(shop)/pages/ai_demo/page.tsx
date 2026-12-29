import "./scan.css";
import ScanFlow from "@/components/scan/ScanFlow";
import { FaqSection, type FaqItem } from "@/components/shop/HomeSections";

const SCAN_FAQS: FaqItem[] = [
  {
    q: "Is the AI skin analysis really free?",
    a: "Yes. No payment, no sign-up. Just a selfie.",
  },
  {
    q: "What happens to my photo?",
    a: "Your photo is sent to Haut.AI only to run your skin analysis and build your routine.",
  },
  {
    q: "How accurate is it?",
    a: "It's a smart starting point, not a medical diagnosis. For medical concerns, please see a dermatologist.",
  },
  {
    q: "How do I get the best result?",
    a: "Remove makeup, use natural daylight, pull your hair back and look straight at the camera.",
  },
  {
    q: "Can I redo it later?",
    a: "Of course. Skin changes with seasons, stress and sleep, so check in every few weeks.",
  },
];

export default function AiDemoPage() {
  return (
    <>
      <ScanFlow />
      <FaqSection
        id="s-faq"
        headingStart="Skin analysis"
        headingAccent="FAQs"
        sub="Good questions"
        items={SCAN_FAQS}
      />
    </>
  );
}
