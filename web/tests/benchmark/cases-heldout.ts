// 8 invented CV and job pairs that are used ONCE, for the final report.
// Never change a prompt or rule because of a result from this file.
import { must, plus, type Case } from "./types";

export const HELDOUT_CASES: Case[] = [
  {
    id: 2,
    title: "Data Analyst",
    type: "Strong match",
    cv: `Areeba Khalid
areeba@example.com | 0300 0000002
Education
BS Statistics, Example University Islamabad, graduated June 2024
Skills
SQL, Python, Tableau, Excel, Statistics
Experience
Data Analyst, Example Telecom, Jul 2024 - Jun 2026
Wrote SQL queries for monthly customer reports.
Projects
Crop Price Study
Analysed ten years of wheat prices with Python and explained the trends to farmers.
Built an interactive Tableau dashboard for the price data.`,
    job: `Data Analyst
Essential skills: SQL, Python, Tableau and Excel.
At least 1 year of experience as an analyst.
Bachelor degree in Statistics, Economics or Computer Science.
Knowledge of R is a plus.`,
    requirements: [
      must("SQL", "met"),
      must("Python", "met", { project: "Analysed ten years of wheat prices with Python and explained the trends to farmers." }),
      must("Tableau", "met", { project: "Built an interactive Tableau dashboard for the price data." }),
      must("Excel", "met"),
      plus("R", "not_found"),
    ],
    experience: { months: 24, needed: 12 },
    education: { value: 1, why: "Finished bachelor in the right field" },
  },
  {
    id: 5,
    title: "AI Engineer",
    type: "Partial match",
    cv: `Taha Siddiqui
taha@example.com | 0300 0000005
Education
BS Artificial Intelligence, Example University Karachi, 2024 - 2028 (in progress)
Skills
Python, NumPy, Pandas, Scikit-learn, Git
Projects
Spam Filter
Trained a spam filter for Urdu messages with Scikit-learn and Python.`,
    job: `AI Engineer
Must have: Python, PyTorch, Machine Learning, Docker and SQL.
Final year students and fresh graduates in Computer Science or AI can apply.
Git is preferred.`,
    requirements: [
      must("Python", "met", { project: "Trained a spam filter for Urdu messages with Scikit-learn and Python." }),
      must("PyTorch", "partly", {
        quote: "Scikit-learn",
        project: "Trained a spam filter for Urdu messages with Scikit-learn and Python.",
        why: "Another machine learning library",
      }),
      must("Machine Learning", "partly", {
        quote: "Trained a spam filter for Urdu messages with Scikit-learn and Python",
        project: "Trained a spam filter for Urdu messages with Scikit-learn and Python.",
        why: "This is machine learning, but the CV never uses the name",
      }),
      must("Docker", "not_found"),
      must("SQL", "not_found"),
      plus("Git", "met"),
    ],
    experience: null,
    education: { value: 0.5, why: "Right field, but this student is not in the final year" },
  },
  {
    id: 8,
    title: "Flutter Developer",
    type: "One key skill missing",
    cv: `Rabia Aslam
rabia@example.com | 0300 0000008
Education
BS Software Engineering, Example University Lahore, graduated June 2025
Skills
React Native, JavaScript, Firebase, REST APIs, Git
Experience
Mobile App Developer, Example Apps, Jul 2025 - Dec 2026
Released three shopping apps built with React Native.
Projects
Fitness App
Built a fitness app with React Native and used Firebase for user accounts.`,
    job: `Flutter Developer
Flutter and Dart are required.
You also need Firebase, REST APIs and Git.
1 year of mobile app development experience.`,
    requirements: [
      must("Flutter", "partly", {
        quote: "React Native",
        project: "Built a fitness app with React Native and used Firebase for user accounts.",
        why: "Another mobile framework",
      }),
      must("Dart", "not_found"),
      must("Firebase", "met", { project: "Built a fitness app with React Native and used Firebase for user accounts." }),
      must("REST APIs", "met"),
      must("Git", "met"),
    ],
    experience: { months: 18, needed: 12 },
    education: null,
  },
  {
    id: 11,
    title: "Software Engineering Intern",
    type: "Skills only in projects, final-year student",
    cv: `Fahad Mehmood
fahad@example.com | 0300 0000011
Education
BS Computer Science, Example University Quetta, 2023 - 2027 (final year)
Projects
Library System
Developed a library management system in Java with a MySQL database.
Wrote unit tests in JUnit for the borrowing rules.
Chat App
Implemented a chat app in Java using sockets for a networking course.
Managed the code with Git in a team of three students.`,
    job: `Software Engineering Intern
We are looking for final year students of Computer Science.
Required: Java, SQL, Git and unit testing.
Spring Boot is a plus.`,
    requirements: [
      must("Java", "met", { project: "Developed a library management system in Java with a MySQL database." }),
      must("SQL", "partly", {
        quote: "MySQL database",
        project: "Developed a library management system in Java with a MySQL database.",
        why: "MySQL uses SQL, but the CV never names SQL alone",
      }),
      must("Git", "met", { project: "Managed the code with Git in a team of three students." }),
      must("Unit testing", "met", { quote: "unit tests", project: "Wrote unit tests in JUnit for the borrowing rules." }),
      plus("Spring Boot", "not_found"),
    ],
    experience: null,
    education: { value: 1, why: "The job accepts final year students" },
  },
  {
    id: 13,
    title: "Node.js Developer",
    type: "Contradiction: 3 years claimed, 8 months in dates",
    cv: `Saad Farooq
saad@example.com | 0300 0000013
Summary
Node.js developer with 3 years of professional experience.
Education
BS Computer Science, Example University Hyderabad, graduated June 2025
Skills
Node.js, Express, MongoDB, JavaScript, Git
Experience
Node.js Developer, Example Digital, Jan 2026 - Aug 2026
Built order and stock services with Node.js and Express.
Projects
Ride Share
Created a ride sharing backend with Node.js and MongoDB for students.`,
    job: `Node.js Developer
Required: Node.js, Express, MongoDB, Redis and Git.
At least 2 years of backend experience.
Bachelor degree in Computer Science.`,
    requirements: [
      must("Node.js", "met", { project: "Created a ride sharing backend with Node.js and MongoDB for students." }),
      must("Express", "met"),
      must("MongoDB", "met", { project: "Created a ride sharing backend with Node.js and MongoDB for students." }),
      must("Redis", "not_found"),
      must("Git", "met"),
    ],
    experience: { months: 8, needed: 24, why: "Dates decide, not the sentence in the summary" },
    education: { value: 1, why: "Finished bachelor in the right field" },
  },
  {
    id: 16,
    title: "QA Engineer",
    type: "Experience without dates",
    cv: `Laiba Anwar
laiba@example.com | 0300 0000016
Education
BS Computer Science, Example University Gujrat, graduated June 2024
Skills
Manual testing, Selenium, Jira, Postman
Experience
QA Tester, Example Software Gujrat
Tested web shops and reported bugs in Jira.
Projects
Shop Tests
Automated the checkout tests of an online shop with Selenium.`,
    job: `QA Engineer
Required: manual testing, Selenium, Jira and SQL.
1 year of software testing experience.
Postman is a plus.`,
    requirements: [
      must("Manual testing", "met"),
      must("Selenium", "met", { project: "Automated the checkout tests of an online shop with Selenium." }),
      must("Jira", "met"),
      must("SQL", "not_found"),
      plus("Postman", "met"),
    ],
    experience: { months: null, needed: 12, why: "A related job without dates earns half" },
    education: null,
  },
  {
    id: 18,
    title: "Network Support Engineer",
    type: "Scanned CV, tilted and low quality",
    scan: "scan-18-low.pdf",
    cv: `Adeel Rauf
adeel@example.com | 0300 0000018
Education
BS Information Technology, Example University Sargodha, graduated June 2025
Skills
Cisco routers, LAN cabling, Windows Server, MS Office
Experience
IT Support Trainee, Example Hospital, Jan 2026 - Jun 2026
Repaired computers and printers for 80 staff members.
Projects
Lab Network
Configured Cisco routers for a computer lab with 30 machines.`,
    job: `Network Support Engineer
Required: Cisco routers, Windows Server, Linux and firewall configuration.
1 year of IT support experience.
CCNA certification is preferred.`,
    requirements: [
      must("Cisco routers", "met", { project: "Configured Cisco routers for a computer lab with 30 machines." }),
      must("Windows Server", "met"),
      must("Linux", "not_found"),
      must("Firewall configuration", "not_found"),
      plus("CCNA", "not_found"),
    ],
    experience: { months: 6, needed: 12 },
    education: null,
  },
  {
    id: 20,
    title: "Management Trainee, Supply Chain",
    type: "Custom job title",
    cv: `Maryam Zafar
maryam@example.com | 0300 0000020
Education
BBA Supply Chain Management, Example Business School Karachi, graduated June 2026
Skills
MS Excel, Inventory management, SAP, Report writing
Experience
Warehouse Intern, Example Foods, Jun 2025 - Aug 2025
Counted stock every week and updated the inventory records.
Projects
Delivery Study
Calculated cheaper delivery routes for a bakery in MS Excel.
Prepared an inventory management plan for a small medical store.`,
    job: `Management Trainee, Supply Chain
Fresh graduates are welcome. No experience is needed.
Required: MS Excel, inventory management, SAP and negotiation.
Bachelor degree in Business Administration or Supply Chain.
Power BI is an advantage.`,
    requirements: [
      must("MS Excel", "met", { project: "Calculated cheaper delivery routes for a bakery in MS Excel." }),
      must("Inventory management", "met", { project: "Prepared an inventory management plan for a small medical store." }),
      must("SAP", "met"),
      must("Negotiation", "not_found"),
      plus("Power BI", "not_found"),
    ],
    experience: null,
    education: { value: 1, why: "Finished bachelor in the right field" },
  },
];
