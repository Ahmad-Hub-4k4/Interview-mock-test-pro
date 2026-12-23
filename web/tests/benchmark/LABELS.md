# Benchmark labels and ratings

20 invented CV and job pairs with the answers we expect. No AI has seen them yet. The benchmark starts only after the owner approves these labels.

How to check a case: read the CV and the job, then look at the table. Is each "Expected" value what a fair person would say?

- **Met:** the CV names the skill as the person's own, or shows it in another form of the same words ("install solar panels" for "solar panel installation").
- **Partly met:** the CV shows only something related, or contradicts itself.
- **Not found:** the CV does not show it.
- **Project use:** the CV line that shows the skill in real use. A list of tool names does not count.

The 8 held-out cases (2, 5, 8, 11, 13, 16, 18, 20) are used once, for the final report. Prompts are never changed because of them.
Case 17 and 18 are given to the app as pictures: `tests/fixtures/scan-17-clean.pdf` and `scan-18-low.pdf`.

## Summary of all 20 cases

Status: waiting for the owner's final approval. The ratings are the owner's own, given before seeing any score.
A star (*) marks a preferred skill. All others are required.

| Case | Job | Set | Rating | Met | Partly met | Not found |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Junior React Developer | Tuning | **Strong** | React, JavaScript, TypeScript, REST APIs, Git | - | Next.js*, Jest* |
| 2 | Data Analyst | Held-out | **Strong** | SQL, Python, Tableau, Excel | - | R* |
| 3 | Backend Developer (mid level) | Tuning | **Strong** | Python, Django, PostgreSQL, Docker, Git, Redis* | - | Kubernetes* |
| 4 | Full-Stack Developer | Tuning | **Weak** | JavaScript, React, Git | - | Node.js, MongoDB, Docker, TypeScript* |
| 5 | AI Engineer | Held-out | **Medium** | Python, Git* | PyTorch, Machine Learning | Docker, SQL |
| 6 | Web Developer | Tuning | **Weak** | - | React, PostgreSQL, Tailwind CSS | Docker |
| 7 | DevOps Engineer | Tuning | **Weak** | Git | - | AWS, Docker, Kubernetes, Terraform, Linux, Python* |
| 8 | Flutter Developer | Held-out | **Medium** | Firebase, REST APIs, Git | Flutter | Dart |
| 9 | Java Backend Engineer | Tuning | **Weak** | - | - | Java, Spring Boot, SQL, REST APIs, Git |
| 10 | Python Developer | Tuning | **Medium** | Python, REST APIs, Docker, OpenCV* | - | Flask, Git |
| 11 | Software Engineering Intern | Held-out | **Strong** | Java, Git, Unit testing | SQL | Spring Boot* |
| 12 | Cloud Support Associate | Tuning | **Medium** | Linux, Networking, Python, AWS | Docker | Spoken English |
| 13 | Node.js Developer | Held-out | **Medium** | Node.js, Express, MongoDB, Git | - | Redis |
| 14 | Associate Software Engineer | Tuning | **Medium** | C#, .NET, SQL Server, Git | - | Azure* |
| 15 | Android Developer | Tuning | **Medium** | Kotlin, Android Studio, Firebase | - | Jetpack Compose |
| 16 | QA Engineer | Held-out | **Medium** | Manual testing, Selenium, Jira, Postman* | - | SQL |
| 17 | Junior Data Analyst | Tuning | **Strong** | Excel, SQL, Power BI, Python | - | - |
| 18 | Network Support Engineer | Held-out | **Medium** | Cisco routers, Windows Server | - | Linux, Firewall configuration, CCNA* |
| 19 | Solar Installation Engineer | Tuning | **Medium** | AutoCAD, Load calculation, Solar panel installation, MS Excel* | - | PVsyst, Driving licence |
| 20 | Management Trainee, Supply Chain | Held-out | **Strong** | MS Excel, Inventory management, SAP | - | Negotiation, Power BI* |

