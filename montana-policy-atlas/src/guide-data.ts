const deq =
  "https://deq.mt.gov/files/Energy/Data%20Centers/Montana_DEQ_Data_Center_Regulation.pdf";
const docket =
  "https://docs.legmt.gov/download-ticket?ticketId=49eb4a6c-cbc5-458a-8c5b-18b49f069997";
const well =
  "https://deq.mt.gov/News/pressrelease-folder/Big-Sky-Campus-well-09-29-2026";

export const guideTopics = {
  power: {
    label: "Electricity costs",
    title: "Who pays for the extra grid capacity?",
    background:
      "Start with the utility serving the site. Montana DEQ explains that electricity pricing depends on the supplier, transmission provider and size of the load.",
    record:
      "NorthWestern proposed a tariff for new or expanded loads of at least 5 MW. The September 2026 PSC docket summary identifies the proceeding as 2026.04.023. A filing describes the utility’s proposal. Check the docket for orders before citing a binding term.",
    agency: "Montana Public Service Commission",
    evidence: "September 2026 docket summary",
    url: docket,
    next: "Search PSC dockets",
    nextUrl: "https://psc.mt.gov/",
    policy:
      "Find the latest order in docket 2026.04.023. Separate proposed customer protections from approved terms before drafting a ratepayer briefing.",
    project:
      "Identify the serving utility and ask for the requested megawatts, upgrade costs, and who bears them if the customer cancels. Check whether the applicable service terms address each question.",
    request:
      "Utility name, service request, applicable rate schedule and most recent commission order.",
  },
  water: {
    label: "Water & cooling",
    title: "Where will cooling water come from, and where will it go?",
    background:
      "A facility’s cooling design changes its water demand. Montana DEQ distinguishes evaporative cooling, once-through cooling and systems that recirculate coolant.",
    record:
      "Montana DNRC handles water use and water rights. DEQ reviews wastewater discharges. A water-supply review and a discharge decision answer different questions.",
    agency: "Montana DEQ and DNRC",
    evidence: "DEQ data-center regulation guide · pp. 1–2",
    url: deq,
    next: "Read a Montana well-review notice",
    nextUrl: well,
    policy:
      "Compare withdrawal, consumption and discharge separately. Ask which public records capture peak summer demand and which agency keeps each record.",
    project:
      "Ask for the cooling diagram, peak-day withdrawal, water supplier and discharge destination. Establish whether the site is served under an existing system’s water rights.",
    request:
      "Cooling design, water source, seasonal demand estimate, water-right documentation and discharge plan.",
  },
  siting: {
    label: "Local siting",
    title: "Which decision can the community weigh in on?",
    background:
      "Identify the parcel and its local planning jurisdiction first. A hearing on one part of a project can leave other decisions with different public bodies.",
    record:
      "For the proposed Quantica Big Sky Campus well, DEQ’s September 29, 2026 notice identified its water-quality review, potential air and water-rights reviews, and Yellowstone County’s zoning role. The notice concerned the proposed well.",
    agency: "Yellowstone County example · Montana DEQ",
    evidence: "Big Sky Campus well notice · Sept. 29, 2026",
    url: well,
    next: "Read DEQ’s regulatory overview",
    nextUrl: deq,
    policy:
      "Use the well notice to map responsibilities. Identify who decides zoning, water rights, and environmental permits separately before describing a statewide gap.",
    project:
      "Use the parcel’s actual city or county. Find the planning application and hearing agenda, then check which permits have their own decisions and comment periods.",
    request:
      "Parcel identifier, planning jurisdiction, public case number, hearing agenda and current notice.",
  },
} as const;
export type GuideTopic = keyof typeof guideTopics;
