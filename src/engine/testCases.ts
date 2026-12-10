export interface TestCase {
  id: string;
  label: string;
  shortTitle: string;
  category: string;
  clientRequest: string;
}

export const ENGINE_TEST_CASES: TestCase[] = [
  {
    id: "test-1-vague-website",
    label: "Test 1 — Vague Website Request",
    shortTitle: "Vague Website",
    category: "Vague website request",
    clientRequest:
      "Hi! We are a growing local consulting business and our current website feels outdated. We need a modern, clean, user-friendly website that looks professional and loads really fast. It should be simple for customers to understand what we do and get in touch with us. We'd like to get this done ASAP so we can start getting more leads online.",
  },
  {
    id: "test-2-clear-requirements",
    label: "Test 2 — Clear Requirements",
    shortTitle: "Clear Requirements",
    category: "Clear requirements with unstated technical details",
    clientRequest:
      "A client needs a five-page website containing Home, About, Services, Portfolio and Contact pages. It must be mobile-responsive, include a contact form and be delivered by 30 January. The client will provide the logo, images and written content.",
  },
  {
    id: "test-3-contradictory-requirements",
    label: "Test 3 — Contradictory Requirements",
    shortTitle: "Contradictory",
    category: "Contradictory requirements",
    clientRequest:
      "We need a single-page website with separate Home, About, Services, Portfolio and Contact pages. Keep the website very simple but include every detail about all our services.",
  },
];