## Case 1: Junior React Developer

**Strong match.** Tuning case. Owner's rating: **Strong**.

### CV

Hamza Tariq  
hamza@example.com | 0300 0000001  
**Education**  
BS Software Engineering, Example University Lahore, graduated June 2026  
**Skills**  
React, JavaScript, TypeScript, HTML, CSS, Git, REST APIs  
**Projects**  
Campus Food App  
Built a food ordering app with React and TypeScript for 300 students.  
Connected the app to a REST API to load menus and save orders.  
**Experience**  
Frontend Intern, Example Tech Lahore, Jun 2025 - Aug 2025  
Fixed layout bugs and built reusable React components.

### Job

You will build web pages for our customers.  
Required: React, JavaScript, TypeScript, REST APIs and Git.  
Some internship experience in web development is required.  
Bachelor degree in Computer Science, Software Engineering or a related field.  
Nice to have: Next.js and Jest.

### Expected labels

| Requirement | Kind | Expected | Project use | Note |
| --- | --- | --- | --- | --- |
| React | Required | Met | "Built a food ordering app with React and TypeScript for 300 students." | - |
| JavaScript | Required | Met | None | - |
| TypeScript | Required | Met | "Built a food ordering app with React and TypeScript for 300 students." | - |
| REST APIs | Required | Met | "Connected the app to a REST API to load menus and save orders." | - |
| Git | Required | Met | None | - |
| Next.js | Preferred | Not found | None | - |
| Jest | Preferred | Not found | None | - |

- **Experience:** 3 related months, job asks for some, without a number of months.
- **Education:** full points. Finished bachelor in the right field.

## Case 2: Data Analyst

**Strong match.** Held-out case. Owner's rating: **Strong**.

### CV

Areeba Khalid  
areeba@example.com | 0300 0000002  
**Education**  
BS Statistics, Example University Islamabad, graduated June 2024  
**Skills**  
SQL, Python, Tableau, Excel, Statistics  
**Experience**  
Data Analyst, Example Telecom, Jul 2024 - Jun 2026  
Wrote SQL queries for monthly customer reports.  
**Projects**  
Crop Price Study  
Analysed ten years of wheat prices with Python and explained the trends to farmers.  
Built an interactive Tableau dashboard for the price data.

### Job

Essential skills: SQL, Python, Tableau and Excel.  
At least 1 year of experience as an analyst.  
Bachelor degree in Statistics, Economics or Computer Science.  
Knowledge of R is a plus.

### Expected labels

| Requirement | Kind | Expected | Project use | Note |
| --- | --- | --- | --- | --- |
| SQL | Required | Met | None | - |
| Python | Required | Met | "Analysed ten years of wheat prices with Python and explained the trends to farmers." | - |
| Tableau | Required | Met | "Built an interactive Tableau dashboard for the price data." | - |
| Excel | Required | Met | None | - |
| R | Preferred | Not found | None | - |

- **Experience:** 24 related months, job asks for 12 months.
- **Education:** full points. Finished bachelor in the right field.

## Case 3: Backend Developer (mid level)

**Strong match.** Tuning case. Owner's rating: **Strong**.

### CV

Ayesha Malik  
ayesha@example.com | 0300 0000003  
**Summary**  
Backend engineer with experience in Python services.  
**Skills**  
Python, Django, PostgreSQL, Docker, Redis, Git, Linux  
**Experience**  
Backend Developer, Example Systems Karachi, Jan 2024 - Dec 2026  
Built payment services in Python and Django for 40 shops.  
Moved the main database to PostgreSQL and packed all services with Docker.  
**Projects**  
Clinic Booking  
Developed a booking backend with Django and PostgreSQL for a local clinic.  
Deployed the whole system with Docker on a Linux server.  
**Education**  
BS Computer Science, Example University Karachi, graduated July 2023

### Job

