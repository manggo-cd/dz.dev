type Job = {
  id: string;
  name: string;
  place?: string;
  topic: string;
  desc: string;
  stack?: string;
  site?: string;
  photo: number | string;
  role: string;
  period: string;
};
export const jobs: Job[] = [
  {
    id: "foresight",
    name: "Foresight Health",
    topic: "AI for healthcare",
    desc: "I work on AI agents and the infrastructure that puts them to work in healthcare.",
    site: "foresighthealth.ai",
    photo: "/portfolio/foresight.jpg",
    role: "Member of Technical Staff",
    period: "Present",
  },
  {
    id: "tesla",
    name: "Tesla",
    place: "Palo Alto, CA",
    topic: "Autopilot, Cybercab & Robotaxi",
    desc: "I worked on the data platforms behind Autopilot, Cybercab and Robotaxi. I focused on distributed systems, data pipelines and performance.",
    stack: "Rust, Scala, Kafka, Python and Spark",
    site: "tesla.com",
    photo: 0,
    role: "Software Engineer Intern",
    period: "Sep – Dec 2026",
  },
  {
    id: "snowflake",
    name: "Snowflake",
    place: "Toronto, ON",
    topic: "Native Applications Foundation",
    desc: "I worked on the foundation for Snowflake Native Apps, with a focus on distributed systems and infrastructure as code.",
    stack: "Java, Python, Go and C++",
    site: "snowflake.com",
    photo: 1,
    role: "Software Engineer Intern",
    period: "May – Aug 2026",
  },
  {
    id: "global-relay",
    name: "Global Relay",
    place: "Vancouver, BC",
    topic: "Enterprise data migration",
    desc: "I worked on enterprise data migration and the pipelines that move data between systems.",
    stack: "Java, Spark, YARN, Oozie, Selenium and JMeter",
    site: "globalrelay.com",
    photo: 2,
    role: "Software Engineer Intern",
    period: "Jan – Apr 2026",
  },
  {
    id: "suogogo",
    name: "SuoGoGo Technologies",
    place: "Vancouver, BC",
    topic: "Payments & shipping logistics",
    desc: "I worked on the backend for payments and shipping logistics at SuoGoGo Technologies.",
    stack: "Java, PostgreSQL, Prisma and AWS S3",
    site: "suogogo.com",
    photo: 4,
    role: "Backend Engineer Intern",
    period: "Sep – Dec 2025",
  },
];
export const groups = [
  {
    id: "biz",
    name: "UBC BizTech",
    role: "Senior Developer",
    period: "May 2026 – Present",
    url: "https://www.ubcbiztech.com/",
  },
  {
    id: "csss",
    name: "UBC CSSS",
    role: "Tech Lead",
    period: "May 2025 – May 2026",
    url: "https://ubccsss.org/",
  },
  {
    id: "lab",
    name: "UBC Visual Cognition Lab",
    role: "Software Developer",
    period: "2024 – Jan 2026",
    url: "https://www.viscoglab.psych.ubc.ca/",
  },
  {
    id: "enactus",
    name: "Enactus UBC",
    role: "Web Designer",
    period: "Sep – Dec 2025",
    url: "https://enactusubc.ca/",
  },
  {
    id: "ss",
    name: "Second Savour",
    role: "Software Engineer",
    period: "Jan – Apr 2025",
    url: "https://www.secondsavour.ca/",
  },
];
export const projects = [
  {
    id: "scheduler",
    name: "UBC Scheduler",
    repo: "UBC-Exam-Scheduler",
    year: "2026",
    topic: "From an exam timetable to a personal calendar.",
    desc: "The scheduler takes exam dates and turns them into calendar events. Students can bring their exams into the same calendar they already use for everything else.",
    stack: "Java, Spring Boot, PostgreSQL and React",
    action: "Export sample calendar",
    note: "Two fictional exams, one .ics file.",
    art: 8,
  },
  {
    id: "engine",
    name: "Trading Engine",
    repo: "TradingEngine",
    year: "2026",
    topic: "A matching engine built around price and time.",
    desc: "The simulator keeps bids and asks in a central limit order book. The best price goes first. When two orders have the same price, the earlier order takes priority. A Go gateway routes requests to the C++ engine.",
    stack: "C++, Go and Next.js",
    action: "Match 50 units",
    note: "An order to sell 50 at $99 can fill against the resting bid of 100 at $100.",
    art: 9,
  },
  {
    id: "vision",
    name: "Poker Vision",
    repo: "PokerVision",
    year: "2025",
    topic: "Card recognition from a live camera feed.",
    desc: "This project pairs computer vision with a Monte Carlo simulation. The first step is identifying the cards in a frame. The second uses those cards to evaluate possible outcomes.",
    stack: "Python, OpenCV, PyTorch and FastAPI",
    action: "Show detections",
    note: "Two sample cards illustrate what the recognition step returns.",
    art: 10,
  },
  {
    id: "emulator",
    name: "NES Emulator",
    repo: "NES-Emulator",
    year: "2024",
    topic: "A 256 × 240 display inside Unreal Engine.",
    desc: "I wrote an emulator in C++ that runs inside Unreal Engine. Its picture processing unit produces an array of colors. Unreal applies those colors to a material on a screen in the scene. The emulator currently supports Mapper 0.",
    stack: "C++, Unreal Engine and 6502 emulation",
    action: "Inspect pixels",
    note: "An original pixel study illustrates the display at two scales.",
    art: 11,
  },
];
export const essays = [
  {
    id: "disproving-irrational-optimism",
    name: "Disproving Irrational Optimism",
    date: "December 19, 2026",
    summary:
      "It occurred to me that I'd somehow managed to have a recession in only one of my two hypothetical futures.",
    art: "/blog/optimism.svg",
  },
  {
    id: "geese",
    name: "Geese",
    date: "July 29, 2026",
    summary:
      "The way you see the rooftops through the rain-pattered bus window might be the only way anything ever sees them.",
    art: 6,
  },
  {
    id: "list-of-good-tools",
    name: "A list of good tools",
    date: "December 14, 2025",
    summary:
      "A few things I actually enjoy using, starting with an editor that doesn’t take eight hours to configure.",
    art: 7,
  },
  {
    id: "about-and-contact",
    name: "About & Contact",
    date: "December 13, 2025 · Updated July 29, 2026",
    summary:
      "I grew up in Vancouver, and I feel privileged and blessed to call it home.",
    art: -1,
  },
];
export const picks = [
  {
    track: "Snow White",
    artist: "fakemink",
    apple: 1826845758,
    spotify: "3qp8iHwhOpLhflp9fzBld0",
    cover:
      "https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e02706bd4cb730295e67ad38ff9",
  },
  {
    track: "Thoughts from a Balcony",
    artist: "Mac Miller",
    apple: 1845373481,
    spotify: "79VMlcpvgHkxz0xwsTfc9d",
    cover:
      "https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e02908afd2dae7320208da889fd",
  },
  {
    track: "Tonight, Tonight",
    artist: "The Smashing Pumpkins",
    apple: 712732637,
    spotify: "4s3m0Ku8CPtIxHT6OeO6WT",
    cover:
      "https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e02f04ed92dca9611bdcd3120b3",
  },
  {
    track: "Galvarino",
    artist: "Ciarán",
    apple: 6785585770,
    spotify: "3TDiRxzh5cVr5alpY6lA4H",
    cover:
      "https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e02d9aca49ab3e0094cc739c3b6",
  },
  {
    track: "Music Baby",
    artist: "Jane Remover",
    apple: 1856018521,
    spotify: "3heQu7YLQFf0WY4Z2giXhk",
    cover:
      "https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e0256818098087e597b8b8095b4",
  },
  {
    track: "Hallucinating",
    artist: "Future",
    apple: 1253102608,
    spotify: "4Cay1ZIdHhTOsYKoSYx0Vu",
    cover:
      "https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e0238a03083e0ef90c271b2ab2c",
  },
];
export const spotifyProfile =
  "https://open.spotify.com/user/6919w5dthkvt6xplcxs26wzt6";
