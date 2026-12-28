// 12 invented CV and job pairs. Prompts and rules may be improved with these.
import { must, plus, type Case } from "./types";

export const TUNE_CASES: Case[] = [
  {
    id: 1,
    title: "Junior React Developer",
    type: "Strong match",
    cv: `Hamza Tariq
hamza@example.com | 0300 0000001
Education
BS Software Engineering, Example University Lahore, graduated June 2026
Skills
React, JavaScript, TypeScript, HTML, CSS, Git, REST APIs
Projects
Campus Food App
Built a food ordering app with React and TypeScript for 300 students.
Connected the app to a REST API to load menus and save orders.
Experience
Frontend Intern, Example Tech Lahore, Jun 2025 - Aug 2025
Fixed layout bugs and built reusable React components.`,
    job: `Junior React Developer
You will build web pages for our customers.
Required: React, JavaScript, TypeScript, REST APIs and Git.
Some internship experience in web development is required.
Bachelor degree in Computer Science, Software Engineering or a related field.
Nice to have: Next.js and Jest.`,
    requirements: [
      must("React", "met", { project: "Built a food ordering app with React and TypeScript for 300 students." }),
      must("JavaScript", "met"),
      must("TypeScript", "met", { project: "Built a food ordering app with React and TypeScript for 300 students." }),
      must("REST APIs", "met", { project: "Connected the app to a REST API to load menus and save orders." }),
      must("Git", "met"),
      plus("Next.js", "not_found"),
      plus("Jest", "not_found"),
    ],
    experience: { months: 3, needed: 0 },
    education: { value: 1, why: "Finished bachelor in the right field" },
  },
  {
    id: 3,
    title: "Backend Developer (mid level)",
    type: "Strong match",
    cv: `Ayesha Malik
ayesha@example.com | 0300 0000003
Summary
Backend engineer with experience in Python services.
Skills
Python, Django, PostgreSQL, Docker, Redis, Git, Linux
Experience
Backend Developer, Example Systems Karachi, Jan 2024 - Dec 2026
Built payment services in Python and Django for 40 shops.
Moved the main database to PostgreSQL and packed all services with Docker.
Projects
Clinic Booking
Developed a booking backend with Django and PostgreSQL for a local clinic.
Deployed the whole system with Docker on a Linux server.
Education
BS Computer Science, Example University Karachi, graduated July 2023`,
    job: `Backend Developer
We are looking for a developer with at least 2 years of backend experience.
You must know Python, Django, PostgreSQL, Docker and Git.
Bachelor degree in Computer Science is required.
Redis and Kubernetes are a plus.`,
    requirements: [
      must("Python", "met"),
      must("Django", "met", { project: "Developed a booking backend with Django and PostgreSQL for a local clinic." }),
      must("PostgreSQL", "met", { project: "Developed a booking backend with Django and PostgreSQL for a local clinic." }),
      must("Docker", "met", { project: "Deployed the whole system with Docker on a Linux server." }),
      must("Git", "met"),
      plus("Redis", "met"),
      plus("Kubernetes", "not_found"),
    ],
    experience: { months: 36, needed: 24 },
    education: { value: 1, why: "Finished bachelor in the right field" },
  },
  {
    id: 4,
    title: "Full-Stack Developer",
    type: "Partial match",
    cv: `Bilal Hussain
bilal@example.com | 0300 0000004
Education
BS Computer Science, Example University Multan, 2023 - 2027 (in progress)
Skills
HTML, CSS, JavaScript, React, Figma, Git
Projects
Tour Guide Website
Created a travel website for Multan with React and JavaScript.
Designed all screens in Figma before coding.`,
    job: `Full-Stack Developer
Requirements: JavaScript, React, Node.js, MongoDB, Git and Docker.
A completed Bachelor degree in Computer Science is required.
TypeScript is a plus.`,
    requirements: [
      must("JavaScript", "met", { project: "Created a travel website for Multan with React and JavaScript." }),
      must("React", "met", { project: "Created a travel website for Multan with React and JavaScript." }),
      must("Node.js", "not_found"),
      must("MongoDB", "not_found"),
      must("Git", "met"),
      must("Docker", "not_found"),
      plus("TypeScript", "not_found"),
    ],
    experience: null,
    education: { value: 0.5, why: "Right field, but the degree is not finished and the job wants a completed one" },
  },
  {
    id: 6,
    title: "Web Developer",
    type: "Partial match, related tools only",
    cv: `Noor Fatima
noor@example.com | 0300 0000006
Education
BS Information Technology, Example University Peshawar, graduated June 2025
Skills
Next.js, MySQL, GitLab, Bootstrap
Projects
Book Exchange
Built a book exchange website for students with Next.js and saved all orders in MySQL.
Styled every page with Bootstrap for mobile users.`,
    job: `Web Developer
We need someone who knows React, PostgreSQL and Tailwind CSS.
Experience with Docker is required.`,
    requirements: [
      must("React", "partly", {
        quote: "Next.js",
        project: "Built a book exchange website for students with Next.js and saved all orders in MySQL.",
        why: "Next.js is built on React, but the CV never names React",
      }),
      must("PostgreSQL", "partly", {
        quote: "MySQL",
        project: "Built a book exchange website for students with Next.js and saved all orders in MySQL.",
        why: "Another SQL database",
      }),
      must("Tailwind CSS", "partly", {
        quote: "Bootstrap",
        project: "Styled every page with Bootstrap for mobile users.",
        why: "Another CSS framework",
      }),
      must("Docker", "not_found"),
    ],
    experience: null,
    education: null,
  },
  {
    id: 7,
    title: "DevOps Engineer",
    type: "Missing required skills",
    cv: `Usman Raza
usman@example.com | 0300 0000007
Education
BS Computer Science, Example University Islamabad, graduated June 2024
Skills
PHP, Laravel, MySQL, HTML, CSS, JavaScript, Git
Experience
Web Developer, Example Web House, Jul 2024 - Jun 2026
Built company websites with Laravel and MySQL.
Projects
School Portal
Developed a school portal with Laravel for attendance and fees.`,
    job: `DevOps Engineer
Must have: AWS, Docker, Kubernetes, Terraform, Linux and Git.
At least 2 years of DevOps experience.
Python scripting is preferred.`,
    requirements: [
      must("AWS", "not_found"),
      must("Docker", "not_found"),
      must("Kubernetes", "not_found"),
      must("Terraform", "not_found"),
      must("Linux", "not_found"),
      must("Git", "met"),
      plus("Python", "not_found"),
    ],
    experience: { months: 0, needed: 24, why: "24 months of web work, but the job asks for DevOps experience" },
    education: null,
  },
  {
    id: 9,
    title: "Java Backend Engineer",
    type: "Missing required skills, other field",
    cv: `Mahnoor Sheikh
mahnoor@example.com | 0300 0000009
Education
Bachelor of Fine Arts, Example College of Arts Lahore, graduated May 2024
Skills
Adobe Photoshop, Adobe Illustrator, Canva, Branding, Typography
Experience
Graphic Designer, Example Studio, Jun 2024 - Present
Designed logos and social media posts for 25 clients.
Projects
Cafe Branding
Designed a full brand identity in Adobe Illustrator for a cafe.`,
    job: `Java Backend Engineer
Required skills: Java, Spring Boot, SQL, REST APIs and Git.
Bachelor degree in Computer Science or Software Engineering.
1 year of backend development experience.`,
    requirements: [
      must("Java", "not_found"),
      must("Spring Boot", "not_found"),
      must("SQL", "not_found"),
      must("REST APIs", "not_found"),
      must("Git", "not_found"),
    ],
    experience: { months: 0, needed: 12, why: "Design work is not backend development" },
    education: { value: 0.5, why: "Finished bachelor, but in another field" },
  },
  {
    id: 10,
    title: "Python Developer",
    type: "Skills only in projects",
    cv: `Zain Abbas
zain@example.com | 0300 0000010
Education
BS Computer Science, Example University Faisalabad, graduated June 2026
Projects
Attendance System
Wrote a face attendance system in Python with OpenCV for our department.
Stored attendance records in SQLite and created weekly reports.
Weather Bot
Built a Telegram bot in Python that reads a public REST API every hour.
Deployed the bot with Docker on a small cloud server.`,
    job: `Python Developer
What you need: Python, Flask, REST APIs, Docker and Git.
OpenCV is a plus.`,
    requirements: [
      must("Python", "met", { project: "Wrote a face attendance system in Python with OpenCV for our department." }),
      must("Flask", "not_found"),
      must("REST APIs", "met", { project: "Built a Telegram bot in Python that reads a public REST API every hour." }),
      must("Docker", "met", { project: "Deployed the bot with Docker on a small cloud server." }),
      must("Git", "not_found"),
      plus("OpenCV", "met", { project: "Wrote a face attendance system in Python with OpenCV for our department." }),
    ],
    experience: null,
    education: null,
  },
  {
    id: 12,
    title: "Cloud Support Associate",
    type: "Contradiction: listed, but not used",
    cv: `Hira Nadeem
hira@example.com | 0300 0000012
Education
BS Computer Science, Example University Lahore, graduated June 2025
Skills
Linux, Networking, Docker, Python, AWS
Projects
Home Server
Configured a Linux file server for my family and wrote backup scripts in Python.
I plan to learn Docker and move the server to containers next year.
Tech used: Linux, Python, Docker, AWS`,
    job: `Cloud Support Associate
Required: Linux, networking, Docker, Python and AWS.
Good spoken English is required.`,
    requirements: [
      must("Linux", "met", { project: "Configured a Linux file server for my family and wrote backup scripts in Python." }),
      must("Networking", "met"),
      must("Docker", "partly", { quote: "Docker", why: "Listed as a skill, but the project says \"I plan to learn Docker\"" }),
      must("Python", "met", { project: "Configured a Linux file server for my family and wrote backup scripts in Python." }),
      must("AWS", "met", { why: "Listed as a skill. The \"Tech used\" list earns no project points" }),
      must("Spoken English", "not_found"),
    ],
    experience: null,
    education: null,
  },
  {
    id: 14,
    title: "Associate Software Engineer",
    type: "Missing education section",
    cv: `Danish Iqbal
danish@example.com | 0300 0000014
Skills
C#, .NET, SQL Server, Git, JavaScript
Experience
Junior Developer, Example Soft Sialkot, Jan 2025 - Dec 2025
Built invoice screens in C# and .NET for a sports exporter.
Projects
Inventory Tool
Developed an inventory tool in C# with a SQL Server database for a family shop.`,
    job: `Associate Software Engineer
Skills we require: C#, .NET, SQL Server and Git.
Bachelor degree in Computer Science is required.
1 year of software development experience.
Azure is nice to have.`,
    requirements: [
      must("C#", "met", { project: "Developed an inventory tool in C# with a SQL Server database for a family shop." }),
      must(".NET", "met"),
      must("SQL Server", "met", { project: "Developed an inventory tool in C# with a SQL Server database for a family shop." }),
      must("Git", "met"),
      plus("Azure", "not_found"),
    ],
    experience: { months: 12, needed: 12 },
    education: { value: 0, why: "The CV has no education section" },
  },
  {
    id: 15,
    title: "Android Developer",
    type: "Missing experience",
    cv: `Komal Javed
komal@example.com | 0300 0000015
Education
BS Computer Science, Example University Rawalpindi, graduated June 2026
Skills
Kotlin, Java, Android Studio, Firebase, Git
Projects
Bus Tracker
Developed an Android app in Kotlin that shows university buses on a map.
Used Firebase to store live bus positions.`,
    job: `Android Developer
You need Kotlin, Android Studio, Firebase and Jetpack Compose.
Minimum 2 years of Android development experience.
Bachelor degree in Computer Science.`,
    requirements: [
      must("Kotlin", "met", { project: "Developed an Android app in Kotlin that shows university buses on a map." }),
      must("Android Studio", "met"),
      must("Firebase", "met", { project: "Used Firebase to store live bus positions." }),
      must("Jetpack Compose", "not_found"),
    ],
    experience: { months: 0, needed: 24, why: "No job or internship in the CV" },
    education: { value: 1, why: "Finished bachelor in the right field" },
  },
  {
    id: 17,
    title: "Junior Data Analyst",
    type: "Scanned CV, clean",
    scan: "scan-17-clean.pdf",
    cv: `Sana Yousaf
sana@example.com | 0300 0000017
Education
BS Statistics, Example University Lahore, graduated June 2025
Skills
Excel, SQL, Power BI, Python
Projects
Sales Dashboard
Created a sales dashboard in Power BI for a clothing store.
Cleaned two years of sales data with Python before the analysis.
Experience
Data Intern, Example Retail, Jul 2025 - Dec 2025
Prepared weekly sales reports in Excel.`,
    job: `Junior Data Analyst
Required: Excel, SQL, Power BI and Python.
6 months of data analysis experience, internships count.
Bachelor degree in Statistics, Mathematics or Computer Science.`,
    requirements: [
      must("Excel", "met"),
      must("SQL", "met"),
      must("Power BI", "met", { project: "Created a sales dashboard in Power BI for a clothing store." }),
      must("Python", "met", { project: "Cleaned two years of sales data with Python before the analysis." }),
    ],
    experience: { months: 6, needed: 6 },
    education: { value: 1, why: "Finished bachelor in the right field" },
  },
  {
    id: 19,
    title: "Solar Installation Engineer",
    type: "Custom job title",
    cv: `Imran Qureshi
imran@example.com | 0300 0000019
Education
BSc Electrical Engineering, Example University of Engineering Lahore, graduated July 2025
Skills
AutoCAD, Electrical wiring, Load calculation, MS Excel
Experience
Site Trainee, Example Power Solutions, Aug 2025 - Jul 2026
Helped install rooftop solar panels at 15 houses.
Projects
Home Solar Design
Designed a 5 kW solar system for a house and drew the layout in AutoCAD.
Prepared a load calculation for all home appliances.`,
    job: `Solar Installation Engineer
Required: AutoCAD, load calculation, solar panel installation, PVsyst and a driving licence.
1 year of field experience in solar or electrical work.
Degree in Electrical Engineering is required.
MS Excel is preferred.`,
    requirements: [
      must("AutoCAD", "met", { project: "Designed a 5 kW solar system for a house and drew the layout in AutoCAD." }),
      must("Load calculation", "met", { project: "Prepared a load calculation for all home appliances." }),
      must("Solar panel installation", "met", {
        quote: "Helped install rooftop solar panels at 15 houses",
        why: "Direct evidence of installation work. The candidate assisted with the installations and does not claim independent responsibility",
      }),
      must("PVsyst", "not_found"),
      must("Driving licence", "not_found"),
      plus("MS Excel", "met"),
    ],
    experience: { months: 12, needed: 12 },
    education: { value: 1, why: "Finished degree in the right field" },
  },
];