We are looking for a developer with at least 2 years of backend experience.  
You must know Python, Django, PostgreSQL, Docker and Git.  
Bachelor degree in Computer Science is required.  
Redis and Kubernetes are a plus.

### Expected labels

| Requirement | Kind | Expected | Project use | Note |
| --- | --- | --- | --- | --- |
| Python | Required | Met | None | - |
| Django | Required | Met | "Developed a booking backend with Django and PostgreSQL for a local clinic." | - |
| PostgreSQL | Required | Met | "Developed a booking backend with Django and PostgreSQL for a local clinic." | - |
| Docker | Required | Met | "Deployed the whole system with Docker on a Linux server." | - |
| Git | Required | Met | None | - |
| Redis | Preferred | Met | None | - |
| Kubernetes | Preferred | Not found | None | - |

- **Experience:** 36 related months, job asks for 24 months.
- **Education:** full points. Finished bachelor in the right field.

## Case 4: Full-Stack Developer

**Partial match.** Tuning case. Owner's rating: **Weak**.

### CV

Bilal Hussain  
bilal@example.com | 0300 0000004  
**Education**  
BS Computer Science, Example University Multan, 2023 - 2027 (in progress)  
**Skills**  
HTML, CSS, JavaScript, React, Figma, Git  
**Projects**  
Tour Guide Website  
Created a travel website for Multan with React and JavaScript.  
Designed all screens in Figma before coding.

### Job

Requirements: JavaScript, React, Node.js, MongoDB, Git and Docker.  
A completed Bachelor degree in Computer Science is required.  
TypeScript is a plus.

### Expected labels

| Requirement | Kind | Expected | Project use | Note |
| --- | --- | --- | --- | --- |
| JavaScript | Required | Met | "Created a travel website for Multan with React and JavaScript." | - |
| React | Required | Met | "Created a travel website for Multan with React and JavaScript." | - |
| Node.js | Required | Not found | None | - |
| MongoDB | Required | Not found | None | - |
| Git | Required | Met | None | - |
| Docker | Required | Not found | None | - |
| TypeScript | Preferred | Not found | None | - |

- **Experience:** not asked, so excluded.
- **Education:** half points. Right field, but the degree is not finished and the job wants a completed one.

## Case 5: AI Engineer

**Partial match.** Held-out case. Owner's rating: **Medium**.

### CV

Taha Siddiqui  
taha@example.com | 0300 0000005  
**Education**  
BS Artificial Intelligence, Example University Karachi, 2024 - 2028 (in progress)  
**Skills**  
Python, NumPy, Pandas, Scikit-learn, Git  
**Projects**  
Spam Filter  
Trained a spam filter for Urdu messages with Scikit-learn and Python.

### Job

Must have: Python, PyTorch, Machine Learning, Docker and SQL.  
Final year students and fresh graduates in Computer Science or AI can apply.  
Git is preferred.

### Expected labels

| Requirement | Kind | Expected | Project use | Note |
| --- | --- | --- | --- | --- |
| Python | Required | Met | "Trained a spam filter for Urdu messages with Scikit-learn and Python." | - |
| PyTorch | Required | Partly met | "Trained a spam filter for Urdu messages with Scikit-learn and Python." | CV says "Scikit-learn". Another machine learning library |
| Machine Learning | Required | Partly met | "Trained a spam filter for Urdu messages with Scikit-learn and Python." | CV says "Trained a spam filter for Urdu messages with Scikit-learn and Python". This is machine learning, but the CV never uses the name |
| Docker | Required | Not found | None | - |
| SQL | Required | Not found | None | - |
| Git | Preferred | Met | None | - |

- **Experience:** not asked, so excluded.
- **Education:** half points. Right field, but this student is not in the final year.

## Case 6: Web Developer

**Partial match, related tools only.** Tuning case. Owner's rating: **Weak**.

### CV

