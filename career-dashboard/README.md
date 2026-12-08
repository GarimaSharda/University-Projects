# Career Radar

[Open the live Career Radar dashboard](https://garimasharda.github.io/University-Projects/career-dashboard/)

An India-first dashboard for Data Analyst, Data Scientist, ML Engineer, AI Engineer, AI Consultant and Data Consultant roles.

- The feed includes postings with an explicit three- or four-year experience requirement, including open-ended and bounded ranges starting at three or four. It excludes postings with a detected minimum above four and displays the source line for review.
- Job market includes employer links, extracted qualification excerpts and closing dates when stated in posting text. Use the deadline sort to put dated listings first in either chronological order. LinkedIn searches are direct links.
- The refresh generates a standalone paid internships page with separate India-based and India-eligible remote listings, including public remote listings from Himalayas. Internships require a stated stipend, explicit paid status, or disclosed salary. The three-to-four-year requirement applies to regular roles.
- Skills radar counts each detected skill once per matching job. The refresh generates a standalone Skills radar page with India and global rankings, including a breakdown by role. Study starting points are curated.
- Study tasks, dates, statuses and minutes stay in browser storage. JSON export and import support backups.

The GitHub Pages workflow runs daily at 06:53 IST and on relevant pushes to main. In repository Settings â†’ Pages, select GitHub Actions as the publishing source. GitHub can delay scheduled runs. Refreshes use public employer feeds from Greenhouse, Lever, SmartRecruiters and Ashby, Amazon Jobs, and the Youth4work public job search API and show the count of unavailable boards. An all-source failure leaves the existing deployment in place.

To refresh locally, use Node.js 20+ and run `node career-dashboard/scripts/refresh.mjs` from the repository root. Serve `career-dashboard/site` over HTTP, for example with `python -m http.server 8765 --directory career-dashboard/site`.