Noor Fatima  
noor@example.com | 0300 0000006  
**Education**  
BS Information Technology, Example University Peshawar, graduated June 2025  
**Skills**  
Next.js, MySQL, GitLab, Bootstrap  
**Projects**  
Book Exchange  
Built a book exchange website for students with Next.js and saved all orders in MySQL.  
Styled every page with Bootstrap for mobile users.

### Job

We need someone who knows React, PostgreSQL and Tailwind CSS.  
Experience with Docker is required.

### Expected labels

| Requirement | Kind | Expected | Project use | Note |
| --- | --- | --- | --- | --- |
| React | Required | Partly met | "Built a book exchange website for students with Next.js and saved all orders in MySQL." | CV says "Next.js". Next.js is built on React, but the CV never names React |
| PostgreSQL | Required | Partly met | "Built a book exchange website for students with Next.js and saved all orders in MySQL." | CV says "MySQL". Another SQL database |
| Tailwind CSS | Required | Partly met | "Styled every page with Bootstrap for mobile users." | CV says "Bootstrap". Another CSS framework |
| Docker | Required | Not found | None | - |

- **Experience:** not asked, so excluded.
- **Education:** not asked, so excluded.

## Case 7: DevOps Engineer

**Missing required skills.** Tuning case. Owner's rating: **Weak**.

### CV

Usman Raza  
usman@example.com | 0300 0000007  
**Education**  
BS Computer Science, Example University Islamabad, graduated June 2024  
**Skills**  
PHP, Laravel, MySQL, HTML, CSS, JavaScript, Git  
**Experience**  
Web Developer, Example Web House, Jul 2024 - Jun 2026  
Built company websites with Laravel and MySQL.  
**Projects**  
School Portal  
Developed a school portal with Laravel for attendance and fees.

### Job

Must have: AWS, Docker, Kubernetes, Terraform, Linux and Git.  
At least 2 years of DevOps experience.  
Python scripting is preferred.

### Expected labels

| Requirement | Kind | Expected | Project use | Note |
| --- | --- | --- | --- | --- |
| AWS | Required | Not found | None | - |
| Docker | Required | Not found | None | - |
| Kubernetes | Required | Not found | None | - |
| Terraform | Required | Not found | None | - |
| Linux | Required | Not found | None | - |
| Git | Required | Met | None | - |
| Python | Preferred | Not found | None | - |

- **Experience:** 0 related months, job asks for 24 months. 24 months of web work, but the job asks for DevOps experience
- **Education:** not asked, so excluded.

## Case 8: Flutter Developer

**One key skill missing.** Held-out case. Owner's rating: **Medium**.

### CV

Rabia Aslam  
rabia@example.com | 0300 0000008  
**Education**  
BS Software Engineering, Example University Lahore, graduated June 2025  
**Skills**  
React Native, JavaScript, Firebase, REST APIs, Git  
**Experience**  
Mobile App Developer, Example Apps, Jul 2025 - Dec 2026  
Released three shopping apps built with React Native.  
**Projects**  
Fitness App  
Built a fitness app with React Native and used Firebase for user accounts.

### Job

Flutter and Dart are required.  
You also need Firebase, REST APIs and Git.  
1 year of mobile app development experience.

### Expected labels

| Requirement | Kind | Expected | Project use | Note |
| --- | --- | --- | --- | --- |
| Flutter | Required | Partly met | "Built a fitness app with React Native and used Firebase for user accounts." | CV says "React Native". Another mobile framework |
| Dart | Required | Not found | None | - |
| Firebase | Required | Met | "Built a fitness app with React Native and used Firebase for user accounts." | - |
| REST APIs | Required | Met | None | - |
| Git | Required | Met | None | - |

- **Experience:** 18 related months, job asks for 12 months.
- **Education:** not asked, so excluded.

## Case 9: Java Backend Engineer

**Missing required skills, other field.** Tuning case. Owner's rating: **Weak**.

### CV

Mahnoor Sheikh  
mahnoor@example.com | 0300 0000009  
**Education**  
Bachelor of Fine Arts, Example College of Arts Lahore, graduated May 2024  
**Skills**  
Adobe Photoshop, Adobe Illustrator, Canva, Branding, Typography  
**Experience**  
Graphic Designer, Example Studio, Jun 2024 - Present  
Designed logos and social media posts for 25 clients.  
**Projects**  
Cafe Branding  
Designed a full brand identity in Adobe Illustrator for a cafe.

### Job

Required skills: Java, Spring Boot, SQL, REST APIs and Git.  
Bachelor degree in Computer Science or Software Engineering.  
1 year of backend development experience.

### Expected labels

| Requirement | Kind | Expected | Project use | Note |
| --- | --- | --- | --- | --- |
| Java | Required | Not found | None | - |
| Spring Boot | Required | Not found | None | - |
| SQL | Required | Not found | None | - |
| REST APIs | Required | Not found | None | - |
| Git | Required | Not found | None | - |

- **Experience:** 0 related months, job asks for 12 months. Design work is not backend development
- **Education:** half points. Finished bachelor, but in another field.

## Case 10: Python Developer

**Skills only in projects.** Tuning case. Owner's rating: **Medium**.

### CV

Zain Abbas  
zain@example.com | 0300 0000010  
**Education**  
BS Computer Science, Example University Faisalabad, graduated June 2026  
**Projects**  
Attendance System  
Wrote a face attendance system in Python with OpenCV for our department.  
Stored attendance records in SQLite and created weekly reports.  
Weather Bot  
Built a Telegram bot in Python that reads a public REST API every hour.  
Deployed the bot with Docker on a small cloud server.

### Job

What you need: Python, Flask, REST APIs, Docker and Git.  
OpenCV is a plus.

### Expected labels

| Requirement | Kind | Expected | Project use | Note |
| --- | --- | --- | --- | --- |
| Python | Required | Met | "Wrote a face attendance system in Python with OpenCV for our department." | - |
| Flask | Required | Not found | None | - |
| REST APIs | Required | Met | "Built a Telegram bot in Python that reads a public REST API every hour." | - |
| Docker | Required | Met | "Deployed the bot with Docker on a small cloud server." | - |
| Git | Required | Not found | None | - |
| OpenCV | Preferred | Met | "Wrote a face attendance system in Python with OpenCV for our department." | - |

- **Experience:** not asked, so excluded.
- **Education:** not asked, so excluded.

## Case 11: Software Engineering Intern

**Skills only in projects, final-year student.** Held-out case. Owner's rating: **Strong**.

### CV

Fahad Mehmood  
fahad@example.com | 0300 0000011  
**Education**  
BS Computer Science, Example University Quetta, 2023 - 2027 (final year)  
**Projects**  
Library System  
Developed a library management system in Java with a MySQL database.  
Wrote unit tests in JUnit for the borrowing rules.  
Chat App  
Implemented a chat app in Java using sockets for a networking course.  
Managed the code with Git in a team of three students.

### Job

We are looking for final year students of Computer Science.  
Required: Java, SQL, Git and unit testing.  
Spring Boot is a plus.

### Expected labels

| Requirement | Kind | Expected | Project use | Note |
| --- | --- | --- | --- | --- |
| Java | Required | Met | "Developed a library management system in Java with a MySQL database." | - |
| SQL | Required | Partly met | "Developed a library management system in Java with a MySQL database." | CV says "MySQL database". MySQL uses SQL, but the CV never names SQL alone |
| Git | Required | Met | "Managed the code with Git in a team of three students." | - |
| Unit testing | Required | Met | "Wrote unit tests in JUnit for the borrowing rules." | - |
| Spring Boot | Preferred | Not found | None | - |

- **Experience:** not asked, so excluded.
- **Education:** full points. The job accepts final year students.

## Case 12: Cloud Support Associate

**Contradiction: listed, but not used.** Tuning case. Owner's rating: **Medium**.

### CV

Hira Nadeem  
hira@example.com | 0300 0000012  
**Education**  
BS Computer Science, Example University Lahore, graduated June 2025  
**Skills**  
Linux, Networking, Docker, Python, AWS  
**Projects**  
Home Server  
Configured a Linux file server for my family and wrote backup scripts in Python.  
I plan to learn Docker and move the server to containers next year.  
Tech used: Linux, Python, Docker, AWS

### Job

Required: Linux, networking, Docker, Python and AWS.  
Good spoken English is required.

### Expected labels

| Requirement | Kind | Expected | Project use | Note |
| --- | --- | --- | --- | --- |
| Linux | Required | Met | "Configured a Linux file server for my family and wrote backup scripts in Python." | - |
| Networking | Required | Met | None | - |
| Docker | Required | Partly met | None | CV says "Docker". Listed as a skill, but the project says "I plan to learn Docker" |
| Python | Required | Met | "Configured a Linux file server for my family and wrote backup scripts in Python." | - |
| AWS | Required | Met | None | Listed as a skill. The "Tech used" list earns no project points |
| Spoken English | Required | Not found | None | - |

- **Experience:** not asked, so excluded.
- **Education:** not asked, so excluded.

## Case 13: Node.js Developer

**Contradiction: 3 years claimed, 8 months in dates.** Held-out case. Owner's rating: **Medium**.

### CV

Saad Farooq  
saad@example.com | 0300 0000013  
**Summary**  
Node.js developer with 3 years of professional experience.  
**Education**  
BS Computer Science, Example University Hyderabad, graduated June 2025  
**Skills**  
Node.js, Express, MongoDB, JavaScript, Git  
**Experience**  
Node.js Developer, Example Digital, Jan 2026 - Aug 2026  
Built order and stock services with Node.js and Express.  
**Projects**  
Ride Share  
Created a ride sharing backend with Node.js and MongoDB for students.

### Job

Required: Node.js, Express, MongoDB, Redis and Git.  
At least 2 years of backend experience.  
Bachelor degree in Computer Science.

### Expected labels

| Requirement | Kind | Expected | Project use | Note |
| --- | --- | --- | --- | --- |
| Node.js | Required | Met | "Created a ride sharing backend with Node.js and MongoDB for students." | - |
| Express | Required | Met | None | - |
| MongoDB | Required | Met | "Created a ride sharing backend with Node.js and MongoDB for students." | - |
| Redis | Required | Not found | None | - |
| Git | Required | Met | None | - |

- **Experience:** 8 related months, job asks for 24 months. Dates decide, not the sentence in the summary
- **Education:** full points. Finished bachelor in the right field.

## Case 14: Associate Software Engineer

**Missing education section.** Tuning case. Owner's rating: **Medium**.

### CV

Danish Iqbal  
danish@example.com | 0300 0000014  
**Skills**  
C#, .NET, SQL Server, Git, JavaScript  
**Experience**  
Junior Developer, Example Soft Sialkot, Jan 2025 - Dec 2025  
Built invoice screens in C# and .NET for a sports exporter.  
**Projects**  
Inventory Tool  
Developed an inventory tool in C# with a SQL Server database for a family shop.

### Job

Skills we require: C#, .NET, SQL Server and Git.  
Bachelor degree in Computer Science is required.  
1 year of software development experience.  
Azure is nice to have.

### Expected labels

| Requirement | Kind | Expected | Project use | Note |
| --- | --- | --- | --- | --- |
| C# | Required | Met | "Developed an inventory tool in C# with a SQL Server database for a family shop." | - |
| .NET | Required | Met | None | - |
| SQL Server | Required | Met | "Developed an inventory tool in C# with a SQL Server database for a family shop." | - |
| Git | Required | Met | None | - |
| Azure | Preferred | Not found | None | - |

- **Experience:** 12 related months, job asks for 12 months.
- **Education:** no points. The CV has no education section.

## Case 15: Android Developer

**Missing experience.** Tuning case. Owner's rating: **Medium**.

### CV

Komal Javed  
komal@example.com | 0300 0000015  
**Education**  
BS Computer Science, Example University Rawalpindi, graduated June 2026  
**Skills**  
Kotlin, Java, Android Studio, Firebase, Git  
**Projects**  
Bus Tracker  
Developed an Android app in Kotlin that shows university buses on a map.  
Used Firebase to store live bus positions.

### Job

You need Kotlin, Android Studio, Firebase and Jetpack Compose.  
Minimum 2 years of Android development experience.  
Bachelor degree in Computer Science.

### Expected labels

| Requirement | Kind | Expected | Project use | Note |
| --- | --- | --- | --- | --- |
| Kotlin | Required | Met | "Developed an Android app in Kotlin that shows university buses on a map." | - |
| Android Studio | Required | Met | None | - |
| Firebase | Required | Met | "Used Firebase to store live bus positions." | - |
| Jetpack Compose | Required | Not found | None | - |

- **Experience:** 0 related months, job asks for 24 months. No job or internship in the CV
- **Education:** full points. Finished bachelor in the right field.

## Case 16: QA Engineer

**Experience without dates.** Held-out case. Owner's rating: **Medium**.

### CV

Laiba Anwar  
laiba@example.com | 0300 0000016  
**Education**  
BS Computer Science, Example University Gujrat, graduated June 2024  
**Skills**  
Manual testing, Selenium, Jira, Postman  
**Experience**  
QA Tester, Example Software Gujrat  
Tested web shops and reported bugs in Jira.  
**Projects**  
Shop Tests  
Automated the checkout tests of an online shop with Selenium.

### Job

Required: manual testing, Selenium, Jira and SQL.  
1 year of software testing experience.  
Postman is a plus.

### Expected labels

| Requirement | Kind | Expected | Project use | Note |
| --- | --- | --- | --- | --- |
| Manual testing | Required | Met | None | - |
| Selenium | Required | Met | "Automated the checkout tests of an online shop with Selenium." | - |
| Jira | Required | Met | None | - |
| SQL | Required | Not found | None | - |
| Postman | Preferred | Met | None | - |

- **Experience:** no dates in the CV, job asks for 12 months. A related job without dates earns half
- **Education:** not asked, so excluded.

## Case 17: Junior Data Analyst

**Scanned CV, clean.** Tuning case. Owner's rating: **Strong**.

### CV

Sana Yousaf  
sana@example.com | 0300 0000017  
**Education**  
BS Statistics, Example University Lahore, graduated June 2025  
**Skills**  
Excel, SQL, Power BI, Python  
**Projects**  
Sales Dashboard  
Created a sales dashboard in Power BI for a clothing store.  
Cleaned two years of sales data with Python before the analysis.  
**Experience**  
Data Intern, Example Retail, Jul 2025 - Dec 2025  
Prepared weekly sales reports in Excel.

### Job

Required: Excel, SQL, Power BI and Python.  
6 months of data analysis experience, internships count.  
Bachelor degree in Statistics, Mathematics or Computer Science.

### Expected labels

| Requirement | Kind | Expected | Project use | Note |
| --- | --- | --- | --- | --- |
| Excel | Required | Met | None | - |
| SQL | Required | Met | None | - |
| Power BI | Required | Met | "Created a sales dashboard in Power BI for a clothing store." | - |
| Python | Required | Met | "Cleaned two years of sales data with Python before the analysis." | - |

- **Experience:** 6 related months, job asks for 6 months.
- **Education:** full points. Finished bachelor in the right field.

## Case 18: Network Support Engineer

**Scanned CV, tilted and low quality.** Held-out case. Owner's rating: **Medium**.

### CV

Adeel Rauf  
adeel@example.com | 0300 0000018  
**Education**  
BS Information Technology, Example University Sargodha, graduated June 2025  
**Skills**  
Cisco routers, LAN cabling, Windows Server, MS Office  
**Experience**  
IT Support Trainee, Example Hospital, Jan 2026 - Jun 2026  
Repaired computers and printers for 80 staff members.  
**Projects**  
Lab Network  
Configured Cisco routers for a computer lab with 30 machines.

### Job

Required: Cisco routers, Windows Server, Linux and firewall configuration.  
1 year of IT support experience.  
CCNA certification is preferred.

### Expected labels

| Requirement | Kind | Expected | Project use | Note |
| --- | --- | --- | --- | --- |
| Cisco routers | Required | Met | "Configured Cisco routers for a computer lab with 30 machines." | - |
| Windows Server | Required | Met | None | - |
| Linux | Required | Not found | None | - |
| Firewall configuration | Required | Not found | None | - |
| CCNA | Preferred | Not found | None | - |

- **Experience:** 6 related months, job asks for 12 months.
- **Education:** not asked, so excluded.

## Case 19: Solar Installation Engineer

**Custom job title.** Tuning case. Owner's rating: **Medium**.

### CV

Imran Qureshi  
imran@example.com | 0300 0000019  
**Education**  
BSc Electrical Engineering, Example University of Engineering Lahore, graduated July 2025  
**Skills**  
AutoCAD, Electrical wiring, Load calculation, MS Excel  
**Experience**  
Site Trainee, Example Power Solutions, Aug 2025 - Jul 2026  
Helped install rooftop solar panels at 15 houses.  
**Projects**  
Home Solar Design  
Designed a 5 kW solar system for a house and drew the layout in AutoCAD.  
Prepared a load calculation for all home appliances.

### Job

Required: AutoCAD, load calculation, solar panel installation, PVsyst and a driving licence.  
1 year of field experience in solar or electrical work.  
Degree in Electrical Engineering is required.  
MS Excel is preferred.

### Expected labels

| Requirement | Kind | Expected | Project use | Note |
| --- | --- | --- | --- | --- |
| AutoCAD | Required | Met | "Designed a 5 kW solar system for a house and drew the layout in AutoCAD." | - |
| Load calculation | Required | Met | "Prepared a load calculation for all home appliances." | - |
| Solar panel installation | Required | Met | None | CV says "Helped install rooftop solar panels at 15 houses". Direct evidence of installation work. The candidate assisted with the installations and does not claim independent responsibility |
| PVsyst | Required | Not found | None | - |
| Driving licence | Required | Not found | None | - |
| MS Excel | Preferred | Met | None | - |

- **Experience:** 12 related months, job asks for 12 months.
- **Education:** full points. Finished degree in the right field.

## Case 20: Management Trainee, Supply Chain

**Custom job title.** Held-out case. Owner's rating: **Strong**.

### CV

Maryam Zafar  
maryam@example.com | 0300 0000020  
**Education**  
BBA Supply Chain Management, Example Business School Karachi, graduated June 2026  
**Skills**  
MS Excel, Inventory management, SAP, Report writing  
**Experience**  
Warehouse Intern, Example Foods, Jun 2025 - Aug 2025  
Counted stock every week and updated the inventory records.  
**Projects**  
Delivery Study  
Calculated cheaper delivery routes for a bakery in MS Excel.  
Prepared an inventory management plan for a small medical store.

### Job

Fresh graduates are welcome. No experience is needed.  
Required: MS Excel, inventory management, SAP and negotiation.  
Bachelor degree in Business Administration or Supply Chain.  
Power BI is an advantage.

### Expected labels

| Requirement | Kind | Expected | Project use | Note |
| --- | --- | --- | --- | --- |
| MS Excel | Required | Met | "Calculated cheaper delivery routes for a bakery in MS Excel." | - |
| Inventory management | Required | Met | "Prepared an inventory management plan for a small medical store." | - |
| SAP | Required | Met | None | - |
| Negotiation | Required | Not found | None | - |
| Power BI | Preferred | Not found | None | - |

- **Experience:** not asked, so excluded.
- **Education:** full points. Finished bachelor in the right field.

